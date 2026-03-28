// src/app/(protected)/projects/StudentRow.tsx

"use client";

import { useState } from "react";
import { Student, ProjectView, GRADE_COLOR } from "./types";
import { Badge } from "./Badge";

const tdStyle: React.CSSProperties = {
  padding:     "2px 3px",
  borderRight: "1px solid #0f0f0f",
};

export function StudentRow({
  student,
  slugs,
  groupStartSlugs,
  viewMode,
}: {
  student:         Student;
  slugs:           string[];
  groupStartSlugs: Set<string>;
  viewMode:        ProjectView;
}) {
  const [hovered, setHovered] = useState(false);

  const projectMap = new Map(student.projects.map((p) => [p.slug, p]));
  const gradeColor = student.grade ? GRADE_COLOR[student.grade] : "#3f3f46";

  const rowBg = hovered
    ? "#1a1a1e"
    : student.rank % 2 === 0 ? "#090909" : "#0c0c0e";

  return (
    <tr
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background:   rowBg,
        borderBottom: "1px solid #0f0f0f",
        transition:   "background 0.1s ease",
      }}
    >
      <td style={{ ...tdStyle, color: "#52525b", textAlign: "center", fontWeight: 600 }}>
        #{student.rank}
      </td>
      <td style={{ ...tdStyle, textAlign: "left", paddingLeft: 12 }}>
        <a
          href={`https://profile.intra.42.fr/users/${student.login}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "#a1a1aa", textDecoration: "none", fontWeight: 600 }}
        >
          {student.login}
        </a>
      </td>
      <td style={{ ...tdStyle, color: "#71717a", textAlign: "center" }}>
        {student.level.toFixed(2)}
      </td>

      {slugs.map((slug) => (
        <td
          key={slug}
          style={{
            ...tdStyle,
            borderLeft: groupStartSlugs.has(slug) ? "1px solid #1f1f23" : undefined,
            padding:    "2px 2px",
            textAlign:  "center",
          }}
        >
          <Badge project={projectMap.get(slug)} />
        </td>
      ))}

      {viewMode === "piscine" && (
        <td style={{
          ...tdStyle,
          color:      "#e4e4e7",
          fontWeight: 700,
          textAlign:  "center",
          borderLeft: "2px solid #1f1f23",
        }}>
          {student.total ?? 0}
        </td>
      )}

      {viewMode === "piscine" && (
        <td style={{ ...tdStyle, textAlign: "center" }}>
          <span style={{
            fontSize:     8,
            padding:      "0px 4px",
            border:       `1px solid ${gradeColor}40`,
            color:        gradeColor,
            background:   `${gradeColor}10`,
            borderRadius: 2,
          }}>
            {student.grade || "—"}
          </span>
        </td>
      )}
    </tr>
  );
}