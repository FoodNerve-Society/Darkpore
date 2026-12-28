"use server";

import { prisma } from '@/lib/db/client';
import type {
  ChapterOrMilestoneEntry,
  TeamMemberEntry,
} from '@/lib/actions/booksAndProjects';
import {
  normalizeLearnScope,
  normalizeSpinoffFormat,
  type BookSpinoffFormat,
  type LearnContentScope,
} from '@/lib/learn/learnScopeConstants';

export type TradeCategory = 'group-buy' | 'flash-sale' | 'swap' | 'need' | 'jobs';

export interface TradeListing {
  id: string;
  category: TradeCategory;
  title: string;
  description: string;
  commodity?: string;
  quantity?: string;
  priceOrAsk: string;
  location: string;
  lga: string;
  postedBy: { name: string; avatarUrl: string; isVerified: boolean; };
  postedAt: string;
  expiresAt?: string;
  urgency: 'normal' | 'urgent' | 'expiring';
  status: 'active' | 'fulfilled' | 'expired';
  slots?: { filled: number; total: number; };
  swapOffer?: string;
  swapWant?: string;
  isBoosted: boolean;
  imageUrl: string;
  nervePointsCost?: number;
  wahaalaCategories?: string[];
}

export interface MarketPrice {
  commodity: string;
  currentPrice: string;
  previousPrice: string;
  unit: string;
  change: number;
  region: string;
}

export type MemberRole = 'farmer' | 'processor' | 'logistics' | 'investor' | 'researcher' | 'student' | 'chef' | 'vendor';

export interface SocietyMember {
  id: string;
  name: string;
  role: MemberRole;
  avatarUrl: string;
  location: string;
  lga: string;
  specialization: string;
  subSector: string;
  bio: string;
  nervePoints: number;
  isOnline: boolean;
  isVerified: boolean;
  wahaalaCategories: string[];
  rating: number;
  reviewCount: number;
  joinedAt: string;
}

export interface MeetEvent {
  id: string;
  title: string;
  type: 'webinar' | 'field-day' | 'workshop' | 'meetup';
  date: string;
  location: string;
  attendees: number;
  maxAttendees: number;
  hostName: string;
  hostAvatarUrl: string;
  description: string;
  imageUrl: string;
  isVirtual: boolean;
  wahaalaCategories?: string[];
}

export type LearnSwimlane = 'scheduled' | 'livestreams' | 'classes' | 'videos' | 'articles' | 'reports';

export interface LearnContent {
  id: string;
  swimlane: LearnSwimlane;
  status: 'draft' | 'scheduled' | 'published' | 'pending_org_review';
  title: string;
  description: string;
  thumbnailUrl: string;
  timeframe?: string;
  author: { name: string; avatarUrl: string; isVerified: boolean; };
  createdAt: string;
  duration?: string;
  readTime?: string;
  isPaid: boolean;
  nervePointsCost: number;
  enrolledCount?: number;
  maxEnrollment?: number;
  liveStatus?: 'past' | 'live' | 'upcoming';
  scheduledAt?: string;
  lessonsCount?: number;
  completionRate?: number;
  tags: string[];
  wahaalaCategories?: string[];
  collaborators?: any[];
  articleBlocks?: any[];
  contentScope?: LearnContentScope;
  campaignId?: string | null;
  chapterNumber?: number | null;
  spinoffFormat?: BookSpinoffFormat | null;
  crossPostToCore?: boolean;
  campaign?: {
    id: string;
    slug: string | null;
    title: string;
    tier: string;
  } | null;
  video?: {
    id: string;
    videoUrl: string;
    duration: string | null;
  } | null;
  class?: {
    id: string;
    moduleCount: number;
    totalDuration: string | null;
  } | null;
  report?: {
    id: string;
    pdfUrl: string;
    pageCount: number | null;
  } | null;
}

export type CampaignTier = 'book' | 'initiative' | 'innovation' | 'venture';
export type CampaignSource = 'foodnerve.org' | 'foodnerve.com' | 'darkpore.com';
export type ContributionType = 'copies' | 'time' | 'data' | 'intro' | 'land' | 'equipment';
export type CampaignStatus = 'funding' | 'active_deployment' | 'completed';

export interface SupportCampaign {
  id: string;
  slug: string;
  tier: CampaignTier;
  source: CampaignSource;
  title: string;
  subtitle: string | null;
  description: string;
  contributionTypes: ContributionType[];
  backers: number;
  verifiedSupportersCount: number;
  totalPledges: number;
  nervePointsReward: number;
  deadline: string;
  launchDate?: string | null;
  imageUrl: string;
  organizer: string;
  status: CampaignStatus;
  isFeatured: boolean;
  originTag: string | null;
  tractionMetric: string | null;
  category: string | null;
  subcategory: string | null;
  team: TeamMemberEntry[];
  chapters: ChapterOrMilestoneEntry[];
  lifecycleNote: string | null;
  tags: string[];
  wahaalaCategories?: string[];
}



export async function getTradeListings(options?: { category?: TradeCategory; limit?: number }) {
  const result = await prisma.tradeListing.findMany({
    where: {
      status: 'active',
      ...(options?.category ? { category: options.category } : {})
    },
    include: {
      postedBy: true
    },
    orderBy: [
      { isBoosted: 'desc' },
      { postedAt: 'desc' }
    ],
    take: options?.limit
  });

  return JSON.parse(JSON.stringify(result.map((r: any) => ({
    ...r,
    postedBy: {
      name: r.postedBy.name,
      avatarUrl: r.postedBy.avatarUrl || '',
      isVerified: r.postedBy.hasBusinessVerification || r.postedBy.hasKYC
    },
    slots: r.slotsTotal ? { filled: r.slotsFilled || 0, total: r.slotsTotal } : undefined,
    wahaalaCategories: [],
    imageUrl: r.imageUrl || ''
  }))));
}

export async function getMarketPrices() {
  const result = await prisma.marketPrice.findMany({
    orderBy: { updatedAt: 'desc' }
  });
  return JSON.parse(JSON.stringify(result));
}

export async function getMembers(options?: { role?: string; wahaala?: string; limit?: number }) {
  const result = await prisma.user.findMany({
    where: {
      ...(options?.role && options.role !== 'all' ? { role: options.role } : {}),
      ...(options?.wahaala ? { wahaalaCategories: { contains: options.wahaala } } : {})
    },
    orderBy: { lifetimeNP: 'desc' },
    take: options?.limit
  });

  return JSON.parse(JSON.stringify(result.map((r: any) => ({
    id: r.id,
    name: r.name,
    role: r.role as MemberRole,
    avatarUrl: r.avatarUrl || '',
    location: r.location || '',
    lga: r.lga || '',
    specialization: r.specialization || '',
    subSector: r.subSector || '',
    bio: r.bio || '',
    nervePoints: r.lifetimeNP,
    isOnline: false,
    isVerified: r.hasBusinessVerification || r.hasKYC,
    wahaalaCategories: r.wahaalaCategories ? r.wahaalaCategories.split(',') : [],
    rating: 5.0,
    reviewCount: 0,
    joinedAt: r.joinedAt
  }))));
}

export async function getEvents(options?: { limit?: number }) {
  const result = await prisma.meetEvent.findMany({
    orderBy: { date: 'asc' },
    take: options?.limit
  });
  return JSON.parse(JSON.stringify(result.map((r: any) => ({
    ...r,
    hostAvatarUrl: r.hostAvatarUrl || '',
    imageUrl: r.imageUrl || '',
    wahaalaCategories: []
  }))));
}

export async function getLearnContent(options?: { swimlane?: LearnSwimlane; limit?: number; includeScheduled?: boolean }) {
  // Map plural swimlane keys to singular Prisma types
  const typeMap: Record<Exclude<LearnSwimlane, 'scheduled'>, string> = {
    livestreams: 'livestream',
    classes: 'class',
    videos: 'video',
    articles: 'article',
    reports: 'report'
  };

  const result = await prisma.learnContent.findMany({
    where: {
      ...(options?.includeScheduled
        ? { status: { in: ['published', 'scheduled'] } }
        : {
            OR: [
              { status: 'published' },
              { type: { in: ['livestream', 'class'] }, status: 'scheduled' }
            ]
          }),
      ...(options?.swimlane && options.swimlane !== 'scheduled' ? { type: typeMap[options.swimlane] } : {})
    },
    include: {
      campaign: {
        select: {
          id: true,
          slug: true,
          title: true,
          tier: true,
        }
      },
      article: {
        include: {
          blocks: {
            orderBy: { orderIndex: 'asc' },
            include: {
              _count: {
                select: { revisions: true }
              }
            }
          }
        }
      },
      video: true,
      class: true,
      livestream: {
        include: {
          blocks: {
            orderBy: { orderIndex: 'asc' }
          }
        }
      },
      report: true,
    },
    orderBy: { createdAt: 'desc' },
    take: options?.limit
  });

  return JSON.parse(JSON.stringify(result.map((r: any) => {
    // Reverse map Prisma type back to LearnSwimlane for the UI
    const swimlaneMap: Record<string, LearnSwimlane> = {
      livestream: 'livestreams',
      class: 'classes',
      video: 'videos',
      article: 'articles',
      report: 'reports'
    };
    
    let tags = [];
    try { tags = JSON.parse(r.bottleneckTags || '[]'); } catch {}
    if (tags.length === 0 && r.category) {
      tags.push(r.category);
    }

    let collaborators = [];
    try { collaborators = JSON.parse(r.collaborators || '[]'); } catch {}

    const rawScheduled = r.livestream?.scheduledFor || r.targetDate || r.createdAt;
    const scheduledAt = rawScheduled ? new Date(rawScheduled).toISOString() : undefined;
    let liveStatus: 'live' | 'upcoming' | 'past' | undefined = undefined;
    if (r.type === 'livestream') {
      if (r.livestream?.isLive) {
        liveStatus = 'live';
      } else if (rawScheduled && new Date(rawScheduled).getTime() > Date.now()) {
        liveStatus = 'upcoming';
      } else if (r.status === 'scheduled') {
        liveStatus = 'upcoming';
      } else {
        liveStatus = 'past';
      }
    }

    return {
      ...r,
      swimlane: (options?.swimlane === 'scheduled' || (r.status === 'scheduled' && r.type !== 'livestream')) 
        ? 'scheduled' 
        : (swimlaneMap[r.type] || 'articles'),
      liveStatus,
      scheduledAt,
      author: {
        name: r.authorName,
        avatarUrl: r.authorAvatarUrl || '',
        isVerified: r.isVerified
      },
      tags,
      wahaalaCategories: [],
      collaborators,
      thumbnailUrl: r.thumbnailUrl || '',
      duration: r.video?.duration || r.class?.totalDuration || undefined,
      readTime: r.article?.readTime || undefined,
      lessonsCount: r.class?.moduleCount ?? undefined,
      contentScope: normalizeLearnScope(r.contentScope),
      campaignId: r.campaignId ?? null,
      chapterNumber: r.chapterNumber ?? null,
      spinoffFormat: normalizeSpinoffFormat(r.spinoffFormat),
      crossPostToCore: Boolean(r.crossPostToCore),
      campaign: r.campaign
        ? {
            id: r.campaign.id,
            slug: r.campaign.slug ?? null,
            title: r.campaign.title,
            tier: r.campaign.tier,
          }
        : null,
      articleBlocks: (r.article?.blocks || []).map((b: any) => {
        let parsedContent = {};
        try { parsedContent = typeof b.content === 'string' ? JSON.parse(b.content) : b.content; } catch {}
        return { 
          ...b, 
          content: parsedContent,
          revisionCount: b._count?.revisions || 0
        };
      })
    };
  })));
}

const VALID_SOCIETY_CONTRIBUTION_TYPES = new Set<ContributionType>([
  'copies',
  'time',
  'data',
  'intro',
  'land',
  'equipment',
]);

function normalizeCampaignTier(raw?: string | null): CampaignTier {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'industry' || lower === 'venture') return 'venture';
  if (lower === 'book' || lower === 'initiative' || lower === 'innovation') {
    return lower;
  }
  return 'initiative';
}

function normalizeCampaignStatus(raw?: string | null): CampaignStatus {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'completed' || lower === 'funded') return 'completed';
  if (lower === 'funding') return 'funding';
  return 'active_deployment';
}

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getCampaigns(options?: {
  tier?: CampaignTier;
  status?: string;
  limit?: number;
}): Promise<SupportCampaign[]> {
  const tierWhere = options?.tier
    ? options.tier === 'venture'
      ? { in: ['venture', 'industry'] }
      : options.tier
    : undefined;

  const result = await prisma.campaign.findMany({
    where: {
      ...(tierWhere ? { tier: tierWhere } : {}),
      ...(options?.status ? { status: options.status } : {}),
    },
    include: {
      organizer: { select: { name: true } },
      contributions: { select: { status: true, isPublicCreditOk: true } },
    },
    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    take: options?.limit,
  });

  return result.map((r) => {
    const rawTypes = parseJsonSafe<string[]>(r.contributionTypesJson, []);
    const contributionTypes = rawTypes
      .map((t) => t.trim().toLowerCase() as ContributionType)
      .filter((t) => VALID_SOCIETY_CONTRIBUTION_TYPES.has(t));

    const team = parseJsonSafe<TeamMemberEntry[]>(r.teamJson, []);
    const chapters = parseJsonSafe<ChapterOrMilestoneEntry[]>(r.chaptersJson, []);
    const verifiedSupportersCount = r.contributions.filter(
      (c) => c.status === 'verified' && c.isPublicCreditOk,
    ).length;
    const totalPledges = r.contributions.filter((c) => c.status !== 'archived').length;

    const tags = [r.originTag, r.category, r.subcategory].filter(
      (v): v is string => Boolean(v && v.trim()),
    );

    return {
      id: r.id,
      slug: r.slug || r.id,
      tier: normalizeCampaignTier(r.tier),
      source: 'foodnerve.com' as CampaignSource,
      title: r.title,
      subtitle: r.subtitle,
      description: r.description,
      contributionTypes:
        contributionTypes.length > 0
          ? Array.from(new Set(contributionTypes))
          : (['copies', 'time', 'data', 'intro'] as ContributionType[]),
      backers: r.backerCount,
      verifiedSupportersCount,
      totalPledges,
      nervePointsReward: 0,
      deadline: r.deadline.toISOString(),
      launchDate: r.launchDate ? r.launchDate.toISOString() : null,
      imageUrl: r.imageUrl || '',
      organizer: r.organizer?.name || 'FoodNerve Desk',
      status: normalizeCampaignStatus(r.status),
      isFeatured: Boolean(r.isFeatured),
      originTag: r.originTag,
      tractionMetric: r.tractionMetric,
      category: r.category,
      subcategory: r.subcategory,
      team: Array.isArray(team) ? team : [],
      chapters: Array.isArray(chapters) ? chapters : [],
      lifecycleNote: r.lifecycleNote,
      tags,
      wahaalaCategories: r.category ? [r.category] : [],
    };
  });
}
