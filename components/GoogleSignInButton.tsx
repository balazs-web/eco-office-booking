"use client";

import { useState } from "react";
import { signInWithGoogle } from "@/lib/auth";

export function GoogleSignInButton() {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    try {
      setLoading(true);
      await signInWithGoogle();
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-70"
    >
      <span className="h-5 w-5">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 48 48"
          className="h-5 w-5"
        >
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.2C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.5 24.5c0-1.57-.14-3.08-.39-4.5H24v9h12.7c-.55 2.9-2.2 5.36-4.7 7.05l7.6 5.9C44.65 37.95 46.5 31.7 46.5 24.5z"
          />
          <path
            fill="#FBBC05"
            d="M10.54 28.98A14.5 14.5 0 0 1 9.5 24c0-1.73.3-3.4.84-4.98l-7.78-6.1A23.9 23.9 0 0 0 0 24c0 3.86.9 7.5 2.56 10.78l7.98-6.2z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.9-5.82l-7.6-5.9C30.4 37.45 27.43 38.5 24 38.5c-6.26 0-11.57-4.22-13.46-10.03l-7.98 6.2C6.51 42.62 14.62 48 24 48z"
          />
          <path fill="none" d="M0 0h48v48H0z" />
        </svg>
      </span>
      <span>{loading ? "Signing in..." : "Continue with Google"}</span>
    </button>
  );
}
