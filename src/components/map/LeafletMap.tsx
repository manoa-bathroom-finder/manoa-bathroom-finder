
"use client";

import { useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
} from "react-leaflet";

export default function LeafletMap() {
  const [filtersOpen, setFiltersOpen] = useState(true);

  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [accessibleOnly, setAccessibleOnly] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [buildingSearch, setBuildingSearch] = useState("");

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

  return (
    <div
      style={{
        display: "flex",
        height: "100%",
        width: "100%",
        minWidth: 0,
        overflow: "hidden",
      }}
    >
      {/* Map */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          height: "100%",
        }}
      >
        <MapContainer
          center={[21.298476, -157.817423]}
          zoom={102}
          scrollWheelZoom={true}
          style={{
            height: "100%",
            width: "100%",
          }}
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <CircleMarker
            center={[21.298476, -157.817423]}
            radius={10}
            pathOptions={{ color: "red" }}
          >
            <Popup>Test text</Popup>
          </CircleMarker>
        </MapContainer>
      </div>

      {/* Filter Sidebar */}
      <div
        style={{
          width: filtersOpen ? "320px" : "48px",
          minWidth: filtersOpen ? "320px" : "48px",
          height: "100%",
          backgroundColor: "white",
          borderLeft: "1px solid #dee2e6",
          transition: "width 0.25s ease",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Sidebar Header */}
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
          {filtersOpen && (
            <h5 style={{ margin: 0 }}>Filters</h5>
          )}

          <button
            type="button"
            onClick={() => setFiltersOpen(!filtersOpen)}
            title={filtersOpen ? "Collapse filters" : "Expand filters"}
            aria-label={filtersOpen ? "Collapse filters" : "Expand filters"}
            style={{
              border: "1px solid #dee2e6",
              background: "white",
              borderRadius: "6px",
              cursor: "pointer",
              width: "32px",
              height: "32px",
              fontSize: "18px",
            }}
          >
            {filtersOpen ? "›" : "‹"}
          </button>
        </div>

        {/* Sidebar Content */}
        {filtersOpen && (
          <div
            style={{
              padding: "16px",
              overflowY: "auto",
              flex: 1,
            }}
          >
            {/* Building Search */}
            <div style={{ marginBottom: "20px" }}>
              <label
                htmlFor="building-search"
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "8px",
                }}
              >
                Search Building
              </label>

              <input
                id="building-search"
                type="search"
                placeholder="Enter building name..."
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
            <div style={{ marginBottom: "20px" }}>
              <h6>Restroom Type</h6>

              {[
                "Multi-Stall (Men & Women)",
                "Single-Stall",
              ].map((type) => (
                <label
                  key={type}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    marginBottom: "10px",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes(type)}
                    onChange={() =>
                      toggleSelection(
                        type,
                        selectedTypes,
                        setSelectedTypes,
                      )
                    }
                  />
                  {type}
                </label>
              ))}
            </div>

            {/* Accessibility */}
            <div style={{ marginBottom: "20px" }}>
              <h6>Accessibility</h6>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={accessibleOnly}
                  onChange={(e) =>
                    setAccessibleOnly(e.target.checked)
                  }
                />
                ADA Accessible
              </label>
            </div>

            {/* Amenities */}
            <div style={{ marginBottom: "20px" }}>
              <h6>Amenities</h6>

              {[
                "Changing Table",
                "Shower",
              ].map((amenity) => (
                <label
                  key={amenity}
                  style={{
                    display: "flex",
                    alignItems: "center",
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

            {/* Clear Filters */}
            <button
              type="button"
              onClick={clearFilters}
              style={{
                width: "100%",
                padding: "10px",
                backgroundColor: "#f8f9fa",
                border: "1px solid #ced4da",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
