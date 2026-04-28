import React, { useState } from "react";

interface DashboardSectionProps {
  title: string;
  count: number;
  color?: string;
  isOpenDefault?: boolean;
  children: React.ReactNode;
}

export function DashboardSection({ 
  title, 
  count, 
  color = "#a1a1aa", 
  isOpenDefault = true, 
  children 
}: DashboardSectionProps) {
  const [isOpen, setIsOpen] = useState(isOpenDefault);

  if (count === 0) return null;

  const countColor = title === "ONLINE" ? "#4ade80" : "#3f3f46";

  return (
    <div style={{ marginBottom: "12px" }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: "100%", 
          display: "flex", 
          alignItems: "center", 
          gap: "10px",
          padding: "8px 0", 
          background: "none", 
          border: "none",
          borderBottom: "1px solid #18181b", 
          cursor: "pointer",
          textAlign: "left", 
          outline: "none"
        }}
      >
        <span style={{ 
          fontSize: "8px", 
          color: "#3f3f46",
          transform: isOpen ? "rotate(0deg)" : "rotate(-90deg)",
          // Synced arrow transition
          transition: "transform 0.2s ease-out" 
        }}>
          ▼
        </span>
        <h2 style={{ 
          fontSize: "10px", 
          fontWeight: 700, 
          letterSpacing: "0.15em", 
          textTransform: "uppercase", 
          margin: 0, 
          color, 
          flex: 1 
        }}>
          {title}
        </h2>
        <span style={{ fontSize: "10px", color: countColor, fontWeight: 500 }}>
          {count}
        </span>
      </button>

      <div style={{
        display: "grid",
        gridTemplateRows: isOpen ? "1fr" : "0fr",
        transition: "grid-template-rows 0.2s cubic-bezier(0.16, 1, 0.3, 1)", 
        overflow: "hidden"
      }}>
        <div style={{ minHeight: 0, paddingTop: "16px" }}>
          <div 
            style={{ 
              display: "grid", 
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: 12,
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}