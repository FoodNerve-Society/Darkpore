import React, { cache } from 'react';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import BookOrProjectDetailView from '@/components/books/BookOrProjectDetailView';
import { getBookOrProjectBySlugOrId } from '@/lib/actions/booksAndProjects';

export const revalidate = 60;

const getCachedProject = cache(async (slug: string) => getBookOrProjectBySlugOrId(slug));

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProjectDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await getCachedProject(slug);

  if (!item) {
    return {
      title: 'Project not found',
      description: 'This FoodNerve project could not be found.',
    };
  }

  const description = item.subtitle || item.description.slice(0, 180);
  const ogImage = item.imageUrl || '/images/writers-og-1200x630.jpg';
  const canonicalUrl =
    item.tier === 'book'
      ? `https://foodnerve.com/books/${item.slug}`
      : `https://foodnerve.com/projects/${item.slug}`;

  return {
    title: item.title,
    description,
    openGraph: {
      title: `${item.title} | FoodNerve Books & Projects`,
      description,
      url: canonicalUrl,
      siteName: 'FoodNerve',
      type: 'website',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: item.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${item.title} | FoodNerve Books & Projects`,
      description,
      images: [ogImage],
    },
  };
}

export default async function PublicProjectDetailPage({ params }: ProjectDetailPageProps) {
  const { slug } = await params;
  const item = await getCachedProject(slug);

  if (!item) {
    notFound();
  }

  // Every book has one canonical URL under /books/[slug]
  if (item.tier === 'book') {
    permanentRedirect(`/books/${item.slug}`);
  }

  return <BookOrProjectDetailView item={item} />;
}
