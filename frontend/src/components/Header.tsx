
import { useEffect, useRef, useState } from "react";
import { ChevronDown, UserCircle } from "lucide-react";

import LogoutButton from "./LogoutButton";
import { getCurrentUser } from "../services/auth";

type HeaderProps = {
  userName?: string;
};

type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  picture?: string;
  provider?: string;
};

function Header({ userName }: HeaderProps) {
  const [user, setUser] =
    useState<AuthenticatedUser | null>(null);

  const [isOpen, setIsOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch the authenticated user from FastAPI
  useEffect(() => {
    let active = true;

    async function fetchUser() {
      try {
        const response = await getCurrentUser();

        if (active && response.authenticated) {
          setUser(response.user);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      }
    }

    fetchUser();

    return () => {
      active = false;
    };
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, []);

  const displayName =
    user?.name || user?.email || "Account";

  return (
    <header className="flex h-10 shrink-0 items-center justify-between bg-[#2d4d63] px-5 text-white">

      <h1 className="text-base font-bold tracking-wide">
        DataGuard AI
      </h1>

      {(user || userName) && (
        <div
          ref={dropdownRef}
          className="relative"
        >
          <button
            type="button"
            onClick={() => setIsOpen((previous) => !previous)}
            aria-expanded={isOpen}
            aria-controls="account-dropdown"
            className="flex cursor-pointer items-center gap-2 text-xs"
          >
            {displayName} | Account

            <ChevronDown
              size={14}
              className={`transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isOpen && (
            <div
              id="account-dropdown"
              className="absolute right-0 top-full z-50 mt-3 w-64 rounded-sm border border-[#cbd5e1] bg-white text-slate-800 shadow-md"
            >
              <div className="flex items-center gap-3 p-3">
                <UserCircle
                  size={32}
                  className="shrink-0 text-[#2d4d63]"
                />

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {displayName}
                  </p>

                  <p className="break-all text-xs text-slate-500">
                    {user?.email}
                  </p>
                </div>
              </div>

              <div className="border-t border-[#cbd5e1] p-1">
                <LogoutButton />
              </div>
            </div>
          )}
        </div>
      )}

    </header>
  );
}

export default Header;
