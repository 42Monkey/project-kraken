"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "DASHBOARD" },
  { href: "/projects",  label: "PROJECTS"  },
  { href: "/stats",     label: "STATS"     },
  { href: "/audit",     label: "AUDIT"     },
  { href: "/profile",   label: "PROFILE"   },
];

export default function NavBar() {
  const pathname = usePathname();

  return (
    <nav style={{
      borderBottom: "1px solid #1f1f23",
      padding: "0 32px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      height: 44,
      background: "#090909",
    }}>
      {/* Logo */}
      <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.15em", color: "#4ade80" }}>
        42 KRAKEN
      </span>

      {/* Nav links */}
      <div style={{ display: "flex", gap: 4 }}>
        {LINKS.map(({ href, label }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              style={{
                fontSize: 10,
                letterSpacing: "0.12em",
                padding: "6px 12px",
                color: active ? "#e4e4e7" : "#52525b",
                textDecoration: "none",
                borderBottom: active ? "1px solid #4ade80" : "1px solid transparent",
                transition: "color 0.15s",
              }}
              onMouseEnter={(e) => {
                if (!active) (e.currentTarget as HTMLElement).style.color = "#a1a1aa";
              }}
              onMouseLeave={(e) => {
                if (!active) (e.currentTarget as HTMLElement).style.color = "#52525b";
              }}
            >
              {label}
            </Link>
          );
        })}
      </div>

      {/* Actions */}
      <div style={{ display: "flex", alignItems: "center" }}>
        <button
          onClick={async () => {
            const { csrfToken } = await fetch("/api/auth/csrf").then((r) => r.json());
            await fetch("/api/auth/signout", {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: new URLSearchParams({ csrfToken }),
            });
            window.location.href = "/";
          }}
          style={{
            fontSize: 10, letterSpacing: "0.1em",
            color: "#3f3f46", background: "none",
            border: "none", cursor: "pointer", padding: 0,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "#71717a")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#3f3f46")}
        >
          DISCONNECT
        </button>
      </div>
    </nav>
  );
}