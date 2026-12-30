
"""
Project: DataGuard AI
Module: Google user management
Purpose: Associate verified Google identities
         with PostgreSQL user accounts.
"""

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException

from .database import SessionLocal
from .models import User


def get_or_create_google_user(user_info: dict):

    google_id = user_info["sub"]
    email = user_info["email"].strip().lower()

    name = (
        user_info.get("name") or email.split("@")[0]
    )[:100]

    with SessionLocal() as db:

        # Find an existing Google user

        user = db.scalar(
            select(User).where(
                User.google_id == google_id
            )
        )

        if user is None:

            # Prevent unsafe automatic account linking

            existing_user = db.scalar(
                select(User).where(
                    User.email == email
                )
            )

            if existing_user is not None:

                raise HTTPException(
                    status_code=409,
                    detail=(
                        "An account with this email already "
                        "exists. Please use your original "
                        "sign-in method."
                    )
                )

            # Create a new Google user

            user = User(
                name=name,
                email=email,
                google_id=google_id,
                password_hash=None,
                is_active=True
            )

            try:

                db.add(user)
                db.commit()
                db.refresh(user)

            except IntegrityError:

                db.rollback()

                raise HTTPException(
                    status_code=409,
                    detail="Unable to create Google account."
                )

        # Reject inactive accounts

        if not user.is_active:

            raise HTTPException(
                status_code=403,
                detail="This account is inactive."
            )

        # Return the internal PostgreSQL user ID

        return {
            "id": str(user.id),
            "name": user.name,
            "email": user.email,
            "picture": user_info.get("picture", ""),
            "provider": "google"
        }
