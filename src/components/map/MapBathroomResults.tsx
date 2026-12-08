'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Card,
  Col,
  Form,
  Row,
  Badge,
} from 'react-bootstrap';

export interface MapBathroom {
  id: number;
  building: string;
  floor: string;
  roomNumber: string | null;
  type: string;
  isAccessible: boolean | null;
  amenities: string[];
  latitude: number | null;
  longitude: number | null;
}

interface Props {
  bathrooms: MapBathroom[];
}

export default function MapBathroomResults({ bathrooms }: Props) {
  const [buildingSearch, setBuildingSearch] = useState('');
  const [selectedAmenity, setSelectedAmenity] = useState('ALL');
  const [accessibleOnly, setAccessibleOnly] = useState(false);

  const amenities = useMemo(
    () => Array.from(new Set(bathrooms.flatMap((b) => b.amenities))).sort(),
    [bathrooms],
  );

  const filteredBathrooms = bathrooms.filter((bathroom) => {
    const matchesBuilding = bathroom.building
      .toLowerCase()
      .includes(buildingSearch.toLowerCase());

    const matchesAmenity =
      selectedAmenity === 'ALL' ||
      bathroom.amenities.includes(selectedAmenity);

    const matchesAccessibility =
      !accessibleOnly || bathroom.isAccessible;

    return (
      matchesBuilding &&
      matchesAmenity &&
      matchesAccessibility
    );
  });

  return (
    <div className="mt-4">
      <h2 className="h4 fw-bold mb-3">
        Find a Restroom
      </h2>

      <Card className="shadow-sm mb-4">
        <Card.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>
                Search by building
              </Form.Label>

              <Form.Control
                type="search"
                placeholder="Enter building name..."
                value={buildingSearch}
                onChange={(e) => setBuildingSearch(e.target.value)}
              />
            </Col>

            <Col md={6}>
              <Form.Label>
                Filter by amenity
              </Form.Label>

              <Form.Select
                value={selectedAmenity}
                onChange={(e) => setSelectedAmenity(e.target.value)}
              >
                <option value="ALL">
                  All Amenities
                </option>

                {amenities.map((amenity) => (
                  <option key={amenity} value={amenity}>
                    {amenity}
                  </option>
                ))}
              </Form.Select>
            </Col>

            <Col xs={12}>
              <Form.Check
                type="checkbox"
                label="Accessible restrooms only"
                checked={accessibleOnly}
                onChange={(e) => setAccessibleOnly(e.target.checked)}
              />
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="h5 mb-0">
          Restroom Results
        </h3>

        <Badge bg="primary">
          {filteredBathrooms.length} results
        </Badge>
      </div>

      {filteredBathrooms.length === 0 ? (
        <Card className="text-center p-4">
          <Card.Body>
            <p className="mb-0">
              No restrooms match your search.
            </p>
          </Card.Body>
        </Card>
      ) : (
        <Row className="g-3">
          {filteredBathrooms.map((bathroom) => (
            <Col key={bathroom.id} xs={12} md={6} lg={4}>
              <Link
                href={`/bathroom/${bathroom.id}`}
                className="text-decoration-none"
              >
                <Card className="h-100 shadow-sm">
                  <Card.Body>
                    <Card.Title>
                      {bathroom.building}
                    </Card.Title>

                    <Card.Text className="text-muted mb-2">
                      Floor {bathroom.floor}
                      {bathroom.roomNumber
                        ? ` • Room ${bathroom.roomNumber}`
                        : ''}
                    </Card.Text>

                    <Card.Text>
                      {bathroom.type}
                    </Card.Text>

                    {bathroom.isAccessible && (
                      <Badge bg="success" className="me-1">
                        Accessible
                      </Badge>
                    )}

                    {bathroom.amenities.map((amenity) => (
                      <Badge
                        key={amenity}
                        bg="secondary"
                        className="me-1 mb-1"
                      >
                        {amenity}
                      </Badge>
                    ))}
                  </Card.Body>
                </Card>
              </Link>
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}