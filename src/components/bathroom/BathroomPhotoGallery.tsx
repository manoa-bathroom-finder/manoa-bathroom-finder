'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { deleteBathroomImageAction } from '@/lib/adminActions';

export interface BathroomPhotoItem {
  id?: number;
  url: string;
  label: string | null;
  uploadedBy: string;
  createdAt: string | null;
}

interface BathroomPhotoGalleryProps {
  bathroomId: number;
  building: string;
  floor: string;
  photos?: BathroomPhotoItem[];
  isAdmin: boolean;
}

export default function BathroomPhotoGallery({
  bathroomId,
  building,
  floor,
  photos = [],
  isAdmin,
}: BathroomPhotoGalleryProps) {
  const router = useRouter();
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<BathroomPhotoItem | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const handleDeleteSingleImage = async (photo: BathroomPhotoItem) => {
    const confirmed = window.confirm(
      'Delete this specific photo? All other photos for this restroom will remain.',
    );
    if (!confirmed) return;

    const key = photo.id ? `id-${photo.id}` : photo.url;
    setDeletingKey(key);
    setError(null);

    try {
      await deleteBathroomImageAction(bathroomId, {
        photoId: photo.id,
        url: photo.url,
      });
      if (lightboxPhoto?.url === photo.url) {
        setLightboxPhoto(null);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete photo.');
    } finally {
      setDeletingKey(null);
    }
  };

  return (
    <div className="card border shadow-sm mb-4">
      <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
        <div className="d-flex align-items-center gap-2">
          <span className="fw-bold">Restroom Photos</span>
          <span className="badge bg-secondary">{photos.length}</span>
        </div>
        <span className="small text-muted">
          Attach photos when writing a review
        </span>
      </div>

      <div className="card-body">
        {error && (
          <div
            className="alert alert-danger alert-dismissible fade show py-2 small"
            role="alert"
          >
            {error}
            <button
              type="button"
              className="btn-close btn-sm"
              aria-label="Close"
              onClick={() => setError(null)}
            />
          </div>
        )}

        {photos.length === 0 ? (
          <p className="text-muted small fst-italic mb-0">
            No photos uploaded for this restroom yet.
          </p>
        ) : (
          <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 g-3">
            {photos.map((photo, idx) => {
              const key = photo.id ? `id-${photo.id}` : photo.url;
              return (
                <div key={key} className="col">
                  <div className="card h-100 border">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setLightboxPhoto(photo)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setLightboxPhoto(photo);
                        }
                      }}
                      style={{
                        height: '190px',
                        overflow: 'hidden',
                        cursor: 'pointer',
                      }}
                    >
                      <img
                        src={photo.url}
                        alt={
                          photo.label ||
                          `${building} Floor ${floor} restroom photo ${idx + 1}`
                        }
                        className="w-100 h-100"
                        style={{ objectFit: 'cover' }}
                      />
                    </div>

                    <div className="card-body py-2 px-3">
                      <div className="fw-semibold small text-dark text-truncate">
                        {photo.label || (
                          <span className="text-muted fst-italic fw-normal">
                            No label
                          </span>
                        )}
                      </div>
                      <div
                        className="text-muted mt-1"
                        style={{ fontSize: '0.75rem' }}
                      >
                        <div>Posted by: {photo.uploadedBy}</div>
                        {photo.createdAt && (
                          <div>
                            {new Date(photo.createdAt).toLocaleDateString(
                              undefined,
                              {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              },
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="card-footer bg-white d-flex justify-content-between align-items-center py-2">
                        <span className="small text-muted">
                          Photo #{idx + 1}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          disabled={deletingKey === key}
                          onClick={() => handleDeleteSingleImage(photo)}
                        >
                          {deletingKey === key ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Full-Size Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="modal show d-block"
          tabIndex={-1}
          role="dialog"
          onClick={() => setLightboxPhoto(null)}
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)' }}
        >
          <div
            className="modal-dialog modal-lg modal-dialog-centered"
            role="document"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header">
                <div>
                  <h5 className="modal-title fw-bold mb-0">
                    {lightboxPhoto.label || `${building} — Floor ${floor}`}
                  </h5>
                  <small className="text-muted">
                    Posted by {lightboxPhoto.uploadedBy}
                    {lightboxPhoto.createdAt
                      ? ` • ${new Date(
                          lightboxPhoto.createdAt,
                        ).toLocaleDateString()}`
                      : ''}
                  </small>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setLightboxPhoto(null)}
                />
              </div>
              <div className="modal-body bg-dark text-center p-2">
                <img
                  src={lightboxPhoto.url}
                  alt={
                    lightboxPhoto.label ||
                    `${building} Floor ${floor} enlarged view`
                  }
                  className="img-fluid"
                  style={{ maxHeight: '75vh' }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}