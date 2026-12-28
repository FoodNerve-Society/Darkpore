import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PublicCharacterResearchView from '@/components/books/PublicCharacterResearchView';
import { getPublicBookCharacterById } from '@/lib/actions/bookStoryDesk';

export const dynamic = 'force-dynamic';

interface PublicCharacterPageProps {
  params: Promise<{ slug: string; slotId: string }>;
}

function stripEditorialDashes(text: string): string {
  return text
    .replace(/\s+[\u2014\u2013]\s+/g, ', ')
    .replace(/[\u2014\u2013]/g, ', ')
    .trim();
}

function isPublicOgImage(url: string | null): url is string {
  if (!url) return false;
  if (url.startsWith('/images/') && !url.includes('..')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function generateMetadata({
  params,
}: PublicCharacterPageProps): Promise<Metadata> {
  const { slug, slotId } = await params;
  const detail = await getPublicBookCharacterById(slug, slotId);

  if (!detail) {
    return {
      title: 'Character Profile | FoodNerve Books',
      description: 'This character research profile is not available on FoodNerve Books.',
    };
  }

  const cleanName = stripEditorialDashes(detail.displayName);
  const cleanBookTitle = stripEditorialDashes(detail.bookTitle);
  const title = `${cleanName} | ${cleanBookTitle}`;

  const rawSummary = detail.publicResearchSummary
    ? stripEditorialDashes(detail.publicResearchSummary)
    : detail.roleOrHeadline
      ? stripEditorialDashes(detail.roleOrHeadline)
      : `Read verified chapter research and public sources for ${cleanName} in ${cleanBookTitle}.`;

  const description =
    rawSummary.length > 165 ? `${rawSummary.slice(0, 162).trimEnd()}...` : rawSummary;

  const ogImage = isPublicOgImage(detail.publicPhotoUrl)
    ? detail.publicPhotoUrl
    : '/images/writers-og-1200x630.jpg';

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://foodnerve.com/books/${encodeURIComponent(detail.bookSlug)}/stories/${encodeURIComponent(detail.id)}`,
      siteName: 'FoodNerve',
      type: 'article',
      images: [
        {
          url: ogImage,
          alt: cleanName,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function PublicCharacterProfilePage({
  params,
}: PublicCharacterPageProps) {
  const { slug, slotId } = await params;
  const detail = await getPublicBookCharacterById(slug, slotId);

  if (!detail) {
    notFound();
  }

  return <PublicCharacterResearchView character={detail} />;
}
