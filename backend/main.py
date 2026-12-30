
"""
Project: DataGuard AI
Module: Authentication
Purpose: Google OAuth, OpenID Connect,
         email/password authentication and session management.
"""

import os
import secrets
import time

from pathlib import Path
from threading import Lock

from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse, JSONResponse

from starlette.middleware.sessions import SessionMiddleware
from starlette.concurrency import run_in_threadpool

from authlib.integrations.starlette_client import OAuth, OAuthError
from dotenv import load_dotenv

from .auth import router as auth_router
from .datasets import router as dataset_router
from .google_auth import get_or_create_google_user


# 1. Load environment variables

load_dotenv(Path(__file__).resolve().parent / ".env")

GOOGLE_CLIENT_ID = os.environ["GOOGLE_CLIENT_ID"]
GOOGLE_CLIENT_SECRET = os.environ["GOOGLE_CLIENT_SECRET"]
SESSION_SECRET = os.environ["SESSION_SECRET"]

FRONTEND_URL = os.environ["FRONTEND_URL"]
GOOGLE_REDIRECT_URI = os.environ["GOOGLE_REDIRECT_URI"]

SESSION_DURATION = 3600
COOKIE_NAME = "dataguard_session"
COOKIE_SECURE = FRONTEND_URL.startswith("https://")


# 2. Initialize FastAPI

app = FastAPI(
    title="DataGuard AI API",
    description="Backend API for DataGuard AI",
    version="1.0.0"
)


# 3. Configure CORS

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"]
)


# 4. Configure OAuth session middleware

app.add_middleware(
    SessionMiddleware,
    secret_key=SESSION_SECRET,
    session_cookie="oauth_flow",
    max_age=600,
    same_site="lax",
    https_only=COOKIE_SECURE
)


# 5. Configure Google OAuth

oauth = OAuth()

oauth.register(
    name="google",
    client_id=GOOGLE_CLIENT_ID,
    client_secret=GOOGLE_CLIENT_SECRET,
    server_metadata_url=(
        "https://accounts.google.com/"
        ".well-known/openid-configuration"
    ),
    client_kwargs={
        "scope": "openid email profile",
        "code_challenge_method": "S256"
    }
)


# 6. Server-side session storage

sessions = {}
session_lock = Lock()


def validate_origin(request: Request):

    if request.headers.get("origin") != FRONTEND_URL:

        raise HTTPException(
            status_code=403,
            detail="Invalid request origin"
        )


def create_session(
    request: Request,
    response,
    user: dict
):

    now = time.time()

    with session_lock:

        # Remove expired sessions

        for key in list(sessions):

            if sessions[key]["expires_at"] <= now:
                sessions.pop(key, None)

        # Invalidate previous session

        old_session_id = request.cookies.get(COOKIE_NAME)

        if old_session_id:
            sessions.pop(old_session_id, None)

        # Generate a secure random token

        session_id = secrets.token_urlsafe(32)

        sessions[session_id] = {
            "user": user,
            "expires_at": now + SESSION_DURATION
        }

    response.set_cookie(
        key=COOKIE_NAME,
        value=session_id,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=SESSION_DURATION,
        path="/"
    )

    return response


def get_current_user(request: Request):

    session_id = request.cookies.get(COOKIE_NAME)

    if not session_id:

        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    with session_lock:

        session = sessions.get(session_id)

        if not session:

            raise HTTPException(
                status_code=401,
                detail="Invalid session"
            )

        if session["expires_at"] <= time.time():

            sessions.pop(session_id, None)

            raise HTTPException(
                status_code=401,
                detail="Session expired"
            )

        return session["user"]


# Shared authentication functions

app.state.create_session = create_session
app.state.validate_origin = validate_origin
app.state.get_current_user = get_current_user


# 7. Backend health check

@app.get("/")
async def home():

    return {
        "message": "DataGuard AI backend is running"
    }


# 8. Google OAuth login

@app.get("/auth/login")
async def login(request: Request):

    return await oauth.google.authorize_redirect(
        request,
        GOOGLE_REDIRECT_URI,
        prompt="select_account"
    )


# 9. Google OAuth callback

@app.get("/auth/callback")
async def auth_callback(request: Request):

    try:

        token = await oauth.google.authorize_access_token(
            request
        )

        user_info = token.get("userinfo")

        if (
            not user_info
            or not user_info.get("sub")
            or not user_info.get("email")
            or user_info.get("email_verified") is not True
        ):

            request.session.clear()

            return RedirectResponse(
                url=f"{FRONTEND_URL}/login?error=authentication_failed"
            )

        # Resolve Google identity to a database user

        user = await run_in_threadpool(
            get_or_create_google_user,
            dict(user_info)
        )

        request.session.clear()

        response = RedirectResponse(
            url=f"{FRONTEND_URL}/dashboard"
        )

        return create_session(
            request,
            response,
            user
        )

    except (OAuthError, HTTPException):

        request.session.clear()

        return RedirectResponse(
            url=f"{FRONTEND_URL}/login?error=authentication_failed"
        )


# 10. Get authenticated user

@app.get("/auth/me")
async def auth_me(request: Request):

    user = get_current_user(request)

    return {
        "authenticated": True,
        "user": user
    }


# 11. Logout

@app.post("/auth/logout")
async def logout(request: Request):

    validate_origin(request)

    session_id = request.cookies.get(COOKIE_NAME)

    if session_id:

        with session_lock:
            sessions.pop(session_id, None)

    request.session.clear()

    response = JSONResponse(
        content={
            "message": "Logged out successfully"
        }
    )

    response.delete_cookie(
        key=COOKIE_NAME,
        path="/",
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax"
    )

    return response


# 12. Include email/password authentication routes

app.include_router(auth_router)
app.include_router(dataset_router)
