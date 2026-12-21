'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db/client';
import { adminAuth } from '@/lib/firebase/admin';
import {
  computePublicBookStoryRollup,
  type PublicBookStoryRollup,
} from '@/lib/books/storyDeskConstants';
import {
  normalizeSpinoffFormat,
  type LearnContentTypeKey,
  type PublicBookSpinoffItem,
} from '@/lib/learn/learnScopeConstants';

// ============================================================
// PUBLIC & ADMIN TYPES
// ============================================================

export type BookOrProjectTier = 'book' | 'initiative' | 'innovation' | 'venture';
export type BookOrProjectStatus = 'funding' | 'active_deployment' | 'completed';
export type SupportContributionType =
  | 'copies'
  | 'time'
  | 'data'
  | 'intro'
  | 'land'
  | 'equipment';
export type ContributionStatus = 'pending' | 'verified' | 'archived';

export interface TeamMemberEntry {
  name: string;
  role: string;
  status: 'active' | 'alumni';
  handle?: string;
  avatarUrl?: string;
  scope?: string;
}

export interface ChapterOrMilestoneEntry {
  number: number;
  title: string;
  question: string;
  stageLabel: string;
  componentsSummary: string;
  regionsCount?: number;
  sourcesCount?: number;
  completedComponents?: number;
  totalComponents?: number;
}

export interface PublicSupporterEntry {
  id: string;
  name: string;
  contributionType: SupportContributionType;
  copiesCount: number | null;
  recipientGroup: string | null;
  createdAt: string;
}

export interface BookOrProjectRecord {
  id: string;
  slug: string;
  tier: BookOrProjectTier;
  title: string;
  subtitle: string | null;
  description: string;
  imageUrl: string | null;
  backerCount: number;
  verifiedSupportersCount: number;
  totalPledges: number;
  deadline: string;
  status: BookOrProjectStatus;
  isFeatured: boolean;
  originTag: string | null;
  tractionMetric: string | null;
  category: string | null;
  subcategory: string | null;
  contributionTypes: SupportContributionType[];
  team: TeamMemberEntry[];
  chapters: ChapterOrMilestoneEntry[];
  lifecycleNote: string | null;
  organizerId: string;
  organizerName: string;
  organizationId: string | null;
  organizationName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookOrProjectDetailRecord extends BookOrProjectRecord {
  publicSupporters: PublicSupporterEntry[];
  storyRollup: PublicBookStoryRollup | null;
  spinoffMaterials: PublicBookSpinoffItem[];
}

export interface CampaignContributionRecord {
  id: string;
  campaignId: string;
  campaignTitle?: string;
  campaignSlug?: string | null;
  userId: string | null;
  contributionType: SupportContributionType;
  contributorName: string;
  contributorEmail: string;
  contributorPhone: string;
  copiesCount: number | null;
  recipientGroup: string | null;
  details: string;
  isPublicCreditOk: boolean;
  status: ContributionStatus;
  npAwarded: number;
  createdAt: string;
}

export interface UpsertCampaignAdminInput {
  id?: string;
  slug?: string;
  tier: BookOrProjectTier;
  title: string;
  subtitle?: string | null;
  description: string;
  imageUrl?: string | null;
  deadline?: string | Date;
  status?: BookOrProjectStatus;
  isFeatured?: boolean;
  originTag?: string | null;
  tractionMetric?: string | null;
  category?: string | null;
  subcategory?: string | null;
  contributionTypes?: SupportContributionType[];
  team?: TeamMemberEntry[];
  chapters?: ChapterOrMilestoneEntry[];
  lifecycleNote?: string | null;
  organizationId?: string | null;
}

export interface SubmitContributionInput {
  campaignId: string;
  userId?: string | null;
  contributionType: SupportContributionType;
  contributorName: string;
  contributorEmail: string;
  contributorPhone?: string;
  copiesCount?: number | null;
  recipientGroup?: string | null;
  details: string;
  isPublicCreditOk?: boolean;
}

export interface AdminAuthCredentials {
  idToken?: string | null;
  uid?: string | null;
}

export interface VerifiedAdminResult {
  ok: boolean;
  error?: string;
  user?: {
    id: string;
    firebaseUid: string;
    email: string;
    name: string;
    role: string;
  };
}

// ============================================================
// INTERNAL NORMALIZERS & HELPERS
// ============================================================

const VALID_TIERS = new Set<BookOrProjectTier>([
  'book',
  'initiative',
  'innovation',
  'venture',
]);

const VALID_CONTRIBUTION_TYPES = new Set<SupportContributionType>([
  'copies',
  'time',
  'data',
  'intro',
  'land',
  'equipment',
]);

const VALID_CONTRIBUTION_STATUSES = new Set<ContributionStatus>([
  'pending',
  'verified',
  'archived',
]);

const PUBLIC_CAMPAIGN_STATUSES = [
  'published',
  'active_deployment',
  'funding',
  'completed',
  'active',
  'funded',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeTier(raw?: string | null): BookOrProjectTier {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'industry') return 'venture';
  if (VALID_TIERS.has(lower as BookOrProjectTier)) {
    return lower as BookOrProjectTier;
  }
  return 'initiative';
}

function normalizeStatus(raw?: string | null): BookOrProjectStatus {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'completed' || lower === 'funded') return 'completed';
  if (lower === 'funding') return 'funding';
  return 'active_deployment';
}

function normalizeContributionType(raw?: string | null): SupportContributionType | null {
  const lower = (raw || '').trim().toLowerCase();
  if (VALID_CONTRIBUTION_TYPES.has(lower as SupportContributionType)) {
    return lower as SupportContributionType;
  }
  return null;
}

function normalizeContributionStatus(raw?: string | null): ContributionStatus {
  const lower = (raw || '').trim().toLowerCase();
  if (VALID_CONTRIBUTION_STATUSES.has(lower as ContributionStatus)) {
    return lower as ContributionStatus;
  }
  return 'pending';
}

function parseJsonArray<T>(raw?: string | null): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function parseContributionTypes(raw?: string | null): SupportContributionType[] {
  const parsed = parseJsonArray<string>(raw)
    .map((item) => normalizeContributionType(item))
    .filter((item): item is SupportContributionType => item !== null);

  if (parsed.length === 0) {
    return ['copies', 'time', 'data', 'intro'];
  }
  return Array.from(new Set(parsed));
}

function sanitizeTeamEntries(entries: unknown): TeamMemberEntry[] {
  if (!Array.isArray(entries)) return [];
  const cleaned: TeamMemberEntry[] = [];
  for (const item of entries) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = typeof rec.name === 'string' ? rec.name.trim().slice(0, 120) : '';
    const role = typeof rec.role === 'string' ? rec.role.trim().slice(0, 140) : '';
    if (!name || !role) continue;
    const status = rec.status === 'alumni' ? 'alumni' : 'active';
    const handle = typeof rec.handle === 'string' && rec.handle.trim() ? rec.handle.trim().slice(0, 60) : undefined;
    const avatarUrl = typeof rec.avatarUrl === 'string' && rec.avatarUrl.trim() ? rec.avatarUrl.trim().slice(0, 500) : undefined;
    const scope = typeof rec.scope === 'string' && rec.scope.trim() ? rec.scope.trim().slice(0, 240) : undefined;
    cleaned.push({ name, role, status, handle, avatarUrl, scope });
  }
  return cleaned;
}

function sanitizeChapterEntries(entries: unknown): ChapterOrMilestoneEntry[] {
  if (!Array.isArray(entries)) return [];
  const cleaned: ChapterOrMilestoneEntry[] = [];
  for (let idx = 0; idx < entries.length; idx++) {
    const item = entries[idx];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim().slice(0, 180) : '';
    if (!title) continue;
    const rawNum = Number(rec.number);
    const number = Number.isFinite(rawNum) && rawNum > 0 ? Math.floor(rawNum) : idx + 1;
    const question = typeof rec.question === 'string' ? rec.question.trim().slice(0, 400) : '';
    const stageLabel = typeof rec.stageLabel === 'string' && rec.stageLabel.trim()
      ? rec.stageLabel.trim().slice(0, 80)
      : 'In Research';
    const componentsSummary = typeof rec.componentsSummary === 'string'
      ? rec.componentsSummary.trim().slice(0, 400)
      : '';
    const regionsCount = Number.isFinite(Number(rec.regionsCount)) && Number(rec.regionsCount) >= 0
      ? Math.floor(Number(rec.regionsCount))
      : undefined;
    const sourcesCount = Number.isFinite(Number(rec.sourcesCount)) && Number(rec.sourcesCount) >= 0
      ? Math.floor(Number(rec.sourcesCount))
      : undefined;
    const completedComponents = Number.isFinite(Number(rec.completedComponents)) && Number(rec.completedComponents) >= 0
      ? Math.floor(Number(rec.completedComponents))
      : undefined;
    const totalComponents = Number.isFinite(Number(rec.totalComponents)) && Number(rec.totalComponents) > 0
      ? Math.floor(Number(rec.totalComponents))
      : undefined;

    cleaned.push({
      number,
      title,
      question,
      stageLabel,
      componentsSummary,
      regionsCount,
      sourcesCount,
      completedComponents,
      totalComponents,
    });
  }
  return cleaned.sort((a, b) => a.number - b.number);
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

async function generateUniqueSlug(desired: string, excludeId?: string): Promise<string> {
  const base = slugify(desired) || `project-${Date.now()}`;
  let candidate = base;
  for (let suffix = 2; suffix <= 50; suffix++) {
    const existing = await prisma.campaign.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || (excludeId && existing.id === excludeId)) {
      return candidate;
    }
    candidate = `${base}-${suffix}`;
  }
  return `${base}-${Date.now()}`;
}

function safeRevalidatePaths(paths: string[]) {
  for (const target of paths) {
    try {
      revalidatePath(target);
    } catch {
      // Safe no-op when invoked outside a Next.js request context (e.g., CLI self-checks)
    }
  }
}

interface RawCampaignForSerialization {
  id: string;
  slug: string | null;
  tier: string;
  title: string;
  subtitle: string | null;
  description: string;
  imageUrl: string | null;
  backerCount: number;
  deadline: Date;
  status: string;
  isFeatured: boolean;
  originTag: string | null;
  tractionMetric: string | null;
  category: string | null;
  subcategory: string | null;
  contributionTypesJson: string;
  teamJson: string;
  chaptersJson: string;
  lifecycleNote: string | null;
  organizerId: string;
  organizationId: string | null;
  createdAt: Date;
  updatedAt: Date;
  organizer?: { id: string; name: string } | null;
  organization?: { id: string; name: string } | null;
  contributions?: Array<{
    id: string;
    status: string;
    isPublicCreditOk: boolean;
  }>;
}

function serializeCampaign(row: RawCampaignForSerialization): BookOrProjectRecord {
  const contributions = row.contributions || [];
  const verifiedSupportersCount = contributions.filter(
    (c) => c.status === 'verified' && c.isPublicCreditOk,
  ).length;
  const totalPledges = contributions.filter((c) => c.status !== 'archived').length;

  return {
    id: row.id,
    slug: row.slug || row.id,
    tier: normalizeTier(row.tier),
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    imageUrl: row.imageUrl,
    backerCount: row.backerCount,
    verifiedSupportersCount,
    totalPledges,
    deadline: row.deadline.toISOString(),
    status: normalizeStatus(row.status),
    isFeatured: Boolean(row.isFeatured),
    originTag: row.originTag,
    tractionMetric: row.tractionMetric,
    category: row.category,
    subcategory: row.subcategory,
    contributionTypes: parseContributionTypes(row.contributionTypesJson),
    team: sanitizeTeamEntries(parseJsonArray<TeamMemberEntry>(row.teamJson)),
    chapters: sanitizeChapterEntries(parseJsonArray<ChapterOrMilestoneEntry>(row.chaptersJson)),
    lifecycleNote: row.lifecycleNote,
    organizerId: row.organizerId,
    organizerName: row.organizer?.name || 'FoodNerve Desk',
    organizationId: row.organizationId,
    organizationName: row.organization?.name || null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// ============================================================
// 1. ADMIN VERIFICATION
// ============================================================

export async function verifySocietyAdmin(
  idToken?: string | null,
  fallbackUid?: string | null,
): Promise<VerifiedAdminResult> {
  let verifiedUid: string | null = null;
  let verifiedEmail: string | null = null;

  const trimmedToken = (idToken || '').trim();
  const trimmedFallbackUid = (fallbackUid || '').trim();

  if (trimmedToken) {
    try {
      const decoded = await adminAuth.verifyIdToken(trimmedToken);
      verifiedUid = typeof decoded.uid === 'string' ? decoded.uid : null;
      verifiedEmail = typeof decoded.email === 'string' ? decoded.email.toLowerCase() : null;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      if (message === 'DEV_MISSING_ADMIN_KEYS' && process.env.NODE_ENV === 'development' && trimmedFallbackUid) {
        verifiedUid = trimmedFallbackUid;
      } else {
        return { ok: false, error: 'Authentication verification failed.' };
      }
    }
  } else if (process.env.NODE_ENV === 'development' && !process.env.FIREBASE_PRIVATE_KEY && trimmedFallbackUid) {
    // Dev fallback matching /api/auth/sync when Firebase Admin keys are absent locally
    verifiedUid = trimmedFallbackUid;
  } else {
    return { ok: false, error: 'Missing authentication token.' };
  }

  const lookupFilters: Array<{ firebaseUid?: string; id?: string; email?: string }> = [];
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

  const isRoleAdmin = user.role === 'admin' || user.role === 'super_admin';
  const isPlatformOwnerMember = user.organizationMembers.some(
    (m) =>
      Boolean(m.organization?.isPlatformOwner) &&
      (m.role === 'owner' || m.role === 'admin'),
  );

  if (!isRoleAdmin && !isPlatformOwnerMember) {
    return { ok: false, error: 'Admin access required for this action.' };
  }

  return {
    ok: true,
    user: {
      id: user.id,
      firebaseUid: user.firebaseUid,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  };
}

// ============================================================
// 2. PUBLIC QUERIES (ZERO LOGIN, ZERO NAIRA EXPOSURE)
// ============================================================

export async function getPublicBooksAndProjects(options?: {
  tier?: BookOrProjectTier;
  featuredOnly?: boolean;
}): Promise<BookOrProjectRecord[]> {
  const tierFilter = options?.tier
    ? options.tier === 'venture'
      ? { in: ['venture', 'industry'] }
      : options.tier
    : undefined;

  const rows = await prisma.campaign.findMany({
    where: {
      status: { in: PUBLIC_CAMPAIGN_STATUSES },
      ...(tierFilter ? { tier: tierFilter } : {}),
      ...(options?.featuredOnly ? { isFeatured: true } : {}),
    },
    include: {
      organizer: { select: { id: true, name: true } },
      organization: { select: { id: true, name: true } },
      contributions: {
        select: {
          id: true,
          status: true,
          isPublicCreditOk: true,
        },
      },
    },
    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
  });

  return rows.map((row) => serializeCampaign(row));
}

export async function getBookOrProjectBySlugOrId(
  slugOrId: string,
): Promise<BookOrProjectDetailRecord | null> {
  const cleaned = (slugOrId || '').trim();
  if (!cleaned) return null;

  const row = await prisma.campaign.findFirst({
    where: {
      OR: [{ slug: cleaned }, { id: cleaned }],
    },
    include: {
      organizer: { select: { id: true, name: true } },
      organization: { select: { id: true, name: true } },
      contributions: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          contributorName: true,
          contributionType: true,
          copiesCount: true,
          recipientGroup: true,
          isPublicCreditOk: true,
          status: true,
          createdAt: true,
        },
      },
    },
  });

  if (!row) return null;

  const base = serializeCampaign(row);
  const publicSupporters: PublicSupporterEntry[] = row.contributions
    .filter((c) => c.status === 'verified' && c.isPublicCreditOk)
    .map((c) => ({
      id: c.id,
      name: c.contributorName,
      contributionType: normalizeContributionType(c.contributionType) || 'time',
      copiesCount: c.copiesCount,
      recipientGroup: c.recipientGroup,
      createdAt: c.createdAt.toISOString(),
    }));

  let storyRollup: PublicBookStoryRollup | null = null;
  if (base.tier === 'book') {
    const slotRows = await prisma.bookStorySlot.findMany({
      where: { campaignId: row.id },
      select: {
        chapterNumber: true,
        status: true,
        continent: true,
      },
    });
    storyRollup = computePublicBookStoryRollup(slotRows);
  }

  const VALID_SPINOFF_TYPES = new Set<LearnContentTypeKey>([
    'article',
    'video',
    'class',
    'livestream',
    'report',
  ]);

  const rawSpinoffs = await prisma.learnContent.findMany({
    where: {
      campaignId: row.id,
      OR: [
        { status: 'published' },
        { type: { in: ['livestream', 'class'] }, status: 'scheduled' },
      ],
    },
    include: {
      article: { select: { readTime: true } },
      video: true,
      class: true,
      livestream: true,
      report: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const spinoffMaterials: PublicBookSpinoffItem[] = rawSpinoffs.map((item) => {
    const normalizedType: LearnContentTypeKey = VALID_SPINOFF_TYPES.has(
      item.type as LearnContentTypeKey,
    )
      ? (item.type as LearnContentTypeKey)
      : 'article';
    const scheduledDate = item.livestream?.scheduledFor ?? item.targetDate ?? null;

    return {
      id: item.id,
      slug: item.slug,
      type: normalizedType,
      status: item.status,
      title: item.title,
      description: item.description,
      thumbnailUrl: item.thumbnailUrl ?? null,
      authorName: item.authorName || 'FoodNerve Desk',
      authorAvatarUrl: item.authorAvatarUrl ?? null,
      chapterNumber: item.chapterNumber ?? null,
      spinoffFormat: normalizeSpinoffFormat(item.spinoffFormat),
      isPaid: Boolean(item.isPaid),
      costNP: item.costNP ?? null,
      duration: item.video?.duration ?? item.class?.totalDuration ?? null,
      readTime: item.article?.readTime ?? null,
      videoUrl: item.video?.videoUrl ?? item.livestream?.streamUrl ?? null,
      pdfUrl: item.report?.pdfUrl ?? null,
      scheduledFor: scheduledDate ? scheduledDate.toISOString() : null,
      createdAt: item.createdAt.toISOString(),
    };
  });

  return {
    ...base,
    publicSupporters,
    storyRollup,
    spinoffMaterials,
  };
}

// ============================================================
// 3. PUBLIC & MEMBER CONTRIBUTION SUBMISSION
// ============================================================

export async function submitCampaignContribution(input: SubmitContributionInput): Promise<{
  success: boolean;
  contributionId?: string;
  campaignSlug?: string;
  error?: string;
}> {
  try {
    const campaignKey = (input.campaignId || '').trim();
    const contributorName = (input.contributorName || '').trim();
    const contributorEmail = (input.contributorEmail || '').trim().toLowerCase();
    const contributorPhone = (input.contributorPhone || '').trim().slice(0, 40);
    const contributionType = normalizeContributionType(input.contributionType);
    const details = (input.details || '').trim();
    const recipientGroup = (input.recipientGroup || '').trim().slice(0, 160) || null;
    const userId = (input.userId || '').trim() || null;
    const isPublicCreditOk = input.isPublicCreditOk ?? true;

    if (!campaignKey) {
      return { success: false, error: 'Missing campaign reference.' };
    }
    if (contributorName.length < 2 || contributorName.length > 120) {
      return { success: false, error: 'Please enter your name (at least 2 characters).' };
    }
    if (!EMAIL_PATTERN.test(contributorEmail)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }
    if (!contributionType) {
      return { success: false, error: 'Please pick a valid support type.' };
    }
    if (details.length < 5 || details.length > 2000) {
      return { success: false, error: 'Please share a short note about how you want to help (at least 5 characters).' };
    }

    let copiesCount: number | null = null;
    if (input.copiesCount !== undefined && input.copiesCount !== null) {
      const parsedCount = Math.floor(Number(input.copiesCount));
      if (!Number.isFinite(parsedCount) || parsedCount < 1 || parsedCount > 10000) {
        return { success: false, error: 'Copies count must be between 1 and 10,000.' };
      }
      copiesCount = parsedCount;
    } else if (contributionType === 'copies') {
      copiesCount = 1;
    }

    const campaign = await prisma.campaign.findFirst({
      where: { OR: [{ id: campaignKey }, { slug: campaignKey }] },
      select: { id: true, slug: true },
    });

    if (!campaign) {
      return { success: false, error: 'Book or project not found.' };
    }

    const [created] = await prisma.$transaction([
      prisma.campaignContribution.create({
        data: {
          campaignId: campaign.id,
          userId,
          contributionType,
          contributorName,
          contributorEmail,
          contributorPhone,
          copiesCount,
          recipientGroup,
          details,
          isPublicCreditOk,
          status: 'pending',
          npAwarded: 0,
        },
        select: { id: true },
      }),
      prisma.campaign.update({
        where: { id: campaign.id },
        data: { backerCount: { increment: 1 } },
      }),
    ]);

    const slug = campaign.slug || campaign.id;
    safeRevalidatePaths([
      '/innovations/books',
      `/innovations/books/${slug}`,
      '/innovations/projects',
      `/innovations/projects/${slug}`,
      '/modular-society/foodnerve/support',
      `/modular-society/foodnerve/support/${campaign.id}`,
    ]);

    return {
      success: true,
      contributionId: created.id,
      campaignSlug: slug,
    };
  } catch (error) {
    console.error('Error submitting campaign contribution:', error);
    return { success: false, error: 'Could not save your pledge right now. Please try again.' };
  }
}

// ============================================================
// 4. ADMIN STUDIO ACTIONS (CREATE / EDIT / REVIEW PLEDGES)
// ============================================================

export async function upsertCampaignAdmin(
  auth: AdminAuthCredentials,
  payload: UpsertCampaignAdminInput,
): Promise<{
  success: boolean;
  record?: BookOrProjectRecord;
  error?: string;
}> {
  try {
    const verification = await verifySocietyAdmin(auth.idToken, auth.uid);
    if (!verification.ok || !verification.user) {
      return { success: false, error: verification.error || 'Admin access required.' };
    }

    const title = (payload.title || '').trim();
    const description = (payload.description || '').trim();
    const subtitle = (payload.subtitle || '').trim().slice(0, 280) || null;
    const imageUrl = (payload.imageUrl || '').trim().slice(0, 600) || null;
    const originTag = (payload.originTag || '').trim().slice(0, 120) || null;
    const tractionMetric = (payload.tractionMetric || '').trim().slice(0, 180) || null;
    const category = (payload.category || '').trim().slice(0, 80) || null;
    const subcategory = (payload.subcategory || '').trim().slice(0, 80) || null;
    const lifecycleNote = (payload.lifecycleNote || '').trim().slice(0, 500) || null;

    if (title.length < 2 || title.length > 180) {
      return { success: false, error: 'Title must be between 2 and 180 characters.' };
    }
    if (description.length < 10 || description.length > 6000) {
      return { success: false, error: 'Description must be at least 10 characters.' };
    }

    const tier = normalizeTier(payload.tier);
    const status = normalizeStatus(payload.status || 'active_deployment');
    const isFeatured = Boolean(payload.isFeatured);

    const parsedDeadline = payload.deadline ? new Date(payload.deadline) : new Date(Date.now() + 180 * 86400000);
    if (Number.isNaN(parsedDeadline.getTime())) {
      return { success: false, error: 'Invalid target date / deadline.' };
    }

    const cleanedContributionTypes = Array.isArray(payload.contributionTypes) && payload.contributionTypes.length > 0
      ? Array.from(
          new Set(
            payload.contributionTypes
              .map((t) => normalizeContributionType(t))
              .filter((t): t is SupportContributionType => t !== null),
          ),
        )
      : (['copies', 'time', 'data', 'intro'] as SupportContributionType[]);

    const finalContributionTypes = cleanedContributionTypes.length > 0
      ? cleanedContributionTypes
      : (['copies', 'time', 'data', 'intro'] as SupportContributionType[]);

    const cleanedTeam = sanitizeTeamEntries(payload.team ?? []);
    const cleanedChapters = sanitizeChapterEntries(payload.chapters ?? []);

    const slug = await generateUniqueSlug(payload.slug || title, payload.id);

    let organizationId = payload.organizationId ?? null;
    if (!organizationId && !payload.id) {
      const foodnerveOrg = await prisma.organization.findFirst({
        where: { OR: [{ slug: 'foodnerve' }, { isPlatformOwner: true }] },
        select: { id: true },
      });
      organizationId = foodnerveOrg?.id ?? null;
    }

    let saved;
    if (payload.id) {
      const existing = await prisma.campaign.findUnique({
        where: { id: payload.id },
        select: { id: true, organizationId: true },
      });
      if (!existing) {
        return { success: false, error: 'Campaign to update was not found.' };
      }

      saved = await prisma.campaign.update({
        where: { id: payload.id },
        data: {
          slug,
          tier,
          title,
          subtitle,
          description,
          imageUrl,
          deadline: parsedDeadline,
          status,
          isFeatured,
          originTag,
          tractionMetric,
          category,
          subcategory,
          contributionTypesJson: JSON.stringify(finalContributionTypes),
          teamJson: JSON.stringify(cleanedTeam),
          chaptersJson: JSON.stringify(cleanedChapters),
          lifecycleNote,
          ...(payload.organizationId !== undefined ? { organizationId } : {}),
        },
        include: {
          organizer: { select: { id: true, name: true } },
          organization: { select: { id: true, name: true } },
          contributions: { select: { id: true, status: true, isPublicCreditOk: true } },
        },
      });
    } else {
      saved = await prisma.campaign.create({
        data: {
          slug,
          tier,
          title,
          subtitle,
          description,
          imageUrl,
          goalAmount: 0,
          raisedAmount: 0,
          backerCount: 0,
          deadline: parsedDeadline,
          status,
          isFeatured,
          originTag,
          tractionMetric,
          category,
          subcategory,
          contributionTypesJson: JSON.stringify(finalContributionTypes),
          teamJson: JSON.stringify(cleanedTeam),
          chaptersJson: JSON.stringify(cleanedChapters),
          lifecycleNote,
          organizerId: verification.user.id,
          organizationId,
        },
        include: {
          organizer: { select: { id: true, name: true } },
          organization: { select: { id: true, name: true } },
          contributions: { select: { id: true, status: true, isPublicCreditOk: true } },
        },
      });
    }

    const record = serializeCampaign(saved);
    safeRevalidatePaths([
      '/',
      '/innovations',
      '/innovations/books',
      `/innovations/books/${record.slug}`,
      '/innovations/projects',
      `/innovations/projects/${record.slug}`,
      '/modular-society/foodnerve/support',
      `/modular-society/foodnerve/support/${record.id}`,
    ]);

    return { success: true, record };
  } catch (error) {
    console.error('Error upserting campaign:', error);
    return { success: false, error: 'Could not save Book or Project.' };
  }
}

export async function getCampaignContributionsAdmin(
  auth: AdminAuthCredentials,
  campaignId?: string,
): Promise<{
  success: boolean;
  contributions: CampaignContributionRecord[];
  error?: string;
}> {
  try {
    const verification = await verifySocietyAdmin(auth.idToken, auth.uid);
    if (!verification.ok) {
      return {
        success: false,
        contributions: [],
        error: verification.error || 'Admin access required.',
      };
    }

    const rows = await prisma.campaignContribution.findMany({
      where: campaignId ? { campaignId } : undefined,
      include: {
        campaign: { select: { title: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const contributions: CampaignContributionRecord[] = rows.map((row) => ({
      id: row.id,
      campaignId: row.campaignId,
      campaignTitle: row.campaign.title,
      campaignSlug: row.campaign.slug,
      userId: row.userId,
      contributionType: normalizeContributionType(row.contributionType) || 'time',
      contributorName: row.contributorName,
      contributorEmail: row.contributorEmail,
      contributorPhone: row.contributorPhone,
      copiesCount: row.copiesCount,
      recipientGroup: row.recipientGroup,
      details: row.details,
      isPublicCreditOk: row.isPublicCreditOk,
      status: normalizeContributionStatus(row.status),
      npAwarded: row.npAwarded,
      createdAt: row.createdAt.toISOString(),
    }));

    return { success: true, contributions };
  } catch (error) {
    console.error('Error fetching admin contributions:', error);
    return {
      success: false,
      contributions: [],
      error: 'Could not load contribution pledges.',
    };
  }
}

export async function updateContributionStatusAdmin(
  auth: AdminAuthCredentials,
  contributionId: string,
  status: ContributionStatus,
  awardNp?: number,
): Promise<{
  success: boolean;
  contribution?: CampaignContributionRecord;
  error?: string;
}> {
  try {
    const verification = await verifySocietyAdmin(auth.idToken, auth.uid);
    if (!verification.ok) {
      return { success: false, error: verification.error || 'Admin access required.' };
    }

    if (!VALID_CONTRIBUTION_STATUSES.has(status)) {
      return { success: false, error: 'Invalid contribution status.' };
    }

    const existing = await prisma.campaignContribution.findUnique({
      where: { id: contributionId },
      include: {
        campaign: { select: { id: true, title: true, slug: true } },
      },
    });

    if (!existing) {
      return { success: false, error: 'Contribution record not found.' };
    }

    const parsedNp = awardNp !== undefined && Number.isFinite(Number(awardNp))
      ? Math.max(0, Math.min(100000, Math.floor(Number(awardNp))))
      : 0;

    let updated;
    if (status === 'verified' && parsedNp > 0 && existing.userId && existing.npAwarded === 0) {
      const targetUser = await prisma.user.findFirst({
        where: {
          OR: [{ id: existing.userId }, { firebaseUid: existing.userId }],
        },
        select: { id: true },
      });

      if (targetUser) {
        const [updatedContribution] = await prisma.$transaction([
          prisma.campaignContribution.update({
            where: { id: existing.id },
            data: { status: 'verified', npAwarded: parsedNp },
            include: { campaign: { select: { title: true, slug: true } } },
          }),
          prisma.user.update({
            where: { id: targetUser.id },
            data: {
              lifetimeNP: { increment: parsedNp },
              spendableNP: { increment: parsedNp },
            },
          }),
        ]);
        updated = updatedContribution;
      } else {
        updated = await prisma.campaignContribution.update({
          where: { id: existing.id },
          data: { status },
          include: { campaign: { select: { title: true, slug: true } } },
        });
      }
    } else {
      updated = await prisma.campaignContribution.update({
        where: { id: existing.id },
        data: { status },
        include: { campaign: { select: { title: true, slug: true } } },
      });
    }

    const slug = existing.campaign.slug || existing.campaign.id;
    safeRevalidatePaths([
      '/innovations/books',
      `/innovations/books/${slug}`,
      '/innovations/projects',
      `/innovations/projects/${slug}`,
      '/modular-society/foodnerve/support',
      `/modular-society/foodnerve/support/${existing.campaign.id}`,
    ]);

    return {
      success: true,
      contribution: {
        id: updated.id,
        campaignId: updated.campaignId,
        campaignTitle: updated.campaign.title,
        campaignSlug: updated.campaign.slug,
        userId: updated.userId,
        contributionType: normalizeContributionType(updated.contributionType) || 'time',
        contributorName: updated.contributorName,
        contributorEmail: updated.contributorEmail,
        contributorPhone: updated.contributorPhone,
        copiesCount: updated.copiesCount,
        recipientGroup: updated.recipientGroup,
        details: updated.details,
        isPublicCreditOk: updated.isPublicCreditOk,
        status: normalizeContributionStatus(updated.status),
        npAwarded: updated.npAwarded,
        createdAt: updated.createdAt.toISOString(),
      },
    };
  } catch (error) {
    console.error('Error updating contribution status:', error);
    return { success: false, error: 'Could not update contribution status.' };
  }
}
