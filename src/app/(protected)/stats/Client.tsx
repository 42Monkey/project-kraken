// // src/app/(protected)/stats/Client.tsx

// "use client";

// import { useState }                from "react";
// import { useRouter, usePathname }  from "next/navigation";

// type Entry = { login: string; value: number };

// type StatsClientProps = {
//   view:           "piscine" | "cadet";
//   batchMode:      "current" | "campus";
//   logtime:        Entry[];
//   correctionPts:  Entry[];
//   wallet:         Entry[];
//   retries:        Entry[];
//   allTimeLogtime: Entry[];
//   allTimePoints:  Entry[];
// };

// // ─── Leaderboard card ─────────────────────────────────────────────────────────

// function Leaderboard({
//   title,
//   description,
//   entries,
//   format,
//   comingSoon,
//   allTimeEntries,
//   allTimeDescription,
// }: {
//   title:               string;
//   description:         string;
//   entries?:            Entry[];
//   format:              (v: number) => string;
//   comingSoon?:         boolean;
//   allTimeEntries?:     Entry[];
//   allTimeDescription?: string;
// }) {
//   const [showAllTime, setShowAllTime] = useState(false);

//   const hasAllTime     = !!allTimeEntries?.length;
//   const activeEntries  = showAllTime ? allTimeEntries : entries;
//   const activeDesc     = showAllTime ? (allTimeDescription ?? description) : description;

//   return (
//     <div style={{
//       border: "1px solid #18181b", background: "#0c0c0e",
//       padding: "20px", display: "flex", flexDirection: "column",
//     }}>
//       {/* Header */}
//       <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
//         <div>
//           <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", color: "#a1a1aa", margin: 0 }}>
//             {title}
//           </p>
//           <p style={{ fontSize: 9, color: "#3f3f46", margin: "3px 0 0", letterSpacing: "0.04em" }}>
//             {activeDesc}
//           </p>
//         </div>

//         {/* All-time toggle — only shown if data exists */}
//         {hasAllTime && (
//           <button
//             onClick={() => setShowAllTime((v) => !v)}
//             style={{
//               fontSize: 8, fontWeight: 700, letterSpacing: "0.08em",
//               padding: "2px 7px", height: 20,
//               border:       showAllTime ? "1px solid #a1a1aa50" : "1px solid #27272a",
//               color:        showAllTime ? "#a1a1aa"              : "#3f3f46",
//               background:   showAllTime ? "#a1a1aa10"            : "transparent",
//               borderRadius: "2px", cursor: "pointer", outline: "none",
//               transition: "all 0.2s ease", whiteSpace: "nowrap", flexShrink: 0,
//               marginLeft: 12,
//             }}
//           >
//             ALL TIME
//           </button>
//         )}
//       </div>

//       {comingSoon ? (
//         <div style={{
//           border: "1px solid #1f1f23", padding: "32px",
//           textAlign: "center", color: "#3f3f46",
//           fontSize: 10, letterSpacing: "0.1em",
//         }}>
//           COMING SOON
//         </div>
//       ) : (
//         <div style={{ display: "flex", flexDirection: "column" }}>
//           {activeEntries?.map((e, i) => (
//             <a
//               key={e.login}
//               href={`https://profile.intra.42.fr/users/${e.login}`}
//               target="_blank"
//               rel="noopener noreferrer"
//               style={{
//                 display: "flex", alignItems: "center", gap: 10,
//                 padding: "7px 0",
//                 borderBottom: i < (activeEntries.length - 1) ? "1px solid #18181b" : "none",
//                 textDecoration: "none", transition: "opacity 0.15s ease",
//               }}
//               onMouseEnter={(ev) => (ev.currentTarget.style.opacity = "0.6")}
//               onMouseLeave={(ev) => (ev.currentTarget.style.opacity = "1")}
//             >
//               <span style={{
//                 fontSize: 9, fontWeight: 700, minWidth: 20, textAlign: "right",
//                 color: i === 0 ? "#e4e4e7" : i < 3 ? "#71717a" : "#3f3f46",
//               }}>
//                 #{i + 1}
//               </span>
//               <span style={{
//                 fontSize: 11, fontWeight: 600, flex: 1,
//                 color: i === 0 ? "#e4e4e7" : i < 3 ? "#a1a1aa" : "#52525b",
//               }}>
//                 {e.login}
//               </span>
//               <span style={{
//                 fontSize: 11, fontWeight: 700, letterSpacing: "0.02em",
//                 color: i === 0 ? "#e4e4e7" : i < 3 ? "#71717a" : "#3f3f46",
//               }}>
//                 {format(e.value)}
//               </span>
//             </a>
//           ))}
//         </div>
//       )}
//     </div>
//   );
// }

// // ─── Main ─────────────────────────────────────────────────────────────────────

// export default function StatsClient({
//   view, batchMode,
//   logtime, correctionPts, wallet, retries,
//   allTimeLogtime, allTimePoints,
// }: StatsClientProps) {
//   const router   = useRouter();
//   const pathname = usePathname();

//   const setView  = (v: string) => router.push(`${pathname}?view=${v}&batch=${batchMode}`);
//   const setBatch = (b: string) => router.push(`${pathname}?view=${view}&batch=${b}`);

//   const viewColor  = view === "piscine" ? "#ffb6c1" : "#ADD8E6";
//   const batchColor = "#c0c0c0";

//   const btnBase: React.CSSProperties = {
//     fontSize: "10px", fontWeight: 600, padding: "0 12px", height: "28px",
//     cursor: "pointer", borderRadius: "4px", outline: "none",
//     textTransform: "uppercase", letterSpacing: "0.05em", minWidth: "95px",
//     transition: "all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)",
//     display: "flex", alignItems: "center", justifyContent: "center",
//   };

//   const fmtLogtime = (s: number) => {
//     const h = Math.floor(s / 3600);
//     const m = Math.floor((s % 3600) / 60);
//     return `${h}h${m > 0 ? `${m}m` : ""}`;
//   };

//   return (
//     <div style={{ background: "#090909", minHeight: "100vh", color: "#e4e4e7", fontFamily: "monospace" }}>

//       {/* Controls */}
//       <div style={{
//         padding: "12px 24px", display: "flex", alignItems: "center",
//         justifyContent: "space-between",
//         borderBottom: "1px solid #18181b", background: "#09090b",
//       }}>
//         <button
//           onClick={() => setView(view === "piscine" ? "cadet" : "piscine")}
//           style={{ ...btnBase, background: `${viewColor}10`, border: `1px solid ${viewColor}80`, color: viewColor }}
//         >
//           {view.toUpperCase()}
//         </button>

//         {view === "piscine" && (
//           <button
//             onClick={() => setBatch(batchMode === "current" ? "campus" : "current")}
//             style={{ ...btnBase, background: `${batchColor}10`, border: `1px solid ${batchColor}80`, color: batchColor }}
//           >
//             {batchMode === "current" ? "CURRENT" : "CAMPUS"}
//           </button>
//         )}
//       </div>

//       {/* Grid */}
//       <div style={{
//         padding: "24px 32px",
//         display: "grid",
//         gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
//         gap: 16,
//       }}>

//         <Leaderboard
//           title="The Resident"
//           description="Hours on campus this week"
//           entries={logtime}
//           format={fmtLogtime}
//           allTimeEntries={allTimeLogtime}
//           allTimeDescription="Best single week ever"
//         />

//         <Leaderboard
//           title="The Auditor"
//           description="Current evaluation points"
//           entries={correctionPts}
//           format={(v) => `${v} pts`}
//           allTimeEntries={allTimePoints}
//           allTimeDescription="Peak evaluation points (all time)"
//         />

//         {view === "cadet" && (
//           <Leaderboard
//             title="The Billionaire"
//             description="Current wallet balance"
//             entries={wallet}
//             format={(v) => `${v}`}
//           />
//         )}

//         <Leaderboard
//           title="The Evaluator"
//           description="Most evaluations done"
//           comingSoon
//           format={(v) => `${v}`}
//         />

//         <Leaderboard
//           title="The Tenacious"
//           description="Most project attempts"
//           entries={retries}
//           format={(v) => `${v} tries`}
//         />

//       </div>
//     </div>
//   );
// }

// src/app/(protected)/stats/Client.tsx

"use client";

import { useState, useEffect }               from "react";
import { useRouter, usePathname } from "next/navigation";

type Entry = { login: string; value: number };

type StatsClientProps = {
  view:           "piscine" | "cadet";
  batchMode:      "current" | "campus";
  logtime:        Entry[];
  correctionPts:  Entry[];
  wallet:         Entry[];
  retries:        Entry[];
  allTimeLogtime: Entry[];
  allTimePoints:  Entry[];
  dangerZone:     Entry[];
};

// ─── Leaderboard card ─────────────────────────────────────────────────────────

function Leaderboard({
  title, description, entries, format,
  comingSoon, allTimeEntries, allTimeDescription,
  danger,
}: {
  title:               string;
  description:         string;
  entries?:            Entry[];
  format:              (v: number) => string;
  comingSoon?:         boolean;
  allTimeEntries?:     Entry[];
  allTimeDescription?: string;
  danger?:             boolean; // red styling for danger zone
}) {
  const [showAllTime, setShowAllTime] = useState(false);

  const hasAllTime    = !!allTimeEntries?.length;
  const activeEntries = showAllTime ? allTimeEntries : entries;
  const activeDesc    = showAllTime ? (allTimeDescription ?? description) : description;

  // Danger zone colors by days remaining
  const dangerColor = (days: number) => {
    if (days <= 7)  return "#ef4444"; // red
    if (days <= 14) return "#f97316"; // orange
    if (days <= 30) return "#fbbf24"; // yellow
    return "#71717a";
  };

  return (
    <div style={{
      border:     danger ? "1px solid #3f1515" : "1px solid #18181b",
      background: danger ? "#0f0a0a"           : "#0c0c0e",
      padding: "20px", display: "flex", flexDirection: "column",
    }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
        <div>
          <p style={{
            fontSize: 10, fontWeight: 700, letterSpacing: "0.12em",
            color: danger ? "#f87171" : "#a1a1aa", margin: 0,
          }}>
            {title}
          </p>
          <p style={{ fontSize: 9, color: "#3f3f46", margin: "3px 0 0", letterSpacing: "0.04em" }}>
            {activeDesc}
          </p>
        </div>

        {hasAllTime && (
          <button
            onClick={() => setShowAllTime((v) => !v)}
            style={{
              fontSize: 8, fontWeight: 700, letterSpacing: "0.08em",
              padding: "2px 7px", height: 20,
              border:       showAllTime ? "1px solid #a1a1aa50" : "1px solid #27272a",
              color:        showAllTime ? "#a1a1aa"              : "#3f3f46",
              background:   showAllTime ? "#a1a1aa10"            : "transparent",
              borderRadius: "2px", cursor: "pointer", outline: "none",
              transition: "all 0.2s ease", whiteSpace: "nowrap", flexShrink: 0,
              marginLeft: 12,
            }}
          >
            ALL TIME
          </button>
        )}
      </div>

      {comingSoon ? (
        <div style={{
          border: "1px solid #1f1f23", padding: "32px",
          textAlign: "center", color: "#3f3f46",
          fontSize: 10, letterSpacing: "0.1em",
        }}>
          COMING SOON
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column" }}>
          {activeEntries?.map((e, i) => (
            <a
              key={e.login}
              href={`https://profile.intra.42.fr/users/${e.login}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "7px 0",
                borderBottom: i < (activeEntries.length - 1) ? "1px solid #18181b" : "none",
                textDecoration: "none", transition: "opacity 0.15s ease",
              }}
              onMouseEnter={(ev) => (ev.currentTarget.style.opacity = "0.6")}
              onMouseLeave={(ev) => (ev.currentTarget.style.opacity = "1")}
            >
              <span style={{
                fontSize: 9, fontWeight: 700, minWidth: 20, textAlign: "right",
                color: danger ? dangerColor(e.value)
                              : i === 0 ? "#e4e4e7" : i < 3 ? "#71717a" : "#3f3f46",
              }}>
                #{i + 1}
              </span>
              <span style={{
                fontSize: 11, fontWeight: 600, flex: 1,
                color: danger ? "#a1a1aa"
                              : i === 0 ? "#e4e4e7" : i < 3 ? "#a1a1aa" : "#52525b",
              }}>
                {e.login}
              </span>
              <span style={{
                fontSize: 11, fontWeight: 700, letterSpacing: "0.02em",
                color: danger ? dangerColor(e.value)
                              : i === 0 ? "#e4e4e7" : i < 3 ? "#71717a" : "#3f3f46",
              }}>
                {format(e.value)}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function StatsClient({
  view, batchMode,
  logtime, correctionPts, wallet, retries,
  allTimeLogtime, allTimePoints,
  dangerZone,
}: StatsClientProps) {
  const router   = useRouter();
  const pathname = usePathname();

  // Persist view/batch preference to localStorage & restore on mount
  useEffect(() => {
    try { localStorage.setItem("stats:view", view); } catch {}
  }, [view]);
  useEffect(() => {
    try { localStorage.setItem("stats:batch", batchMode); } catch {}
  }, [batchMode]);
  useEffect(() => {
    try {
      const savedView  = localStorage.getItem("stats:view")  as "cadet" | "piscine" | null;
      const savedBatch = localStorage.getItem("stats:batch") as "current" | "campus" | null;
      if ((savedView && savedView !== view) || (savedBatch && savedBatch !== batchMode)) {
        const v = savedView  ?? view;
        const b = savedBatch ?? batchMode;
        router.replace(`${pathname}?view=${v}&batch=${b}`);
      }
    } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once on mount

  const setView  = (v: string) => {
    try { localStorage.setItem("stats:view", v); } catch {}
    router.push(`${pathname}?view=${v}&batch=${batchMode}`);
  };
  const setBatch = (b: string) => {
    try { localStorage.setItem("stats:batch", b); } catch {}
    router.push(`${pathname}?view=${view}&batch=${b}`);
  };

  const viewColor  = view === "piscine" ? "#ffb6c1" : "#ADD8E6";
  const batchColor = "#c0c0c0";

  const btnBase: React.CSSProperties = {
    fontSize: "10px", fontWeight: 600, padding: "0 12px", height: "28px",
    cursor: "pointer", borderRadius: "4px", outline: "none",
    textTransform: "uppercase", letterSpacing: "0.05em", minWidth: "95px",
    transition: "all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)",
    display: "flex", alignItems: "center", justifyContent: "center",
  };

  const fmtLogtime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return `${h}h${m > 0 ? `${m}m` : ""}`;
  };

  return (
    <div style={{ background: "#090909", minHeight: "100vh", color: "#e4e4e7", fontFamily: "monospace" }}>

      {/* Controls */}
      <div style={{
        padding: "12px 24px", display: "flex", alignItems: "center",
        justifyContent: "space-between",
        borderBottom: "1px solid #18181b", background: "#09090b",
      }}>
        <button
          onClick={() => setView(view === "piscine" ? "cadet" : "piscine")}
          style={{ ...btnBase, background: `${viewColor}10`, border: `1px solid ${viewColor}80`, color: viewColor }}
        >
          {view.toUpperCase()}
        </button>

        {view === "piscine" && (
          <button
            onClick={() => setBatch(batchMode === "current" ? "campus" : "current")}
            style={{ ...btnBase, background: `${batchColor}10`, border: `1px solid ${batchColor}80`, color: batchColor }}
          >
            {batchMode === "current" ? "CURRENT" : "CAMPUS"}
          </button>
        )}
      </div>

      {/* Grid */}
      <div style={{
        padding: "24px 32px",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
        gap: 16,
      }}>

        <Leaderboard
          title="The Resident"
          description="Hours on campus this week"
          entries={logtime}
          format={fmtLogtime}
          allTimeEntries={allTimeLogtime}
          allTimeDescription="Best single week ever"
        />

        <Leaderboard
          title="The Auditor"
          description="Current evaluation points"
          entries={correctionPts}
          format={(v) => `${v} pts`}
          allTimeEntries={allTimePoints}
          allTimeDescription="Peak evaluation points (all time)"
        />

        {view === "cadet" && (
          <Leaderboard
            title="The Billionaire"
            description="Current wallet balance"
            entries={wallet}
            format={(v) => `${v}`}
          />
        )}

        <Leaderboard
          title="The Tenacious"
          description="Most project attempts"
          entries={retries}
          format={(v) => `${v} tries`}
        />

        {/* {view === "cadet" && dangerZone.length > 0 && (
          <Leaderboard
            title="The Danger Zone"
            description="Closest to blackhole — days remaining"
            entries={dangerZone}
            format={(v) => `${v}d`}
            danger
          />
        )} */}

      </div>
    </div>
  );
}