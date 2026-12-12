
'use client';

import { useState } from 'react';
import { Button, Col, Form, Modal, Row } from 'react-bootstrap';
import { AdminRestroom, RestroomFormValues, UH_MANOA_BUILDINGS } from '@/types/admin';
import dynamic from 'next/dynamic';
interface RestroomFormModalProps {
  show: boolean;
  editingRestroom: AdminRestroom | null;
  onHide: () => void;
  onSave: (values: RestroomFormValues) => void;
}

const AMENITY_OPTIONS = [
  'ADA Accessible',
  'Baby Changing Station',
  'Touchless Faucets',
  'Single Occupancy Lock',
  'Menstrual Product Dispenser',
];

const LocationPickerMap = dynamic(
  () => import('./LocationPickerMap'),
  { ssr: false },
);
export default function RestroomFormModal({
  show,
  editingRestroom,
  onHide,
  onSave,
}: RestroomFormModalProps) {
  const [building, setBuilding] = useState(editingRestroom?.building ?? '');
  const [floor, setFloor] = useState(editingRestroom?.floor ?? '1');
  const [roomNumber, setRoomNumber] = useState(editingRestroom?.roomNumber ?? '');
  const [type, setType] = useState<AdminRestroom['type']>(
    editingRestroom?.type ?? 'Multi-Stall (Men & Women)',
  );
  const [stallCount, setStallCount] = useState<number | null>(editingRestroom ? editingRestroom.stallCount : 4);
  const [lastRenovated, setLastRenovated] = useState(
    editingRestroom?.lastRenovated ? String(editingRestroom.lastRenovated) : '',
  );
  const [isAccessible, setIsAccessible] = useState<boolean | null>(editingRestroom ? editingRestroom.isAccessible : true);
  const [amenities, setAmenities] = useState<string[]>(
    editingRestroom?.amenities ?? ['ADA Accessible'],
  );
  const [notes, setNotes] = useState(editingRestroom?.notes ?? '');

  const [openingTime, setOpeningTime] = useState(
    editingRestroom?.openingTime ?? '',
  );

  const [closingTime, setClosingTime] = useState(
    editingRestroom?.closingTime ?? '',
  );
  const [latitude, setLatitude] = useState(
    editingRestroom?.latitude != null ? String(editingRestroom.latitude) : '',
  );
  const [longitude, setLongitude] = useState(
    editingRestroom?.longitude != null ? String(editingRestroom.longitude) : '',
  );

  const handleLocationSelect = (lat: number, lng: number) => {
  setLatitude(lat.toFixed(7));
  setLongitude(lng.toFixed(7));
};


  const toggleAmenity = (item: string) => {
    setAmenities((prev) => {
      const updated = prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item];
      if (item === 'ADA Accessible') {
        setIsAccessible(updated.includes('ADA Accessible'));
      }
      return updated;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!building.trim()) return;

    const lat = latitude.trim() ? Number(latitude) : null;
    const lng = longitude.trim() ? Number(longitude) : null;

    if (
      (lat !== null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) ||
      (lng !== null && (!Number.isFinite(lng) || lng < -180 || lng > 180))
    ) {
      alert('Please enter valid coordinates. Latitude: -90 to 90; Longitude: -180 to 180.');
      return;
    }

    onSave({
      id: editingRestroom?.id,
      building: building.trim(),
      floor: floor.trim() || '1',
      roomNumber: roomNumber.trim(),
      type,
      stallCount,
      lastRenovated: lastRenovated.trim(),
      isAccessible,
      amenities,
      notes: notes.trim(),
      openingTime: openingTime.trim(),
      closingTime: closingTime.trim(),
      latitude: latitude.trim(),
      longitude: longitude.trim(),
      
    });
    onHide();
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton className="bg-dark text-white">
          <Modal.Title className="fs-5 fw-bold">
            <i className="fa-solid fa-restroom me-2 text-info" />
            {editingRestroom
              ? `Edit Restroom: ${editingRestroom.building}`
              : 'Register New Campus Restroom'}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body className="p-4">
          <Row className="g-3">
            <Col md={6}>
              <Form.Label className="fw-semibold small">
                Campus Building <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                list="uh-buildings-list"
                placeholder="e.g., Hamilton Library"
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                required
              />
              <datalist id="uh-buildings-list">
                {UH_MANOA_BUILDINGS.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </Col>

            <Col md={3}>
              <Form.Label className="fw-semibold small">
                Floor <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                placeholder="e.g., 2 or B1"
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                required
              />
            </Col>

            <Col md={3}>
              <Form.Label className="fw-semibold small">Room Number</Form.Label>
              <Form.Control
                type="text"
                placeholder="e.g., 204"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label className="fw-semibold small">Opening Time</Form.Label>
              <Form.Control
                type="time"
                value={openingTime}
                onChange={(e) => setOpeningTime(e.target.value)}
              />
            </Col>

            <Col md={6}>
              <Form.Label className="fw-semibold small">Closing Time</Form.Label>
              <Form.Control
                type="time"
                value={closingTime}
                onChange={(e) => setClosingTime(e.target.value)}
              />
            </Col>
            <Col md={6}>
              <Form.Label className="fw-semibold small">Latitude</Form.Label>
              <Form.Control
                type="number"
                step="any"
                min={-90}
                max={90}
                placeholder="e.g., 21.298476"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
              />
            </Col>

            <Col md={6}>
              <Form.Label className="fw-semibold small">Longitude</Form.Label>
              <Form.Control
                type="number"
                step="any"
                min={-180}
                max={180}
                placeholder="e.g., -157.817423"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
              />
            </Col>
            <Col xs={12}>
              <Form.Label className="fw-semibold small">
                Select Restroom Location
              </Form.Label>

              <p className="text-muted small mb-2">
                Click on the map to select the restroom location. You can also drag
                the pin to adjust its position. The coordinates above will update
                automatically.
              </p>

              <LocationPickerMap
                latitude={
                  latitude.trim() !== '' && Number.isFinite(Number(latitude))
                    ? Number(latitude)
                    : null
                }
                longitude={
                  longitude.trim() !== '' && Number.isFinite(Number(longitude))
                    ? Number(longitude)
                    : null
                }
                onLocationSelect={handleLocationSelect}
              />
            </Col>
            <Col md={6}>
              <Form.Label className="fw-semibold small">Restroom Type</Form.Label>
              <Form.Select
                value={type}
                onChange={(e) => setType(e.target.value as AdminRestroom['type'])}
              >
                <option value="Multi-Stall (Men & Women)">Multi-Stall (Men & Women)</option>
                <option value="All-Gender / Single-Stall">All-Gender / Single-Stall</option>
                <option value="Men">Men&apos;s Only</option>
                <option value="Women">Women&apos;s Only</option>
              </Form.Select>
            </Col>

            <Col md={3}>
              <Form.Label className="fw-semibold small">Stall Count</Form.Label>
              <Form.Control
                type="number"
                min={1}
                max={30}
                value={stallCount ?? ""}
                placeholder="Unknown"
                onChange={(e) => setStallCount(e.target.value ? Number(e.target.value) : null)}
              />
            </Col>

            <Col md={3}>
              <Form.Label className="fw-semibold small">Last Renovated (Year)</Form.Label>
              <Form.Control
                type="number"
                min={1960}
                max={2026}
                placeholder="e.g., 2023"
                value={lastRenovated}
                onChange={(e) => setLastRenovated(e.target.value)}
              />
            </Col>

            <Col xs={12}>
              <Form.Label className="fw-semibold small d-block">
                Accessibility & Amenities
              </Form.Label>
              <div className="d-flex flex-wrap gap-3 bg-light p-3 rounded border">
                {AMENITY_OPTIONS.map((item) => (
                  <Form.Check
                    key={item}
                    type="checkbox"
                    id={`amenity-${item}`}
                    label={item}
                    checked={amenities.includes(item)}
                    onChange={() => toggleAmenity(item)}
                  />
                ))}
              </div>
            </Col>

            <Col xs={12}>
              <Form.Label className="fw-semibold small">Wayfinding / Admin Notes</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                placeholder="Landmark directions, elevator proximity, or keycode notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer className="bg-light">
          <Button variant="outline-secondary" onClick={onHide}>
            Cancel
          </Button>
          <Button type="submit" className="btn-brand-teal text-white fw-semibold">
            <i className="fa-solid fa-check me-1" />
            {editingRestroom ? 'Save Changes' : 'Add Restroom'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}
