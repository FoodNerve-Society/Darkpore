import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import MySonClient from './MySonClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Son — Private Growth Plan & Weekly Tracker · Darkpore Books',
  description:
    'One clean page to manage your son’s readiness score, 7-day parent–son habit check-ins, prescribed chapters, and private progress log.',
};

export default function MySonPage() {
  return (
    <Suspense fallback={null}>
      <MySonClient />
    </Suspense>
  );
}
