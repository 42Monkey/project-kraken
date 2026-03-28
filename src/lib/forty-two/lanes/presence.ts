import { ftClient } from "../client";
import { prisma }   from "../../prisma";

/**
 * Lane B — Presence Sync
 * Runs every 1 min. 
 * High-frequency heartbeat for the "Online Now" dashboard view.
 */
export async function syncPresence() {
  // Fetch all active campus sessions (1 API call)
  const locations   = await ftClient.getActiveLocations();
  const onlineIds   = locations.map((l) => l.user.id);
  const locationMap = new Map(locations.map((l) => [l.user.id, l.host]));

  // 1. Mark everyone not in the active list as offline (1 DB query)
  await prisma.student.updateMany({
    where: { id: { notIn: onlineIds } },
    data:  { is_online: false, location: null },
  });

  // 2. Mark online students with their host/seat (1 DB transaction)
  if (onlineIds.length > 0) {
    await prisma.$transaction(
      onlineIds.map((id) =>
        prisma.student.updateMany({
          where: { id },
          data: {
            is_online: true,
            location:  locationMap.get(id),
            last_seen: new Date(),
          },
        })
      )
    );
  }

  console.log(`[Presence] ✅ ${onlineIds.length} online.`);
  return { online: onlineIds.length };
}