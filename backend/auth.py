
"""
Project: DataGuard AI
Module: Email and password authentication.
"""

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request
)
from fastapi.responses import JSONResponse

from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from .database import get_db
from .models import User
from .schemas import RegisterRequest, LoginRequest
from .security import hash_password, verify_password


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# Reduce timing differences for unknown accounts

DUMMY_HASH = hash_password("DummyPassword@123456")


# 1. Register a new user

@router.post("/register", status_code=201)
def register(
    data: RegisterRequest,
    request: Request,
    db: Session = Depends(get_db)
):

    request.app.state.validate_origin(request)

    existing_user = db.scalar(
        select(User).where(User.email == data.email)
    )

    if existing_user:

        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists"
        )

    new_user = User(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        is_active=True
    )

    try:

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists"
        )

    return {
        "message": "Account created successfully",
        "user": {
            "id": new_user.id,
            "name": new_user.name,
            "email": new_user.email
        }
    }


# 2. Verify credentials and create session

@router.post("/login")
def login(
    data: LoginRequest,
    request: Request,
    db: Session = Depends(get_db)
):

    request.app.state.validate_origin(request)

    user = db.scalar(
        select(User).where(User.email == data.email)
    )

    stored_hash = (
        user.password_hash
        if user and user.password_hash
        else DUMMY_HASH
    )

    password_valid = verify_password(
        data.password,
        stored_hash
    )

    # Reject invalid credentials

    if (
        not user
        or not user.password_hash
        or not user.is_active
        or not password_valid
    ):

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Prepare authenticated user information

    authenticated_user = {
        "id": str(user.id),
        "name": user.name,
        "email": user.email,
        "picture": "",
        "provider": "local"
    }

    response = JSONResponse(
        content={
            "message": "Login successful",
            "authenticated": True,
            "user": authenticated_user
        }
    )

    # Generate session only after successful verification

    return request.app.state.create_session(
        request,
        response,
        authenticated_user
    )
