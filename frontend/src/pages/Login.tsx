
import { useState } from "react";
import type { FormEvent } from "react";
import {
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";

import PasswordInput from "../components/PasswordInput";

import {
  loginUser,
  loginWithGoogle,
  getCurrentUser,
} from "../services/auth";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const successMessage = location.state?.message;

  const oauthError = new URLSearchParams(
    location.search
  ).get("error");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Password is required.");
      return;
    }

    setLoading(true);

    try {
      // Verify credentials through FastAPI

      await loginUser({
        email: email.trim(),
        password,
      });

      // Confirm authenticated session

      const session = await getCurrentUser();

      if (session.authenticated !== true) {
        throw new Error("Authentication failed.");
      }

      // Clear credentials after successful login

      setEmail("");
      setPassword("");

      // Redirect only after successful authentication

      navigate("/dashboard", { replace: true });

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in."
      );

    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h2 className="mb-4 text-xl font-bold">
        Welcome back
      </h2>

      {successMessage && (
        <p className="mb-3 text-xs text-green-700">
          {successMessage}
        </p>
      )}

      {oauthError && (
        <p
          role="alert"
          className="mb-3 text-xs text-red-600"
        >
          Google authentication failed. Please try again.
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        autoComplete="off"
        noValidate
        className="space-y-3"
      >
        <div>
          <label
            htmlFor="email"
            className="mb-1 block text-xs font-semibold"
          >
            Email
          </label>

          <input
            id="email"
            name="email"
            type="email"
            placeholder="name@company.com"
            autoComplete="off"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
            }}
            className="w-full rounded-sm border border-[#cbd5e1] bg-white px-3 py-2 text-sm"
          />
        </div>

        <PasswordInput
          id="password"
          label="Password"
          value={password}
          onChange={(value) => {
            setPassword(value);
            setError("");
          }}
          autoComplete="off"
        />

        {error && (
          <p
            role="alert"
            className="text-xs text-red-600"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-sm bg-[#2d4d63] px-3 py-2 text-left text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-300" />
        <span className="text-xs text-slate-500">
          OR
        </span>
        <div className="h-px flex-1 bg-slate-300" />
      </div>

      <button
        type="button"
        onClick={loginWithGoogle}
        disabled={loading}
        className="w-full rounded-sm border border-[#cbd5e1] bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
      >
        Continue with Google
      </button>

      <Link
        to="/register"
        className="mt-4 block text-xs font-semibold hover:underline"
      >
        Create account
      </Link>
    </div>
  );
}

export default Login;
