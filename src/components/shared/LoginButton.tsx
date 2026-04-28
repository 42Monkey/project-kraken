// components/shared/LoginButton.tsx
"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export default function LoginButton() {
  const [isLoading, setIsLoading] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const handleLogin = async () => {
    setIsLoading(true);
    await signIn("42-school", { callbackUrl: "/dashboard" });
    setIsLoading(false);
  };

  return (
    <button
      onClick={handleLogin}
      disabled={isLoading}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative w-full group"
    >
      {/* Elegant border animation */}
      <div className="absolute inset-0 rounded-md bg-gradient-to-r from-emerald-500/0 via-emerald-500/20 to-emerald-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      <div className={`
        relative flex items-center justify-center gap-2 px-4 py-2.5 rounded-md
        transition-all duration-300 ease-out
        ${isLoading 
          ? "bg-emerald-500/5 border-emerald-500/30" 
          : "bg-transparent border-emerald-500/30 hover:border-emerald-400/60"
        }
        border
      `}>
        {isLoading ? (
          <>
            <svg
              className="animate-spin h-3.5 w-3.5 text-emerald-400"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span className="text-emerald-400/80 font-mono text-xs tracking-wider">
              AUTHENTICATING
            </span>
          </>
        ) : (
          <span className="text-emerald-400/80 font-mono text-xs tracking-wider group-hover:text-emerald-400 transition-colors duration-300">
            AUTHENTICATE
          </span>
        )}
      </div>
    </button>
  );
}