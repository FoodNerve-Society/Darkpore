import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { BOOK_LAUNCH_CONFIG } from '@/lib/config/bookLaunch';
import { getPublicBookStats } from '@/lib/actions/books';
import BooksClient from './BooksClient';

export const dynamic = 'force-dynamic';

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
  const initialStats = await getPublicBookStats();
  return (
    <Suspense fallback={null}>
      <BooksClient initialStats={initialStats} />
    </Suspense>
  );
}
