import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getFacilityHours } from '@/lib/restroomHours';
import { auth } from '@/lib/auth';
import BathroomPhotoGallery, {
  BathroomPhotoItem,
} from '@/components/bathroom/BathroomPhotoGallery';
import BathroomContributionForms from '@/components/bathroom/BathroomContributionForms';

export const dynamic = 'force-dynamic';

interface BathroomDetailPageProps {
  params: Promise<{ id: string }> | { id: string };
}

export default async function BathroomDetailPage({
  params,
}: BathroomDetailPageProps) {
  const { id } = await Promise.resolve(params);
  const bathroomId = Number(id);

  if (!Number.isInteger(bathroomId) || bathroomId <= 0) {
    notFound();
  }

  const bathroom = await prisma.bathroom.findUnique({
    where: { id: bathroomId },
    include: {
      reviews: {
        where: { status: 'APPROVED' },
        orderBy: { createdAt: 'desc' },
      },
      conditionReports: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      photos: {
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { email: true } },
        },
      },
    },
  });

  if (!bathroom) {
    notFound();
  }

  const session = await auth();
  const userWithRole = session?.user as
    | { email?: string; randomKey?: string; role?: string }
    | undefined;
  const role = userWithRole?.randomKey ?? userWithRole?.role;
  const isSignedIn = Boolean(session?.user?.email);
  const isAdmin = isSignedIn && role === 'ADMIN';

  const trackedUrls = new Set(bathroom.photos.map((p) => p.url));
  const legacyUrls = Array.from(
    new Set([
      ...(bathroom.imageUrl ? [bathroom.imageUrl] : []),
      ...(bathroom.imageUrls ?? []),
    ]),
  ).filter((url) => !trackedUrls.has(url));

  const galleryPhotos: BathroomPhotoItem[] = [
    ...bathroom.photos.map((p) => ({
      id: p.id,
      url: p.url,
      label: p.label,
      uploadedBy: p.user.email,
      createdAt: p.createdAt.toISOString(),
    })),
    ...legacyUrls.map((url) => ({
      url,
      label: null,
      uploadedBy: 'Campus Staff / Legacy',
      createdAt: null,
    })),
  ];

  const facilityHours =
    bathroom.openingTime || bathroom.closingTime
      ? undefined
      : getFacilityHours(bathroom);

  const reviewCount = bathroom.reviews.length;
  const avgOverall =
    reviewCount > 0
      ? (
          bathroom.reviews.reduce((sum, r) => sum + r.overallScore, 0) /
          reviewCount
        ).toFixed(1)
      : null;
  const avgCleanliness =
    reviewCount > 0
      ? (
          bathroom.reviews.reduce((sum, r) => sum + r.cleanliness, 0) /
          reviewCount
        ).toFixed(1)
      : null;
  const avgOdor =
    reviewCount > 0
      ? (
          bathroom.reviews.reduce((sum, r) => sum + r.odor, 0) / reviewCount
        ).toFixed(1)
      : null;

  return (
    <div className="bg-light min-vh-100 py-4 pb-5">
      <div className="container" style={{ maxWidth: '1000px' }}>
        {/* Back Navigation */}
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <Link
            href="/bathroom"
            className="text-decoration-none fw-semibold small"
            style={{ color: '#0d9488' }}
          >
            ← Back to All Bathrooms
          </Link>

          {isAdmin && (
            <Link
              href={`/admin?edit=${bathroom.id}`}
              className="btn btn-outline-primary btn-sm"
            >
              Edit Restroom
            </Link>
          )}
        </div>

        {/* Photo Gallery & Admin Single-Image Delete */}
        <BathroomPhotoGallery
          bathroomId={bathroom.id}
          building={bathroom.building}
          floor={bathroom.floor}
          photos={galleryPhotos}
          isAdmin={isAdmin}
        />

        {/* Main Bathroom Detail Card */}
        <div className="card border shadow-sm overflow-hidden mb-4">
          <div className="card-body p-4 p-md-5">
            {/* Title & Status Badges */}
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 pb-3 mb-4 border-bottom">
              <div>
                <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <span className="badge bg-secondary font-monospace">
                    ID #{bathroom.id}
                  </span>
                  <span className="badge bg-light text-dark border">
                    {bathroom.type}
                  </span>
                  <span
                    className={`badge ${
                      bathroom.isAccessible ? 'bg-success' : 'bg-secondary'
                    }`}
                  >
                    {bathroom.isAccessible
                      ? 'ADA Accessible'
                      : 'Not ADA Listed'}
                  </span>
                </div>
                <h1 className="h2 fw-bold mb-1">{bathroom.building}</h1>
                <p className="text-secondary mb-0">
                  Floor <strong>{bathroom.floor}</strong> • Room{' '}
                  <strong>{bathroom.roomNumber || 'N/A'}</strong>
                </p>
              </div>

              {/* Community Score Summary */}
              <div className="text-md-end bg-light border rounded-3 px-3 py-2">
                <div className="small text-muted fw-semibold">
                  Community Rating
                </div>
                {avgOverall !== null ? (
                  <>
                    <div className="h4 fw-bold text-dark mb-0">
                      ★ {avgOverall} / 5.0
                    </div>
                    <div className="small text-secondary">
                      Cleanliness: {avgCleanliness}/5 • Odor: {avgOdor}/5 (
                      {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
                    </div>
                  </>
                ) : (
                  <div className="small text-muted fst-italic">
                    No approved reviews yet
                  </div>
                )}
              </div>
            </div>

            {/* Complete Field Breakdown */}
            <h2 className="h5 fw-bold mb-3">All Bathroom Fields</h2>
            <div className="table-responsive mb-2">
              <table className="table table-bordered align-middle mb-0">
                <tbody>
                  <tr>
                    <th
                      className="bg-light text-secondary"
                      style={{ width: '220px' }}
                    >
                      Building
                    </th>
                    <td className="fw-semibold">{bathroom.building}</td>
                  </tr>
                  <tr>
                    <th className="bg-light text-secondary">Floor</th>
                    <td>{bathroom.floor}</td>
                  </tr>
                  <tr>
                    <th className="bg-light text-secondary">Room Number</th>
                    <td>{bathroom.roomNumber || 'N/A'}</td>
                  </tr>
                  <tr>
                    <th className="bg-light text-secondary">Hours</th>
                    <td>
                      <p className="small text-secondary mb-2">
                        {facilityHours
                          ? facilityHours.label
                          : 'Restroom hours'}
                        {' • Hawaiʻi time'}
                      </p>
                      <table className="table table-sm mb-0">
                        <thead>
                          <tr>
                            <th scope="col">Days</th>
                            <th scope="col">Opening Time</th>
                            <th scope="col">Closing Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {facilityHours ? (
                            facilityHours.schedule.map(
                              ([days, opens, closes]) => (
                                <tr key={days}>
                                  <th scope="row" className="fw-normal">
                                    {days}
                                  </th>
                                  <td>{opens}</td>
                                  <td>{closes}</td>
                                </tr>
                              ),
                            )
                          ) : (
                            <tr>
                              <td>—</td>
                              <td>{bathroom.openingTime || 'Unavailable'}</td>
                              <td>{bathroom.closingTime || 'Unavailable'}</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                      {facilityHours &&
                        (facilityHours.note || facilityHours.source) && (
                          <p className="small text-secondary mt-2 mb-0">
                            {facilityHours.note}{' '}
                            {facilityHours.source && (
                              <a href={facilityHours.source}>
                                Check official hours
                              </a>
                            )}
                          </p>
                        )}
                    </td>
                  </tr>
                  <tr>
                    <th className="bg-light text-secondary">Restroom Type</th>
                    <td>{bathroom.type}</td>
                  </tr>
                  <tr>
                    <th className="bg-light text-secondary">Stall Count</th>
                    <td>
                      {bathroom.stallCount === null
                        ? 'Unknown'
                        : `${bathroom.stallCount} ${
                            bathroom.stallCount === 1 ? 'stall' : 'stalls'
                          }`}
                    </td>
                  </tr>
                  <tr>
                    <th className="bg-light text-secondary">Last Renovated</th>
                    <td>{bathroom.lastRenovated ?? 'Unknown'}</td>
                  </tr>
                  <tr>
                    <th className="bg-light text-secondary">ADA Accessible</th>
                    <td>
                      {bathroom.isAccessible === null
                        ? 'Unknown'
                        : bathroom.isAccessible
                          ? 'Yes'
                          : 'No'}
                    </td>
                  </tr>
                  <tr>
                    <th className="bg-light text-secondary">Amenities</th>
                    <td>
                      {bathroom.amenities.length > 0 ? (
                        <div className="d-flex flex-wrap gap-1">
                          {bathroom.amenities.map((amenity) => (
                            <span
                              key={amenity}
                              className="badge bg-light text-dark border px-2 py-1 fw-medium"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted fst-italic">
                          None listed
                        </span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <th className="bg-light text-secondary">Notes</th>
                    <td>
                      {bathroom.notes || (
                        <span className="text-muted fst-italic">
                          No additional notes.
                        </span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Review & Correction Forms */}
        {session?.user?.email ? (
          <BathroomContributionForms
            userEmail={session.user.email}
            bathroom={{
              id: bathroom.id,
              building: bathroom.building,
              floor: bathroom.floor,
              roomNumber: bathroom.roomNumber,
              type: bathroom.type,
              stallCount: bathroom.stallCount,
              lastRenovated: bathroom.lastRenovated,
              isAccessible: bathroom.isAccessible,
              amenities: bathroom.amenities,
              notes: bathroom.notes,
            }}
          />
        ) : (
          <div className="alert alert-light border mb-4">
            <Link href="/auth/signin">Sign in</Link> to write a review or
            suggest a correction for this restroom.
          </div>
        )}

        {/* Reviews & Live Condition Reports */}
        <div className="row g-4">
          <div className="col-12 col-lg-6">
            <div className="card border shadow-sm h-100">
              <div className="card-header bg-white d-flex justify-content-between align-items-center">
                <span className="fw-bold">
                  Approved Community Reviews ({reviewCount})
                </span>
              </div>
              {bathroom.reviews.length === 0 ? (
                <div className="card-body text-muted small">
                  No approved reviews for this location yet.
                </div>
              ) : (
                <ul className="list-group list-group-flush">
                  {bathroom.reviews.map((review) => (
                    <li key={review.id} className="list-group-item py-3">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="badge bg-warning text-dark">
                          ★ {review.overallScore}/5
                        </span>
                        <small className="text-muted">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </small>
                      </div>
                      <div className="small text-secondary mb-1">
                        Cleanliness: <strong>{review.cleanliness}/5</strong> •
                        Odor: <strong>{review.odor}/5</strong>
                      </div>
                      {review.comment && (
                        <p className="small mb-0 text-dark">{review.comment}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="col-12 col-lg-6">
            <div className="card border shadow-sm h-100">
              <div className="card-header bg-white fw-bold">
                Recent Condition Reports ({bathroom.conditionReports.length})
              </div>
              {bathroom.conditionReports.length === 0 ? (
                <div className="card-body text-muted small">
                  No live condition reports submitted yet.
                </div>
              ) : (
                <ul className="list-group list-group-flush">
                  {bathroom.conditionReports.map((report) => (
                    <li key={report.id} className="list-group-item py-3">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="badge bg-info text-dark">
                          {report.condition}
                        </span>
                        <small className="text-muted">
                          {new Date(report.createdAt).toLocaleString()}
                        </small>
                      </div>
                      {report.note && (
                        <p className="small mb-0 text-dark">{report.note}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}