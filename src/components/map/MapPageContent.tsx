
"use client";

import { useCallback, useState } from "react";
import Map from "@/components/map/Map";
import MapBathroomResults from "@/components/map/MapBathroomResults";
import type { MapBathroom } from "@/components/map/MapBathroomResults";

interface MapPageContentProps {
  bathrooms: MapBathroom[];
}

export default function MapPageContent({
  bathrooms,
}: MapPageContentProps) {
  const [filteredBathrooms, setFilteredBathrooms] =
    useState<MapBathroom[]>(bathrooms);

  const handleFilteredBathroomsChange = useCallback(
    (updatedBathrooms: MapBathroom[]) => {
      setFilteredBathrooms(updatedBathrooms);
    },
    [],
  );

  return (
    <>
      <div
        style={{
          width: "100%",
          height: "calc(100vh - 120px)",
          border: "2px solid white",
          boxSizing: "border-box",
        }}
      >
        <Map
          bathrooms={bathrooms}
          onFilteredBathroomsChange={handleFilteredBathroomsChange}
        />
      </div>

      <MapBathroomResults
        bathrooms={filteredBathrooms.filter(
            (bathroom) =>
            bathroom.latitude !== null &&
            bathroom.longitude !== null &&
            Number.isFinite(bathroom.latitude) &&
            Number.isFinite(bathroom.longitude),
        )}
        />
    </>
  );
}
