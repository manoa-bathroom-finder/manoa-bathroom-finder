'use server';

import { revalidatePath } from 'next/cache';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { put } from '@vercel/blob';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export type SubmitReviewResult =
  | { ok: true }
  | { ok: false; error: string };

export async function submitReviewWithPhotoAction(
  formData: FormData,
): Promise<SubmitReviewResult> {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return { ok: false, error: 'Please sign in to submit a review.' };
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, isSuspended: true },
    });

    if (!user) {
      return { ok: false, error: 'User account not found.' };
    }

    if (user.isSuspended) {
      return {
        ok: false,
        error: 'Suspended accounts cannot submit reviews or photos.',
      };
    }

    const bathroomId = Number(formData.get('bathroomId'));
    const overallScore = Number(formData.get('overallScore'));
    const cleanliness = Number(formData.get('cleanliness'));
    const odor = Number(formData.get('odor'));
    const comment = String(formData.get('comment') ?? '').trim();
    const photoLabel = String(formData.get('photoLabel') ?? '').trim();
    const rawTags = String(formData.get('conditionTags') ?? '[]');

    let conditionTags: string[] = [];
    try {
      const parsed = JSON.parse(rawTags);
      if (Array.isArray(parsed)) {
        conditionTags = parsed.map(String);
      }
    } catch {
      conditionTags = [];
    }

    if (!Number.isInteger(bathroomId) || bathroomId <= 0) {
      return { ok: false, error: 'Please select a valid bathroom.' };
    }

    const isValidScore = (n: number) => Number.isInteger(n) && n >= 1 && n <= 5;
    if (
      !isValidScore(overallScore) ||
      !isValidScore(cleanliness) ||
      !isValidScore(odor)
    ) {
      return { ok: false, error: 'Ratings must be between 1 and 5.' };
    }

    const bathroom = await prisma.bathroom.findUnique({
      where: { id: bathroomId },
      select: { id: true, imageUrl: true },
    });

    if (!bathroom) {
      return { ok: false, error: 'Bathroom not found.' };
    }

    const file = formData.get('file');
    let uploadedUrl: string | null = null;

    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        return {
          ok: false,
          error: 'Only JPG, PNG, and WebP images are supported.',
        };
      }

      if (file.size > MAX_FILE_SIZE) {
        return { ok: false, error: 'Image must be 5 MB or smaller.' };
      }

      const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

      if (process.env.BLOB_READ_WRITE_TOKEN) {
        const blob = await put(`bathrooms/${bathroomId}/${safeName}`, file, {
          access: 'public',
        });
        uploadedUrl = blob.url;
      } else {
        const uploadDir = path.join(
          process.cwd(),
          'public',
          'uploads',
          'bathrooms',
          String(bathroomId),
        );
        await mkdir(uploadDir, { recursive: true });
        const buffer = Buffer.from(await file.arrayBuffer());
        await writeFile(path.join(uploadDir, safeName), buffer);
        uploadedUrl = `/uploads/bathrooms/${bathroomId}/${safeName}`;
      }
    }

    const review = await prisma.review.create({
      data: {
        bathroomId,
        userId: user.id,
        overallScore,
        cleanliness,
        odor,
        conditionTags,
        comment: comment || null,
        status: 'APPROVED',
      },
    });

    if (uploadedUrl) {
      await prisma.bathroomPhoto.create({
        data: {
          url: uploadedUrl,
          label: photoLabel || null,
          bathroomId,
          userId: user.id,
          reviewId: review.id,
        },
      });

      await prisma.bathroom.update({
        where: { id: bathroomId },
        data: {
          ...(bathroom.imageUrl ? {} : { imageUrl: uploadedUrl }),
          imageUrls: { push: uploadedUrl },
        },
      });
    }

    revalidatePath(`/bathroom/${bathroomId}`);
    revalidatePath('/bathroom');
    revalidatePath('/dashboard');
    revalidatePath('/admin');
    revalidatePath('/map');

    return { ok: true };
  } catch (err) {
    console.error('Review & photo submission error:', err);
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected error while submitting review.',
    };
  }
}