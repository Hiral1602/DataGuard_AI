
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";

import PasswordInput from "../components/PasswordInput";

import {
  getPasswordRequirements,
  generatePassword,
} from "../utils/password";

function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [error, setError] = useState("");

  const [passwordErrors, setPasswordErrors] =
    useState<string[]>([]);

  const [suggestedPassword, setSuggestedPassword] =
    useState("");

  const [showSuggestion, setShowSuggestion] =
    useState(false);

  const inputStyle =
    "w-full rounded-sm border border-[#cbd5e1] bg-white px-3 py-2 text-sm";

  const labelStyle =
    "mb-1 block text-xs font-semibold";

  // Automatically suggest a strong password
  function handlePasswordFocus() {
    if (!password) {
      setSuggestedPassword(generatePassword());
      setShowSuggestion(true);
    }
  }

  // Allow the user to enter their own password
  function handlePasswordChange(value: string) {
    setPassword(value);
    setShowSuggestion(false);
    setPasswordErrors([]);
    setError("");
  }

  // Accept the suggested password
  function handleUseSuggestion() {
    setPassword(suggestedPassword);
    setConfirmPassword(suggestedPassword);
    setShowSuggestion(false);
    setPasswordErrors([]);
    setError("");
  }

  // Validate only when Create account is clicked
  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setPasswordErrors([]);
    setShowSuggestion(false);

    if (!name.trim()) {
      setError("Name is required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }

    // Identify only missing password requirements
    const missingRequirements =
      getPasswordRequirements(password)
        .filter((requirement) => !requirement.valid)
        .map((requirement) => requirement.label);

    if (missingRequirements.length > 0) {
      setPasswordErrors(missingRequirements);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    // Temporary frontend navigation
    // Backend authentication will be connected later
    navigate("/login");
  }

  return (
    <div>
      <h2 className="mb-4 text-xl font-bold">
        Create account
      </h2>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-3"
      >
        {/* Name */}
        <div>
          <label
            htmlFor="name"
            className={labelStyle}
          >
            Name
          </label>

          <input
            id="name"
            name="name"
            autoComplete="name"
            value={name}
            onChange={(event) =>
              setName(event.target.value)
            }
            className={inputStyle}
          />
        </div>

        {/* Email */}
        <div>
          <label
            htmlFor="email"
            className={labelStyle}
          >
            Email
          </label>

          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            className={inputStyle}
          />
        </div>

        {/* Password and automatic suggestion */}
        <div
          className="relative"
          onBlur={(event) => {
            if (
              !event.currentTarget.contains(
                event.relatedTarget
              )
            ) {
              setShowSuggestion(false);
            }
          }}
        >
          <PasswordInput
            id="password"
            label="Password"
            value={password}
            onChange={handlePasswordChange}
            onFocus={handlePasswordFocus}
            autoComplete="new-password"
          />

          {showSuggestion && !password && (
            <div className="absolute left-0 right-0 top-full z-20 mt-1 rounded-sm border border-[#cbd5e1] bg-white shadow-md">
              <button
                type="button"
                onClick={handleUseSuggestion}
                className="flex w-full items-center gap-3 p-3 text-left hover:bg-slate-100"
              >
                <KeyRound
                  size={18}
                  className="shrink-0 text-[#2d4d63]"
                />

                <div className="min-w-0">
                  <p className="text-xs font-semibold">
                    Use suggested strong password
                  </p>

                  <p className="mt-1 break-all font-mono text-xs text-slate-600">
                    {suggestedPassword}
                  </p>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Show errors only after submission */}
        {passwordErrors.length > 0 && (
          <div
            role="alert"
            className="space-y-1 text-xs text-red-600"
          >
            <p className="font-semibold">
              Password must contain:
            </p>

            {passwordErrors.map((requirement) => (
              <p key={requirement}>
                • {requirement}
              </p>
            ))}
          </div>
        )}

        {/* Confirm password */}
        <PasswordInput
          id="confirmPassword"
          label="Confirm password"
          value={confirmPassword}
          onChange={(value) => {
            setConfirmPassword(value);
            setError("");
          }}
          autoComplete="new-password"
        />

        {/* Form error */}
        {error && (
          <p
            role="alert"
            className="text-xs text-red-600"
          >
            {error}
          </p>
        )}

        {/* Create account */}
        <button
          type="submit"
          className="w-full rounded-sm bg-[#2d4d63] px-3 py-2 text-left text-sm font-semibold text-white"
        >
          Create account
        </button>
      </form>

      {/* Sign in navigation */}
      <Link
        to="/login"
        className="mt-4 block text-xs font-semibold hover:underline"
      >
        Sign in
      </Link>
    </div>
  );
}

export default Register;
