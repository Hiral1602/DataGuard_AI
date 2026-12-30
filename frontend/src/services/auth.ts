
const API_URL = "http://localhost:8000";

// User registration data
type RegisterData = {
  name: string;
  email: string;
  password: string;
};

// User login data
type LoginData = {
  email: string;
  password: string;
};

// Common API request function
async function authRequest(
  endpoint: string,
  method: "GET" | "POST",
  data?: RegisterData | LoginData
) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method,

    headers: {
      "Content-Type": "application/json",
    },

    credentials: "include",

    ...(data ? { body: JSON.stringify(data) } : {}),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      typeof result.detail === "string"
        ? result.detail
        : "Authentication request failed."
    );
  }

  return result;
}

// Register a new user
export function registerUser(data: RegisterData) {
  return authRequest("/auth/register", "POST", data);
}

// Login using email and password
export function loginUser(data: LoginData) {
  return authRequest("/auth/login", "POST", data);
}

// Login using Google OAuth
export function loginWithGoogle() {
  window.location.href = `${API_URL}/auth/login`;
}

// Get currently authenticated user
export function getCurrentUser() {
  return authRequest("/auth/me", "GET");
}

// Logout current user
export function logoutUser() {
  return authRequest("/auth/logout", "POST");
}
