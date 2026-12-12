'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { submitReviewWithPhotoAction } from '@/lib/bathroomPhotoActions';
import { submitBathroomRequestAction } from '@/lib/dashboardActions';
import { compressImage } from '@/lib/compressImage';

interface Props {
  userEmail: string;
  bathroom: {
    id: number;
    building: string;
    floor: string;
    roomNumber: string | null;
    type: string;
    stallCount: number | null;
    isAccessible: boolean | null;
    amenities: string[];
    notes: string | null;
  };
}

const CONDITION_TAGS = [
  'Clean Sinks',
  'Stocked Paper',
  'Soap Full',
  'Good Ventilation',
  'ADA Accessible',
  'Needs Cleaning',
];

export default function BathroomContributionForms({
  userEmail,
  bathroom,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeForm, setActiveForm] = useState<'review' | 'correction' | null>(
    null,
  );
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'danger';
    text: string;
  } | null>(null);

  const locationLabel = `${bathroom.building} — Floor ${bathroom.floor}${
    bathroom.roomNumber ? `, Room ${bathroom.roomNumber}` : ''
  }`;

  const handleReviewSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    formData.set('bathroomId', String(bathroom.id));
    formData.set(
      'conditionTags',
      JSON.stringify(formData.getAll('conditionTag').map(String)),
    );

    setFeedback(null);
    startTransition(async () => {
      try {
        const rawFile = formData.get('file');
        if (rawFile instanceof File && rawFile.size > 0) {
          const compressedFile = await compressImage(rawFile);
          formData.set('file', compressedFile);
        }

        const result = await submitReviewWithPhotoAction(formData);
        if (!result.ok) {
          throw new Error(result.error);
        }

        form.reset();
        setActiveForm(null);
        setFeedback({
          type: 'success',
          text: 'Your review was posted!',
        });
        router.refresh();
      } catch (error) {
        setFeedback({
          type: 'danger',
          text:
            error instanceof Error
              ? error.message
              : 'Could not submit your review.',
        });
      }
    });
  };

  const handleCorrectionSubmit = (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    setFeedback(null);
    startTransition(async () => {
      try {
        await submitBathroomRequestAction(userEmail, {
          requestType: 'CORRECTION',
          bathroomId: bathroom.id,
          building: String(formData.get('building') ?? ''),
          floor: String(formData.get('floor') ?? ''),
          roomNumber: String(formData.get('roomNumber') ?? ''),
          type: String(formData.get('type') ?? ''),
          stallCount: Number(formData.get('stallCount')),
          isAccessible: formData.get('isAccessible') === 'on',
          amenities: String(formData.get('amenities') ?? '')
            .split(',')
            .map((amenity) => amenity.trim())
            .filter(Boolean),
          notes: String(formData.get('notes') ?? ''),
          openingTime: String(formData.get('openingTime') ?? ''),
          closingTime: String(formData.get('closingTime') ?? ''),
        });

        form.reset();
        setActiveForm(null);
        setFeedback({
          type: 'success',
          text: 'Correction request sent for admin approval. The listing will change only after approval.',
        });
        router.refresh();
      } catch (error) {
        setFeedback({
          type: 'danger',
          text:
            error instanceof Error
              ? error.message
              : 'Could not submit your correction.',
        });
      }
    });
  };

  return (
    <section className="card border shadow-sm mb-4" aria-label="Contribute">
      <div className="card-body p-4">
        <h2 className="h5 fw-bold">Help improve this restroom listing</h2>
        <p className="small text-secondary">{locationLabel}</p>

        {feedback && (
          <div className={`alert alert-${feedback.type}`} role="alert">
            {feedback.text}
          </div>
        )}

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn text-white fw-semibold"
            style={{ backgroundColor: '#0d9488' }}
            disabled={isPending}
            aria-expanded={activeForm === 'review'}
            aria-controls="bathroom-review-form"
            onClick={() =>
              setActiveForm(activeForm === 'review' ? null : 'review')
            }
          >
            Write a Review
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary fw-semibold"
            disabled={isPending}
            aria-expanded={activeForm === 'correction'}
            aria-controls="bathroom-correction-form"
            onClick={() =>
              setActiveForm(
                activeForm === 'correction' ? null : 'correction',
              )
            }
          >
            Suggest a Correction
          </button>
        </div>

        {activeForm === 'review' && (
          <form
            id="bathroom-review-form"
            className="mt-4"
            onSubmit={handleReviewSubmit}
          >
            <h3 className="h6 fw-bold">Write a Review</h3>
            <fieldset disabled={isPending}>
              <div className="row g-3 mb-3">
                <div className="col-sm-4">
                  <label htmlFor="detail-overallScore" className="form-label">
                    Overall (1–5)
                  </label>
                  <select
                    id="detail-overallScore"
                    name="overallScore"
                    className="form-select"
                    defaultValue="5"
                  >
                    {[5, 4, 3, 2, 1].map((score) => (
                      <option key={score} value={score}>
                        {score} / 5
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-sm-4">
                  <label htmlFor="detail-cleanliness" className="form-label">
                    Cleanliness (1–5)
                  </label>
                  <select
                    id="detail-cleanliness"
                    name="cleanliness"
                    className="form-select"
                    defaultValue="5"
                  >
                    {[5, 4, 3, 2, 1].map((score) => (
                      <option key={score} value={score}>
                        {score} / 5
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-sm-4">
                  <label htmlFor="detail-odor" className="form-label">
                    Freshness (1–5)
                  </label>
                  <select
                    id="detail-odor"
                    name="odor"
                    className="form-select"
                    defaultValue="5"
                  >
                    <option value={5}>5 — Fresh & Pleasant</option>
                    <option value={4}>4 — Neutral / No Odor</option>
                    <option value={3}>3 — Slight Smell</option>
                    <option value={2}>2 — Noticeable Odor</option>
                    <option value={1}>1 — Strong Bad Odor</option>
                  </select>
                </div>
              </div>

              <fieldset className="mb-3">
                <legend className="fs-6">Condition Tags</legend>
                <div className="d-flex flex-wrap gap-3">
                  {CONDITION_TAGS.map((tag, index) => (
                    <div className="form-check" key={tag}>
                      <input
                        id={`detail-tag-${index}`}
                        name="conditionTag"
                        type="checkbox"
                        value={tag}
                        className="form-check-input"
                      />
                      <label
                        htmlFor={`detail-tag-${index}`}
                        className="form-check-label"
                      >
                        {tag}
                      </label>
                    </div>
                  ))}
                </div>
              </fieldset>

              <div className="mb-3">
                <label htmlFor="detail-comment" className="form-label">
                  Comment
                </label>
                <textarea
                  id="detail-comment"
                  name="comment"
                  rows={3}
                  className="form-control"
                  placeholder="Share details about this restroom."
                />
              </div>

              <div className="mb-3">
                <label htmlFor="detail-photo" className="form-label">
                  Photo (optional — JPG, PNG, WebP, max 5 MB)
                </label>
                <input
                  id="detail-photo"
                  name="file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="form-control"
                />
              </div>

              <div className="mb-3">
                <label htmlFor="detail-photo-label" className="form-label">
                  Photo Label (optional)
                </label>
                <input
                  id="detail-photo-label"
                  name="photoLabel"
                  maxLength={80}
                  className="form-control"
                  placeholder="e.g., Entrance or sink counter"
                />
              </div>

              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-dark">
                  {isPending ? 'Submitting...' : 'Submit Review'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setActiveForm(null)}
                >
                  Cancel
                </button>
              </div>
            </fieldset>
          </form>
        )}

        {activeForm === 'correction' && (
          <form
            id="bathroom-correction-form"
            className="mt-4"
            onSubmit={handleCorrectionSubmit}
          >
            <h3 className="h6 fw-bold">Suggest a Correction</h3>
            <p className="small text-secondary">
              Update the fields below. An administrator will review your
              suggestion before changing the listing.
            </p>

            <fieldset disabled={isPending}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="detail-building" className="form-label">
                    Building
                  </label>
                  <input
                    id="detail-building"
                    name="building"
                    className="form-control"
                    defaultValue={bathroom.building}
                    required
                  />
                </div>
                <div className="col-md-3">
                  <label htmlFor="detail-floor" className="form-label">
                    Floor
                  </label>
                  <input
                    id="detail-floor"
                    name="floor"
                    className="form-control"
                    defaultValue={bathroom.floor}
                    required
                  />
                </div>
                <div className="col-md-3">
                  <label htmlFor="detail-room" className="form-label">
                    Room Number
                  </label>
                  <input
                    id="detail-room"
                    name="roomNumber"
                    className="form-control"
                    defaultValue={bathroom.roomNumber ?? ''}
                  />
                </div>
                <div className="col-md-6">
                  <label htmlFor="detail-type" className="form-label">
                    Restroom Type
                  </label>
                  <select
                    id="detail-type"
                    name="type"
                    className="form-select"
                    defaultValue={bathroom.type}
                  >
                    {Array.from(
                      new Set([
                        bathroom.type,
                        'Multi-Stall (Men & Women)',
                        'Single-Stall / Gender-Neutral',
                        'Men Only',
                        'Women Only',
                      ]),
                    ).map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3">
                  <label htmlFor="detail-stalls" className="form-label">
                    Stall Count
                  </label>
                  <input
                    id="detail-stalls"
                    name="stallCount"
                    type="number"
                    min={1}
                    className="form-control"
                    defaultValue={bathroom.stallCount ?? 1}
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <label htmlFor="detail-opening" className="form-label">
                    Suggested Opening Time
                  </label>
                  <input
                    id="detail-opening"
                    name="openingTime"
                    type="time"
                    className="form-control"
                    aria-describedby="detail-hours-help"
                  />
                </div>
                <div className="col-sm-6">
                  <label htmlFor="detail-closing" className="form-label">
                    Suggested Closing Time
                  </label>
                  <input
                    id="detail-closing"
                    name="closingTime"
                    type="time"
                    className="form-control"
                    aria-describedby="detail-hours-help"
                  />
                </div>
              </div>

              <p id="detail-hours-help" className="small text-secondary mt-2">
                Hawaiʻi time. Leave hours blank to suggest no change.
              </p>

              <div className="form-check mb-3">
                <input
                  id="detail-accessible"
                  name="isAccessible"
                  type="checkbox"
                  className="form-check-input"
                  defaultChecked={bathroom.isAccessible ?? false}
                />
                <label
                  htmlFor="detail-accessible"
                  className="form-check-label"
                >
                  ADA Accessible
                </label>
              </div>

              <div className="mb-3">
                <label htmlFor="detail-amenities" className="form-label">
                  Amenities (separate with commas)
                </label>
                <input
                  id="detail-amenities"
                  name="amenities"
                  className="form-control"
                  defaultValue={bathroom.amenities.join(', ')}
                />
              </div>

              <div className="mb-3">
                <label htmlFor="detail-notes" className="form-label">
                  Additional Notes / Directions
                </label>
                <textarea
                  id="detail-notes"
                  name="notes"
                  rows={3}
                  className="form-control"
                  defaultValue={bathroom.notes ?? ''}
                />
              </div>

              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-dark">
                  {isPending ? 'Sending...' : 'Submit for Admin Approval'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setActiveForm(null)}
                >
                  Cancel
                </button>
              </div>
            </fieldset>
          </form>
        )}
      </div>
    </section>
  );
}