
"""
Project: DataGuard AI
Module: Dataset Management

Purpose:
Upload, validate, store and retrieve datasets
belonging to authenticated users.
"""

import csv
import logging
import uuid

from pathlib import Path
from zipfile import BadZipFile
from fastapi import Query
from .parser import read_dataset_page

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    UploadFile,
    File,
    Form
)

from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from openpyxl.utils.exceptions import InvalidFileException

from .database import get_db
from .models import User, Dataset
from .parser import parse_dataset


router = APIRouter(
    prefix="/datasets",
    tags=["Datasets"]
)

logger = logging.getLogger(__name__)


# 1. Private dataset storage

STORAGE_DIR = (
    Path(__file__).resolve().parent.parent
    / "storage"
    / "datasets"
)

STORAGE_DIR.mkdir(
    parents=True,
    exist_ok=True
)

CHUNK_SIZE = 1024 * 1024


# 2. Verify authenticated dataset owner

def get_dataset_owner(
    request: Request,
    db: Session = Depends(get_db)
):

    session_user = (
        request.app.state.get_current_user(request)
    )

    try:

        user_id = int(session_user["id"])

    except (KeyError, TypeError, ValueError):

        raise HTTPException(
            status_code=401,
            detail="Please sign in again."
        )

    user = db.get(User, user_id)

    if not user or not user.is_active:

        raise HTTPException(
            status_code=401,
            detail="Invalid user account."
        )

    return user.id


# 3. Serialize dataset metadata

def dataset_metadata(dataset: Dataset):

    return {
        "id": dataset.id,
        "name": dataset.name,
        "original_filename": dataset.original_filename,
        "file_type": dataset.file_type,
        "file_size": dataset.file_size,
        "delimiter": dataset.delimiter,
        "worksheet": dataset.worksheet,
        "row_count": dataset.row_count,
        "column_count": dataset.column_count,
        "created_at": dataset.created_at
    }


# 4. Upload dataset

@router.post("/upload", status_code=201)
def upload_dataset(
    request: Request,
    file: UploadFile = File(...),
    dataset_name: str = Form(...),
    delimiter: str = Form("auto"),
    worksheet: str | None = Form(None),
    owner_id: int = Depends(get_dataset_owner),
    db: Session = Depends(get_db)
):

    request.app.state.validate_origin(request)

    dataset_name = dataset_name.strip()

    if not dataset_name:

        raise HTTPException(
            status_code=400,
            detail="Dataset name is required."
        )

    original_filename = Path(
        file.filename or ""
    ).name

    extension = Path(
        original_filename
    ).suffix.lower()

    if extension not in [".csv", ".xlsx"]:

        raise HTTPException(
            status_code=400,
            detail="Only CSV and XLSX files are supported."
        )

    # Generate a unique server-side filename

    stored_filename = (
        f"{uuid.uuid4().hex}{extension}"
    )

    file_path = STORAGE_DIR / stored_filename

    file_size = 0
    saved = False

    try:

        # Copy uploaded file in 1 MiB chunks

        with open(file_path, "xb") as output:

            while True:

                chunk = file.file.read(CHUNK_SIZE)

                if not chunk:
                    break

                output.write(chunk)

                file_size += len(chunk)

        if file_size == 0:

            raise ValueError("Uploaded file is empty.")

        # Parse and validate the stored dataset

        parsed = parse_dataset(
            file_path,
            delimiter=delimiter,
            worksheet=worksheet
        )

        # Save dataset metadata in PostgreSQL

        dataset = Dataset(
            user_id=owner_id,
            name=dataset_name,
            original_filename=original_filename,
            stored_filename=stored_filename,
            file_type=extension[1:],
            file_size=file_size,
            delimiter=parsed["delimiter"],
            worksheet=parsed["worksheet"],
            row_count=parsed["row_count"],
            column_count=parsed["column_count"]
        )

        db.add(dataset)
        db.flush()

        result = {
            "message": "Dataset uploaded successfully",
            "dataset": dataset_metadata(dataset),
            "columns": parsed["columns"],
            "preview": parsed["preview"],
            "worksheets": parsed["worksheets"]
        }

        db.commit()

        saved = True

        return result

    except UnicodeDecodeError:

        raise HTTPException(
            status_code=400,
            detail="CSV must use UTF-8 encoding."
        )

    except (
        ValueError,
        csv.Error,
        BadZipFile,
        InvalidFileException
    ) as error:

        raise HTTPException(
            status_code=400,
            detail=f"Invalid dataset: {error}"
        )

    except SQLAlchemyError:

        db.rollback()

        logger.exception("Dataset database operation failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to save dataset metadata."
        )

    except OSError:

        logger.exception("Dataset storage operation failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to store dataset."
        )

    except Exception:

        logger.exception("Dataset processing failed")

        raise HTTPException(
            status_code=400,
            detail="Unable to process the uploaded dataset."
        )

    finally:

        file.file.close()

        # Remove incomplete or rejected uploads

        if not saved:

            db.rollback()

            try:
                file_path.unlink(missing_ok=True)
            except OSError:
                logger.exception("Upload cleanup failed")


# 5. List datasets belonging to current user

@router.get("")
def list_datasets(
    owner_id: int = Depends(get_dataset_owner),
    db: Session = Depends(get_db)
):

    datasets = db.scalars(
        select(Dataset)
        .where(Dataset.user_id == owner_id)
        .order_by(Dataset.created_at.desc())
    ).all()

    return {
        "datasets": [
            dataset_metadata(dataset)
            for dataset in datasets
        ]
    }


# Retrieve selected dataset rows

@router.get("/{dataset_id}/preview")
def get_dataset_preview(
    dataset_id: int,
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=10000),
    owner_id: int = Depends(get_dataset_owner),
    db: Session = Depends(get_db)
):

    dataset = db.scalar(
        select(Dataset).where(
            Dataset.id == dataset_id,
            Dataset.user_id == owner_id
        )
    )

    if not dataset:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found."
        )

    file_path = STORAGE_DIR / dataset.stored_filename

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Dataset file not found."
        )

    try:

        result = read_dataset_page(
            file_path=file_path,
            offset=offset,
            limit=limit,
            delimiter=dataset.delimiter,
            worksheet=dataset.worksheet
        )

        return {
            **result,
            "total_rows": dataset.row_count,
            "total_columns": dataset.column_count
        }

    except Exception:

        logger.exception("Dataset preview failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve dataset rows."
        )
