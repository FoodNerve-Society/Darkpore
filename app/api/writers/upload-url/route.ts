import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import cloudinary from '@/lib/cloudinary';
import { r2Client } from '@/lib/storage';

type UploadKind =
  | 'video'
  | 'proof_doc'
  | 'compliance_doc'
  | 'guest_interview_media';

const UPLOAD_POLICIES: Record<
  UploadKind,
  { folder: string; maxBytes: number; maxLabel: string; allowedTypes: Set<string> }
> = {
  video: {
    folder: 'writers_applications/videos',
    maxBytes: 50 * 1024 * 1024,
    maxLabel: '50MB',
    allowedTypes: new Set([
      'video/mp4',
      'video/quicktime',
      'video/webm',
      'video/x-m4v',
    ]),
  },
  proof_doc: {
    folder: 'writers_applications/proofs',
    maxBytes: 10 * 1024 * 1024,
    maxLabel: '10MB',
    allowedTypes: new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
    ]),
  },
  compliance_doc: {
    folder: 'contributors_compliance/docs',
    maxBytes: 10 * 1024 * 1024,
    maxLabel: '10MB',
    allowedTypes: new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
    ]),
  },
  guest_interview_media: {
    folder: 'books_guest_interviews/media',
    maxBytes: 100 * 1024 * 1024,
    maxLabel: '100MB',
    allowedTypes: new Set([
      'video/mp4',
      'video/quicktime',
      'video/webm',
      'video/x-m4v',
      'audio/mpeg',
      'audio/mp4',
      'audio/x-m4a',
      'audio/wav',
      'audio/webm',
      'audio/ogg',
      'application/pdf',
    ]),
  },
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const filename = typeof body.filename === 'string' ? body.filename.trim() : '';
    const rawContentType =
      typeof body.contentType === 'string' ? body.contentType.trim() : '';
    const fileSize = Number(body.fileSize);
    const kind = body.kind as UploadKind;

    if (
      kind !== 'video' &&
      kind !== 'proof_doc' &&
      kind !== 'compliance_doc' &&
      kind !== 'guest_interview_media'
    ) {
      return NextResponse.json(
        {
          error:
            'Invalid upload kind. Expected "video", "proof_doc", "compliance_doc", or "guest_interview_media".',
        },
        { status: 400 }
      );
    }

    if (!filename) {
      return NextResponse.json(
        { error: 'Filename is required.' },
        { status: 400 }
      );
    }

    const baseContentType = rawContentType.split(';')[0].trim().toLowerCase();
    const policy = UPLOAD_POLICIES[kind];

    if (!baseContentType || !policy.allowedTypes.has(baseContentType)) {
      return NextResponse.json(
        {
          error: `Unsupported file type "${rawContentType || 'unknown'}" for ${kind}.`,
        },
        { status: 400 }
      );
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0) {
      return NextResponse.json(
        { error: 'File size must be a positive number.' },
        { status: 400 }
      );
    }

    if (fileSize > policy.maxBytes) {
      return NextResponse.json(
        {
          error: `File exceeds maximum allowed size of ${policy.maxLabel}.`,
        },
        { status: 400 }
      );
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (cloudName && apiKey && apiSecret) {
      const timestamp = Math.floor(Date.now() / 1000);
      const folder = policy.folder;
      const signature = cloudinary.utils.api_sign_request(
        { folder, timestamp },
        apiSecret
      );
      const resourceType =
        kind === 'video' ||
        (kind === 'guest_interview_media' && baseContentType !== 'application/pdf')
          ? 'video'
          : 'auto';

      return NextResponse.json({
        provider: 'cloudinary' as const,
        uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
        apiKey,
        timestamp,
        signature,
        folder,
        method: 'post' as const,
      });
    }

    const bucketName = process.env.R2_BUCKET_NAME;
    const accountId = process.env.R2_ACCOUNT_ID;
    if (
      !bucketName ||
      !accountId ||
      !process.env.R2_ACCESS_KEY_ID ||
      !process.env.R2_SECRET_ACCESS_KEY
    ) {
      return NextResponse.json(
        { error: 'File upload storage is not configured on the server.' },
        { status: 500 }
      );
    }

    const safeFilename = filename
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/^_+/, '')
      .slice(0, 120) || 'file';

    const key = `${policy.folder}/${Date.now()}-${crypto.randomUUID()}-${safeFilename}`;

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      ContentType: baseContentType,
    });

    const uploadUrl = await getSignedUrl(r2Client, command, {
      expiresIn: 900,
    });

    const publicBase = (
      process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
      process.env.R2_PUBLIC_URL ||
      ''
    ).replace(/\/+$/, '');

    const publicUrl = publicBase
      ? `${publicBase}/${key}`
      : `https://${accountId}.r2.cloudflarestorage.com/${bucketName}/${key}`;

    return NextResponse.json({
      provider: 'r2' as const,
      uploadUrl,
      publicUrl,
      key,
      method: 'put' as const,
    });
  } catch (error) {
    console.error('Error creating R2 presigned upload URL:', error);
    return NextResponse.json(
      { error: 'Failed to generate upload URL.' },
      { status: 500 }
    );
  }
}
