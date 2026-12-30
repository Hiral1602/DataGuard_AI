
from argon2 import PasswordHasher
from argon2.exceptions import (
    VerifyMismatchError,
    VerificationError,
    InvalidHashError
)
from argon2.low_level import Type


# Initialize Argon2id password hasher
password_hasher = PasswordHasher(
    type=Type.ID
)


# Hash password during registration
def hash_password(password: str) -> str:
    return password_hasher.hash(password)


# Verify password during login
def verify_password(
    password: str,
    stored_hash: str
) -> bool:

    try:
        return password_hasher.verify(
            stored_hash,
            password
        )

    except (
        VerifyMismatchError,
        VerificationError,
        InvalidHashError
    ):
        return False
