// // src/app/(protected)/audit/AuditRow.tsx

// import { ScaleTeamWithUsers } from "./types";
// import { FlagBadge } from "./FlagBadge";
// import { useState } from "react";

// const rowStyle: React.CSSProperties = {
//   display: "grid",
//   gridTemplateColumns: "120px 120px 100px 80px 60px 1fr 30px",
//   gap: 16,
//   padding: "12px 24px",
//   borderBottom: "1px solid #0f0f0f",
//   alignItems: "center",
//   fontSize: 10,
//   cursor: "pointer",
//   transition: "background 0.2s ease",
// };

// const expandedStyle: React.CSSProperties = {
//   gridColumn: "1 / -1",
//   padding: "16px 24px",
//   background: "#0a0a0c",
//   borderBottom: "1px solid #1f1f23",
//   fontSize: 10,
//   display: "flex",
//   flexDirection: "column",
//   gap: 12,
// };

// export function AuditRow({ team }: { team: ScaleTeamWithUsers }) {
//   const [expanded, setExpanded] = useState(false);

//   // Format date
//   const formatDate = (date: Date) => {
//     return new Date(date).toLocaleString('en-GB', {
//       day: '2-digit',
//       month: 'short',
//       hour: '2-digit',
//       minute: '2-digit'
//     });
//   };

//   return (
//     <>
//       <div 
//         style={rowStyle}
//         onClick={() => setExpanded(!expanded)}
//         onMouseEnter={(e) => e.currentTarget.style.background = "#0f0f0f"}
//         onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
//       >
//         {/* Evaluator */}
//         <a
//           href={`https://profile.intra.42.fr/users/${team.evaluator.login}`}
//           target="_blank"
//           rel="noopener noreferrer"
//           onClick={(e) => e.stopPropagation()}
//           style={{ color: "#e4e4e7", textDecoration: "none", fontWeight: 600 }}
//         >
//           {team.evaluator.login}
//         </a>

//         {/* Evaluatee */}
//         <a
//           href={`https://profile.intra.42.fr/users/${team.evaluatee.login}`}
//           target="_blank"
//           rel="noopener noreferrer"
//           onClick={(e) => e.stopPropagation()}
//           style={{ color: "#e4e4e7", textDecoration: "none", fontWeight: 600 }}
//         >
//           {team.evaluatee.login}
//         </a>

//         {/* Project */}
//         <span style={{ color: "#71717a" }}>
//           {team.project_slug.split('-').pop() || team.project_slug}
//         </span>

//         {/* Flag */}
//         <FlagBadge flag={team.flag} />

//         {/* Mark */}
//         <span style={{ 
//           color: team.final_mark && team.final_mark >= 100 ? "#4ade80" : "#f87171",
//           fontWeight: 600
//         }}>
//           {team.final_mark ?? "—"}
//         </span>

//         {/* Comment Preview */}
//         <span style={{ 
//           color: "#52525b", 
//           overflow: "hidden", 
//           textOverflow: "ellipsis", 
//           whiteSpace: "nowrap",
//           fontStyle: team.comment ? "normal" : "italic"
//         }}>
//           {team.comment || "—"}
//         </span>

//         {/* Expand indicator */}
//         <span style={{ color: "#3f3f46", fontSize: 8 }}>
//           {expanded ? "▼" : "▶"}
//         </span>
//       </div>

//       {/* Expanded details */}
//       {expanded && (
//         <div style={expandedStyle}>
//           <div style={{ display: "flex", gap: 24 }}>
//             <div style={{ flex: 1 }}>
//               <div style={{ color: "#52525b", marginBottom: 4, fontSize: 9, letterSpacing: "0.05em" }}>
//                 COMMENT
//               </div>
//               <div style={{ color: "#e4e4e7", whiteSpace: "pre-wrap", fontSize: 10 }}>
//                 {team.comment || "No comment"}
//               </div>
//             </div>
//             <div style={{ flex: 1 }}>
//               <div style={{ color: "#52525b", marginBottom: 4, fontSize: 9, letterSpacing: "0.05em" }}>
//                 FEEDBACK
//               </div>
//               <div style={{ color: "#e4e4e7", whiteSpace: "pre-wrap", fontSize: 10 }}>
//                 {team.feedback || "No feedback"}
//               </div>
//             </div>
//           </div>
//           <div style={{ display: "flex", gap: 16, marginTop: 8, color: "#3f3f46", fontSize: 9 }}>
//             <span>ID: {team.id}</span>
//             <span>•</span>
//             <span>{formatDate(team.begin_at)}</span>
//           </div>
//         </div>
//       )}
//     </>
//   );
// }