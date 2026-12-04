import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import AuditClient from './AuditClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Free 5-Minute Parent–Son Readiness Audit — Darkpore Books',
  description:
    'Answer 4 honest questions by voice or text to uncover your son’s 5-pillar readiness score, prescribed book chapters, and 7-day habit reset.',
};

export default function BooksAuditPage() {
  return (
    <Suspense fallback={null}>
      <AuditClient />
    </Suspense>
  );
}
