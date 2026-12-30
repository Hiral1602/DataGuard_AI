
import re

from pydantic import BaseModel, Field, field_validator


class RegisterRequest(BaseModel):

    name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Name is required")

        return value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        value = value.strip().lower()

        if not re.fullmatch(
            r"[^@\s]+@[^@\s]+\.[^@\s]+", value
        ):
            raise ValueError("Invalid email address")

        return value

    @field_validator("password")
    @classmethod
    def validate_password(cls, value):

        if not re.search(r"[A-Z]", value):
            raise ValueError("Uppercase letter required")

        if not re.search(r"[a-z]", value):
            raise ValueError("Lowercase letter required")

        if not re.search(r"[0-9]", value):
            raise ValueError("Number required")

        if not re.search(r"[^A-Za-z0-9\s]", value):
            raise ValueError("Special character required")

        return value


class LoginRequest(BaseModel):

    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower()
