
'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AdminRestroom, RestroomFormValues, ReviewStatus } from '@/types/admin';
import { del } from '@vercel/blob';

async function requireAdmin() {
  const session = await auth();
  const userWithRole = session?.user as
    | { email?: string; randomKey?: string; role?: string }
    | undefined;
  const role = userWithRole?.randomKey ?? userWithRole?.role;

  if (!session?.user?.email || role !== 'ADMIN') {
    throw new Error('Unauthorized: Admin access required.');
  }
  return session.user.email;
}

export async function updateReviewStatusAction(reviewId: number, status: ReviewStatus) {
  await requireAdmin();
  await prisma.review.update({
    where: { id: reviewId },
    data: { status },
  });
  revalidatePath('/admin');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteReviewAction(reviewId: number) {
  await requireAdmin();
  await prisma.review.delete({
    where: { id: reviewId },
  });
  revalidatePath('/admin');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function saveRestroomAction(values: RestroomFormValues): Promise<AdminRestroom> {
  await requireAdmin();

  const latitude = values.latitude.trim() ? Number(values.latitude) : null;
  const longitude = values.longitude.trim() ? Number(values.longitude) : null;

  if (
    (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
    (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
  ) {
    throw new Error('Please enter valid latitude and longitude coordinates.');
  }

  const payload = {
    building: values.building.trim(),
    floor: values.floor.trim(),
    roomNumber: values.roomNumber.trim() || null,
    type: values.type,
    stallCount: values.stallCount === null ? null : Math.max(1, Number(values.stallCount) || 1),
    lastRenovated: values.lastRenovated ? Number(values.lastRenovated) : null,
    isAccessible: values.isAccessible,
    amenities: values.amenities,
    notes: values.notes.trim() || null,
    openingTime: values.openingTime.trim() || null,
    closingTime: values.closingTime.trim() || null,
    latitude,
    longitude,
  };

  const saved = values.id
    ? await prisma.bathroom.update({
        where: { id: values.id },
        data: payload,
      })
    : await prisma.bathroom.create({
        data: payload,
      });

  revalidatePath('/admin');
  revalidatePath('/dashboard');
  revalidatePath('/map');

  return {
    id: saved.id,
    building: saved.building,
    floor: saved.floor,
    roomNumber: saved.roomNumber ?? '',
    type: saved.type as AdminRestroom['type'],
    stallCount: saved.stallCount,
    lastRenovated: saved.lastRenovated,
    isAccessible: saved.isAccessible,
    amenities: saved.amenities,
    notes: saved.notes ?? '',
    latitude: saved.latitude,
    longitude: saved.longitude,
    avgRating: 0,
    reviewCount: 0,
    openingTime: saved.openingTime,
    closingTime: saved.closingTime,
  };
}

export async function deleteRestroomAction(restroomId: number) {
  await requireAdmin();
  await prisma.bathroom.delete({
    where: { id: restroomId },
  });
  revalidatePath('/admin');
  revalidatePath('/dashboard');
  revalidatePath('/map');
  return { ok: true };
}

export async function approveBathroomRequestAction(
  requestId: number,
): Promise<{ restroom: AdminRestroom; mode: 'CREATED' | 'UPDATED' }> {
  await requireAdmin();

  const req = await prisma.bathroomRequest.findUnique({
    where: { id: requestId },
  });

  if (!req) {
    throw new Error('Bathroom request not found.');
  }

  if (req.status !== 'PENDING') {
    throw new Error('Only pending requests can be approved.');
  }

  const bathroomPayload = {
    building: req.building,
    floor: req.floor,
    roomNumber: req.roomNumber,
    // Apply suggested hours only after admin approval.
    // Older requests and blank suggestions preserve existing hours.
    ...(req.openingTime !== null ? { openingTime: req.openingTime } : {}),
    ...(req.closingTime !== null ? { closingTime: req.closingTime } : {}),
    type: req.type,
    stallCount: req.stallCount,
    lastRenovated: req.lastRenovated,
    isAccessible: req.isAccessible,
    amenities: req.amenities,
    notes: req.notes,
  };

  let savedBathroom;
  let mode: 'CREATED' | 'UPDATED' = 'CREATED';

  if (req.requestType === 'CORRECTION' && req.bathroomId) {
    const existing = await prisma.bathroom.findUnique({
      where: { id: req.bathroomId },
    });

    if (existing) {
      savedBathroom = await prisma.bathroom.update({
        where: { id: req.bathroomId },
        data: bathroomPayload,
      });
      mode = 'UPDATED';
    } else {
      savedBathroom = await prisma.bathroom.create({
        data: bathroomPayload,
      });
    }
  } else {
    savedBathroom = await prisma.bathroom.create({
      data: bathroomPayload,
    });
  }

  await prisma.bathroomRequest.update({
    where: { id: requestId },
    data: {
      status: 'APPROVED',
      bathroomId: savedBathroom.id,
    },
  });

  revalidatePath('/admin');
  revalidatePath('/dashboard');
  revalidatePath('/map');
  revalidatePath('/bathroom');
  revalidatePath(`/bathroom/${savedBathroom.id}`);

  return {
    mode,
    restroom: {
      id: savedBathroom.id,
      building: savedBathroom.building,
      floor: savedBathroom.floor,
      roomNumber: savedBathroom.roomNumber ?? '',
      type: savedBathroom.type as AdminRestroom['type'],
      stallCount: savedBathroom.stallCount,
      lastRenovated: savedBathroom.lastRenovated,
      isAccessible: savedBathroom.isAccessible,
      amenities: savedBathroom.amenities,
      notes: savedBathroom.notes ?? '',
      latitude: savedBathroom.latitude,
      longitude: savedBathroom.longitude,
      openingTime: savedBathroom.openingTime,
      closingTime: savedBathroom.closingTime,
      avgRating: 0,
      reviewCount: 0,
    },
  };
}

export async function rejectBathroomRequestAction(requestId: number) {
  await requireAdmin();
  await prisma.bathroomRequest.update({
    where: { id: requestId },
    data: { status: 'REJECTED' },
  });
  revalidatePath('/admin');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function toggleUserSuspensionAction(userId: number, isSuspended: boolean) {
  const currentAdminEmail = await requireAdmin();

  const targetUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  if (!targetUser) {
    throw new Error('User account not found.');
  }

  if (targetUser.email === currentAdminEmail) {
    throw new Error('You cannot suspend your own admin account.');
  }

  await prisma.user.update({
    where: { id: userId },
    data: { isSuspended },
  });

  revalidatePath('/admin');
  return { ok: true };
}

export async function deleteBathroomImageAction(
  bathroomId: number,
  target: string | { photoId?: number; url: string },
) {
  await requireAdmin();

  const targetUrl = typeof target === 'string' ? target : target.url;
  const targetPhotoId = typeof target === 'string' ? undefined : target.photoId;

  const bathroom = await prisma.bathroom.findUnique({
    where: { id: bathroomId },
    select: { imageUrl: true, imageUrls: true },
  });

  if (!bathroom) {
    throw new Error('Bathroom not found.');
  }

  if (targetPhotoId) {
    await prisma.bathroomPhoto.deleteMany({
      where: { id: targetPhotoId, bathroomId },
    });
  } else if (targetUrl) {
    await prisma.bathroomPhoto.deleteMany({
      where: { url: targetUrl, bathroomId },
    });
  }

  const remainingLegacyUrls = bathroom.imageUrls.filter(
    (u) => u !== targetUrl,
  );

  let nextPrimaryImage = bathroom.imageUrl;
  if (bathroom.imageUrl === targetUrl) {
    const nextPhoto = await prisma.bathroomPhoto.findFirst({
      where: { bathroomId },
      orderBy: { createdAt: 'asc' },
      select: { url: true },
    });
    nextPrimaryImage = nextPhoto?.url ?? remainingLegacyUrls[0] ?? null;
  }

  await prisma.bathroom.update({
    where: { id: bathroomId },
    data: {
      imageUrls: remainingLegacyUrls,
      imageUrl: nextPrimaryImage,
    },
  });

  if (targetUrl && targetUrl.includes('blob.vercel-storage.com')) {
    await del(targetUrl).catch(() => null);
  }

  revalidatePath(`/bathroom/${bathroomId}`);
  revalidatePath('/bathroom');
  revalidatePath('/admin');
  revalidatePath('/dashboard');

  return { ok: true };
}