
import Map from "@/components/map/Map";
import MapBathroomResults, {
  MapBathroom,
} from "@/components/map/MapBathroomResults";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function MapPage() {
  const bathrooms = await prisma.bathroom.findMany({
    orderBy: [
      { building: "asc" },
      { floor: "asc" },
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
      <div
        style={{
          width: "100%",
          height: "calc(100vh - 120px)",
          border: "2px solid white",
          boxSizing: "border-box",
        }}
      >
        <Map bathrooms={mapBathrooms} />
      </div>

      <MapBathroomResults bathrooms={mapBathrooms} />
    </main>
  );
}
