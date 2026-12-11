import { NextRequest, NextResponse } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { put } from '@vercel/blob';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface RouteContext {
  params: Promise<{ id: string }> | { id: string };
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Please sign in to upload photos.' },
        { status: 401 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { isSuspended: true },
    });

    if (user?.isSuspended) {
      return NextResponse.json(
        { error: 'Suspended accounts cannot upload photos.' },
        { status: 403 },
      );
    }

    const { id } = await Promise.resolve(params);
    const bathroomId = Number(id);
    if (!Number.isInteger(bathroomId) || bathroomId <= 0) {
      return NextResponse.json(
        { error: 'Invalid bathroom ID.' },
        { status: 400 },
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'No image file provided.' },
        { status: 400 },
      );
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Only JPG, PNG, and WebP images are supported.' },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'Image must be 5 MB or smaller.' },
        { status: 400 },
      );
    }

    const bathroom = await prisma.bathroom.findUnique({
      where: { id: bathroomId },
      select: { id: true, imageUrl: true },
    });

    if (!bathroom) {
      return NextResponse.json(
        { error: 'Bathroom not found.' },
        { status: 404 },
      );
    }

    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    let uploadedUrl: string;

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

    const updated = await prisma.bathroom.update({
      where: { id: bathroomId },
      data: {
        ...(bathroom.imageUrl ? {} : { imageUrl: uploadedUrl }),
        imageUrls: {
          push: uploadedUrl,
        },
      },
      select: { imageUrls: true },
    });

    return NextResponse.json(
      { url: uploadedUrl, imageUrls: updated.imageUrls },
      { status: 201 },
    );
  } catch (err) {
    console.error('Bathroom photo upload error:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unexpected server error while uploading photo.',
      },
      { status: 500 },
    );
  }
}