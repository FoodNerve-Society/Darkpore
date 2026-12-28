import React from 'react';
import { headers } from 'next/headers';
import { getTenantConfig } from '@/lib/cms';
import { prisma } from '@/lib/db/client';
import ClientLearnHub from '../components/ClientLearnHub';

export default async function GlobalLearnHub() {
  const headersList = await headers();
  const rawTenantId = headersList.get('x-tenant-id') || 'food';
  const tenantId = rawTenantId.includes('energy') ? 'energy' : 'food';
  const tenant = getTenantConfig(tenantId);
  const challenges = tenant.com.homepage.challenges;

  // Aggregate all materials from every challenge, sorted newest-first
  let rawMaterials: any[] = [];
  try {
    const rawLC = await prisma.learnContent.findMany({
      where: {
        AND: [
          {
            OR: [
              { status: 'published' },
              { type: { in: ['livestream', 'class'] }, status: 'scheduled' },
            ],
          },
          {
            OR: [
              { contentScope: { not: 'book_project' } },
              { crossPostToCore: true },
            ],
          },
        ],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        article: {
          include: {
            blocks: {
              orderBy: { orderIndex: 'asc' },
            },
          },
        },
        livestream: true,
      },
    });

    rawMaterials = rawLC.map((lc: any) => {
      const imageBlock = lc.article?.blocks?.find((b: any) => b.type === 'image' && b.payload?.url);
      const fallbackLivestreamThumb = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80';
      const scheduledDate = lc.livestream?.scheduledFor || lc.targetDate;
      const formattedSchedule = scheduledDate
        ? new Date(scheduledDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
        : '';
      return {
        id: lc.id,
        challengeId: lc.challengeId || 'global',
        subcategoryId: lc.subcategory || 'general',
        categoryLabel: (lc.subcategory || lc.category || 'ARTICLE').toUpperCase(),
        era: lc.timeframe || 'Present',
        slug: lc.type === 'livestream' ? lc.id : lc.slug,
        title: lc.title,
        type: lc.type,
        thumbnailUrl: lc.thumbnailUrl || imageBlock?.payload?.url || (lc.type === 'livestream' ? fallbackLivestreamThumb : '/images/default-thumbnail.jpg'),
        previewText: lc.description || '',
        isPremium: Boolean(lc.isPaid),
        author: lc.authorName || 'FoodNerve Editorial',
        authorAvatarUrl: lc.authorAvatarUrl || '',
        dateAdded: lc.createdAt instanceof Date ? lc.createdAt.toISOString() : String(lc.createdAt || ''),
        readTime:
          lc.type === 'livestream'
            ? formattedSchedule || 'Broadcast'
            : lc.type === 'video'
              ? 'Watch video'
              : lc.article?.readTime || '5 min read',
        link:
          lc.type === 'livestream'
            ? `/learn/livestream/${lc.id}`
            : lc.type === 'video'
              ? `/learn/video/${lc.slug || lc.id}`
              : lc.type === 'class'
                ? `/learn/class/${lc.slug || lc.id}`
                : `/learn/article/${lc.slug}`,
      };
    });
  } catch (e) {
    console.error("SERVER LOG (Learn Hub) - Failed to fetch from DB", e);
  }

  console.log("SERVER LOG (Learn Hub) - Normalized Tenant ID:", tenantId);
  console.log("SERVER LOG (Learn Hub) - RAW materials length:", rawMaterials.length);

  const allMaterials = rawMaterials.map(m => {
    const b = challenges.find(b => b.id === m.challengeId);
    return {
      ...m,
      challengeTitle: b?.title || 'General'
    };
  });

  // Unique category names for the filter bar
  const categories = Array.from(
    new Set(allMaterials.map((m) => m.challengeTitle)),
  );

  return (
    <ClientLearnHub
      initialMaterials={allMaterials}
      categories={categories}
      tenantName={tenant.name}
    />
  );
}
