"use client";
import { signIn } from "next-auth/react";

export default function LoginButton() {
  return (
    <button
      onClick={() => signIn("42-school", { callbackUrl: "/dashboard" })}
      className="border border-emerald-600 text-emerald-400 hover:border-emerald-400 hover:text-emerald-300 text-xs tracking-widest px-6 py-2 transition-colors font-mono"
    >
      [ LOGIN WITH 42 ]
    </button>
  );
}