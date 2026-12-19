import React from 'react';
import type { Metadata } from 'next';
import BooksAndProjectsView from '@/components/books/BooksAndProjectsView';
import {
  getPublicBooksAndProjects,
  type BookOrProjectRecord,
} from '@/lib/actions/booksAndProjects';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const title = 'FoodNerve Books';
  const description =
    'We do the hard primary-source research so you don’t have to. Explore FoodNerve books, track open chapter progress, and reserve or sponsor copies.';

  return {
    title,
    description,
    openGraph: {
      title: 'FoodNerve Books — Primary-source research built in the open',
      description,
      url: 'https://foodnerve.com/books',
      siteName: 'FoodNerve',
      type: 'website',
      images: [
        {
          url: '/images/writers-og-1200x630.jpg',
          width: 1200,
          height: 630,
          alt: 'FoodNerve Books — Primary-source research built in the open',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'FoodNerve Books — Primary-source research built in the open',
      description,
      images: ['/images/writers-og-1200x630.jpg'],
    },
  };
}

export default async function PublicBooksPage() {
  let books: BookOrProjectRecord[] = [];
  try {
    books = await getPublicBooksAndProjects({ tier: 'book' });
  } catch (error) {
    console.error('SERVER LOG - Failed to fetch public FoodNerve books:', error);
  }

  return <BooksAndProjectsView mode="books" items={books} />;
}
