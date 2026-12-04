import type { Metadata } from 'next';
import BookStudioClient from './BookStudioClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Author Launch Studio | Darkpore Books',
  robots: { index: false, follow: false },
};

export default function BookStudioPage() {
  return <BookStudioClient />;
}
