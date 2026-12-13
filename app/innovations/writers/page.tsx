import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import WritersApplicationClient from './WritersApplicationClient';
import { getWritersLiveStatus } from '@/lib/actions/writers';

export const revalidate = 60;

const getCachedWritersLiveStatus = unstable_cache(
    () => getWritersLiveStatus(),
    ['writers-live-status'],
    { revalidate: 60 }
);

export const metadata: Metadata = {
    title: 'Get Paid to Write (Batch 3) | FoodNerve',
    description:
        'Work on-site in Ikorodu to research, write, and sharpen drafts for an upcoming book, then stay on to write regular articles for FoodNerve.',
    openGraph: {
        title: 'Get Paid to Write (Batch 3) | FoodNerve',
        description:
            '₦25k/week paid weekly · 5 flexible days/week (weekends included) in Ikorodu · Rent-free apartment, Starlink & 24/7 solar.',
        url: 'https://foodnerve.com/writers',
        siteName: 'FoodNerve',
        type: 'website',
        images: [
            {
                url: '/images/writers-og-1200x630.jpg',
                width: 1200,
                height: 630,
                type: 'image/jpeg',
                alt: 'FoodNerve Batch 3 — Get Paid to Write (₦25k/week, Ages 18–28)',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Get Paid to Write (Batch 3) | FoodNerve',
        description:
            '₦25k/week paid weekly · 5 flexible days/week (weekends included) · Rent-free Ikorodu flat · Starlink & 24/7 solar.',
        images: ['/images/writers-og-1200x630.jpg'],
    },
};

export default async function WritersPage() {
    const liveStatus = await getCachedWritersLiveStatus();
    return <WritersApplicationClient liveStatus={liveStatus} />;
}
