import type { Metadata } from 'next';
import WritersReviewClient from './WritersReviewClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shortlist Review Desk | FoodNerve Writers Residency',
  description: 'Private editorial review workbench for FoodNerve × Darkpore writer residency applications.',
  robots: { index: false, follow: false },
};

export default function WritersReviewPage() {
  return <WritersReviewClient />;
}
