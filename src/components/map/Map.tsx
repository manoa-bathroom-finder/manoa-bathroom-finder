
"use client";

import dynamic from "next/dynamic";
import type { MapBathroom } from "./MapBathroomResults";

interface MapProps {
  bathrooms: MapBathroom[];
}

const LeafletMap = dynamic<MapProps>(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => <p>Loading map...</p>,
});

export default function Map({ bathrooms }: MapProps) {
  return <LeafletMap bathrooms={bathrooms} />;
}
