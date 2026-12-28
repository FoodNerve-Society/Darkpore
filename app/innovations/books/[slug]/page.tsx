import React, { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import BookOrProjectDetailView from '@/components/books/BookOrProjectDetailView';
import { getBookOrProjectBySlugOrId } from '@/lib/actions/booksAndProjects';

export const revalidate = 60;

const getCachedBook = cache(async (slug: string) => getBookOrProjectBySlugOrId(slug));

interface BookDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BookDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await getCachedBook(slug);

  if (!item) {
    return {
      title: 'Book not found',
      description: 'This FoodNerve book could not be found.',
    };
  }

  const description = item.subtitle || item.description.slice(0, 180);
  const ogImage =
    item.slug === 'these-sons-shall-rise'
      ? 'https://foodnerve.com/images/books/og-these-sons-shall-rise.jpg'
      : 'https://foodnerve.com/images/books/og-foodnerve-books.jpg';

  return {
    title: item.title,
    description,
    openGraph: {
      title: `${item.title} | FoodNerve Books`,
      description,
      url: `https://foodnerve.com/books/${item.slug}`,
      siteName: 'FoodNerve',
      type: 'book',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          type: 'image/jpeg',
          alt: item.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${item.title} | FoodNerve Books`,
      description,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          type: 'image/jpeg',
          alt: item.title,
        },
      ],
    },
  };
}

export default async function PublicBookDetailPage({ params }: BookDetailPageProps) {
  const { slug } = await params;
  const item = await getCachedBook(slug);

  if (!item) {
    notFound();
  }

  return <BookOrProjectDetailView item={item} />;
}
