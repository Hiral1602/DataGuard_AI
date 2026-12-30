
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";

import { logoutUser } from "../services/auth";

function LogoutButton() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      // Invalidate the backend session
      // and remove the authentication cookie
      await logoutUser();

      // Redirect to the login page
      navigate("/login", { replace: true });

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to log out. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
      >
        <LogOut size={16} />

        {loading ? "Logging out..." : "Logout"}
      </button>

      {error && (
        <p role="alert" className="px-3 py-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export default LogoutButton;
