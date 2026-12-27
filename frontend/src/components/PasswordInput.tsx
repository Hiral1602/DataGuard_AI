
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

type PasswordInputProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  onFocus?: () => void;
  onBlur?: () => void;
};

function PasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete = "current-password",
  onFocus,
  onBlur,
}: PasswordInputProps) {

  const [showPassword, setShowPassword] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block text-xs font-semibold"
      >
        {label}
      </label>

      <div className="relative w-full">

        <input
          id={id}
          name={id}
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          autoComplete={autoComplete}
          placeholder="Enter password"
          className="block w-full rounded-sm border border-[#cbd5e1] bg-white py-2 pl-3 pr-12 text-sm text-slate-900"
        />

        <button
          type="button"
          onClick={() => setShowPassword((previous) => !previous)}
          aria-label={
            showPassword ? "Hide password" : "Show password"
          }
          aria-pressed={showPassword}
          title={showPassword ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 z-10 flex w-10 cursor-pointer items-center justify-center text-slate-500 hover:text-slate-900"
        >
          {showPassword ? (
            <EyeOff size={18} />
          ) : (
            <Eye size={18} />
          )}
        </button>

      </div>
    </div>
  );
}

export default PasswordInput;
