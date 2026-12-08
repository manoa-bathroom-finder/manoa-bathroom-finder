'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  InputGroup,
  Row,
} from 'react-bootstrap';

export interface BathroomCardData {
  id: number;
  building: string;
  floor: string;
  roomNumber: string | null;
  type: string;
  stallCount: number | null;
  lastRenovated: number | null;
  isAccessible: boolean | null;
  amenities: string[];
  notes: string | null;
  imageUrl: string | null;
  reviewCount: number;
  avgOverall: number | null;
  avgCleanliness: number | null;
  avgOdor: number | null;
  latestCondition: string | null;
  latestConditionAt: string | null;
}

interface Props {
  bathrooms: BathroomCardData[];
}

export default function BathroomDirectoryClient({ bathrooms }: Props) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBuilding, setSelectedBuilding] = useState('ALL');
  const [selectedFloor, setSelectedFloor] = useState('ALL');
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedAmenity, setSelectedAmenity] = useState('ALL');
  const [minStalls, setMinStalls] = useState<number>(0);
  const [renovatedFilter, setRenovatedFilter] = useState<
    'ALL' | 'KNOWN' | 'RECENT_2020'
  >('ALL');
  const [accessibleOnly, setAccessibleOnly] = useState(false);
  const [withPhotosOnly, setWithPhotosOnly] = useState(false);
  const [sortBy, setSortBy] = useState<
    'BUILDING_ASC' | 'RATING_DESC' | 'STALLS_DESC' | 'RENOVATED_DESC'
  >('BUILDING_ASC');
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});

  const buildingOptions = useMemo(
    () => Array.from(new Set(bathrooms.map((b) => b.building))).sort(),
    [bathrooms]
  );

  const floorOptions = useMemo(
    () => Array.from(new Set(bathrooms.map((b) => b.floor))).sort(),
    [bathrooms]
  );

  const typeOptions = useMemo(
    () => Array.from(new Set(bathrooms.map((b) => b.type))).sort(),
    [bathrooms]
  );

  const amenityOptions = useMemo(() => {
    const all = bathrooms.flatMap((b) => b.amenities);
    return Array.from(new Set(all)).sort();
  }, [bathrooms]);

  const filteredBathrooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = bathrooms.filter((b) => {
      if (selectedBuilding !== 'ALL' && b.building !== selectedBuilding) {
        return false;
      }
      if (selectedFloor !== 'ALL' && b.floor !== selectedFloor) {
        return false;
      }
      if (selectedType !== 'ALL' && b.type !== selectedType) {
        return false;
      }
      if (
        selectedAmenity !== 'ALL' &&
        !b.amenities.includes(selectedAmenity)
      ) {
        return false;
      }
      if (minStalls > 0 && (b.stallCount ?? 0) < minStalls) {
        return false;
      }
      if (renovatedFilter === 'KNOWN' && b.lastRenovated === null) {
        return false;
      }
      if (
        renovatedFilter === 'RECENT_2020' &&
        (b.lastRenovated === null || b.lastRenovated < 2020)
      ) {
        return false;
      }
      if (accessibleOnly && !b.isAccessible) {
        return false;
      }
      if (withPhotosOnly && (!b.imageUrl || brokenImages[b.id])) {
        return false;
      }

      if (q) {
        const searchableText = [
          b.building,
          b.floor,
          b.roomNumber ?? '',
          b.type,
          b.notes ?? '',
          b.lastRenovated ? String(b.lastRenovated) : '',
          b.isAccessible ? 'accessible ada wheelchair' : '',
          ...b.amenities,
        ]
          .join(' ')
          .toLowerCase();

        if (!searchableText.includes(q)) {
          return false;
        }
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'RATING_DESC') {
        return (b.avgOverall ?? -1) - (a.avgOverall ?? -1);
      }
      if (sortBy === 'STALLS_DESC') {
        return (b.stallCount ?? 0) - (a.stallCount ?? 0);
      }
      if (sortBy === 'RENOVATED_DESC') {
        return (b.lastRenovated ?? 0) - (a.lastRenovated ?? 0);
      }
      return (
        a.building.localeCompare(b.building) || a.floor.localeCompare(b.floor)
      );
    });
  }, [
    bathrooms,
    searchQuery,
    selectedBuilding,
    selectedFloor,
    selectedType,
    selectedAmenity,
    minStalls,
    renovatedFilter,
    accessibleOnly,
    withPhotosOnly,
    sortBy,
    brokenImages,
  ]);

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedBuilding !== 'ALL' ||
    selectedFloor !== 'ALL' ||
    selectedType !== 'ALL' ||
    selectedAmenity !== 'ALL' ||
    minStalls > 0 ||
    renovatedFilter !== 'ALL' ||
    accessibleOnly ||
    withPhotosOnly;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedBuilding('ALL');
    setSelectedFloor('ALL');
    setSelectedType('ALL');
    setSelectedAmenity('ALL');
    setMinStalls(0);
    setRenovatedFilter('ALL');
    setAccessibleOnly(false);
    setWithPhotosOnly(false);
    setSortBy('BUILDING_ASC');
  };

  return (
    <div className="bg-light min-vh-100 pb-5">
      <style>{`
        .bathroom-card-link {
          text-decoration: none;
          color: inherit;
          display: block;
          height: 100%;
        }
        .bathroom-card {
          transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
        }
        .bathroom-card-link:hover .bathroom-card {
          transform: translateY(-4px);
          box-shadow: 0 0.5rem 1.25rem rgba(13, 148, 136, 0.15) !important;
          border-color: #0d9488 !important;
        }
      `}</style>

      {/* Hero & Search Banner */}
      <div
        className="text-white py-5 mb-4"
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #134e4a 100%)',
        }}
      >
        <Container className="text-center" style={{ maxWidth: '820px' }}>
          <Badge
            bg="light"
            text="dark"
            className="mb-2 px-3 py-2 rounded-pill fw-semibold"
          >
            UH Mānoa Campus Directory
          </Badge>
          <h1 className="fw-bold mb-2">All Campus Bathrooms</h1>
          <p className="text-light opacity-75 mb-4">
            Search and filter campus restrooms by building, floor, accessibility,
            and amenities. Click any card to view full details.
          </p>

          <InputGroup size="lg" className="shadow">
            <Form.Control
              type="text"
              placeholder="Search building, floor, room number, amenity, or notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search bathrooms"
            />
            {searchQuery && (
              <Button variant="light" onClick={() => setSearchQuery('')}>
                Clear
              </Button>
            )}
          </InputGroup>
        </Container>
      </div>

      <Container>
        {/* Field-Based Filter Panel */}
        <Card className="border shadow-sm mb-4">
          <Card.Body className="p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h6 text-uppercase fw-bold text-secondary mb-0">
                Filter & Sort by Field
              </h2>
              {hasActiveFilters && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={resetFilters}
                  className="p-0 fw-semibold"
                  style={{ color: '#0d9488' }}
                >
                  Reset all filters
                </Button>
              )}
            </div>

            <Row className="g-3">
              <Col xs={12} sm={6} lg={3}>
                <Form.Label className="small fw-semibold text-secondary mb-1">
                  Building
                </Form.Label>
                <Form.Select
                  size="sm"
                  value={selectedBuilding}
                  onChange={(e) => setSelectedBuilding(e.target.value)}
                >
                  <option value="ALL">All Buildings</option>
                  {buildingOptions.map((building) => (
                    <option key={building} value={building}>
                      {building}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12} sm={6} lg={3}>
                <Form.Label className="small fw-semibold text-secondary mb-1">
                  Floor
                </Form.Label>
                <Form.Select
                  size="sm"
                  value={selectedFloor}
                  onChange={(e) => setSelectedFloor(e.target.value)}
                >
                  <option value="ALL">All Floors</option>
                  {floorOptions.map((floor) => (
                    <option key={floor} value={floor}>
                      Floor {floor}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12} sm={6} lg={3}>
                <Form.Label className="small fw-semibold text-secondary mb-1">
                  Restroom Type
                </Form.Label>
                <Form.Select
                  size="sm"
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                >
                  <option value="ALL">All Types</option>
                  {typeOptions.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12} sm={6} lg={3}>
                <Form.Label className="small fw-semibold text-secondary mb-1">
                  Amenity
                </Form.Label>
                <Form.Select
                  size="sm"
                  value={selectedAmenity}
                  onChange={(e) => setSelectedAmenity(e.target.value)}
                >
                  <option value="ALL">Any Amenity</option>
                  {amenityOptions.map((amenity) => (
                    <option key={amenity} value={amenity}>
                      {amenity}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12} sm={6} lg={3}>
                <Form.Label className="small fw-semibold text-secondary mb-1">
                  Minimum Stalls
                </Form.Label>
                <Form.Select
                  size="sm"
                  value={minStalls}
                  onChange={(e) => setMinStalls(Number(e.target.value))}
                >
                  <option value={0}>Any Stall Count</option>
                  <option value={1}>1+ Stalls</option>
                  <option value={2}>2+ Stalls</option>
                  <option value={4}>4+ Stalls</option>
                  <option value={6}>6+ Stalls</option>
                </Form.Select>
              </Col>

              <Col xs={12} sm={6} lg={3}>
                <Form.Label className="small fw-semibold text-secondary mb-1">
                  Renovation Status
                </Form.Label>
                <Form.Select
                  size="sm"
                  value={renovatedFilter}
                  onChange={(e) =>
                    setRenovatedFilter(
                      e.target.value as 'ALL' | 'KNOWN' | 'RECENT_2020'
                    )
                  }
                >
                  <option value="ALL">Any Renovation Year</option>
                  <option value="KNOWN">Known Renovation Year</option>
                  <option value="RECENT_2020">Renovated 2020 or Newer</option>
                </Form.Select>
              </Col>

              <Col xs={12} sm={6} lg={3}>
                <Form.Label className="small fw-semibold text-secondary mb-1">
                  Sort By
                </Form.Label>
                <Form.Select
                  size="sm"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as
                        | 'BUILDING_ASC'
                        | 'RATING_DESC'
                        | 'STALLS_DESC'
                        | 'RENOVATED_DESC'
                    )
                  }
                >
                  <option value="BUILDING_ASC">Building (A–Z)</option>
                  <option value="RATING_DESC">Highest Rated</option>
                  <option value="STALLS_DESC">Most Stalls</option>
                  <option value="RENOVATED_DESC">Most Recently Renovated</option>
                </Form.Select>
              </Col>

              <Col
                xs={12}
                sm={6}
                lg={3}
                className="d-flex flex-column justify-content-center pt-lg-3"
              >
                <Form.Check
                  type="checkbox"
                  id="filter-accessible"
                  label="ADA Accessible Only"
                  checked={accessibleOnly}
                  onChange={(e) => setAccessibleOnly(e.target.checked)}
                  className="small fw-medium mb-1"
                />
                <Form.Check
                  type="checkbox"
                  id="filter-photos"
                  label="Has Photo Only"
                  checked={withPhotosOnly}
                  onChange={(e) => setWithPhotosOnly(e.target.checked)}
                  className="small fw-medium"
                />
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Results Count */}
        <p className="text-secondary small mb-3">
          Showing <strong className="text-dark">{filteredBathrooms.length}</strong>{' '}
          of <strong className="text-dark">{bathrooms.length}</strong> bathrooms
        </p>

        {/* 3-Column Card Grid */}
        {filteredBathrooms.length === 0 ? (
          <Card className="border text-center p-5">
            <Card.Body>
              {/* Added separate messages for an empty directory and no filter matches. */}
              <h3 className="h5 fw-bold mb-2">
                {bathrooms.length === 0
                  ? 'No bathrooms are available yet.'
                  : 'No bathrooms match your current search or filters.'}
              </h3>
              <p className="text-secondary small mb-3">
                {bathrooms.length === 0
                  ? 'Please check back later for campus restroom listings.'
                  : 'Try clearing one or more filters to view more campus locations.'}
              </p>
              {hasActiveFilters && (
                <Button
                  size="sm"
                  onClick={resetFilters}
                  style={{ backgroundColor: '#0d9488', borderColor: '#0d9488' }}
                >
                  Reset Filters
                </Button>
              )}
            </Card.Body>
          </Card>
        ) : (
          <Row xs={1} md={2} lg={3} className="g-4">
            {filteredBathrooms.map((bathroom) => {
              const showImage =
                Boolean(bathroom.imageUrl) && !brokenImages[bathroom.id];

              return (
                <Col key={bathroom.id}>
                  <Link
                    href={`/bathroom/${bathroom.id}`}
                    className="bathroom-card-link"
                  >
                    <Card className="h-100 shadow-sm border bathroom-card overflow-hidden">
                      {/* Image rendered ONLY when imageUrl is present */}
                      {showImage && (
                        <div style={{ height: '190px', overflow: 'hidden' }}>
                          <Card.Img
                            variant="top"
                            src={bathroom.imageUrl!}
                            alt={`${bathroom.building} Floor ${bathroom.floor} restroom`}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                            }}
                            onError={() =>
                              setBrokenImages((prev) => ({
                                ...prev,
                                [bathroom.id]: true,
                              }))
                            }
                          />
                        </div>
                      )}

                      <Card.Body className="d-flex flex-column justify-content-between">
                        <div>
                          {/* Title & Rating */}
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                            <div>
                              <Card.Title className="h5 fw-bold mb-1">
                                {bathroom.building}
                              </Card.Title>
                              <Card.Subtitle className="text-muted small">
                                Floor {bathroom.floor} • Room{' '}
                                {bathroom.roomNumber || 'N/A'}
                              </Card.Subtitle>
                            </div>

                            {bathroom.avgOverall !== null ? (
                              <Badge bg="warning" text="dark" className="px-2 py-1">
                                ★ {bathroom.avgOverall} ({bathroom.reviewCount})
                              </Badge>
                            ) : (
                              <Badge bg="light" text="secondary" className="border">
                                Unrated
                              </Badge>
                            )}
                          </div>

                          {/* Key Badges */}
                          <div className="d-flex flex-wrap gap-1 mb-3">
                            <Badge
                              bg="light"
                              text="dark"
                              className="border fw-semibold"
                            >
                              {bathroom.type}
                            </Badge>
                            <Badge
                              bg={bathroom.isAccessible ? 'success' : 'secondary'}
                            >
                              {bathroom.isAccessible
                                ? 'ADA Accessible'
                                : 'Not ADA Listed'}
                            </Badge>
                            {bathroom.latestCondition && (
                              <Badge bg="info" text="dark">
                                {bathroom.latestCondition}
                              </Badge>
                            )}
                          </div>

                          {/* Quick Specs */}
                          <Row className="g-2 small text-secondary border-top border-bottom py-2 mb-3">
                            <Col xs={6}>
                              <span className="d-block text-muted">Stalls</span>
                              <strong className="text-dark">
                                {bathroom.stallCount === null ? 'Unknown' : `${bathroom.stallCount} ${bathroom.stallCount === 1 ? 'stall' : 'stalls'}`}
                              </strong>
                            </Col>
                            <Col xs={6}>
                              <span className="d-block text-muted">Renovated</span>
                              <strong className="text-dark">
                                {bathroom.lastRenovated ?? 'Unknown'}
                              </strong>
                            </Col>
                          </Row>

                          {/* Amenities Preview */}
                          <div className="mb-2">
                            {bathroom.amenities.length > 0 ? (
                              <div className="d-flex flex-wrap gap-1">
                                {bathroom.amenities.slice(0, 4).map((amenity) => (
                                  <Badge
                                    key={amenity}
                                    bg="light"
                                    text="dark"
                                    className="border fw-normal"
                                  >
                                    {amenity}
                                  </Badge>
                                ))}
                                {bathroom.amenities.length > 4 && (
                                  <Badge
                                    bg="light"
                                    text="secondary"
                                    className="border fw-normal"
                                  >
                                    +{bathroom.amenities.length - 4} more
                                  </Badge>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted small fst-italic">
                                No amenities listed
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Card Footer Action */}
                        <div
                          className="pt-2 mt-2 border-top d-flex justify-content-between align-items-center small fw-semibold"
                          style={{ color: '#0d9488' }}
                        >
                          <span>View all fields & details</span>
                          <span>→</span>
                        </div>
                      </Card.Body>
                    </Card>
                  </Link>
                </Col>
              );
            })}
          </Row>
        )}
      </Container>
    </div>
  );
}