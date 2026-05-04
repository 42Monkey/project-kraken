"use client";

import { useMemo, useState, useEffect } from "react";
import { CoalitionConfig } from "./types";
import { DashboardSection } from "./Section"; 
import { StudentCard } from "./StudentCard";

const TIME_BUCKETS = [
  { key: "online", label: "ONLINE",    color: "#22c55e" },
  { key: "1h",     label: "< 1 HOUR",  color: "#52525b" },
  { key: "6h",     label: "< 6 HOURS", color: "#3f3f46" },
  { key: "24h",    label: "< 24 HOURS",color: "#27272a" },
  { key: "3d",     label: "3 DAYS+",   color: "#18181b" },
  { key: "7d",     label: "7 DAYS+",   color: "#09090b" },
];

export default function DashboardClient({ 
  viewMode,
  sortMode,
  presenceMode,
  coalitionConfig
}: {
  viewMode: string;
  sortMode: string;
  presenceMode: string;
  coalitionConfig: CoalitionConfig;
}) {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/dashboard?view=${viewMode}&presence=${presenceMode}&sort=${sortMode}`)
      .then(res => res.json())
      .then(data => {
        if (active) {
          // If the API returns an error it might not be an array, ensure it's an array
          setStudents(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      })
      .catch(err => {
        console.error(err);
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [viewMode, presenceMode, sortMode]);
  
  const grouped = useMemo(() => {
    const groups: Record<string, any[]> = { 
      online: [], "1h": [], "6h": [], "24h": [], "3d": [], "7d": [] 
    };

    if (!students?.length) return groups;

    const now = new Date().getTime();

    students.forEach(s => {
      if (s.is_online) {
        groups.online.push(s);
        return;
      }

      if (!s.last_seen) {
        groups["7d"].push(s);
        return;
      }

      const lastSeenDate = new Date(s.last_seen).getTime();
      const diffHrs = (now - lastSeenDate) / (1000 * 60 * 60);

      if (diffHrs < 1) groups["1h"].push(s);
      else if (diffHrs < 6) groups["6h"].push(s);
      else if (diffHrs < 24) groups["24h"].push(s);
      else if (diffHrs < 72) groups["3d"].push(s);
      else groups["7d"].push(s);
    });

    return groups;
  }, [students]);

  if (loading) {
    return (
      <div style={{ padding: "60px 20px", textAlign: "center", color: "#3f3f46" }}>
        <div style={{ fontSize: "24px", marginBottom: "12px" }}>⟳</div>
        <div style={{ fontSize: "11px", fontWeight: 700, color: "#fff", letterSpacing: "0.1em" }}>
          LOADING STUDENTS...
        </div>
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div style={{ padding: "60px 20px", textAlign: "center", color: "#3f3f46" }}>
        <div style={{ fontSize: "24px", marginBottom: "12px" }}>∅</div>
        <div style={{ fontSize: "11px", fontWeight: 700, color: "#fff", letterSpacing: "0.1em" }}>
          NO STUDENTS FOUND
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "0 20px 40px 20px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {TIME_BUCKETS.map(bucket => {
          const list = grouped[bucket.key];
          if (!list || list.length === 0) return null;

          return (
            <DashboardSection 
              key={bucket.key} 
              title={bucket.label} 
              count={list.length} 
              color={bucket.color}
              isOpenDefault={bucket.key === 'online' || bucket.key === '1h'}
            >
              {list.map(s => (
                <StudentCard 
                  key={s.id} 
                  student={s} 
                  coalitionConfig={coalitionConfig} 
                />
              ))}
            </DashboardSection>
          );
        })}
      </div>
    </div>
  );
}