"use client";
import { signOut } from "next-auth/react";

export default function LogoutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/" })}
      className="border border-zinc-600 text-zinc-400 hover:border-white hover:text-white text-xs tracking-widest px-6 py-2 transition-colors font-mono"
    >
      [ DISCONNECT ]
    </button>
  );
}