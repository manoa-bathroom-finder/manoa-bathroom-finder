
"use client";

import dynamic from "next/dynamic";
import type { MapBathroom } from "./MapBathroomResults";

interface MapProps {
  bathrooms: MapBathroom[];
  onFilteredBathroomsChange: (bathrooms: MapBathroom[]) => void;
}

const LeafletMap = dynamic<MapProps>(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => <p>Loading map...</p>,
});

export default function Map({
  bathrooms,
  onFilteredBathroomsChange,
}: MapProps) {
  return (
    <LeafletMap
      bathrooms={bathrooms}
      onFilteredBathroomsChange={onFilteredBathroomsChange}
    />
  );
}
