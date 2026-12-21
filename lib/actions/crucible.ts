'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db/client';
import { adminAuth } from '@/lib/firebase/admin';
import {
  CRUCIBLE_LIKE_THRESHOLD,
  CRUCIBLE_QUESTIONS,
  getStageForQuestion,
  isMajorityPassed,
  type CrucibleTier,
} from '@/lib/meet/crucibleConstants';

// ============================================================
// PUBLIC INTERFACES
// ============================================================

export interface CrucibleViewer {
  id: string;
  firebaseUid: string;
  name: string;
  email: string;
  role: string;
  rank: number;
  avatarUrl: string | null;
  isAdmin: boolean;
  isGatekeeper: boolean;
}

export interface DailySparkCardItem {
  id: string;
  dailySparkId: string;
  groupId: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  authorRank: number;
  headline: string;
  thesis: string;
  evidenceNote: string;
  likes: number;
  viewerHasLiked: boolean;
  hasSpawnedSubgroup: boolean;
  subgroupId: string | null;
  createdAt: string;
}

export interface DailySparkItem {
  id: string;
  questionText: string;
  category: string;
  subcategory: string;
  era: string | null;
  scheduledDate: string;
  isProcessed: boolean;
  createdAt: string;
  cards: DailySparkCardItem[];
}

export interface CrucibleParticipantItem {
  id: string;
  userId: string;
  name: string;
  avatarUrl: string | null;
  rank: number;
  status: string;
  joinedAt: string;
}

export interface ConsensusVoteItem {
  id: string;
  participantId: string;
  userId: string;
  userName: string;
  voteStatus: 'agree' | 'disagree';
}

export interface ConsensusQuestionItem {
  id: string;
  initiativeId: string;
  orderIndex: number;
  stageNumber: 1 | 2 | 3 | 4 | 5;
  questionText: string;
  proposedAnswer: string | null;
  status: 'active' | 'passed';
  startedAt: string;
  passedAt: string | null;
  agreeCount: number;
  disagreeCount: number;
  viewerVote: 'agree' | 'disagree' | null;
  votes: ConsensusVoteItem[];
}

export interface PitchReviewItem {
  id: string;
  pitchId: string;
  reviewerId: string;
  reviewerName: string;
  reviewerRank: number;
  reviewerIsAdmin: boolean;
  vote: 'approve' | 'reject';
  feedback: string;
  isHelpful: boolean | null;
  ratedAt: string | null;
}

export interface GraduatedCampaignLink {
  id: string;
  slug: string;
  tier: CrucibleTier;
  title: string;
  status: string;
}

export interface InitiativePitchItem {
  id: string;
  initiativeId: string;
  title: string;
  summary: string;
  proposedTier: CrucibleTier;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  approvalCount: number;
  adminApprovalCount: number;
  gatekeeperApprovalCount: number;
  reviews: PitchReviewItem[];
  campaign: GraduatedCampaignLink | null;
}

export interface SubgroupInitiativeItem {
  id: string;
  sourceCardId: string | null;
  sourceCardHeadline: string | null;
  groupId: string;
  title: string;
  summary: string;
  proposedTier: CrucibleTier;
  createdById: string | null;
  status: 'ideation' | 'consensus' | 'review' | 'graduated' | 'failed';
  createdAt: string;
  activeParticipantCount: number;
  followerCount: number;
  viewerIsParticipant: boolean;
  viewerIsFollowing: boolean;
  passedQuestionCount: number;
  totalQuestionCount: number;
  participants: CrucibleParticipantItem[];
  questions: ConsensusQuestionItem[];
  pitch: InitiativePitchItem | null;
}

export interface GatekeeperQueueItem {
  pitch: InitiativePitchItem;
  subgroupId: string;
  subgroupTitle: string;
  subgroupStatus: string;
  activeParticipantCount: number;
  passedQuestionCount: number;
}

export interface MeetCrucibleOverviewResult {
  ok: boolean;
  error?: string;
  viewer: CrucibleViewer | null;
  dailySparks: DailySparkItem[];
  subgroups: SubgroupInitiativeItem[];
  gatekeeperQueue: GatekeeperQueueItem[];
}

export interface CreateDailySparkInput {
  questionText: string;
  category?: string;
  subcategory?: string;
  era?: string;
  scheduledDate?: string | Date;
}

export interface SubmitDailySparkCardInput {
  dailySparkId: string;
  headline: string;
  thesis: string;
  evidenceNote?: string;
}

export interface CreateDirectSubgroupInput {
  title: string;
  summary: string;
  proposedTier: CrucibleTier;
}

export interface SubmitInitiativePitchInput {
  initiativeId: string;
  title: string;
  summary: string;
  proposedTier: CrucibleTier;
}

export interface ReviewInitiativePitchInput {
  pitchId: string;
  vote: 'approve' | 'reject';
  feedback: string;
}

// ============================================================
// INTERNAL HELPERS
// ============================================================

const VALID_TIERS = new Set<CrucibleTier>([
  'book',
  'initiative',
  'innovation',
  'venture',
]);

const DEFAULT_DAILY_SPARK_SEED = {
  questionText:
    'Which single food or farm bottleneck in your area causes the biggest waste each week, and what one real fix should our fellowship test first?',
  category: 'Food Systems',
  subcategory: 'Post-Harvest & Field Bottlenecks',
  era: 'Now',
};

function normalizeCrucibleTier(raw?: string | null): CrucibleTier {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'industry') return 'venture';
  if (VALID_TIERS.has(lower as CrucibleTier)) {
    return lower as CrucibleTier;
  }
  return 'initiative';
}

function safeRevalidatePaths(paths: string[]) {
  for (const target of paths) {
    try {
      revalidatePath(target);
    } catch {
      // Safe no-op when invoked outside a Next.js request context
    }
  }
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function parseLikedByJson(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique = new Set<string>();
    for (const item of parsed) {
      if (typeof item === 'string' && item.trim()) {
        unique.add(item.trim());
      }
    }
    return Array.from(unique);
  } catch {
    return [];
  }
}

function extractBlockText(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (typeof parsed === 'string') return parsed.trim();
    if (parsed && typeof parsed === 'object' && 'text' in parsed) {
      const textVal = (parsed as { text?: unknown }).text;
      if (typeof textVal === 'string') return textVal.trim();
    }
  } catch {
    // Plain text fallback
  }
  return trimmed;
}

function extractCardFields(
  blocks: Array<{ orderIndex: number; blockType: string; content: string }>,
): { headline: string; thesis: string; evidenceNote: string } {
  const sorted = [...blocks].sort((a, b) => a.orderIndex - b.orderIndex);
  let headline = '';
  let thesis = '';
  let evidenceNote = '';

  for (const block of sorted) {
    const text = extractBlockText(block.content);
    if (!text) continue;
    if (block.blockType === 'headline' && !headline) {
      headline = text;
    } else if (
      (block.blockType === 'thesis' || block.blockType === 'deep_analysis') &&
      !thesis
    ) {
      thesis = text;
    } else if (
      (block.blockType === 'evidence_note' || block.blockType === 'evidence') &&
      !evidenceNote
    ) {
      evidenceNote = text;
    } else if (!headline) {
      headline = text;
    } else if (!thesis) {
      thesis = text;
    }
  }

  return { headline, thesis, evidenceNote };
}

function computeIsAdmin(user: {
  role: string;
  organizationMembers: Array<{
    role: string;
    organization: { isPlatformOwner: boolean } | null;
  }>;
}): boolean {
  const isRoleAdmin = user.role === 'admin' || user.role === 'super_admin';
  const isPlatformOwnerMember = user.organizationMembers.some(
    (m) =>
      Boolean(m.organization?.isPlatformOwner) &&
      (m.role === 'owner' || m.role === 'admin'),
  );
  return isRoleAdmin || isPlatformOwnerMember;
}

interface ResolvedActorResult {
  ok: boolean;
  error?: string;
  viewer?: CrucibleViewer;
}

async function resolveCrucibleActor(
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<ResolvedActorResult> {
  let verifiedUid: string | null = null;
  let verifiedEmail: string | null = null;

  const trimmedToken = (idToken || '').trim();
  const trimmedFallbackUid = (fallbackUid || '').trim();

  if (trimmedToken) {
    try {
      const decoded = await adminAuth.verifyIdToken(trimmedToken);
      verifiedUid = typeof decoded.uid === 'string' ? decoded.uid : null;
      verifiedEmail =
        typeof decoded.email === 'string'
          ? decoded.email.toLowerCase().trim()
          : null;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      if (
        message === 'DEV_MISSING_ADMIN_KEYS' &&
        process.env.NODE_ENV === 'development' &&
        trimmedFallbackUid
      ) {
        verifiedUid = trimmedFallbackUid;
      } else {
        return { ok: false, error: 'Authentication verification failed.' };
      }
    }
  } else if (
    process.env.NODE_ENV === 'development' &&
    !process.env.FIREBASE_PRIVATE_KEY &&
    trimmedFallbackUid
  ) {
    verifiedUid = trimmedFallbackUid;
  } else {
    return { ok: false, error: 'Missing authentication token.' };
  }

  const lookupFilters: Array<{
    firebaseUid?: string;
    id?: string;
    email?: string;
  }> = [];
  if (verifiedUid) {
    lookupFilters.push({ firebaseUid: verifiedUid });
    lookupFilters.push({ id: verifiedUid });
  }
  if (verifiedEmail) {
    lookupFilters.push({ email: verifiedEmail });
  }

  if (lookupFilters.length === 0) {
    return { ok: false, error: 'Unable to resolve authenticated user.' };
  }

  const user = await prisma.user.findFirst({
    where: { OR: lookupFilters },
    include: {
      organizationMembers: {
        include: {
          organization: {
            select: { isPlatformOwner: true },
          },
        },
      },
    },
  });

  if (!user) {
    return { ok: false, error: 'Society user record not found.' };
  }

  const rank = user.rank ?? 1;
  const isAdmin = computeIsAdmin(user);
  const isGatekeeper = isAdmin || rank >= 4;

  return {
    ok: true,
    viewer: {
      id: user.id,
      firebaseUid: user.firebaseUid,
      name: user.name,
      email: user.email,
      role: user.role,
      rank,
      avatarUrl: user.avatarUrl ?? null,
      isAdmin,
      isGatekeeper,
    },
  };
}

async function ensureDefaultSocietyGroup(): Promise<string> {
  const existingGroup = await prisma.communityGroup.findFirst({
    where: { name: 'FoodNerve Society' },
    select: { id: true },
  });
  if (existingGroup) {
    return existingGroup.id;
  }

  const community = await prisma.community.upsert({
    where: { roleKey: 'foodnerve_society' },
    update: {},
    create: {
      roleKey: 'foodnerve_society',
      displayName: 'FoodNerve Society',
    },
    select: { id: true },
  });

  const created = await prisma.communityGroup.create({
    data: {
      communityId: community.id,
      name: 'FoodNerve Society',
      memberCount: 0,
    },
    select: { id: true },
  });
  return created.id;
}

async function ensureDefaultDailySparkSeeded(): Promise<void> {
  const count = await prisma.dailySparkQuestion.count();
  if (count > 0) return;

  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0),
  );

  try {
    await prisma.dailySparkQuestion.create({
      data: {
        questionText: DEFAULT_DAILY_SPARK_SEED.questionText,
        category: DEFAULT_DAILY_SPARK_SEED.category,
        subcategory: DEFAULT_DAILY_SPARK_SEED.subcategory,
        era: DEFAULT_DAILY_SPARK_SEED.era,
        scheduledDate: todayUtc,
      },
    });
  } catch {
    // Ignore concurrent seed race on unique scheduledDate
  }
}

async function resolveUniqueScheduledDate(desired?: string | Date): Promise<Date> {
  let candidate: Date;
  if (desired instanceof Date && !Number.isNaN(desired.getTime())) {
    candidate = new Date(desired.getTime());
  } else if (typeof desired === 'string' && desired.trim()) {
    const parsed = new Date(desired.trim());
    candidate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  } else {
    candidate = new Date();
  }

  for (let attempt = 0; attempt < 25; attempt++) {
    const clash = await prisma.dailySparkQuestion.findUnique({
      where: { scheduledDate: candidate },
      select: { id: true },
    });
    if (!clash) return candidate;
    candidate = new Date(candidate.getTime() + 1000);
  }
  return new Date(Date.now() + Math.floor(Math.random() * 10000));
}

function buildSeedQuestionCreateData() {
  return CRUCIBLE_QUESTIONS.map((q) => ({
    orderIndex: q.orderIndex,
    questionText: q.questionText,
    status: 'active',
  }));
}

async function generateUniqueCampaignSlug(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  desiredTitle: string,
): Promise<string> {
  const base = slugify(desiredTitle) || `crucible-project-${Date.now()}`;
  let candidate = base;
  for (let suffix = 2; suffix <= 50; suffix++) {
    const existing = await tx.campaign.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
    candidate = `${base}-${suffix}`;
  }
  return `${base}-${Date.now()}`;
}

function normalizeSubgroupStatus(
  raw: string,
): SubgroupInitiativeItem['status'] {
  if (
    raw === 'ideation' ||
    raw === 'consensus' ||
    raw === 'review' ||
    raw === 'graduated' ||
    raw === 'failed'
  ) {
    return raw;
  }
  return 'ideation';
}

function normalizePitchStatus(raw: string): InitiativePitchItem['status'] {
  if (raw === 'pending' || raw === 'approved' || raw === 'rejected') {
    return raw;
  }
  return 'pending';
}

// ============================================================
// 1. OVERVIEW QUERY
// ============================================================

export async function getMeetCrucibleOverview(
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<MeetCrucibleOverviewResult> {
  try {
    const actorResult = await resolveCrucibleActor(idToken, fallbackUid);
    const viewer = actorResult.ok && actorResult.viewer ? actorResult.viewer : null;

    await ensureDefaultDailySparkSeeded();

    const [rawSparks, rawSubgroups] = await Promise.all([
      prisma.dailySparkQuestion.findMany({
        orderBy: [{ scheduledDate: 'desc' }, { createdAt: 'desc' }],
        take: 14,
        include: {
          cards: {
            orderBy: [{ likes: 'desc' }, { createdAt: 'desc' }],
            include: {
              author: {
                select: {
                  id: true,
                  name: true,
                  avatarUrl: true,
                  rank: true,
                },
              },
              blocks: {
                orderBy: { orderIndex: 'asc' },
              },
              initiative: {
                select: { id: true },
              },
            },
          },
        },
      }),
      prisma.subgroupInitiative.findMany({
        orderBy: { createdAt: 'desc' },
        take: 40,
        include: {
          sourceCard: {
            include: {
              blocks: {
                orderBy: { orderIndex: 'asc' },
              },
            },
          },
          participants: {
            orderBy: { joinedAt: 'asc' },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  avatarUrl: true,
                  rank: true,
                },
              },
            },
          },
          followers: {
            select: { userId: true },
          },
          questions: {
            orderBy: { orderIndex: 'asc' },
            include: {
              votes: {
                include: {
                  participant: {
                    select: {
                      id: true,
                      userId: true,
                      status: true,
                      user: {
                        select: { name: true },
                      },
                    },
                  },
                },
              },
            },
          },
          pitch: {
            include: {
              campaign: {
                select: {
                  id: true,
                  slug: true,
                  tier: true,
                  title: true,
                  status: true,
                },
              },
              reviews: {
                include: {
                  reviewer: {
                    select: {
                      id: true,
                      name: true,
                      rank: true,
                      role: true,
                      organizationMembers: {
                        include: {
                          organization: {
                            select: { isPlatformOwner: true },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    const dailySparks: DailySparkItem[] = rawSparks.map((spark) => ({
      id: spark.id,
      questionText: spark.questionText,
      category: spark.category,
      subcategory: spark.subcategory,
      era: spark.era ?? null,
      scheduledDate: spark.scheduledDate.toISOString(),
      isProcessed: spark.isProcessed,
      createdAt: spark.createdAt.toISOString(),
      cards: spark.cards.map((card) => {
        const likedBy = parseLikedByJson(card.likedByJson);
        const extracted = extractCardFields(card.blocks);
        return {
          id: card.id,
          dailySparkId: card.dailySparkId,
          groupId: card.groupId,
          authorId: card.authorId,
          authorName: card.author.name,
          authorAvatarUrl: card.author.avatarUrl ?? null,
          authorRank: card.author.rank ?? 1,
          headline: extracted.headline || 'Community Response',
          thesis: extracted.thesis,
          evidenceNote: extracted.evidenceNote,
          likes: card.likes,
          viewerHasLiked: viewer ? likedBy.includes(viewer.id) : false,
          hasSpawnedSubgroup: card.hasSpawnedSubgroup || Boolean(card.initiative),
          subgroupId: card.initiative?.id ?? null,
          createdAt: card.createdAt.toISOString(),
        };
      }),
    }));

    const gatekeeperQueue: GatekeeperQueueItem[] = [];

    const subgroups: SubgroupInitiativeItem[] = rawSubgroups.map((sg) => {
      const sourceFields = sg.sourceCard
        ? extractCardFields(sg.sourceCard.blocks)
        : null;
      const activeParticipants = sg.participants.filter(
        (p) => p.status === 'active',
      );
      const viewerIsParticipant = viewer
        ? activeParticipants.some((p) => p.userId === viewer.id)
        : false;
      const viewerIsFollowing = viewer
        ? sg.followers.some((f) => f.userId === viewer.id)
        : false;

      const questions: ConsensusQuestionItem[] = sg.questions.map((q) => {
        const activeVotes = q.votes.filter(
          (v) => v.participant.status === 'active',
        );
        const agreeCount = activeVotes.filter(
          (v) => v.voteStatus === 'agree',
        ).length;
        const disagreeCount = activeVotes.filter(
          (v) => v.voteStatus === 'disagree',
        ).length;
        const viewerVoteRow = viewer
          ? activeVotes.find((v) => v.participant.userId === viewer.id)
          : undefined;

        return {
          id: q.id,
          initiativeId: q.initiativeId,
          orderIndex: q.orderIndex,
          stageNumber: getStageForQuestion(q.orderIndex).stageNumber,
          questionText: q.questionText,
          proposedAnswer: q.proposedAnswer ?? null,
          status: q.status === 'passed' ? 'passed' : 'active',
          startedAt: q.startedAt.toISOString(),
          passedAt: q.passedAt ? q.passedAt.toISOString() : null,
          agreeCount,
          disagreeCount,
          viewerVote:
            viewerVoteRow?.voteStatus === 'agree'
              ? 'agree'
              : viewerVoteRow?.voteStatus === 'disagree'
                ? 'disagree'
                : null,
          votes: activeVotes.map((v) => ({
            id: v.id,
            participantId: v.participantId,
            userId: v.participant.userId,
            userName: v.participant.user.name,
            voteStatus: v.voteStatus === 'agree' ? 'agree' : 'disagree',
          })),
        };
      });

      const passedQuestionCount = questions.filter(
        (q) => q.status === 'passed',
      ).length;

      let pitchItem: InitiativePitchItem | null = null;
      if (sg.pitch) {
        const reviews: PitchReviewItem[] = sg.pitch.reviews.map((r) => {
          const reviewerIsAdmin = computeIsAdmin(r.reviewer);
          return {
            id: r.id,
            pitchId: r.pitchId,
            reviewerId: r.reviewerId,
            reviewerName: r.reviewer.name,
            reviewerRank: r.reviewer.rank ?? 1,
            reviewerIsAdmin,
            vote: r.vote === 'approve' ? 'approve' : 'reject',
            feedback: r.feedback,
            isHelpful: r.isHelpful ?? null,
            ratedAt: r.ratedAt ? r.ratedAt.toISOString() : null,
          };
        });

        const approvedReviews = reviews.filter((r) => r.vote === 'approve');
        const adminApprovalCount = approvedReviews.filter(
          (r) => r.reviewerIsAdmin,
        ).length;
        const gatekeeperApprovalCount = approvedReviews.filter(
          (r) => r.reviewerRank >= 4,
        ).length;

        pitchItem = {
          id: sg.pitch.id,
          initiativeId: sg.pitch.initiativeId,
          title: sg.pitch.title,
          summary: sg.pitch.summary,
          proposedTier: normalizeCrucibleTier(sg.pitch.proposedTier),
          status: normalizePitchStatus(sg.pitch.status),
          createdAt: sg.pitch.createdAt.toISOString(),
          approvalCount: approvedReviews.length,
          adminApprovalCount,
          gatekeeperApprovalCount,
          reviews,
          campaign: sg.pitch.campaign
            ? {
                id: sg.pitch.campaign.id,
                slug: sg.pitch.campaign.slug || sg.pitch.campaign.id,
                tier: normalizeCrucibleTier(sg.pitch.campaign.tier),
                title: sg.pitch.campaign.title,
                status: sg.pitch.campaign.status,
              }
            : null,
        };
      }

      const resolvedTitle =
        sg.title.trim() ||
        sourceFields?.headline ||
        sg.pitch?.title ||
        'Untitled Crucible Subgroup';
      const resolvedSummary =
        sg.summary.trim() || sourceFields?.thesis || sg.pitch?.summary || '';

      const item: SubgroupInitiativeItem = {
        id: sg.id,
        sourceCardId: sg.sourceCardId ?? null,
        sourceCardHeadline: sourceFields?.headline || null,
        groupId: sg.groupId,
        title: resolvedTitle,
        summary: resolvedSummary,
        proposedTier: normalizeCrucibleTier(sg.proposedTier),
        createdById: sg.createdById ?? null,
        status: normalizeSubgroupStatus(sg.status),
        createdAt: sg.createdAt.toISOString(),
        activeParticipantCount: activeParticipants.length,
        followerCount: sg.followers.length,
        viewerIsParticipant,
        viewerIsFollowing,
        passedQuestionCount,
        totalQuestionCount: questions.length,
        participants: activeParticipants.map((p) => ({
          id: p.id,
          userId: p.userId,
          name: p.user.name,
          avatarUrl: p.user.avatarUrl ?? null,
          rank: p.user.rank ?? 1,
          status: p.status,
          joinedAt: p.joinedAt.toISOString(),
        })),
        questions,
        pitch: pitchItem,
      };

      if (pitchItem && pitchItem.status === 'pending') {
        gatekeeperQueue.push({
          pitch: pitchItem,
          subgroupId: item.id,
          subgroupTitle: item.title,
          subgroupStatus: item.status,
          activeParticipantCount: item.activeParticipantCount,
          passedQuestionCount: item.passedQuestionCount,
        });
      }

      return item;
    });

    return {
      ok: true,
      viewer,
      dailySparks,
      subgroups,
      gatekeeperQueue,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      error: `Failed to load Crucible overview: ${message}`,
      viewer: null,
      dailySparks: [],
      subgroups: [],
      gatekeeperQueue: [],
    };
  }
}

// ============================================================
// 2. ADMIN: CREATE DAILY SPARK QUESTION
// ============================================================

export async function createDailySparkAdmin(
  input: CreateDailySparkInput,
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{ ok: boolean; spark?: DailySparkItem; error?: string }> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }
  if (!actor.viewer.isAdmin) {
    return {
      ok: false,
      error: 'Only Society Admins can post Daily Spark questions.',
    };
  }

  const questionText = (input.questionText || '').trim();
  const category = (input.category || 'Food Systems').trim().slice(0, 80);
  const subcategory = (input.subcategory || 'Field Research').trim().slice(0, 80);
  const era = input.era ? input.era.trim().slice(0, 40) : null;

  if (questionText.length < 10) {
    return {
      ok: false,
      error: 'Please write a clear question of at least 10 characters.',
    };
  }
  if (questionText.length > 500) {
    return {
      ok: false,
      error: 'Daily Spark questions must be 500 characters or fewer.',
    };
  }

  try {
    const scheduledDate = await resolveUniqueScheduledDate(input.scheduledDate);
    const created = await prisma.dailySparkQuestion.create({
      data: {
        questionText,
        category: category || 'Food Systems',
        subcategory: subcategory || 'Field Research',
        era,
        scheduledDate,
      },
    });

    safeRevalidatePaths(['/meet']);

    return {
      ok: true,
      spark: {
        id: created.id,
        questionText: created.questionText,
        category: created.category,
        subcategory: created.subcategory,
        era: created.era ?? null,
        scheduledDate: created.scheduledDate.toISOString(),
        isProcessed: created.isProcessed,
        createdAt: created.createdAt.toISOString(),
        cards: [],
      },
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Could not create Daily Spark: ${message}` };
  }
}

// ============================================================
// 3. MEMBER: SUBMIT DAILY SPARK RESPONSE CARD
// ============================================================

export async function submitDailySparkCard(
  input: SubmitDailySparkCardInput,
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{ ok: boolean; card?: DailySparkCardItem; error?: string }> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }

  const dailySparkId = (input.dailySparkId || '').trim();
  const headline = (input.headline || '').trim();
  const thesis = (input.thesis || '').trim();
  const evidenceNote = (input.evidenceNote || '').trim();

  if (!dailySparkId) {
    return { ok: false, error: 'Missing Daily Spark question ID.' };
  }
  if (headline.length < 3 || headline.length > 180) {
    return {
      ok: false,
      error: 'Headline must be between 3 and 180 characters.',
    };
  }
  if (thesis.length < 10 || thesis.length > 3000) {
    return {
      ok: false,
      error: 'Your core take must be between 10 and 3,000 characters.',
    };
  }
  if (evidenceNote.length > 2000) {
    return {
      ok: false,
      error: 'Field proof note must be 2,000 characters or fewer.',
    };
  }

  try {
    const spark = await prisma.dailySparkQuestion.findUnique({
      where: { id: dailySparkId },
      select: { id: true },
    });
    if (!spark) {
      return { ok: false, error: 'Daily Spark question not found.' };
    }

    const groupId = await ensureDefaultSocietyGroup();

    const card = await prisma.communityCard.create({
      data: {
        groupId,
        authorId: actor.viewer.id,
        dailySparkId,
        likes: 0,
        likedByJson: '[]',
        hasSpawnedSubgroup: false,
        blocks: {
          create: [
            {
              orderIndex: 0,
              blockType: 'headline',
              content: JSON.stringify({ text: headline }),
            },
            {
              orderIndex: 1,
              blockType: 'thesis',
              content: JSON.stringify({ text: thesis }),
            },
            ...(evidenceNote
              ? [
                  {
                    orderIndex: 2,
                    blockType: 'evidence_note',
                    content: JSON.stringify({ text: evidenceNote }),
                  },
                ]
              : []),
          ],
        },
      },
    });

    safeRevalidatePaths(['/meet']);

    return {
      ok: true,
      card: {
        id: card.id,
        dailySparkId: card.dailySparkId,
        groupId: card.groupId,
        authorId: actor.viewer.id,
        authorName: actor.viewer.name,
        authorAvatarUrl: actor.viewer.avatarUrl,
        authorRank: actor.viewer.rank,
        headline,
        thesis,
        evidenceNote,
        likes: 0,
        viewerHasLiked: false,
        hasSpawnedSubgroup: false,
        subgroupId: null,
        createdAt: card.createdAt.toISOString(),
      },
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Could not submit response card: ${message}` };
  }
}

// ============================================================
// 4. MEMBER: TOGGLE CARD LIKE & AUTO-SPAWN SUBGROUP AT THRESHOLD
// ============================================================

export async function toggleDailySparkCardLike(
  cardId: string,
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{
  ok: boolean;
  liked?: boolean;
  likes?: number;
  spawnedSubgroupId?: string | null;
  error?: string;
}> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }

  const cleanedCardId = (cardId || '').trim();
  if (!cleanedCardId) {
    return { ok: false, error: 'Missing response card ID.' };
  }

  const viewerId = actor.viewer.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const card = await tx.communityCard.findUnique({
        where: { id: cleanedCardId },
        include: {
          blocks: { orderBy: { orderIndex: 'asc' } },
          initiative: { select: { id: true } },
          dailySpark: { select: { questionText: true } },
        },
      });

      if (!card) {
        return { ok: false as const, error: 'Response card not found.' };
      }

      const likedBy = new Set(parseLikedByJson(card.likedByJson));
      let liked = false;
      if (likedBy.has(viewerId)) {
        likedBy.delete(viewerId);
        liked = false;
      } else {
        likedBy.add(viewerId);
        liked = true;
      }

      const nextLikedList = Array.from(likedBy);
      const nextLikes = nextLikedList.length;

      let spawnedSubgroupId: string | null = card.initiative?.id ?? null;

      if (
        nextLikes >= CRUCIBLE_LIKE_THRESHOLD &&
        !card.hasSpawnedSubgroup &&
        !card.initiative
      ) {
        const extracted = extractCardFields(card.blocks);
        const initialMemberIds = Array.from(new Set([card.authorId, viewerId]));

        const createdSubgroup = await tx.subgroupInitiative.create({
          data: {
            sourceCardId: card.id,
            groupId: card.groupId,
            title:
              extracted.headline ||
              card.dailySpark.questionText.slice(0, 120) ||
              'Crucible Subgroup',
            summary: extracted.thesis || extracted.evidenceNote || '',
            proposedTier: 'initiative',
            createdById: card.authorId,
            status: 'ideation',
            participants: {
              create: initialMemberIds.map((userId) => ({
                userId,
                status: 'active',
              })),
            },
            questions: {
              create: buildSeedQuestionCreateData(),
            },
          },
          select: { id: true },
        });

        spawnedSubgroupId = createdSubgroup.id;

        await tx.communityCard.update({
          where: { id: card.id },
          data: {
            likes: nextLikes,
            likedByJson: JSON.stringify(nextLikedList),
            hasSpawnedSubgroup: true,
          },
        });
      } else {
        await tx.communityCard.update({
          where: { id: card.id },
          data: {
            likes: nextLikes,
            likedByJson: JSON.stringify(nextLikedList),
          },
        });
      }

      return {
        ok: true as const,
        liked,
        likes: nextLikes,
        spawnedSubgroupId,
      };
    });

    if (result.ok) {
      safeRevalidatePaths(['/meet']);
    }
    return result;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Could not update card like: ${message}` };
  }
}

// ============================================================
// 5. ADMIN: PROMOTE ANY CARD TO SUBGROUP
// ============================================================

export async function promoteCardToSubgroupAdmin(
  cardId: string,
  proposedTier?: CrucibleTier,
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{
  ok: boolean;
  subgroupId?: string;
  alreadyExisted?: boolean;
  error?: string;
}> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }
  if (!actor.viewer.isAdmin) {
    return {
      ok: false,
      error: 'Only Society Admins can promote response cards into Subgroups.',
    };
  }

  const cleanedCardId = (cardId || '').trim();
  if (!cleanedCardId) {
    return { ok: false, error: 'Missing response card ID.' };
  }

  const normalizedTier = normalizeCrucibleTier(proposedTier);
  const adminId = actor.viewer.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const card = await tx.communityCard.findUnique({
        where: { id: cleanedCardId },
        include: {
          blocks: { orderBy: { orderIndex: 'asc' } },
          initiative: { select: { id: true } },
          dailySpark: { select: { questionText: true } },
        },
      });

      if (!card) {
        return { ok: false as const, error: 'Response card not found.' };
      }

      if (card.initiative) {
        return {
          ok: true as const,
          subgroupId: card.initiative.id,
          alreadyExisted: true,
        };
      }

      const extracted = extractCardFields(card.blocks);
      const initialMemberIds = Array.from(new Set([card.authorId, adminId]));

      const created = await tx.subgroupInitiative.create({
        data: {
          sourceCardId: card.id,
          groupId: card.groupId,
          title:
            extracted.headline ||
            card.dailySpark.questionText.slice(0, 120) ||
            'Crucible Subgroup',
          summary: extracted.thesis || extracted.evidenceNote || '',
          proposedTier: normalizedTier,
          createdById: adminId,
          status: 'ideation',
          participants: {
            create: initialMemberIds.map((userId) => ({
              userId,
              status: 'active',
            })),
          },
          questions: {
            create: buildSeedQuestionCreateData(),
          },
        },
        select: { id: true },
      });

      await tx.communityCard.update({
        where: { id: card.id },
        data: { hasSpawnedSubgroup: true },
      });

      return {
        ok: true as const,
        subgroupId: created.id,
        alreadyExisted: false,
      };
    });

    if (result.ok) {
      safeRevalidatePaths(['/meet']);
    }
    return result;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Could not promote card: ${message}` };
  }
}

// ============================================================
// 6. ADMIN: DIRECTLY CREATE BOOK / PROJECT SUBGROUP
// ============================================================

export async function createDirectSubgroupAdmin(
  input: CreateDirectSubgroupInput,
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{ ok: boolean; subgroupId?: string; error?: string }> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }
  if (!actor.viewer.isAdmin) {
    return {
      ok: false,
      error: 'Only Society Admins can directly start a Book or Project Subgroup.',
    };
  }

  const title = (input.title || '').trim();
  const summary = (input.summary || '').trim();
  const proposedTier = normalizeCrucibleTier(input.proposedTier);

  if (title.length < 3 || title.length > 160) {
    return {
      ok: false,
      error: 'Subgroup title must be between 3 and 160 characters.',
    };
  }
  if (summary.length < 10 || summary.length > 3000) {
    return {
      ok: false,
      error: 'Subgroup summary must be between 10 and 3,000 characters.',
    };
  }

  const adminId = actor.viewer.id;

  try {
    const groupId = await ensureDefaultSocietyGroup();

    const created = await prisma.$transaction(async (tx) => {
      return tx.subgroupInitiative.create({
        data: {
          sourceCardId: null,
          groupId,
          title,
          summary,
          proposedTier,
          createdById: adminId,
          status: 'ideation',
          participants: {
            create: [{ userId: adminId, status: 'active' }],
          },
          questions: {
            create: buildSeedQuestionCreateData(),
          },
        },
        select: { id: true },
      });
    });

    safeRevalidatePaths(['/meet']);
    return { ok: true, subgroupId: created.id };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Could not create Subgroup: ${message}` };
  }
}

// ============================================================
// 7A. MEMBER: JOIN OR LEAVE SUBGROUP
// ============================================================

export async function joinOrLeaveSubgroup(
  initiativeId: string,
  action: 'join' | 'leave',
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{
  ok: boolean;
  isParticipant?: boolean;
  activeParticipantCount?: number;
  error?: string;
}> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }

  const cleanedId = (initiativeId || '').trim();
  if (!cleanedId) {
    return { ok: false, error: 'Missing Subgroup ID.' };
  }
  if (action !== 'join' && action !== 'leave') {
    return { ok: false, error: 'Action must be "join" or "leave".' };
  }

  const viewerId = actor.viewer.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const subgroup = await tx.subgroupInitiative.findUnique({
        where: { id: cleanedId },
        select: { id: true, status: true },
      });
      if (!subgroup) {
        return { ok: false as const, error: 'Subgroup not found.' };
      }

      if (action === 'join') {
        await tx.subgroupParticipant.upsert({
          where: {
            initiativeId_userId: {
              initiativeId: cleanedId,
              userId: viewerId,
            },
          },
          update: {
            status: 'active',
            leftAt: null,
          },
          create: {
            initiativeId: cleanedId,
            userId: viewerId,
            status: 'active',
          },
        });
      } else {
        const existing = await tx.subgroupParticipant.findUnique({
          where: {
            initiativeId_userId: {
              initiativeId: cleanedId,
              userId: viewerId,
            },
          },
          select: { id: true },
        });
        if (existing) {
          await tx.subgroupParticipant.update({
            where: { id: existing.id },
            data: {
              status: 'left',
              leftAt: new Date(),
            },
          });
        }
      }

      const activeParticipantCount = await tx.subgroupParticipant.count({
        where: { initiativeId: cleanedId, status: 'active' },
      });

      // Recompute active questions when membership shrinks so majority updates immediately
      if (
        action === 'leave' &&
        (subgroup.status === 'ideation' || subgroup.status === 'consensus')
      ) {
        const questions = await tx.consensusQuestion.findMany({
          where: { initiativeId: cleanedId },
          include: {
            votes: {
              where: { participant: { status: 'active' } },
              select: { voteStatus: true },
            },
          },
        });

        let passedCount = 0;
        for (const q of questions) {
          if (q.status === 'passed') {
            passedCount += 1;
            continue;
          }
          if (q.proposedAnswer && q.proposedAnswer.trim().length > 0) {
            const agrees = q.votes.filter(
              (v) => v.voteStatus === 'agree',
            ).length;
            if (isMajorityPassed(agrees, activeParticipantCount)) {
              await tx.consensusQuestion.update({
                where: { id: q.id },
                data: { status: 'passed', passedAt: new Date() },
              });
              passedCount += 1;
            }
          }
        }

        if (
          questions.length >= 25 &&
          passedCount === questions.length &&
          subgroup.status === 'ideation'
        ) {
          await tx.subgroupInitiative.update({
            where: { id: cleanedId },
            data: { status: 'consensus' },
          });
        }
      }

      return {
        ok: true as const,
        isParticipant: action === 'join',
        activeParticipantCount,
      };
    });

    if (result.ok) {
      safeRevalidatePaths(['/meet']);
    }
    return result;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      error: `Could not update Subgroup membership: ${message}`,
    };
  }
}

// ============================================================
// 7B. MEMBER: TOGGLE FOLLOW SUBGROUP
// ============================================================

export async function toggleFollowSubgroup(
  initiativeId: string,
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{
  ok: boolean;
  isFollowing?: boolean;
  followerCount?: number;
  error?: string;
}> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }

  const cleanedId = (initiativeId || '').trim();
  if (!cleanedId) {
    return { ok: false, error: 'Missing Subgroup ID.' };
  }

  const viewerId = actor.viewer.id;

  try {
    const subgroup = await prisma.subgroupInitiative.findUnique({
      where: { id: cleanedId },
      select: { id: true },
    });
    if (!subgroup) {
      return { ok: false, error: 'Subgroup not found.' };
    }

    const existing = await prisma.subgroupFollower.findUnique({
      where: {
        initiativeId_userId: {
          initiativeId: cleanedId,
          userId: viewerId,
        },
      },
      select: { id: true },
    });

    let isFollowing = false;
    if (existing) {
      await prisma.subgroupFollower.delete({ where: { id: existing.id } });
      isFollowing = false;
    } else {
      await prisma.subgroupFollower.create({
        data: { initiativeId: cleanedId, userId: viewerId },
      });
      isFollowing = true;
    }

    const followerCount = await prisma.subgroupFollower.count({
      where: { initiativeId: cleanedId },
    });

    safeRevalidatePaths(['/meet']);
    return { ok: true, isFollowing, followerCount };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Could not update follow status: ${message}` };
  }
}

// ============================================================
// 8. PARTICIPANT: PROPOSE OR REVISE CONSENSUS ANSWER
// ============================================================

export async function proposeConsensusAnswer(
  questionId: string,
  proposedAnswer: string,
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{
  ok: boolean;
  questionStatus?: 'active' | 'passed';
  agreeCount?: number;
  activeParticipantCount?: number;
  subgroupStatus?: string;
  error?: string;
}> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }

  const cleanedQuestionId = (questionId || '').trim();
  const trimmedAnswer = (proposedAnswer || '').trim();

  if (!cleanedQuestionId) {
    return { ok: false, error: 'Missing question ID.' };
  }
  if (trimmedAnswer.length < 5 || trimmedAnswer.length > 4000) {
    return {
      ok: false,
      error: 'Answer must be between 5 and 4,000 characters.',
    };
  }

  const viewerId = actor.viewer.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const question = await tx.consensusQuestion.findUnique({
        where: { id: cleanedQuestionId },
        include: {
          initiative: {
            select: { id: true, status: true },
          },
        },
      });

      if (!question) {
        return { ok: false as const, error: 'Crucible question not found.' };
      }

      if (
        question.initiative.status === 'review' ||
        question.initiative.status === 'graduated' ||
        question.initiative.status === 'failed'
      ) {
        return {
          ok: false as const,
          error: 'Answers are locked while this Subgroup is in review or graduated.',
        };
      }

      const participant = await tx.subgroupParticipant.findUnique({
        where: {
          initiativeId_userId: {
            initiativeId: question.initiativeId,
            userId: viewerId,
          },
        },
        select: { id: true, status: true },
      });

      if (!participant || participant.status !== 'active') {
        return {
          ok: false as const,
          error: 'Join this Subgroup as an active participant before drafting answers.',
        };
      }

      const previousText = (question.proposedAnswer || '').trim();
      const textChanged = previousText !== trimmedAnswer;

      if (textChanged) {
        await tx.consensusVote.deleteMany({
          where: { questionId: question.id },
        });
      }

      await tx.consensusVote.upsert({
        where: {
          questionId_participantId: {
            questionId: question.id,
            participantId: participant.id,
          },
        },
        update: { voteStatus: 'agree' },
        create: {
          questionId: question.id,
          participantId: participant.id,
          voteStatus: 'agree',
        },
      });

      const [activeParticipantCount, agreeCount] = await Promise.all([
        tx.subgroupParticipant.count({
          where: { initiativeId: question.initiativeId, status: 'active' },
        }),
        tx.consensusVote.count({
          where: {
            questionId: question.id,
            voteStatus: 'agree',
            participant: { status: 'active' },
          },
        }),
      ]);

      const passed = isMajorityPassed(agreeCount, activeParticipantCount);
      const nextQuestionStatus: 'active' | 'passed' = passed
        ? 'passed'
        : 'active';

      await tx.consensusQuestion.update({
        where: { id: question.id },
        data: {
          proposedAnswer: trimmedAnswer,
          status: nextQuestionStatus,
          passedAt: passed ? new Date() : null,
        },
      });

      const [totalQuestions, passedQuestions] = await Promise.all([
        tx.consensusQuestion.count({
          where: { initiativeId: question.initiativeId },
        }),
        tx.consensusQuestion.count({
          where: { initiativeId: question.initiativeId, status: 'passed' },
        }),
      ]);

      let nextSubgroupStatus = question.initiative.status;
      if (
        totalQuestions >= 25 &&
        passedQuestions === totalQuestions &&
        question.initiative.status === 'ideation'
      ) {
        nextSubgroupStatus = 'consensus';
        await tx.subgroupInitiative.update({
          where: { id: question.initiativeId },
          data: { status: 'consensus' },
        });
      } else if (
        passedQuestions < totalQuestions &&
        question.initiative.status === 'consensus'
      ) {
        nextSubgroupStatus = 'ideation';
        await tx.subgroupInitiative.update({
          where: { id: question.initiativeId },
          data: { status: 'ideation' },
        });
      }

      return {
        ok: true as const,
        questionStatus: nextQuestionStatus,
        agreeCount,
        activeParticipantCount,
        subgroupStatus: nextSubgroupStatus,
      };
    });

    if (result.ok) {
      safeRevalidatePaths(['/meet']);
    }
    return result;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Could not save draft answer: ${message}` };
  }
}

// ============================================================
// 9. PARTICIPANT: CAST CONSENSUS VOTE
// ============================================================

export async function castConsensusVote(
  questionId: string,
  voteStatus: 'agree' | 'disagree',
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{
  ok: boolean;
  questionStatus?: 'active' | 'passed';
  agreeCount?: number;
  disagreeCount?: number;
  activeParticipantCount?: number;
  subgroupStatus?: string;
  error?: string;
}> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }

  const cleanedQuestionId = (questionId || '').trim();
  if (!cleanedQuestionId) {
    return { ok: false, error: 'Missing question ID.' };
  }
  if (voteStatus !== 'agree' && voteStatus !== 'disagree') {
    return { ok: false, error: 'Vote must be "agree" or "disagree".' };
  }

  const viewerId = actor.viewer.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const question = await tx.consensusQuestion.findUnique({
        where: { id: cleanedQuestionId },
        include: {
          initiative: {
            select: { id: true, status: true },
          },
        },
      });

      if (!question) {
        return { ok: false as const, error: 'Crucible question not found.' };
      }

      if (
        question.initiative.status === 'review' ||
        question.initiative.status === 'graduated' ||
        question.initiative.status === 'failed'
      ) {
        return {
          ok: false as const,
          error: 'Voting is closed while this Subgroup is in review or graduated.',
        };
      }

      if (!question.proposedAnswer || !question.proposedAnswer.trim()) {
        return {
          ok: false as const,
          error: 'Draft an answer before voting on this question.',
        };
      }

      const participant = await tx.subgroupParticipant.findUnique({
        where: {
          initiativeId_userId: {
            initiativeId: question.initiativeId,
            userId: viewerId,
          },
        },
        select: { id: true, status: true },
      });

      if (!participant || participant.status !== 'active') {
        return {
          ok: false as const,
          error: 'Join this Subgroup as an active participant before voting.',
        };
      }

      await tx.consensusVote.upsert({
        where: {
          questionId_participantId: {
            questionId: question.id,
            participantId: participant.id,
          },
        },
        update: { voteStatus },
        create: {
          questionId: question.id,
          participantId: participant.id,
          voteStatus,
        },
      });

      const [activeParticipantCount, activeVotes] = await Promise.all([
        tx.subgroupParticipant.count({
          where: { initiativeId: question.initiativeId, status: 'active' },
        }),
        tx.consensusVote.findMany({
          where: {
            questionId: question.id,
            participant: { status: 'active' },
          },
          select: { voteStatus: true },
        }),
      ]);

      const agreeCount = activeVotes.filter(
        (v) => v.voteStatus === 'agree',
      ).length;
      const disagreeCount = activeVotes.filter(
        (v) => v.voteStatus === 'disagree',
      ).length;
      const passed = isMajorityPassed(agreeCount, activeParticipantCount);
      const nextQuestionStatus: 'active' | 'passed' = passed
        ? 'passed'
        : 'active';

      await tx.consensusQuestion.update({
        where: { id: question.id },
        data: {
          status: nextQuestionStatus,
          passedAt: passed ? (question.passedAt ?? new Date()) : null,
        },
      });

      const [totalQuestions, passedQuestions] = await Promise.all([
        tx.consensusQuestion.count({
          where: { initiativeId: question.initiativeId },
        }),
        tx.consensusQuestion.count({
          where: { initiativeId: question.initiativeId, status: 'passed' },
        }),
      ]);

      let nextSubgroupStatus = question.initiative.status;
      if (
        totalQuestions >= 25 &&
        passedQuestions === totalQuestions &&
        question.initiative.status === 'ideation'
      ) {
        nextSubgroupStatus = 'consensus';
        await tx.subgroupInitiative.update({
          where: { id: question.initiativeId },
          data: { status: 'consensus' },
        });
      } else if (
        passedQuestions < totalQuestions &&
        question.initiative.status === 'consensus'
      ) {
        nextSubgroupStatus = 'ideation';
        await tx.subgroupInitiative.update({
          where: { id: question.initiativeId },
          data: { status: 'ideation' },
        });
      }

      return {
        ok: true as const,
        questionStatus: nextQuestionStatus,
        agreeCount,
        disagreeCount,
        activeParticipantCount,
        subgroupStatus: nextSubgroupStatus,
      };
    });

    if (result.ok) {
      safeRevalidatePaths(['/meet']);
    }
    return result;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Could not record vote: ${message}` };
  }
}

// ============================================================
// 10. PARTICIPANT / ADMIN: SUBMIT FINAL INITIATIVE PITCH
// ============================================================

export async function submitInitiativePitch(
  input: SubmitInitiativePitchInput,
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{ ok: boolean; pitchId?: string; error?: string }> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }

  const initiativeId = (input.initiativeId || '').trim();
  const title = (input.title || '').trim();
  const summary = (input.summary || '').trim();
  const proposedTier = normalizeCrucibleTier(input.proposedTier);

  if (!initiativeId) {
    return { ok: false, error: 'Missing Subgroup ID.' };
  }
  if (title.length < 3 || title.length > 160) {
    return {
      ok: false,
      error: 'Pitch title must be between 3 and 160 characters.',
    };
  }
  if (summary.length < 15 || summary.length > 4000) {
    return {
      ok: false,
      error: 'Pitch summary must be between 15 and 4,000 characters.',
    };
  }

  const viewer = actor.viewer;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const subgroup = await tx.subgroupInitiative.findUnique({
        where: { id: initiativeId },
        include: {
          participants: {
            where: { userId: viewer.id, status: 'active' },
            select: { id: true },
          },
          questions: {
            select: { status: true },
          },
          pitch: {
            select: { id: true, status: true },
          },
        },
      });

      if (!subgroup) {
        return { ok: false as const, error: 'Subgroup not found.' };
      }

      if (subgroup.status === 'graduated' || subgroup.pitch?.status === 'approved') {
        return {
          ok: false as const,
          error: 'This Subgroup has already graduated into Books & Projects.',
        };
      }

      const isActiveMember = subgroup.participants.length > 0;
      if (!isActiveMember && !viewer.isAdmin) {
        return {
          ok: false as const,
          error: 'Only active Subgroup participants or Society Admins can submit the final pitch.',
        };
      }

      const totalQuestions = subgroup.questions.length;
      const passedQuestions = subgroup.questions.filter(
        (q) => q.status === 'passed',
      ).length;

      if (totalQuestions < 25 || passedQuestions < totalQuestions) {
        return {
          ok: false as const,
          error: `All 25 Crucible questions must pass before submitting a pitch (${passedQuestions}/${totalQuestions} passed).`,
        };
      }

      const pitch = await tx.initiativePitch.upsert({
        where: { initiativeId },
        update: {
          title,
          summary,
          proposedTier,
          status: 'pending',
        },
        create: {
          initiativeId,
          title,
          summary,
          proposedTier,
          status: 'pending',
        },
        select: { id: true },
      });

      await tx.subgroupInitiative.update({
        where: { id: initiativeId },
        data: {
          status: 'review',
          title,
          summary,
          proposedTier,
        },
      });

      return { ok: true as const, pitchId: pitch.id };
    });

    if (result.ok) {
      safeRevalidatePaths(['/meet']);
    }
    return result;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Could not submit pitch: ${message}` };
  }
}

// ============================================================
// 11. GATEKEEPER: REVIEW PITCH & AUTO-GRADUATE INTO CAMPAIGN
// ============================================================

export async function reviewInitiativePitch(
  input: ReviewInitiativePitchInput,
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{
  ok: boolean;
  reviewId?: string;
  graduated?: boolean;
  campaignId?: string | null;
  campaignSlug?: string | null;
  error?: string;
}> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }
  if (!actor.viewer.isGatekeeper) {
    return {
      ok: false,
      error: 'Only Rank 4-5 members and Society Admins can review Crucible pitches.',
    };
  }

  const pitchId = (input.pitchId || '').trim();
  const vote = input.vote;
  const feedback = (input.feedback || '').trim();

  if (!pitchId) {
    return { ok: false, error: 'Missing pitch ID.' };
  }
  if (vote !== 'approve' && vote !== 'reject') {
    return { ok: false, error: 'Review vote must be "approve" or "reject".' };
  }
  if (feedback.length < 10 || feedback.length > 3000) {
    return {
      ok: false,
      error: 'Please include actionable feedback (10 to 3,000 characters).',
    };
  }

  const reviewerId = actor.viewer.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const pitch = await tx.initiativePitch.findUnique({
        where: { id: pitchId },
        include: {
          campaign: { select: { id: true, slug: true } },
          initiative: {
            include: {
              participants: {
                where: { status: 'active' },
                orderBy: { joinedAt: 'asc' },
                select: { userId: true },
              },
            },
          },
        },
      });

      if (!pitch) {
        return { ok: false as const, error: 'Initiative pitch not found.' };
      }

      if (pitch.status === 'approved' && pitch.campaign) {
        return {
          ok: false as const,
          error: 'This pitch has already graduated into Books & Projects.',
        };
      }

      const review = await tx.pitchReview.upsert({
        where: {
          pitchId_reviewerId: {
            pitchId: pitch.id,
            reviewerId,
          },
        },
        update: {
          vote,
          feedback,
        },
        create: {
          pitchId: pitch.id,
          reviewerId,
          vote,
          feedback,
        },
        select: { id: true },
      });

      const allReviews = await tx.pitchReview.findMany({
        where: { pitchId: pitch.id },
        include: {
          reviewer: {
            select: {
              id: true,
              rank: true,
              role: true,
              organizationMembers: {
                include: {
                  organization: {
                    select: { isPlatformOwner: true },
                  },
                },
              },
            },
          },
        },
      });

      let adminApprovals = 0;
      let rank45Approvals = 0;
      for (const r of allReviews) {
        if (r.vote !== 'approve') continue;
        if (computeIsAdmin(r.reviewer)) {
          adminApprovals += 1;
        }
        if ((r.reviewer.rank ?? 1) >= 4) {
          rank45Approvals += 1;
        }
      }

      const shouldGraduate = adminApprovals >= 1 || rank45Approvals >= 2;
      let graduated = false;
      let campaignId: string | null = pitch.campaign?.id ?? null;
      let campaignSlug: string | null = pitch.campaign?.slug ?? null;

      if (shouldGraduate) {
        if (!pitch.campaign) {
          let organizerId: string | null = null;
          if (pitch.initiative.createdById) {
            const creator = await tx.user.findUnique({
              where: { id: pitch.initiative.createdById },
              select: { id: true },
            });
            organizerId = creator?.id ?? null;
          }
          if (!organizerId) {
            organizerId =
              pitch.initiative.participants[0]?.userId ?? reviewerId;
          }

          const uniqueSlug = await generateUniqueCampaignSlug(tx, pitch.title);
          const deadline = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
          const tier = normalizeCrucibleTier(pitch.proposedTier);

          const createdCampaign = await tx.campaign.create({
            data: {
              slug: uniqueSlug,
              tier,
              title: pitch.title,
              subtitle: pitch.summary.slice(0, 180),
              description: pitch.summary,
              status: 'active_deployment',
              deadline,
              originTag: 'Crucible Graduated',
              organizerId,
              initiativeId: pitch.id,
              contributionTypesJson: '["copies","time","data","intro"]',
            },
            select: { id: true, slug: true },
          });

          campaignId = createdCampaign.id;
          campaignSlug = createdCampaign.slug;
        }

        await tx.initiativePitch.update({
          where: { id: pitch.id },
          data: { status: 'approved' },
        });
        await tx.subgroupInitiative.update({
          where: { id: pitch.initiativeId },
          data: { status: 'graduated' },
        });
        graduated = true;
      }

      return {
        ok: true as const,
        reviewId: review.id,
        graduated,
        campaignId,
        campaignSlug,
      };
    });

    if (result.ok) {
      if (result.graduated) {
        safeRevalidatePaths(['/support', '/books', '/projects', '/meet']);
      } else {
        safeRevalidatePaths(['/meet']);
      }
    }

    return result;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Could not submit pitch review: ${message}` };
  }
}

// ============================================================
// 12. PARTICIPANT: RATE GATEKEEPER FEEDBACK HELPFULNESS
// ============================================================

export async function ratePitchReviewHelpful(
  reviewId: string,
  isHelpful: boolean,
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<{
  ok: boolean;
  reviewId?: string;
  isHelpful?: boolean;
  error?: string;
}> {
  const actor = await resolveCrucibleActor(idToken, fallbackUid);
  if (!actor.ok || !actor.viewer) {
    return { ok: false, error: actor.error || 'Authentication required.' };
  }

  const cleanedReviewId = (reviewId || '').trim();
  if (!cleanedReviewId) {
    return { ok: false, error: 'Missing review ID.' };
  }

  const viewer = actor.viewer;

  try {
    const review = await prisma.pitchReview.findUnique({
      where: { id: cleanedReviewId },
      include: {
        pitch: {
          include: {
            initiative: {
              include: {
                participants: {
                  where: { userId: viewer.id, status: 'active' },
                  select: { id: true },
                },
              },
            },
          },
        },
      },
    });

    if (!review) {
      return { ok: false, error: 'Pitch review not found.' };
    }

    const isActiveMember = review.pitch.initiative.participants.length > 0;
    if (!isActiveMember && !viewer.isAdmin) {
      return {
        ok: false,
        error: 'Only active Subgroup participants can rate Gatekeeper feedback.',
      };
    }

    await prisma.pitchReview.update({
      where: { id: review.id },
      data: {
        isHelpful: Boolean(isHelpful),
        ratedAt: new Date(),
      },
    });

    safeRevalidatePaths(['/meet']);
    return { ok: true, reviewId: review.id, isHelpful: Boolean(isHelpful) };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: `Could not rate feedback: ${message}` };
  }
}
