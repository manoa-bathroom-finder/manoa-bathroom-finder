
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
} from "react-leaflet";
import L from "leaflet";
import type { MapBathroom } from "./MapBathroomResults";

interface LeafletMapProps {
  bathrooms: MapBathroom[];
  onFilteredBathroomsChange: (bathrooms: MapBathroom[]) => void;
}

const RESTROOM_TYPES = [
  "Men",
  "Women",
  "All-Gender / Single-Stall",
  "Multi-Stall (Men & Women)",
];

// CSS-drawn pin. Does not require PNG images.
const restroomIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      width: 18px;
      height: 18px;
      background: #2563eb;
      border: 3px solid white;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      box-shadow: 0 2px 5px rgba(0,0,0,0.4);
    "></div>
  `,
  iconSize: [24, 24],
  iconAnchor: [12, 24],
  popupAnchor: [0, -24],
});

export default function LeafletMap({
  bathrooms,
  onFilteredBathroomsChange,
}: LeafletMapProps) {
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [accessibleOnly, setAccessibleOnly] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [buildingSearch, setBuildingSearch] = useState("");

  const availableAmenities = useMemo(
    () =>
      Array.from(
        new Set(bathrooms.flatMap((bathroom) => bathroom.amenities)),
      ).sort(),
    [bathrooms],
  );

  const toggleSelection = (
    value: string,
    selected: string[],
    setSelected: (values: string[]) => void,
  ) => {
    setSelected(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value],
    );
  };

  const clearFilters = () => {
    setSelectedTypes([]);
    setAccessibleOnly(false);
    setSelectedAmenities([]);
    setBuildingSearch("");
  };

  // Apply the sidebar filters to all restroom records.
  const filteredBathrooms = useMemo(
    () =>
      bathrooms.filter((bathroom) => {
        const matchesBuilding = bathroom.building
          .toLowerCase()
          .includes(buildingSearch.toLowerCase());

        const matchesType =
          selectedTypes.length === 0 ||
          selectedTypes.includes(bathroom.type);

        const matchesAccessibility =
          !accessibleOnly || bathroom.isAccessible;

        const matchesAmenities =
          selectedAmenities.length === 0 ||
          selectedAmenities.some((amenity) =>
            bathroom.amenities.includes(amenity),
          );

        return (
          matchesBuilding &&
          matchesType &&
          matchesAccessibility &&
          matchesAmenities
        );
      }),
    [
      bathrooms,
      buildingSearch,
      selectedTypes,
      accessibleOnly,
      selectedAmenities,
    ],
  );

  // Only restrooms with valid coordinates appear as map pins.
  const bathroomsWithCoordinates = useMemo(
    () =>
      filteredBathrooms.filter(
        (bathroom) =>
          bathroom.latitude !== null &&
          bathroom.longitude !== null &&
          Number.isFinite(bathroom.latitude) &&
          Number.isFinite(bathroom.longitude),
      ),
    [filteredBathrooms],
  );

  // Send the filtered records to the bottom results section.
  // Records without coordinates remain available in the results.
  useEffect(() => {
    onFilteredBathroomsChange(filteredBathrooms);
  }, [filteredBathrooms, onFilteredBathroomsChange]);

  return (
    <div
      className="bathroom-map-layout"
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        minHeight: "400px",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <style jsx>{`
        .map-area {
          flex: 1;
          min-width: 0;
          height: 100%;
        }

        .desktop-sidebar {
          width: ${filtersOpen ? "320px" : "48px"};
          min-width: ${filtersOpen ? "320px" : "48px"};
          height: 100%;
          background: white;
          border-left: 1px solid #dee2e6;
          transition: width 0.25s ease;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .mobile-filter-button {
          display: none;
        }

        .mobile-filter-panel,
        .mobile-overlay {
          display: none;
        }

        @media (max-width: 768px) {
          .bathroom-map-layout {
            display: block !important;
          }

          .map-area {
            width: 100%;
            height: 100%;
          }

          .desktop-sidebar {
            display: none;
          }

          .mobile-filter-button {
            display: block;
            position: absolute;
            z-index: 1000;
            top: 12px;
            right: 12px;
            padding: 10px 16px;
            background: white;
            border: 1px solid #dee2e6;
            border-radius: 6px;
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
            cursor: pointer;
            font-weight: 600;
          }

          .mobile-filter-panel {
            display: flex;
            position: absolute;
            z-index: 1100;
            top: 0;
            right: 0;
            width: min(320px, 85%);
            height: 100%;
            background: white;
            flex-direction: column;
            overflow: hidden;
            box-shadow: -2px 0 8px rgba(0, 0, 0, 0.2);
          }

          .mobile-overlay {
            display: block;
            position: absolute;
            inset: 0;
            z-index: 1050;
            background: rgba(0, 0, 0, 0.3);
          }
        }
      `}</style>

      {/* Map */}
      <div className="map-area">
        <MapContainer
          center={[21.298476, -157.817423]}
          zoom={15}
          scrollWheelZoom={true}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {bathroomsWithCoordinates.map((bathroom) => (
            <Marker
              key={bathroom.id}
              position={[
                bathroom.latitude!,
                bathroom.longitude!,
              ]}
              icon={restroomIcon}
            >
              <Popup>
                <div>
                  <strong>{bathroom.building}</strong>
                  <br />
                  Floor: {bathroom.floor}
                  {bathroom.roomNumber && (
                    <>
                      <br />
                      Room: {bathroom.roomNumber}
                    </>
                  )}
                  <br />
                  Type: {bathroom.type}
                  <br />
                  Accessibility: {bathroom.isAccessible ? "Yes" : "No"}
                  {bathroom.amenities.length > 0 && (
                    <>
                      <br />
                      Amenities: {bathroom.amenities.join(", ")}
                    </>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Mobile Filters Button */}
      <button
        type="button"
        className="mobile-filter-button"
        onClick={() => setFiltersOpen(true)}
      >
        Filters
      </button>

      {/* Desktop Sidebar */}
      <aside className="desktop-sidebar">
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: filtersOpen ? "space-between" : "center",
            padding: "12px",
            borderBottom: "1px solid #dee2e6",
            minHeight: "56px",
          }}
        >
          {filtersOpen && <h5 style={{ margin: 0 }}>Filters</h5>}

          <button
            type="button"
            onClick={() => setFiltersOpen(!filtersOpen)}
            aria-label={filtersOpen ? "Collapse filters" : "Expand filters"}
            title={filtersOpen ? "Collapse filters" : "Expand filters"}
            style={{
              width: "32px",
              height: "32px",
              background: "white",
              border: "1px solid #dee2e6",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "18px",
            }}
          >
            {filtersOpen ? "›" : "‹"}
          </button>
        </div>

        {/* Original Filter Options */}
        {filtersOpen && (
          <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>
            <FilterOptions
              bathrooms={bathrooms}
              selectedTypes={selectedTypes}
              setSelectedTypes={setSelectedTypes}
              accessibleOnly={accessibleOnly}
              setAccessibleOnly={setAccessibleOnly}
              selectedAmenities={selectedAmenities}
              setSelectedAmenities={setSelectedAmenities}
              buildingSearch={buildingSearch}
              setBuildingSearch={setBuildingSearch}
              availableAmenities={availableAmenities}
              toggleSelection={toggleSelection}
              clearFilters={clearFilters}
              resultCount={bathroomsWithCoordinates.length}
            />
          </div>
        )}
      </aside>

      {/* Mobile Overlay */}
      {filtersOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setFiltersOpen(false)}
        />
      )}

      {/* Mobile Filter Panel */}
      {filtersOpen && (
        <aside className="mobile-filter-panel">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px",
              borderBottom: "1px solid #dee2e6",
              minHeight: "56px",
            }}
          >
            <h5 style={{ margin: 0 }}>Filters</h5>

            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              aria-label="Close filters"
              style={{
                width: "32px",
                height: "32px",
                background: "white",
                border: "1px solid #dee2e6",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "20px",
              }}
            >
              ×
            </button>
          </div>

          <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>
            <FilterOptions
              bathrooms={bathrooms}
              selectedTypes={selectedTypes}
              setSelectedTypes={setSelectedTypes}
              accessibleOnly={accessibleOnly}
              setAccessibleOnly={setAccessibleOnly}
              selectedAmenities={selectedAmenities}
              setSelectedAmenities={setSelectedAmenities}
              buildingSearch={buildingSearch}
              setBuildingSearch={setBuildingSearch}
              availableAmenities={availableAmenities}
              toggleSelection={toggleSelection}
              clearFilters={clearFilters}
              resultCount={bathroomsWithCoordinates.length}
            />
          </div>
        </aside>
      )}
    </div>
  );
}

interface FilterOptionsProps {
  bathrooms: MapBathroom[];
  selectedTypes: string[];
  setSelectedTypes: (values: string[]) => void;
  accessibleOnly: boolean;
  setAccessibleOnly: (value: boolean) => void;
  selectedAmenities: string[];
  setSelectedAmenities: (values: string[]) => void;
  buildingSearch: string;
  setBuildingSearch: (value: string) => void;
  availableAmenities: string[];
  toggleSelection: (
    value: string,
    selected: string[],
    setSelected: (values: string[]) => void,
  ) => void;
  clearFilters: () => void;
  resultCount: number;
}

function FilterOptions({
  bathrooms,
  selectedTypes,
  setSelectedTypes,
  accessibleOnly,
  setAccessibleOnly,
  selectedAmenities,
  setSelectedAmenities,
  buildingSearch,
  setBuildingSearch,
  availableAmenities,
  toggleSelection,
  clearFilters,
  resultCount,
}: FilterOptionsProps) {
  return (
    <>
      {/* Building Search */}
      <div style={{ marginBottom: "24px" }}>
        <h6>Building</h6>

        <input
          type="search"
          placeholder="Search building..."
          value={buildingSearch}
          onChange={(e) => setBuildingSearch(e.target.value)}
          style={{
            width: "100%",
            padding: "8px",
            border: "1px solid #ced4da",
            borderRadius: "6px",
          }}
        />
      </div>

      {/* Restroom Type */}
      <div style={{ marginBottom: "24px" }}>
        <h6>Restroom Type</h6>

        {RESTROOM_TYPES.map((type) => (
          <label
            key={type}
            style={{
              display: "flex",
              gap: "8px",
              marginBottom: "10px",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={selectedTypes.includes(type)}
              onChange={() =>
                toggleSelection(type, selectedTypes, setSelectedTypes)
              }
            />
            {type}
          </label>
        ))}
      </div>

      {/* Accessibility */}
      <div style={{ marginBottom: "24px" }}>
        <h6>Accessibility</h6>

        <label
          style={{
            display: "flex",
            gap: "8px",
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={accessibleOnly}
            onChange={(e) => setAccessibleOnly(e.target.checked)}
          />
          ADA Accessible
        </label>
      </div>

      {/* Amenities */}
      <div style={{ marginBottom: "24px" }}>
        <h6>Amenities</h6>

        {availableAmenities.map((amenity) => (
          <label
            key={amenity}
            style={{
              display: "flex",
              gap: "8px",
              marginBottom: "10px",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={selectedAmenities.includes(amenity)}
              onChange={() =>
                toggleSelection(
                  amenity,
                  selectedAmenities,
                  setSelectedAmenities,
                )
              }
            />
            {amenity}
          </label>
        ))}
      </div>

      {/* Results Count */}
      <p style={{ fontSize: "13px", color: "#6c757d" }}>
        Showing {resultCount} of{" "}
        {bathrooms.filter(
          (bathroom) =>
            bathroom.latitude !== null &&
            bathroom.longitude !== null &&
            Number.isFinite(bathroom.latitude) &&
            Number.isFinite(bathroom.longitude),
        ).length}{" "}
        restrooms with coordinates
      </p>

      {/* Clear Filters */}
      <button
        type="button"
        onClick={clearFilters}
        style={{
          width: "100%",
          padding: "10px",
          background: "#f8f9fa",
          border: "1px solid #ced4da",
          borderRadius: "6px",
          cursor: "pointer",
        }}
      >
        Clear Filters
      </button>
    </>
  );
}
