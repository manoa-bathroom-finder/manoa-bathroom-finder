'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { submitReviewWithPhotoAction } from '@/lib/bathroomPhotoActions';
import { compressImage } from '@/lib/compressImage';

export interface ReviewBathroomOption {
  id: number;
  building: string;
  floor: string;
  roomNumber?: string | null;
  type?: string | null;
}

interface WriteReviewModalProps {
  bathrooms: ReviewBathroomOption[];
  defaultBathroomId?: number;
  lockBathroom?: boolean;
  buttonLabel?: string;
}

const CONDITION_TAG_OPTIONS = [
  'Sparkling Clean',
  'Well Stocked',
  'Fresh / No Odor',
  'Needs Cleaning',
  'Out of Paper Towels',
  'Out of Soap',
];

export default function WriteReviewModal({
  bathrooms,
  defaultBathroomId,
  lockBathroom = false,
  buttonLabel = '+ Write a Review',
}: WriteReviewModalProps) {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [bathroomId, setBathroomId] = useState<number>(
    defaultBathroomId ?? bathrooms[0]?.id ?? 0,
  );
  const [overallScore, setOverallScore] = useState(5);
  const [cleanliness, setCleanliness] = useState(5);
  const [odor, setOdor] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [photoLabel, setPhotoLabel] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (file: File | null) => {
    setSelectedFile(file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
    if (!file) setPhotoLabel('');
  };

  const resetAndClose = () => {
    if (submitting) return;
    setError(null);
    setComment('');
    setSelectedTags([]);
    handleFileChange(null);
    setShow(false);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('bathroomId', String(bathroomId));
      formData.append('overallScore', String(overallScore));
      formData.append('cleanliness', String(cleanliness));
      formData.append('odor', String(odor));
      formData.append('conditionTags', JSON.stringify(selectedTags));
      formData.append('comment', comment);

      if (selectedFile) {
        const compressedFile = await compressImage(selectedFile);
        formData.append('file', compressedFile);
        formData.append('photoLabel', photoLabel);
      }

      const result = await submitReviewWithPhotoAction(formData);
      if (!result.ok) {
        throw new Error(result.error);
      }

      resetAndClose();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-sm text-white fw-semibold"
        style={{ backgroundColor: '#0d9488' }}
        onClick={() => {
          setError(null);
          setShow(true);
        }}
      >
        {buttonLabel}
      </button>

      {show && (
        <div
          className="modal show d-block"
          tabIndex={-1}
          role="dialog"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-dialog-scrollable"
            role="document"
          >
            <form onSubmit={handleSubmit} className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">Write a Restroom Review</h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  disabled={submitting}
                  onClick={resetAndClose}
                />
              </div>

              <div className="modal-body">
                {error && (
                  <div className="alert alert-danger py-2 small" role="alert">
                    {error}
                  </div>
                )}

                {/* Restroom Selection */}
                <div className="mb-3">
                  <label
                    htmlFor="reviewBathroomSelect"
                    className="form-label small fw-semibold"
                  >
                    Restroom
                  </label>
                  <select
                    id="reviewBathroomSelect"
                    className="form-select form-select-sm"
                    value={bathroomId}
                    disabled={lockBathroom || submitting}
                    onChange={(e) => setBathroomId(Number(e.target.value))}
                  >
                    {bathrooms.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.building} — Floor {b.floor}
                        {b.roomNumber ? ` (Room ${b.roomNumber})` : ''}
                        {b.type ? ` — ${b.type}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Star Ratings */}
                <div className="row g-2 mb-3">
                  <div className="col-4">
                    <label
                      htmlFor="reviewOverall"
                      className="form-label small fw-semibold"
                    >
                      Overall (1–5)
                    </label>
                    <select
                      id="reviewOverall"
                      className="form-select form-select-sm"
                      value={overallScore}
                      disabled={submitting}
                      onChange={(e) => setOverallScore(Number(e.target.value))}
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          ★ {n}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-4">
                    <label
                      htmlFor="reviewCleanliness"
                      className="form-label small fw-semibold"
                    >
                      Cleanliness
                    </label>
                    <select
                      id="reviewCleanliness"
                      className="form-select form-select-sm"
                      value={cleanliness}
                      disabled={submitting}
                      onChange={(e) => setCleanliness(Number(e.target.value))}
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} / 5
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-4">
                    <label
                      htmlFor="reviewOdor"
                      className="form-label small fw-semibold"
                    >
                      Freshness
                    </label>
                    <select
                      id="reviewOdor"
                      className="form-select form-select-sm"
                      value={odor}
                      disabled={submitting}
                      onChange={(e) => setOdor(Number(e.target.value))}
                    >
                      <option value={5}>5 — Fresh & Pleasant</option>
                      <option value={4}>4 — Neutral / No Odor</option>
                      <option value={3}>3 — Slight Smell</option>
                      <option value={2}>2 — Noticeable Odor</option>
                      <option value={1}>1 — Strong Bad Odor</option>
                    </select>
                  </div>
                </div>

                {/* Condition Tags */}
                <div className="mb-3">
                  <div className="form-label small fw-semibold">
                    Quick Tags (optional)
                  </div>
                  <div className="d-flex flex-wrap gap-1">
                    {CONDITION_TAG_OPTIONS.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          disabled={submitting}
                          onClick={() => toggleTag(tag)}
                          className={`btn btn-sm ${
                            active ? 'btn-dark' : 'btn-outline-secondary'
                          }`}
                          style={{ fontSize: '0.75rem' }}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Comment */}
                <div className="mb-3">
                  <label
                    htmlFor="reviewCommentInput"
                    className="form-label small fw-semibold"
                  >
                    Comment
                  </label>
                  <textarea
                    id="reviewCommentInput"
                    rows={3}
                    className="form-control form-control-sm"
                    placeholder="Share details about cleanliness, supplies, or accessibility..."
                    value={comment}
                    disabled={submitting}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </div>

                {/* Optional Photo Upload + Label */}
                <div className="border rounded p-3 bg-light">
                  <label
                    htmlFor="reviewPhotoFileInput"
                    className="form-label small fw-semibold mb-1"
                  >
                    Attach a Photo (Optional — JPG, PNG, WebP, max 5 MB)
                  </label>
                  <input
                    id="reviewPhotoFileInput"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="form-control form-control-sm mb-2"
                    disabled={submitting}
                    onChange={(e) =>
                      handleFileChange(e.target.files?.[0] ?? null)
                    }
                  />

                  <label
                    htmlFor="reviewPhotoLabelInput"
                    className="form-label small fw-semibold mb-1"
                  >
                    Photo Label
                  </label>
                  <input
                    id="reviewPhotoLabelInput"
                    type="text"
                    maxLength={80}
                    className="form-control form-control-sm"
                    placeholder="e.g., Sink area, Entrance door, Stall #1"
                    value={photoLabel}
                    disabled={submitting || !selectedFile}
                    onChange={(e) => setPhotoLabel(e.target.value)}
                  />

                  {previewUrl && (
                    <div className="mt-2 text-center">
                      <img
                        src={previewUrl}
                        alt="Photo preview"
                        className="img-fluid rounded border"
                        style={{ maxHeight: '160px', objectFit: 'contain' }}
                      />
                      <div>
                        <button
                          type="button"
                          className="btn btn-link btn-sm text-danger p-0 mt-1"
                          disabled={submitting}
                          onClick={() => handleFileChange(null)}
                        >
                          Remove photo
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={submitting}
                  onClick={resetAndClose}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-sm text-white fw-semibold"
                  style={{ backgroundColor: '#0d9488' }}
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Post Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}