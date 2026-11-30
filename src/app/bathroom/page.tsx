import { prisma } from '@/lib/prisma';
import BathroomDirectoryClient, {
  BathroomCardData,
} from '@/components/bathroom/BathroomDirectoryClient';

export const dynamic = 'force-dynamic';

export default async function BathroomsPage() {
  const bathrooms = await prisma.bathroom.findMany({
    orderBy: [{ building: 'asc' }, { floor: 'asc' }],
    include: {
      reviews: {
        where: { status: 'APPROVED' },
        select: {
          overallScore: true,
          cleanliness: true,
          odor: true,
        },
      },
      conditionReports: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          condition: true,
          createdAt: true,
        },
      },
    },
  });

  const serializedBathrooms: BathroomCardData[] = bathrooms.map((b) => {
    const reviewCount = b.reviews.length;
    const avgOverall =
      reviewCount > 0
        ? Number(
            (
              b.reviews.reduce((sum, r) => sum + r.overallScore, 0) / reviewCount
            ).toFixed(1)
          )
        : null;
    const avgCleanliness =
      reviewCount > 0
        ? Number(
            (
              b.reviews.reduce((sum, r) => sum + r.cleanliness, 0) / reviewCount
            ).toFixed(1)
          )
        : null;
    const avgOdor =
      reviewCount > 0
        ? Number(
            (
              b.reviews.reduce((sum, r) => sum + r.odor, 0) / reviewCount
            ).toFixed(1)
          )
        : null;

    const latestReport = b.conditionReports[0] ?? null;

    return {
      id: b.id,
      building: b.building,
      floor: b.floor,
      roomNumber: b.roomNumber,
      type: b.type,
      stallCount: b.stallCount,
      lastRenovated: b.lastRenovated,
      isAccessible: b.isAccessible,
      amenities: b.amenities,
      notes: b.notes,
      imageUrl: b.imageUrl,
      reviewCount,
      avgOverall,
      avgCleanliness,
      avgOdor,
      latestCondition: latestReport ? latestReport.condition : null,
      latestConditionAt: latestReport
        ? latestReport.createdAt.toISOString()
        : null,
    };
  });

  return <BathroomDirectoryClient bathrooms={serializedBathrooms} />;
}