
import MapPageContent from "@/components/map/MapPageContent";
import type { MapBathroom } from "@/components/map/MapBathroomResults";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function MapPage() {
  const bathrooms = await prisma.bathroom.findMany({
    orderBy: [
      { building: "asc" },
      { floor: "asc" },
      { roomNumber: "asc" },
      { type: "asc" },
      { id: "asc" },
    ],
    select: {
      id: true,
      building: true,
      floor: true,
      roomNumber: true,
      type: true,
      isAccessible: true,
      amenities: true,
      latitude: true,
      longitude: true,
    },
  });

  const mapBathrooms: MapBathroom[] = bathrooms;

  return (
    <main
      style={{
        padding: "20px",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      <MapPageContent bathrooms={mapBathrooms} />
    </main>
  );
}
