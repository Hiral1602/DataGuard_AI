
"""
Project: DataGuard AI
Module: Dataset Parser

Purpose:
Parse CSV and XLSX datasets, count rows and columns,
and generate a memory-efficient dataset preview.
"""

import csv

from pathlib import Path
from openpyxl import load_workbook


PREVIEW_ROWS = 10


# 1. Validate column headers

def validate_headers(headers):

    if not headers:
        raise ValueError("Dataset has no column headers.")

    headers = [
        str(value).strip() if value is not None else ""
        for value in headers
    ]

    if any(not header for header in headers):
        raise ValueError("Dataset contains empty column headers.")

    if len(headers) != len(set(headers)):
        raise ValueError("Dataset contains duplicate column headers.")

    return headers


# 2. Detect CSV delimiter

def detect_delimiter(file_path: Path):

    with open(
        file_path,
        mode="r",
        encoding="utf-8-sig",
        newline=""
    ) as file:

        sample = file.read(65536)

        if not sample.strip():
            raise ValueError("CSV file is empty.")

        try:

            dialect = csv.Sniffer().sniff(
                sample,
                delimiters=",|;\t"
            )

            return dialect.delimiter

        except csv.Error:

            return ","


# 3. Parse CSV dataset

def parse_csv(file_path: Path, delimiter="auto"):

    if delimiter == "auto":
        delimiter = detect_delimiter(file_path)

    elif delimiter == "tab":
        delimiter = "\t"

    if delimiter not in [",", "|", ";", "\t"]:
        raise ValueError("Unsupported CSV delimiter.")

    preview = []
    row_count = 0

    with open(
        file_path,
        mode="r",
        encoding="utf-8-sig",
        newline=""
    ) as file:

        reader = csv.reader(
            file,
            delimiter=delimiter,
            strict=True
        )

        headers = validate_headers(
            next(reader, None)
        )

        column_count = len(headers)

        for row in reader:

            # Ignore completely blank rows

            if not any(value.strip() for value in row):
                continue

            # Reject inconsistent column counts

            if len(row) != column_count:

                raise ValueError(
                    f"Invalid column count near "
                    f"CSV line {reader.line_num}."
                )

            row_count += 1

            # Store only the first 10 rows in memory

            if len(preview) < PREVIEW_ROWS:
                preview.append(row)

    if row_count == 0:
        raise ValueError("Dataset contains no data rows.")

    return {
        "columns": headers,
        "row_count": row_count,
        "column_count": column_count,
        "preview": preview,
        "delimiter": delimiter,
        "worksheet": None,
        "worksheets": []
    }


# 4. Parse Excel dataset

def parse_excel(file_path: Path, worksheet=None):

    workbook = load_workbook(
        filename=file_path,
        read_only=True,
        data_only=True,
        keep_links=False
    )

    try:

        worksheets = workbook.sheetnames

        if not worksheets:
            raise ValueError("Excel file has no worksheets.")

        selected_sheet = worksheet or worksheets[0]

        if selected_sheet not in worksheets:
            raise ValueError("Selected worksheet does not exist.")

        sheet = workbook[selected_sheet]

        # Read actual rows rather than relying on
        # worksheet dimension metadata

        sheet.reset_dimensions()

        rows = sheet.iter_rows(values_only=True)

        headers = validate_headers(
            next(rows, None)
        )

        column_count = len(headers)

        preview = []
        row_count = 0

        for row in rows:

            if all(
                value is None or
                str(value).strip() == ""
                for value in row
            ):
                continue

            row = list(row)

            # Reject unexpected extra populated columns

            if any(
                value is not None
                for value in row[column_count:]
            ):
                raise ValueError(
                    "Excel row contains unexpected columns."
                )

            row = row[:column_count]

            # Pad missing cells

            row += [None] * (column_count - len(row))

            row_count += 1

            if len(preview) < PREVIEW_ROWS:

                preview.append([
                    str(value) if value is not None else ""
                    for value in row
                ])

        if row_count == 0:
            raise ValueError("Worksheet contains no data rows.")

        return {
            "columns": headers,
            "row_count": row_count,
            "column_count": column_count,
            "preview": preview,
            "delimiter": None,
            "worksheet": selected_sheet,
            "worksheets": worksheets
        }

    finally:

        workbook.close()


# 5. Common dataset parsing function

def parse_dataset(
    file_path: Path,
    delimiter="auto",
    worksheet=None
):

    extension = file_path.suffix.lower()

    if extension == ".csv":

        return parse_csv(
            file_path,
            delimiter
        )

    if extension == ".xlsx":

        return parse_excel(
            file_path,
            worksheet
        )

    raise ValueError("Unsupported dataset format.")



def read_dataset_page(
    file_path: Path,
    offset: int = 0,
    limit: int = 100,
    delimiter=None,
    worksheet=None
):

    preview = []
    row_index = 0

    if file_path.suffix.lower() == ".csv":

        with open(
            file_path,
            mode="r",
            encoding="utf-8-sig",
            newline=""
        ) as file:

            reader = csv.reader(
                file,
                delimiter=delimiter or ",",
                strict=True
            )

            headers = validate_headers(
                next(reader, None)
            )

            for row in reader:

                if not any(value.strip() for value in row):
                    continue

                if row_index >= offset:
                    preview.append(row)

                row_index += 1

                if len(preview) >= limit:
                    break

    elif file_path.suffix.lower() == ".xlsx":

        workbook = load_workbook(
            file_path,
            read_only=True,
            data_only=True,
            keep_links=False
        )

        try:

            sheet = workbook[
                worksheet or workbook.sheetnames[0]
            ]

            sheet.reset_dimensions()

            rows = sheet.iter_rows(values_only=True)

            headers = validate_headers(
                next(rows, None)
            )

            for row in rows:

                if all(
                    value is None or str(value).strip() == ""
                    for value in row
                ):
                    continue

                if row_index >= offset:

                    values = list(row[:len(headers)])

                    values += [None] * (
                        len(headers) - len(values)
                    )

                    preview.append([
                        str(value) if value is not None else ""
                        for value in values
                    ])

                row_index += 1

                if len(preview) >= limit:
                    break

        finally:
            workbook.close()

    else:
        raise ValueError("Unsupported dataset format.")

    return {
        "columns": headers,
        "preview": preview,
        "offset": offset,
        "limit": limit
    }
