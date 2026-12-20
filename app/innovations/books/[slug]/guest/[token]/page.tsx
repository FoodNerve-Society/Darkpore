import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import VipGuestInterviewView from '@/components/books/VipGuestInterviewView';
import { getGuestInterviewDossierByToken } from '@/lib/actions/bookStoryDesk';

export const dynamic = 'force-dynamic';

interface GuestInterviewPageProps {
  params: Promise<{ slug: string; token: string }>;
}

// Strictly generic: never include the guest's name, the book title, or the chapter.
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Editorial Interview Dossier | FoodNerve Books',
    description:
      'Private fact-check and interview briefing prepared by the FoodNerve Research Desk.',
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    },
  };
}

export default async function GuestInterviewPage({
  params,
}: GuestInterviewPageProps) {
  const { slug, token } = await params;
  const dossier = await getGuestInterviewDossierByToken(slug, token);

  if (!dossier) {
    notFound();
  }

  return (
    <VipGuestInterviewView
      initialDossier={dossier}
      bookSlug={slug}
      guestToken={token}
    />
  );
}
