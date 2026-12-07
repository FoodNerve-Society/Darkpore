import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import { BOOK_LAUNCH_CONFIG } from '@/lib/config/bookLaunch';
import { getPublicBookStats } from '@/lib/actions/books';
import BooksClient from './BooksClient';

export const revalidate = 60;

const getCachedPublicBookStats = unstable_cache(
  () => getPublicBookStats(),
  ['public-book-stats'],
  { revalidate: 60 }
);

export const metadata: Metadata = {
  title: `${BOOK_LAUNCH_CONFIG.workingTitle} — Free Son Audit & Early-Bird Pre-Order`,
  description: BOOK_LAUNCH_CONFIG.subtitle,
  openGraph: {
    title: `${BOOK_LAUNCH_CONFIG.workingTitle} by ${BOOK_LAUNCH_CONFIG.authorName}`,
    description: BOOK_LAUNCH_CONFIG.subtitle,
    type: 'website',
  },
};

export default async function BooksPage() {
  const initialStats = await getCachedPublicBookStats();
  return (
    <Suspense fallback={null}>
      <BooksClient initialStats={initialStats} />
    </Suspense>
  );
}
