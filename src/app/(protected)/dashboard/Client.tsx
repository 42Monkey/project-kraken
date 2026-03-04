// src/app/(protected)/dashboard/Client.tsx

"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Student, Titles, CoalitionConfig,
  ViewMode, PresenceFilter, CoalitionFilter, SortKey,
  TIME_GROUPS, TimeGroupKey,
  getTimeGroup, getStudentCoalitionForView, sortStudents, getCoalitionsOptionsForView,  // ← Add the new function
} from "./types";
import { StudentCard } from "./StudentCard";
import { DashboardControls } from "./Controls";
import { DashboardSection } from "./Section";

export default function DashboardClient({
  students,
  onlineCount,
  totalCount,
  minutesAgo,
  coalitionConfig,
  titles,
  coalitionLeaders,
  initialViewMode,
}: {
  students:         Student[];
  onlineCount:      number;
  totalCount:       number;
  minutesAgo:       number | null;
  coalitionConfig:  CoalitionConfig;
  titles:           Titles;
  coalitionLeaders: Record<string, string>;
  initialViewMode:  ViewMode;
}) {
  const router       = useRouter();
  const pathname     = usePathname();
  const searchParams = useSearchParams();

  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [coalitionFilter, setCoalitionFilter] = useState<CoalitionFilter>(
    (searchParams.get('coalition') as CoalitionFilter) || 'all'
  );
  const [presenceFilter, setPresenceFilter] = useState<PresenceFilter>(
    (searchParams.get('presence') as PresenceFilter) || 'online'
  );
  const [sort, setSort] = useState<SortKey>(
    (searchParams.get('sort') as SortKey) || 'level_desc'
  );

  useEffect(() => {
    const params = new URLSearchParams();
    if (viewMode !== 'piscine')      params.set('view',      viewMode);
    if (coalitionFilter !== 'all')   params.set('coalition', coalitionFilter);
    if (presenceFilter !== 'online') params.set('presence',  presenceFilter);
    if (sort !== 'level_desc')       params.set('sort',      sort);
    const queryString = params.toString();
    router.replace(`${pathname}${queryString ? `?${queryString}` : ''}`, { scroll: false });
  }, [viewMode, coalitionFilter, presenceFilter, sort, pathname, router]);

  const filtered = useMemo(() => {
  return students.filter((s) => {
    if (viewMode === 'piscine' && s.is_cadet)  return false;
    if (viewMode === 'cadet'   && !s.is_cadet) return false;

    if (coalitionFilter !== 'all') {
      // Fix: getStudentCoalitionForView (singular) not getStudentCoalitionsForView (plural)
      const studentCoalition = getStudentCoalitionForView(s, viewMode);
      if (studentCoalition !== coalitionFilter) return false;
    }

    if (presenceFilter === 'offline' && s.is_online) return false;
    return true;
  });
}, [students, viewMode, coalitionFilter, presenceFilter]);

  const grouped = useMemo(() => {
    const map: Record<string, Student[]> = {
      online: [], "1h": [], "6h": [], "24h": [], "3d": [], inactive: [],
    };

    for (const s of filtered) {
      if (s.is_online) {
        map.online.push(s);
      } else {
        // Offline students are grouped by when they were last seen
        map[getTimeGroup(s)].push(s);
      }
    }

    for (const key of Object.keys(map)) {
      if (map[key].length > 0) {
        map[key] = sortStudents(map[key], sort, viewMode);
      }
    }
    return map;
  }, [filtered, sort, viewMode]);

  return (
    <div className="min-h-screen font-mono" style={{ background: "#090909", color: "#e4e4e7" }}>

      <DashboardControls
        students={students}
        coalitionConfig={coalitionConfig}
        viewMode={viewMode}               setViewMode={setViewMode}
        coalitionFilter={coalitionFilter} setCoalitionFilter={setCoalitionFilter}
        presenceFilter={presenceFilter}   setPresenceFilter={setPresenceFilter}
        sort={sort}                       setSort={setSort}
        onlineCount={onlineCount}
        totalCount={totalCount}
      />

      {minutesAgo !== null && (
        <div style={{
          padding: "4px 24px",
          fontSize: "9px",
          color: "#3f3f46",
          borderBottom: "1px solid #18181b",
          textAlign: "right",
        }}>
          LAST SYNC: {minutesAgo} MIN AGO
        </div>
      )}

      <div style={{ padding: "24px 32px", display: "flex", flexDirection: "column", gap: 8 }}>

        {/* ONLINE section - always shown first */}
        {grouped.online.length > 0 && (
          <DashboardSection 
            title="ONLINE" 
            count={grouped.online.length} 
            color="#4ade80" 
            isOpenDefault={true}
          >
            {grouped.online.map((s) => (
              <StudentCard 
                key={s.id} 
                student={s} 
                coalitionConfig={coalitionConfig} 
                titles={titles} 
                coalitionLeaders={coalitionLeaders} 
              />
            ))}
          </DashboardSection>
        )}

        {/* Time-based groups for offline students - shown in BOTH views */}
        {TIME_GROUPS.filter(g => g.key !== 'online').map(({ key, label, color }) => {
          const group = grouped[key];
          if (!group?.length) return null;
          
          const isOpenDefault = key === '1h';
          
          return (
            <DashboardSection 
              key={key} 
              title={label} 
              count={group.length} 
              color={color} 
              isOpenDefault={isOpenDefault}
            >
              {group.map((s) => (
                <StudentCard 
                  key={s.id} 
                  student={s} 
                  coalitionConfig={coalitionConfig} 
                  titles={titles} 
                  coalitionLeaders={coalitionLeaders} 
                />
              ))}
            </DashboardSection>
          );
        })}

      </div>
    </div>
  );
}