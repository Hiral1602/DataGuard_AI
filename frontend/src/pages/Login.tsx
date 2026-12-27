
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import PasswordInput from "../components/PasswordInput";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Password is required.");
      return;
    }

    // Temporary frontend navigation.
    // Backend authentication will be connected later.
    navigate("/dashboard");
  }

  return (
    <div>
      <h2 className="mb-4 text-xl font-bold">
        Welcome back
      </h2>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-3"
      >
        {/* Email */}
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
            autoComplete="username"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            className="w-full rounded-sm border border-[#cbd5e1] bg-white px-3 py-2 text-sm"
          />
        </div>

        {/* Password with show/hide eye icon */}
        <PasswordInput
          id="password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />

        {/* Error message */}
        {error && (
          <p
            role="alert"
            className="text-xs text-red-600"
          >
            {error}
          </p>
        )}

        {/* Sign in button */}
        <button
          type="submit"
          className="w-full rounded-sm bg-[#2d4d63] px-3 py-2 text-left text-sm font-semibold text-white"
        >
          Sign in
        </button>
      </form>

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
