'use server';

import crypto from 'crypto';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { Resend } from 'resend';
import { prisma } from '@/lib/db/client';
import { adminAuth } from '@/lib/firebase/admin';
import { foodTenantConfig } from '@/lib/cms/food';
import { resolveBookActorRole } from '@/lib/actions/booksAndProjects';
import {
  CALL_CHANNEL_OPTIONS,
  CONSENT_TIER_OPTIONS,
  CONTINENT_OPTIONS,
  GUEST_CONSENT_VERSION,
  buildPublicBookCharacterCard,
  buildVipGuestInterviewUrl,
  buildVipGuestInviteEmail,
  buildVipGuestInviteWhatsAppUrl,
  type AssignableContributorOption,
  type CallChannelOption,
  type ContinentOption,
  type DeskPeerReferralRow,
  type FactCheckEntry,
  type FactCheckVerdict,
  type FullBookStorySlotRecord,
  type GuestConsentTier,
  type GuestMediaEntry,
  type MissingQuestionItem,
  type PeerReferralEntry,
  type PublicBookCharacterCard,
  type PublicBookCharacterDetail,
  type PublicFactItem,
  type RedactedStorySlotCard,
  type StorySlotKind,
  type StorySlotStatus,
  type VipGuestDossierPayload,
  type WorkerBookCharacterDraft,
} from '@/lib/books/storyDeskConstants';

// ============================================================
// INTERNAL VALIDATORS & HELPERS
// ============================================================

const VALID_SLOT_KINDS = new Set<StorySlotKind>(['human_story', 'countercase']);

const VALID_STATUSES = new Set<StorySlotStatus>([
  'empty',
  'claim_pending',
  'mapping',
  'ready_for_outreach',
  'changes_requested',
  'guest_invited',
  'guest_responded',
  'locked',
]);

const VALID_CONTINENTS = new Set<ContinentOption>(CONTINENT_OPTIONS);

const VALID_FACT_VERDICTS = new Set<FactCheckVerdict>([
  'accurate',
  'needs_correction',
  'add_context',
]);

const VALID_CONSENT_TIERS = new Set<GuestConsentTier>(
  CONSENT_TIER_OPTIONS.map((o) => o.value)
);

const VALID_CALL_CHANNELS = new Set<CallChannelOption>(
  CALL_CHANNEL_OPTIONS.map((o) => o.value)
);

const CONTRIBUTOR_EDITABLE_STATUSES = new Set<StorySlotStatus>([
  'mapping',
  'changes_requested',
  'ready_for_outreach',
]);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function safeRevalidatePaths(paths: string[]) {
  for (const target of paths) {
    try {
      revalidatePath(target);
    } catch {
      // Safe no-op outside Next.js request context (e.g. standalone CLI checks)
    }
  }
}

function getResendFromEmail(): string {
  return (
    process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>'
  );
}

async function sendEmailSafe(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ emailSent: boolean; emailError?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      emailSent: false,
      emailError: 'RESEND_API_KEY is not configured on the server.',
    };
  }
  try {
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from: getResendFromEmail(),
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    if (result.error) {
      return {
        emailSent: false,
        emailError: result.error.message || 'Email provider rejected send.',
      };
    }
    return { emailSent: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { emailSent: false, emailError: message };
  }
}

async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    const forwarded = h.get('x-forwarded-for');
    if (forwarded) {
      return forwarded.split(',')[0].trim().slice(0, 80);
    }
    const realIp = h.get('x-real-ip');
    if (realIp) return realIp.trim().slice(0, 80);
  } catch {
    // headers() is unavailable outside a Next.js request context
  }
  return 'unknown';
}

function isValidHttpsUrl(raw: string): boolean {
  const cleaned = (raw || '').trim();
  if (!cleaned) return false;
  try {
    const parsed = new URL(cleaned);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeSlotKind(raw: string): StorySlotKind {
  return VALID_SLOT_KINDS.has(raw as StorySlotKind)
    ? (raw as StorySlotKind)
    : 'human_story';
}

function normalizeSlotStatus(raw: string): StorySlotStatus {
  return VALID_STATUSES.has(raw as StorySlotStatus)
    ? (raw as StorySlotStatus)
    : 'empty';
}

function normalizeContinent(raw?: string | null): ContinentOption | '' {
  const cleaned = (raw || '').trim();
  return VALID_CONTINENTS.has(cleaned as ContinentOption)
    ? (cleaned as ContinentOption)
    : '';
}

function normalizeConsentTier(raw?: string | null): GuestConsentTier | '' {
  const cleaned = (raw || '').trim();
  return VALID_CONSENT_TIERS.has(cleaned as GuestConsentTier)
    ? (cleaned as GuestConsentTier)
    : '';
}

function normalizeCallChannel(raw?: string | null): CallChannelOption | '' {
  const cleaned = (raw || '').trim();
  return VALID_CALL_CHANNELS.has(cleaned as CallChannelOption)
    ? (cleaned as CallChannelOption)
    : '';
}

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function sanitizePublicFacts(input: unknown): PublicFactItem[] {
  if (!Array.isArray(input)) return [];
  const cleaned: PublicFactItem[] = [];
  for (let i = 0; i < input.length && cleaned.length < 25; i++) {
    const item = input[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 64)
        : `fact-${i + 1}`;
    const dateOrYear =
      typeof rec.dateOrYear === 'string' ? rec.dateOrYear.trim().slice(0, 60) : '';
    const statement =
      typeof rec.statement === 'string' ? rec.statement.trim().slice(0, 1200) : '';
    const sourceTitle =
      typeof rec.sourceTitle === 'string' ? rec.sourceTitle.trim().slice(0, 200) : '';
    const sourceUrl =
      typeof rec.sourceUrl === 'string' ? rec.sourceUrl.trim().slice(0, 600) : '';

    if (!dateOrYear && !statement && !sourceTitle && !sourceUrl) continue;
    cleaned.push({ id, dateOrYear, statement, sourceTitle, sourceUrl });
  }
  return cleaned;
}

function sanitizeMissingQuestions(input: unknown): MissingQuestionItem[] {
  if (!Array.isArray(input)) return [];
  const cleaned: MissingQuestionItem[] = [];
  for (let i = 0; i < input.length && cleaned.length < 10; i++) {
    const item = input[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 64)
        : `q-${i + 1}`;
    const question =
      typeof rec.question === 'string' ? rec.question.trim().slice(0, 800) : '';
    const whyNeeded =
      typeof rec.whyNeeded === 'string' ? rec.whyNeeded.trim().slice(0, 600) : '';

    if (!question && !whyNeeded) continue;
    cleaned.push({ id, question, whyNeeded });
  }
  return cleaned;
}

function sanitizeFactChecks(input: unknown): Record<string, FactCheckEntry> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const result: Record<string, FactCheckEntry> = {};
  const entries = Object.entries(input as Record<string, unknown>);
  for (const [key, val] of entries) {
    const cleanKey = key.trim().slice(0, 64);
    if (!cleanKey || !val || typeof val !== 'object') continue;
    const rec = val as Record<string, unknown>;
    const verdict =
      typeof rec.verdict === 'string' &&
      VALID_FACT_VERDICTS.has(rec.verdict as FactCheckVerdict)
        ? (rec.verdict as FactCheckVerdict)
        : null;
    if (!verdict) continue;
    const note =
      typeof rec.note === 'string' ? rec.note.trim().slice(0, 1500) : '';
    const updatedAt =
      typeof rec.updatedAt === 'string' && rec.updatedAt.trim()
        ? rec.updatedAt.trim().slice(0, 40)
        : new Date().toISOString();
    result[cleanKey] = {
      verdict,
      ...(note ? { note } : {}),
      updatedAt,
    };
  }
  return result;
}

function sanitizeWrittenAnswers(input: unknown): Record<string, string> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
    const cleanKey = key.trim().slice(0, 64);
    if (!cleanKey || typeof val !== 'string') continue;
    const trimmed = val.trim().slice(0, 6000);
    if (trimmed) {
      result[cleanKey] = trimmed;
    }
  }
  return result;
}

function sanitizeMediaResponses(input: unknown): GuestMediaEntry[] {
  if (!Array.isArray(input)) return [];
  const cleaned: GuestMediaEntry[] = [];
  for (let i = 0; i < input.length && cleaned.length < 15; i++) {
    const item = input[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const url = typeof rec.url === 'string' ? rec.url.trim().slice(0, 1000) : '';
    if (!url || !isValidHttpsUrl(url)) continue;

    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 64)
        : `media-${Date.now()}-${i}`;
    const fileName =
      typeof rec.fileName === 'string' && rec.fileName.trim()
        ? rec.fileName.trim().slice(0, 200)
        : 'interview-recording';
    const contentType =
      typeof rec.contentType === 'string' && rec.contentType.trim()
        ? rec.contentType.trim().slice(0, 100)
        : 'video/webm';
    const mediaKind: 'video' | 'audio' | 'pdf' =
      rec.mediaKind === 'audio' || contentType.startsWith('audio/')
        ? 'audio'
        : rec.mediaKind === 'pdf' || contentType === 'application/pdf'
          ? 'pdf'
          : 'video';
    const durationSeconds =
      typeof rec.durationSeconds === 'number' &&
      Number.isFinite(rec.durationSeconds) &&
      rec.durationSeconds >= 0
        ? Math.floor(rec.durationSeconds)
        : null;
    const questionId =
      typeof rec.questionId === 'string' && rec.questionId.trim()
        ? rec.questionId.trim().slice(0, 64)
        : null;
    const caption =
      typeof rec.caption === 'string' && rec.caption.trim()
        ? rec.caption.trim().slice(0, 400)
        : undefined;
    const uploadedAt =
      typeof rec.uploadedAt === 'string' && rec.uploadedAt.trim()
        ? rec.uploadedAt.trim().slice(0, 40)
        : new Date().toISOString();

    cleaned.push({
      id,
      url,
      fileName,
      contentType,
      mediaKind,
      durationSeconds,
      questionId,
      ...(caption ? { caption } : {}),
      uploadedAt,
    });
  }
  return cleaned;
}

function sanitizePeerReferrals(input: unknown): PeerReferralEntry[] {
  if (!Array.isArray(input)) return [];
  const cleaned: PeerReferralEntry[] = [];
  for (let i = 0; i < input.length && cleaned.length < 10; i++) {
    const item = input[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const fullName =
      typeof rec.fullName === 'string' ? rec.fullName.trim().slice(0, 140) : '';
    const contactInfo =
      typeof rec.contactInfo === 'string'
        ? rec.contactInfo.trim().slice(0, 240)
        : '';
    if (!fullName || !contactInfo) continue;

    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 64)
        : `ref-${Date.now()}-${i}`;
    const roleOrContext =
      typeof rec.roleOrContext === 'string'
        ? rec.roleOrContext.trim().slice(0, 240)
        : '';
    const countryOrRegion =
      typeof rec.countryOrRegion === 'string'
        ? rec.countryOrRegion.trim().slice(0, 120)
        : '';
    const note =
      typeof rec.note === 'string' ? rec.note.trim().slice(0, 600) : '';
    const submittedAt =
      typeof rec.submittedAt === 'string' && rec.submittedAt.trim()
        ? rec.submittedAt.trim().slice(0, 40)
        : new Date().toISOString();

    cleaned.push({
      id,
      fullName,
      roleOrContext,
      ...(countryOrRegion ? { countryOrRegion } : {}),
      contactInfo,
      ...(note ? { note } : {}),
      submittedAt,
    });
  }
  return cleaned;
}

function extractChapterMeta(
  chaptersJson: string | null | undefined,
  chapterNumber: number
): { chapterTitle: string; chapterQuestion: string } {
  const parsed = parseJsonSafe<
    Array<{ number?: number; title?: string; question?: string }>
  >(chaptersJson, []);
  if (Array.isArray(parsed)) {
    const match = parsed.find((c) => Number(c?.number) === chapterNumber);
    if (match) {
      return {
        chapterTitle:
          typeof match.title === 'string' && match.title.trim()
            ? match.title.trim()
            : `Chapter ${chapterNumber}`,
        chapterQuestion:
          typeof match.question === 'string' ? match.question.trim() : '',
      };
    }
  }
  return {
    chapterTitle: `Chapter ${chapterNumber}`,
    chapterQuestion: '',
  };
}

interface RawStorySlotRow {
  id: string;
  campaignId: string;
  chapterNumber: number;
  slotKind: string;
  slotIndex: number;
  assignedUserId: string | null;
  claimedByUserId: string | null;
  status: string;
  adminReviewNote: string | null;
  subjectFullName: string;
  subjectRoleOrHeadline: string;
  isCurrentMinor: boolean;
  turningPointAge: number | null;
  continent: string;
  country: string;
  killSwitchPassed: boolean;
  vettingNotes: string | null;
  contactEmail: string;
  contactWhatsapp: string;
  contactSocialUrl: string;
  warmIntroNotes: string | null;
  publicFactsJson: string;
  missingQuestionsJson: string;
  guestToken: string | null;
  editorialWelcomeNote: string | null;
  guestLinkUnlockedAt: Date | null;
  guestInviteEmailSentAt: Date | null;
  guestInviteWaSentAt: Date | null;
  guestFirstOpenedAt: Date | null;
  guestSavedAt: Date | null;
  guestSubmittedAt: Date | null;
  factChecksJson: string;
  writtenAnswersJson: string;
  mediaResponsesJson: string;
  callPreferenceChannel: string;
  callPreferredWindow: string;
  callTimezone: string;
  callBookedAt: Date | null;
  consentVersion: string;
  consentTier: string;
  consentSignedName: string;
  consentSignedAt: Date | null;
  consentSignedIp: string | null;
  complimentaryCopyRequested: boolean;
  complimentaryCopyAddress: string;
  peerReferralsJson: string;
  guestSponsoredContributionId: string | null;
  createdAt: Date;
  updatedAt: Date;
  assignedUser?: { id: string; name: string; email: string } | null;
}

function serializeFullSlot(
  row: RawStorySlotRow,
  options: {
    includeGuestToken: boolean;
    claimedByUserMap?: Map<string, { name: string; email: string }>;
  }
): FullBookStorySlotRecord {
  const claimedInfo = row.claimedByUserId
    ? options.claimedByUserMap?.get(row.claimedByUserId)
    : undefined;

  return {
    id: row.id,
    campaignId: row.campaignId,
    chapterNumber: row.chapterNumber,
    slotKind: normalizeSlotKind(row.slotKind),
    slotIndex: row.slotIndex === 2 ? 2 : 1,
    assignedUserId: row.assignedUserId,
    assignedUserName: row.assignedUser?.name || null,
    assignedUserEmail: row.assignedUser?.email || null,
    claimedByUserId: row.claimedByUserId,
    claimedByUserName: claimedInfo?.name || null,
    claimedByUserEmail: claimedInfo?.email || null,
    status: normalizeSlotStatus(row.status),
    adminReviewNote: row.adminReviewNote,
    subjectFullName: row.subjectFullName,
    subjectRoleOrHeadline: row.subjectRoleOrHeadline,
    isCurrentMinor: Boolean(row.isCurrentMinor),
    turningPointAge: row.turningPointAge,
    continent: normalizeContinent(row.continent),
    country: row.country,
    killSwitchPassed: Boolean(row.killSwitchPassed),
    vettingNotes: row.vettingNotes,
    contactEmail: row.contactEmail,
    contactWhatsapp: row.contactWhatsapp,
    contactSocialUrl: row.contactSocialUrl,
    warmIntroNotes: row.warmIntroNotes,
    publicFacts: sanitizePublicFacts(parseJsonSafe(row.publicFactsJson, [])),
    missingQuestions: sanitizeMissingQuestions(
      parseJsonSafe(row.missingQuestionsJson, [])
    ),
    guestToken: options.includeGuestToken ? row.guestToken : null,
    editorialWelcomeNote: row.editorialWelcomeNote,
    guestLinkUnlockedAt: row.guestLinkUnlockedAt
      ? row.guestLinkUnlockedAt.toISOString()
      : null,
    guestInviteEmailSentAt: row.guestInviteEmailSentAt
      ? row.guestInviteEmailSentAt.toISOString()
      : null,
    guestInviteWaSentAt: row.guestInviteWaSentAt
      ? row.guestInviteWaSentAt.toISOString()
      : null,
    guestFirstOpenedAt: row.guestFirstOpenedAt
      ? row.guestFirstOpenedAt.toISOString()
      : null,
    guestSavedAt: row.guestSavedAt ? row.guestSavedAt.toISOString() : null,
    guestSubmittedAt: row.guestSubmittedAt
      ? row.guestSubmittedAt.toISOString()
      : null,
    factChecks: sanitizeFactChecks(parseJsonSafe(row.factChecksJson, {})),
    writtenAnswers: sanitizeWrittenAnswers(
      parseJsonSafe(row.writtenAnswersJson, {})
    ),
    mediaResponses: sanitizeMediaResponses(
      parseJsonSafe(row.mediaResponsesJson, [])
    ),
    callPreferenceChannel: normalizeCallChannel(row.callPreferenceChannel),
    callPreferredWindow: row.callPreferredWindow,
    callTimezone: row.callTimezone || 'Africa/Lagos',
    callBookedAt: row.callBookedAt ? row.callBookedAt.toISOString() : null,
    consentVersion: row.consentVersion || GUEST_CONSENT_VERSION,
    consentTier: normalizeConsentTier(row.consentTier),
    consentSignedName: row.consentSignedName,
    consentSignedAt: row.consentSignedAt
      ? row.consentSignedAt.toISOString()
      : null,
    consentSignedIp: row.consentSignedIp,
    complimentaryCopyRequested: Boolean(row.complimentaryCopyRequested),
    complimentaryCopyAddress: row.complimentaryCopyAddress,
    peerReferrals: sanitizePeerReferrals(
      parseJsonSafe(row.peerReferralsJson, [])
    ),
    guestSponsoredContributionId: row.guestSponsoredContributionId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function extractLeadAuthorName(
  teamJson: string | null | undefined,
  organizerName: string | null | undefined
): string {
  const parsed = parseJsonSafe<unknown>(teamJson, []);
  if (Array.isArray(parsed)) {
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      const status = rec.status === 'alumni' ? 'alumni' : 'active';
      const name = typeof rec.name === 'string' ? rec.name.trim() : '';
      if (status === 'active' && name) return name;
    }
  }
  return organizerName?.trim() || 'Dr. Adefolami Agunbiade';
}

function serializeGuestDossierPayload(
  row: RawStorySlotRow & {
    campaign: {
      id: string;
      slug: string | null;
      title: string;
      subtitle: string | null;
      chaptersJson: string;
      teamJson?: string | null;
      organizer?: { name: string } | null;
    };
  }
): VipGuestDossierPayload {
  const { chapterTitle, chapterQuestion } = extractChapterMeta(
    row.campaign.chaptersJson,
    row.chapterNumber
  );
  const status = normalizeSlotStatus(row.status);

  return {
    slotId: row.id,
    bookId: row.campaign.id,
    bookSlug: row.campaign.slug || row.campaign.id,
    bookTitle: row.campaign.title,
    bookSubtitle: row.campaign.subtitle,
    authorName: extractLeadAuthorName(row.campaign.teamJson, row.campaign.organizer?.name),
    chapterNumber: row.chapterNumber,
    chapterTitle,
    chapterQuestion,
    slotKind: normalizeSlotKind(row.slotKind),
    status,
    subjectFullName: row.subjectFullName,
    subjectRoleOrHeadline: row.subjectRoleOrHeadline,
    continent: normalizeContinent(row.continent),
    country: row.country,
    editorialWelcomeNote: (row.editorialWelcomeNote || '').trim(),
    publicFacts: sanitizePublicFacts(parseJsonSafe(row.publicFactsJson, [])),
    missingQuestions: sanitizeMissingQuestions(
      parseJsonSafe(row.missingQuestionsJson, [])
    ),
    factChecks: sanitizeFactChecks(parseJsonSafe(row.factChecksJson, {})),
    writtenAnswers: sanitizeWrittenAnswers(
      parseJsonSafe(row.writtenAnswersJson, {})
    ),
    mediaResponses: sanitizeMediaResponses(
      parseJsonSafe(row.mediaResponsesJson, [])
    ),
    callPreferenceChannel: normalizeCallChannel(row.callPreferenceChannel),
    callPreferredWindow: row.callPreferredWindow,
    callTimezone: row.callTimezone || 'Africa/Lagos',
    callBookedAt: row.callBookedAt ? row.callBookedAt.toISOString() : null,
    consentVersion: row.consentVersion || GUEST_CONSENT_VERSION,
    consentTier: normalizeConsentTier(row.consentTier),
    consentSignedName: row.consentSignedName,
    consentSignedAt: row.consentSignedAt
      ? row.consentSignedAt.toISOString()
      : null,
    consentSignedIp: row.consentSignedIp,
    guestSavedAt: row.guestSavedAt ? row.guestSavedAt.toISOString() : null,
    guestSubmittedAt: row.guestSubmittedAt
      ? row.guestSubmittedAt.toISOString()
      : null,
    complimentaryCopyRequested: Boolean(row.complimentaryCopyRequested),
    complimentaryCopyAddress: row.complimentaryCopyAddress,
    peerReferrals: sanitizePeerReferrals(
      parseJsonSafe(row.peerReferralsJson, [])
    ),
    guestSponsoredContributionId: row.guestSponsoredContributionId,
    isLocked: status === 'locked',
  };
}

function revalidateBookAndSupportPaths(
  campaignId: string,
  slug?: string | null,
  characterSlotId?: string | null
) {
  const cleanSlug = (slug || campaignId).trim();
  const paths = [
    '/books',
    `/books/${cleanSlug}`,
    '/innovations/books',
    `/innovations/books/${cleanSlug}`,
    '/modular-society/foodnerve/support',
    `/modular-society/foodnerve/support/${campaignId}`,
  ];
  if (characterSlotId) {
    paths.push(
      `/books/${cleanSlug}/stories/${characterSlotId}`,
      `/innovations/books/${cleanSlug}/stories/${characterSlotId}`
    );
  }
  safeRevalidatePaths(paths);
}

function sortCanonicalSlots<
  T extends { chapterNumber: number; slotKind: string; slotIndex: number },
>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    if (a.chapterNumber !== b.chapterNumber) {
      return a.chapterNumber - b.chapterNumber;
    }
    if (a.slotKind !== b.slotKind) {
      return a.slotKind === 'human_story' ? -1 : 1;
    }
    return a.slotIndex - b.slotIndex;
  });
}

// ============================================================
// 1. ACTOR AUTHENTICATION & ACCESS CHECKS
// ============================================================

export interface VerifiedStoryDeskActorResult {
  ok: boolean;
  isAdmin: boolean;
  isVerifiedContributor: boolean;
  error?: string;
  user?: {
    id: string;
    firebaseUid: string;
    email: string;
    name: string;
    role: string;
  };
}

export async function verifyStoryDeskActor(
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<VerifiedStoryDeskActorResult> {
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
        return {
          ok: false,
          isAdmin: false,
          isVerifiedContributor: false,
          error: 'Authentication verification failed.',
        };
      }
    }
  } else if (
    process.env.NODE_ENV === 'development' &&
    !process.env.FIREBASE_PRIVATE_KEY &&
    trimmedFallbackUid
  ) {
    verifiedUid = trimmedFallbackUid;
  } else {
    return {
      ok: false,
      isAdmin: false,
      isVerifiedContributor: false,
      error: 'Missing authentication token.',
    };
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
    return {
      ok: false,
      isAdmin: false,
      isVerifiedContributor: false,
      error: 'Unable to resolve authenticated user.',
    };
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
      contributorOnboarding: {
        select: { status: true },
      },
    },
  });

  if (!user) {
    return {
      ok: false,
      isAdmin: false,
      isVerifiedContributor: false,
      error: 'Society user record not found.',
    };
  }

  const isRoleAdmin = user.role === 'admin' || user.role === 'super_admin';
  const isPlatformOwnerAdmin = user.organizationMembers.some(
    (m) =>
      Boolean(m.organization?.isPlatformOwner) &&
      (m.role === 'owner' || m.role === 'admin')
  );
  const isAdmin = isRoleAdmin || isPlatformOwnerAdmin;

  const isVerifiedContributor =
    user.role === 'contributor' &&
    (Boolean(user.hasKYC) || user.contributorOnboarding?.status === 'verified');

  if (!isAdmin && !isVerifiedContributor) {
    return {
      ok: false,
      isAdmin: false,
      isVerifiedContributor: false,
      error:
        'Story Desk access is limited to Society Admins and verified Contributors.',
    };
  }

  return {
    ok: true,
    isAdmin,
    isVerifiedContributor,
    user: {
      id: user.id,
      firebaseUid: user.firebaseUid,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  };
}

export async function checkBookStoryDeskAccess(
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  hasAccess: boolean;
  isAdmin: boolean;
  isVerifiedContributor: boolean;
  userId: string | null;
}> {
  const actor = await verifyStoryDeskActor(idToken, fallbackUid);
  return {
    hasAccess: actor.ok,
    isAdmin: actor.isAdmin,
    isVerifiedContributor: actor.isVerifiedContributor,
    userId: actor.user?.id || null,
  };
}

// ============================================================
// 2. 48-SLOT INITIALIZATION & DESK READS
// ============================================================

export async function ensureBook48SlotsInitialized(
  campaignId: string
): Promise<{ success: boolean; totalSlots: number; error?: string }> {
  const cleanId = (campaignId || '').trim();
  if (!cleanId) {
    return { success: false, totalSlots: 0, error: 'Missing campaign ID.' };
  }

  const existing = await prisma.bookStorySlot.findMany({
    where: { campaignId: cleanId },
    select: { chapterNumber: true, slotKind: true, slotIndex: true },
  });

  if (existing.length >= 48) {
    return { success: true, totalSlots: existing.length };
  }

  const existingKeys = new Set(
    existing.map((e) => `${e.chapterNumber}:${e.slotKind}:${e.slotIndex}`)
  );

  const slotKinds: StorySlotKind[] = ['human_story', 'countercase'];
  const slotIndices: Array<1 | 2> = [1, 2];

  for (let chapterNumber = 1; chapterNumber <= 12; chapterNumber++) {
    for (const slotKind of slotKinds) {
      for (const slotIndex of slotIndices) {
        const key = `${chapterNumber}:${slotKind}:${slotIndex}`;
        if (existingKeys.has(key)) continue;
        await prisma.bookStorySlot.upsert({
          where: {
            campaignId_chapterNumber_slotKind_slotIndex: {
              campaignId: cleanId,
              chapterNumber,
              slotKind,
              slotIndex,
            },
          },
          update: {},
          create: {
            campaignId: cleanId,
            chapterNumber,
            slotKind,
            slotIndex,
          },
        });
      }
    }
  }

  const totalSlots = await prisma.bookStorySlot.count({
    where: { campaignId: cleanId },
  });
  return { success: true, totalSlots };
}

export interface BookStoryDeskDataResult {
  success: boolean;
  role?: 'admin' | 'contributor';
  actorUserId?: string;
  campaignId?: string;
  bookSlug?: string;
  bookTitle?: string;
  fullSlots: FullBookStorySlotRecord[];
  redactedSlots: RedactedStorySlotCard[];
  contributors: AssignableContributorOption[];
  peerReferrals: DeskPeerReferralRow[];
  error?: string;
}

export async function getBookStoryDeskData(
  campaignId: string,
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<BookStoryDeskDataResult> {
  const actor = await verifyStoryDeskActor(idToken, fallbackUid);
  if (!actor.ok || !actor.user) {
    return {
      success: false,
      fullSlots: [],
      redactedSlots: [],
      contributors: [],
      peerReferrals: [],
      error: actor.error || 'Story Desk access denied.',
    };
  }

  const cleanKey = (campaignId || '').trim();
  if (!cleanKey) {
    return {
      success: false,
      fullSlots: [],
      redactedSlots: [],
      contributors: [],
      peerReferrals: [],
      error: 'Missing book campaign ID.',
    };
  }

  const campaign = await prisma.campaign.findFirst({
    where: { OR: [{ id: cleanKey }, { slug: cleanKey }] },
    select: { id: true, slug: true, title: true, tier: true },
  });

  if (!campaign) {
    return {
      success: false,
      fullSlots: [],
      redactedSlots: [],
      contributors: [],
      peerReferrals: [],
      error: 'Book campaign not found.',
    };
  }

  await ensureBook48SlotsInitialized(campaign.id);

  const rawRows = await prisma.bookStorySlot.findMany({
    where: { campaignId: campaign.id },
    include: {
      assignedUser: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  const orderedRows = sortCanonicalSlots(rawRows);

  if (actor.isAdmin) {
    const claimedIds = Array.from(
      new Set(
        orderedRows
          .map((r) => r.claimedByUserId)
          .filter((v): v is string => Boolean(v))
      )
    );

    const claimedUsers =
      claimedIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: claimedIds } },
            select: { id: true, name: true, email: true },
          })
        : [];
    const claimedByUserMap = new Map(
      claimedUsers.map((u) => [u.id, { name: u.name, email: u.email }])
    );

    const fullSlots = orderedRows.map((row) =>
      serializeFullSlot(row, {
        includeGuestToken: true,
        claimedByUserMap,
      })
    );

    const peerReferrals: DeskPeerReferralRow[] = [];
    for (const slot of fullSlots) {
      for (const ref of slot.peerReferrals) {
        peerReferrals.push({
          id: ref.id,
          slotId: slot.id,
          chapterNumber: slot.chapterNumber,
          slotKind: slot.slotKind,
          slotIndex: slot.slotIndex,
          nominatedBySubjectName:
            slot.subjectFullName || slot.consentSignedName || 'VIP Guest',
          fullName: ref.fullName,
          roleOrContext: ref.roleOrContext,
          countryOrRegion: ref.countryOrRegion || '',
          contactInfo: ref.contactInfo,
          note: ref.note || '',
          submittedAt: ref.submittedAt,
        });
      }
    }
    peerReferrals.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

    const candidateUsers = await prisma.user.findMany({
      where: {
        OR: [
          { role: { in: ['admin', 'super_admin'] } },
          {
            role: 'contributor',
            OR: [
              { hasKYC: true },
              { contributorOnboarding: { is: { status: 'verified' } } },
            ],
          },
          {
            organizationMembers: {
              some: {
                role: { in: ['owner', 'admin'] },
                organization: { isPlatformOwner: true },
              },
            },
          },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        hasKYC: true,
        contributorOnboarding: { select: { status: true } },
      },
      orderBy: { name: 'asc' },
    });

    const contributors: AssignableContributorOption[] = candidateUsers.map(
      (u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isVerified:
          u.role === 'admin' ||
          u.role === 'super_admin' ||
          Boolean(u.hasKYC) ||
          u.contributorOnboarding?.status === 'verified',
      })
    );

    return {
      success: true,
      role: 'admin',
      actorUserId: actor.user.id,
      campaignId: campaign.id,
      bookSlug: campaign.slug || campaign.id,
      bookTitle: campaign.title,
      fullSlots,
      redactedSlots: [],
      contributors,
      peerReferrals,
    };
  }

  // Verified Contributor: strict slot isolation
  const fullSlots: FullBookStorySlotRecord[] = [];
  const redactedSlots: RedactedStorySlotCard[] = [];

  for (const row of orderedRows) {
    if (row.assignedUserId === actor.user.id) {
      fullSlots.push(
        serializeFullSlot(row, {
          includeGuestToken: false,
        })
      );
    } else {
      redactedSlots.push({
        id: row.id,
        campaignId: row.campaignId,
        chapterNumber: row.chapterNumber,
        slotKind: normalizeSlotKind(row.slotKind),
        slotIndex: row.slotIndex === 2 ? 2 : 1,
        status: normalizeSlotStatus(row.status),
        continent: normalizeContinent(row.continent),
        isAssigned: Boolean(row.assignedUserId),
        isAssignedToMe: false,
        isClaimedByMe: row.claimedByUserId === actor.user.id,
        isClaimedByOther: Boolean(
          row.claimedByUserId && row.claimedByUserId !== actor.user.id
        ),
        updatedAt: row.updatedAt.toISOString(),
      });
    }
  }

  return {
    success: true,
    role: 'contributor',
    actorUserId: actor.user.id,
    campaignId: campaign.id,
    bookSlug: campaign.slug || campaign.id,
    bookTitle: campaign.title,
    fullSlots,
    redactedSlots,
    contributors: [],
    peerReferrals: [],
  };
}

// ============================================================
// 3. CONTRIBUTOR & SHARED DOSSIER ACTIONS
// ============================================================

export async function requestStorySlotClaim(
  input: { slotId: string },
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{ success: boolean; error?: string }> {
  const actor = await verifyStoryDeskActor(idToken, fallbackUid);
  if (!actor.ok || !actor.user) {
    return { success: false, error: actor.error || 'Access denied.' };
  }

  const slotId = (input?.slotId || '').trim();
  if (!slotId) {
    return { success: false, error: 'Missing story slot ID.' };
  }

  const slot = await prisma.bookStorySlot.findUnique({
    where: { id: slotId },
    include: { campaign: { select: { id: true, slug: true } } },
  });

  if (!slot) {
    return { success: false, error: 'Story slot not found.' };
  }

  if (slot.status !== 'empty' || slot.assignedUserId) {
    return {
      success: false,
      error: 'Only open, unassigned story slots can be requested.',
    };
  }

  await prisma.bookStorySlot.update({
    where: { id: slot.id },
    data: {
      status: 'claim_pending',
      claimedByUserId: actor.user.id,
    },
  });

  revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);
  return { success: true };
}

export interface SaveAssignedStoryDossierInput {
  slotId: string;
  subjectFullName?: string;
  subjectRoleOrHeadline?: string;
  isCurrentMinor?: boolean;
  turningPointAge?: number | null;
  continent?: ContinentOption | '';
  country?: string;
  killSwitchPassed?: boolean;
  vettingNotes?: string | null;
  contactEmail?: string;
  contactWhatsapp?: string;
  contactSocialUrl?: string;
  warmIntroNotes?: string | null;
  publicFacts?: PublicFactItem[];
  missingQuestions?: MissingQuestionItem[];
  editorialWelcomeNote?: string | null;
}

export async function saveAssignedStoryDossier(
  input: SaveAssignedStoryDossierInput,
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  slot?: FullBookStorySlotRecord;
  error?: string;
}> {
  const actor = await verifyStoryDeskActor(idToken, fallbackUid);
  if (!actor.ok || !actor.user) {
    return { success: false, error: actor.error || 'Access denied.' };
  }

  const slotId = (input?.slotId || '').trim();
  if (!slotId) {
    return { success: false, error: 'Missing story slot ID.' };
  }

  const slot = await prisma.bookStorySlot.findUnique({
    where: { id: slotId },
    include: {
      campaign: { select: { id: true, slug: true } },
      assignedUser: { select: { id: true, name: true, email: true } },
    },
  });

  if (!slot) {
    return { success: false, error: 'Story slot not found.' };
  }

  const currentStatus = normalizeSlotStatus(slot.status);
  if (!actor.isAdmin) {
    if (slot.assignedUserId !== actor.user.id) {
      return {
        success: false,
        error: 'You can only edit story slots assigned to you.',
      };
    }
    if (!CONTRIBUTOR_EDITABLE_STATUSES.has(currentStatus)) {
      return {
        success: false,
        error:
          'This story slot is no longer open for contributor edits. Contact a Society Admin.',
      };
    }
  }

  let nextTurningPointAge = slot.turningPointAge;
  if (input.turningPointAge !== undefined) {
    if (input.turningPointAge === null || input.turningPointAge === ('' as unknown as number)) {
      nextTurningPointAge = null;
    } else {
      const parsedAge = Number(input.turningPointAge);
      if (
        !Number.isInteger(parsedAge) ||
        parsedAge < 12 ||
        parsedAge > 39
      ) {
        return {
          success: false,
          error: 'Turning-point age must be a whole number between 12 and 39.',
        };
      }
      nextTurningPointAge = parsedAge;
    }
  }

  const nextIsCurrentMinor =
    input.isCurrentMinor !== undefined
      ? Boolean(input.isCurrentMinor)
      : slot.isCurrentMinor;
  const nextKillSwitchPassed =
    input.killSwitchPassed !== undefined
      ? Boolean(input.killSwitchPassed)
      : slot.killSwitchPassed;

  if (nextIsCurrentMinor && nextKillSwitchPassed) {
    return {
      success: false,
      error:
        'A subject who is currently under 18 cannot pass the kill-switch check without guardian safeguarding clearance.',
    };
  }

  const nextContinent =
    input.continent !== undefined
      ? normalizeContinent(input.continent)
      : normalizeContinent(slot.continent);

  if (
    input.continent !== undefined &&
    input.continent.trim() !== '' &&
    !nextContinent
  ) {
    return {
      success: false,
      error: 'Please select a valid continent from the list.',
    };
  }

  const nextContactEmail =
    input.contactEmail !== undefined
      ? input.contactEmail.trim().toLowerCase().slice(0, 180)
      : slot.contactEmail;

  if (nextContactEmail && !EMAIL_PATTERN.test(nextContactEmail)) {
    return {
      success: false,
      error: 'Please enter a valid contact email address or leave it blank.',
    };
  }

  const nextPublicFactsJson =
    input.publicFacts !== undefined
      ? JSON.stringify(sanitizePublicFacts(input.publicFacts))
      : slot.publicFactsJson;

  const nextMissingQuestionsJson =
    input.missingQuestions !== undefined
      ? JSON.stringify(sanitizeMissingQuestions(input.missingQuestions))
      : slot.missingQuestionsJson;

  const nextSubjectFullName =
    input.subjectFullName !== undefined
      ? input.subjectFullName.trim().slice(0, 160)
      : slot.subjectFullName;

  const nextStatus =
    actor.isAdmin && currentStatus === 'empty' && nextSubjectFullName.length > 0
      ? 'mapping'
      : currentStatus;

  const updated = await prisma.bookStorySlot.update({
    where: { id: slot.id },
    data: {
      status: nextStatus,
      subjectFullName: nextSubjectFullName,
      subjectRoleOrHeadline:
        input.subjectRoleOrHeadline !== undefined
          ? input.subjectRoleOrHeadline.trim().slice(0, 220)
          : slot.subjectRoleOrHeadline,
      isCurrentMinor: nextIsCurrentMinor,
      turningPointAge: nextTurningPointAge,
      continent: nextContinent,
      country:
        input.country !== undefined
          ? input.country.trim().slice(0, 100)
          : slot.country,
      killSwitchPassed: nextKillSwitchPassed,
      vettingNotes:
        input.vettingNotes !== undefined
          ? (input.vettingNotes || '').trim().slice(0, 2000) || null
          : slot.vettingNotes,
      contactEmail: nextContactEmail,
      contactWhatsapp:
        input.contactWhatsapp !== undefined
          ? input.contactWhatsapp.trim().slice(0, 60)
          : slot.contactWhatsapp,
      contactSocialUrl:
        input.contactSocialUrl !== undefined
          ? input.contactSocialUrl.trim().slice(0, 400)
          : slot.contactSocialUrl,
      warmIntroNotes:
        input.warmIntroNotes !== undefined
          ? (input.warmIntroNotes || '').trim().slice(0, 2000) || null
          : slot.warmIntroNotes,
      publicFactsJson: nextPublicFactsJson,
      missingQuestionsJson: nextMissingQuestionsJson,
      ...(actor.isAdmin && input.editorialWelcomeNote !== undefined
        ? {
            editorialWelcomeNote:
              (input.editorialWelcomeNote || '').trim().slice(0, 2000) || null,
          }
        : {}),
    },
    include: {
      assignedUser: { select: { id: true, name: true, email: true } },
    },
  });

  revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);

  return {
    success: true,
    slot: serializeFullSlot(updated, {
      includeGuestToken: actor.isAdmin,
    }),
  };
}

export async function submitStoryForOutreachReview(
  input: { slotId: string },
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  slot?: FullBookStorySlotRecord;
  error?: string;
}> {
  const actor = await verifyStoryDeskActor(idToken, fallbackUid);
  if (!actor.ok || !actor.user) {
    return { success: false, error: actor.error || 'Access denied.' };
  }

  const slotId = (input?.slotId || '').trim();
  if (!slotId) {
    return { success: false, error: 'Missing story slot ID.' };
  }

  const slot = await prisma.bookStorySlot.findUnique({
    where: { id: slotId },
    include: {
      campaign: { select: { id: true, slug: true } },
      assignedUser: { select: { id: true, name: true, email: true } },
    },
  });

  if (!slot) {
    return { success: false, error: 'Story slot not found.' };
  }

  const currentStatus = normalizeSlotStatus(slot.status);
  if (!actor.isAdmin) {
    if (slot.assignedUserId !== actor.user.id) {
      return {
        success: false,
        error: 'You can only submit story slots assigned to you.',
      };
    }
    if (!CONTRIBUTOR_EDITABLE_STATUSES.has(currentStatus)) {
      return {
        success: false,
        error: 'This story slot cannot be submitted from its current status.',
      };
    }
  }

  if (slot.subjectFullName.trim().length < 2) {
    return {
      success: false,
      error: 'Please enter the subject full name before submitting.',
    };
  }

  if (!normalizeContinent(slot.continent)) {
    return {
      success: false,
      error: 'Please choose a continent before submitting.',
    };
  }

  if (
    slot.turningPointAge === null ||
    !Number.isInteger(slot.turningPointAge) ||
    slot.turningPointAge < 12 ||
    slot.turningPointAge > 39
  ) {
    return {
      success: false,
      error:
        'Turning-point age must be set between 12 and 39 before submitting for outreach.',
    };
  }

  if (slot.isCurrentMinor) {
    return {
      success: false,
      error:
        'Subjects who are currently under 18 cannot be submitted for outreach without guardian safeguarding clearance.',
    };
  }

  if (!slot.killSwitchPassed) {
    return {
      success: false,
      error: 'Please complete and confirm the kill-switch check before submitting.',
    };
  }

  const publicFacts = sanitizePublicFacts(
    parseJsonSafe(slot.publicFactsJson, [])
  );
  const validFacts = publicFacts.filter(
    (f) =>
      f.dateOrYear.trim().length > 0 &&
      f.statement.trim().length >= 5 &&
      isValidHttpsUrl(f.sourceUrl)
  );
  if (validFacts.length < 3) {
    return {
      success: false,
      error:
        'Please add at least 3 dated public facts, each with a valid https:// source link.',
    };
  }

  const missingQuestions = sanitizeMissingQuestions(
    parseJsonSafe(slot.missingQuestionsJson, [])
  );
  const validQuestions = missingQuestions.filter(
    (q) => q.question.trim().length >= 5
  );
  if (validQuestions.length < 3 || validQuestions.length > 6) {
    return {
      success: false,
      error: 'Please provide between 3 and 6 clear missing interview questions.',
    };
  }

  const updated = await prisma.bookStorySlot.update({
    where: { id: slot.id },
    data: {
      status: 'ready_for_outreach',
    },
    include: {
      assignedUser: { select: { id: true, name: true, email: true } },
    },
  });

  revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);

  return {
    success: true,
    slot: serializeFullSlot(updated, {
      includeGuestToken: actor.isAdmin,
    }),
  };
}

// ============================================================
// 4. ADMIN-ONLY DESK ACTIONS
// ============================================================

export async function assignStorySlotAdmin(
  input: { slotId: string; assignedUserId: string | null },
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  slot?: FullBookStorySlotRecord;
  error?: string;
}> {
  const actor = await verifyStoryDeskActor(idToken, fallbackUid);
  if (!actor.ok || !actor.isAdmin) {
    return { success: false, error: 'Society Admin access required.' };
  }

  const slotId = (input?.slotId || '').trim();
  if (!slotId) {
    return { success: false, error: 'Missing story slot ID.' };
  }

  const slot = await prisma.bookStorySlot.findUnique({
    where: { id: slotId },
    include: { campaign: { select: { id: true, slug: true } } },
  });

  if (!slot) {
    return { success: false, error: 'Story slot not found.' };
  }

  const targetUserId = (input.assignedUserId || '').trim() || null;

  if (targetUserId) {
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: {
        contributorOnboarding: { select: { status: true } },
        organizationMembers: {
          include: { organization: { select: { isPlatformOwner: true } } },
        },
      },
    });

    if (!targetUser) {
      return { success: false, error: 'Selected user was not found.' };
    }

    const isEligible =
      targetUser.role === 'admin' ||
      targetUser.role === 'super_admin' ||
      targetUser.organizationMembers.some(
        (m) =>
          Boolean(m.organization?.isPlatformOwner) &&
          (m.role === 'owner' || m.role === 'admin')
      ) ||
      (targetUser.role === 'contributor' &&
        (Boolean(targetUser.hasKYC) ||
          targetUser.contributorOnboarding?.status === 'verified'));

    if (!isEligible) {
      return {
        success: false,
        error:
          'Only verified Contributors or Society Admins can be assigned to a story slot.',
      };
    }
  }

  const currentStatus = normalizeSlotStatus(slot.status);
  let nextStatus: StorySlotStatus = currentStatus;
  if (targetUserId) {
    if (currentStatus === 'empty' || currentStatus === 'claim_pending') {
      nextStatus = 'mapping';
    }
  } else {
    if (
      currentStatus === 'claim_pending' ||
      (currentStatus === 'mapping' && !slot.subjectFullName.trim())
    ) {
      nextStatus = 'empty';
    }
  }

  const updated = await prisma.bookStorySlot.update({
    where: { id: slot.id },
    data: {
      assignedUserId: targetUserId,
      claimedByUserId: null,
      status: nextStatus,
    },
    include: {
      assignedUser: { select: { id: true, name: true, email: true } },
    },
  });

  revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);

  return {
    success: true,
    slot: serializeFullSlot(updated, { includeGuestToken: true }),
  };
}

export interface ReviewStoryDossierAdminInput {
  slotId: string;
  decision: 'unlock_guest_link' | 'changes_requested' | 'lock_for_chapter';
  adminReviewNote?: string;
  editorialWelcomeNote?: string;
  sendEmail?: boolean;
}

export async function reviewStoryDossierAdmin(
  input: ReviewStoryDossierAdminInput,
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  slot?: FullBookStorySlotRecord;
  guestUrl?: string | null;
  whatsappUrl?: string | null;
  emailSent?: boolean;
  emailError?: string;
  error?: string;
}> {
  const actor = await verifyStoryDeskActor(idToken, fallbackUid);
  if (!actor.ok || !actor.isAdmin) {
    return { success: false, error: 'Society Admin access required.' };
  }

  const slotId = (input?.slotId || '').trim();
  if (!slotId) {
    return { success: false, error: 'Missing story slot ID.' };
  }

  const slot = await prisma.bookStorySlot.findUnique({
    where: { id: slotId },
    include: {
      campaign: {
        select: {
          id: true,
          slug: true,
          title: true,
          chaptersJson: true,
          teamJson: true,
          organizer: { select: { name: true } },
        },
      },
      assignedUser: { select: { id: true, name: true, email: true } },
    },
  });

  if (!slot) {
    return { success: false, error: 'Story slot not found.' };
  }

  const cleanReviewNote = (input.adminReviewNote || '').trim().slice(0, 2000);
  const bookSlug = slot.campaign.slug || slot.campaign.id;

  if (input.decision === 'changes_requested') {
    if (cleanReviewNote.length < 3) {
      return {
        success: false,
        error: 'Please write a short review note explaining what needs fixing.',
      };
    }

    const updated = await prisma.bookStorySlot.update({
      where: { id: slot.id },
      data: {
        status: 'changes_requested',
        adminReviewNote: cleanReviewNote,
      },
      include: {
        assignedUser: { select: { id: true, name: true, email: true } },
      },
    });

    revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);
    return {
      success: true,
      slot: serializeFullSlot(updated, { includeGuestToken: true }),
    };
  }

  if (input.decision === 'lock_for_chapter') {
    const updated = await prisma.bookStorySlot.update({
      where: { id: slot.id },
      data: {
        status: 'locked',
        ...(cleanReviewNote ? { adminReviewNote: cleanReviewNote } : {}),
      },
      include: {
        assignedUser: { select: { id: true, name: true, email: true } },
      },
    });

    revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);
    return {
      success: true,
      slot: serializeFullSlot(updated, { includeGuestToken: true }),
    };
  }

  if (input.decision === 'unlock_guest_link') {
    if (slot.isCurrentMinor) {
      return {
        success: false,
        error:
          'Cannot unlock a VIP guest link for a subject who is currently under 18.',
      };
    }
    if (slot.subjectFullName.trim().length < 2) {
      return {
        success: false,
        error: 'Subject full name is required before unlocking a VIP guest link.',
      };
    }

    const token =
      slot.guestToken || crypto.randomBytes(32).toString('base64url');
    const now = new Date();
    const nextWelcomeNote =
      input.editorialWelcomeNote !== undefined
        ? input.editorialWelcomeNote.trim().slice(0, 2000) || null
        : slot.editorialWelcomeNote;

    const currentStatus = normalizeSlotStatus(slot.status);
    const nextStatus: StorySlotStatus =
      currentStatus === 'locked' || currentStatus === 'guest_responded'
        ? currentStatus
        : 'guest_invited';

    let updated = await prisma.bookStorySlot.update({
      where: { id: slot.id },
      data: {
        guestToken: token,
        guestLinkUnlockedAt: slot.guestLinkUnlockedAt || now,
        editorialWelcomeNote: nextWelcomeNote,
        ...(cleanReviewNote ? { adminReviewNote: cleanReviewNote } : {}),
        status: nextStatus,
      },
      include: {
        assignedUser: { select: { id: true, name: true, email: true } },
      },
    });

    const guestUrl = buildVipGuestInterviewUrl(bookSlug, token);
    const whatsappUrl = buildVipGuestInviteWhatsAppUrl({
      contactWhatsapp: updated.contactWhatsapp,
      subjectFullName: updated.subjectFullName,
      bookTitle: slot.campaign.title,
      chapterNumber: updated.chapterNumber,
      editorialWelcomeNote: updated.editorialWelcomeNote,
      guestUrl,
    });

    let emailSent = false;
    let emailError: string | undefined;

    if (input.sendEmail) {
      const targetEmail = updated.contactEmail.trim().toLowerCase();
      if (!targetEmail || !EMAIL_PATTERN.test(targetEmail)) {
        emailError = 'No valid email address is saved for this guest.';
      } else {
        const { chapterTitle } = extractChapterMeta(
          slot.campaign.chaptersJson,
          updated.chapterNumber
        );
        const emailPayload = buildVipGuestInviteEmail({
          subjectFullName: updated.subjectFullName,
          bookTitle: slot.campaign.title,
          chapterNumber: updated.chapterNumber,
          chapterTitle,
          authorName: extractLeadAuthorName(slot.campaign.teamJson, slot.campaign.organizer?.name),
          editorialWelcomeNote: updated.editorialWelcomeNote,
          guestUrl,
        });
        const sendRes = await sendEmailSafe({
          to: targetEmail,
          subject: emailPayload.subject,
          html: emailPayload.html,
          text: emailPayload.text,
        });
        emailSent = sendRes.emailSent;
        emailError = sendRes.emailError;

        if (emailSent) {
          updated = await prisma.bookStorySlot.update({
            where: { id: updated.id },
            data: { guestInviteEmailSentAt: new Date() },
            include: {
              assignedUser: { select: { id: true, name: true, email: true } },
            },
          });
        }
      }
    }

    revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);

    return {
      success: true,
      slot: serializeFullSlot(updated, { includeGuestToken: true }),
      guestUrl,
      whatsappUrl,
      emailSent,
      ...(emailError ? { emailError } : {}),
    };
  }

  return { success: false, error: 'Unsupported review decision.' };
}

export async function markGuestInviteWaSentAdmin(
  input: { slotId: string },
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  slot?: FullBookStorySlotRecord;
  error?: string;
}> {
  const actor = await verifyStoryDeskActor(idToken, fallbackUid);
  if (!actor.ok || !actor.isAdmin) {
    return { success: false, error: 'Society Admin access required.' };
  }

  const slotId = (input?.slotId || '').trim();
  if (!slotId) {
    return { success: false, error: 'Missing story slot ID.' };
  }

  const existing = await prisma.bookStorySlot.findUnique({
    where: { id: slotId },
    include: { campaign: { select: { id: true, slug: true } } },
  });

  if (!existing) {
    return { success: false, error: 'Story slot not found.' };
  }

  const updated = await prisma.bookStorySlot.update({
    where: { id: existing.id },
    data: { guestInviteWaSentAt: new Date() },
    include: {
      assignedUser: { select: { id: true, name: true, email: true } },
    },
  });

  revalidateBookAndSupportPaths(existing.campaign.id, existing.campaign.slug);

  return {
    success: true,
    slot: serializeFullSlot(updated, { includeGuestToken: true }),
  };
}

export async function rotateOrRevokeGuestTokenAdmin(
  input: { slotId: string; mode: 'rotate' | 'revoke' },
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  slot?: FullBookStorySlotRecord;
  guestUrl?: string | null;
  whatsappUrl?: string | null;
  error?: string;
}> {
  const actor = await verifyStoryDeskActor(idToken, fallbackUid);
  if (!actor.ok || !actor.isAdmin) {
    return { success: false, error: 'Society Admin access required.' };
  }

  const slotId = (input?.slotId || '').trim();
  if (!slotId) {
    return { success: false, error: 'Missing story slot ID.' };
  }

  if (input.mode !== 'rotate' && input.mode !== 'revoke') {
    return { success: false, error: 'Mode must be "rotate" or "revoke".' };
  }

  const slot = await prisma.bookStorySlot.findUnique({
    where: { id: slotId },
    include: {
      campaign: { select: { id: true, slug: true, title: true } },
    },
  });

  if (!slot) {
    return { success: false, error: 'Story slot not found.' };
  }

  const bookSlug = slot.campaign.slug || slot.campaign.id;

  if (input.mode === 'revoke') {
    const nextStatus: StorySlotStatus =
      slot.status === 'guest_invited'
        ? 'ready_for_outreach'
        : normalizeSlotStatus(slot.status);

    const updated = await prisma.bookStorySlot.update({
      where: { id: slot.id },
      data: {
        guestToken: null,
        status: nextStatus,
      },
      include: {
        assignedUser: { select: { id: true, name: true, email: true } },
      },
    });

    revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);

    return {
      success: true,
      slot: serializeFullSlot(updated, { includeGuestToken: true }),
      guestUrl: null,
      whatsappUrl: null,
    };
  }

  // Rotate mode
  const newToken = crypto.randomBytes(32).toString('base64url');
  const nextStatus: StorySlotStatus =
    slot.status === 'locked' || slot.status === 'guest_responded'
      ? normalizeSlotStatus(slot.status)
      : 'guest_invited';

  const updated = await prisma.bookStorySlot.update({
    where: { id: slot.id },
    data: {
      guestToken: newToken,
      guestLinkUnlockedAt: new Date(),
      status: nextStatus,
    },
    include: {
      assignedUser: { select: { id: true, name: true, email: true } },
    },
  });

  const guestUrl = buildVipGuestInterviewUrl(bookSlug, newToken);
  const whatsappUrl = buildVipGuestInviteWhatsAppUrl({
    contactWhatsapp: updated.contactWhatsapp,
    subjectFullName: updated.subjectFullName,
    bookTitle: slot.campaign.title,
    chapterNumber: updated.chapterNumber,
    editorialWelcomeNote: updated.editorialWelcomeNote,
    guestUrl,
  });

  revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);

  return {
    success: true,
    slot: serializeFullSlot(updated, { includeGuestToken: true }),
    guestUrl,
    whatsappUrl,
  };
}

// ============================================================
// 5. ZERO-LOGIN VIP GUEST ACTIONS (STRICT (bookSlug, guestToken))
// ============================================================

async function findSlotByBookSlugAndToken(bookSlug: string, guestToken: string) {
  const cleanSlug = (bookSlug || '').trim();
  const cleanToken = (guestToken || '').trim();
  if (!cleanSlug || cleanToken.length < 16) {
    return null;
  }

  return prisma.bookStorySlot.findFirst({
    where: {
      guestToken: cleanToken,
      campaign: {
        tier: 'book',
        OR: [{ slug: cleanSlug }, { id: cleanSlug }],
      },
    },
    include: {
      campaign: {
        select: {
          id: true,
          slug: true,
          title: true,
          subtitle: true,
          chaptersJson: true,
          teamJson: true,
          organizer: { select: { name: true } },
        },
      },
    },
  });
}

export async function getGuestInterviewDossierByToken(
  bookSlug: string,
  guestToken: string
): Promise<VipGuestDossierPayload | null> {
  const slot = await findSlotByBookSlugAndToken(bookSlug, guestToken);
  if (!slot) return null;

  if (!slot.guestFirstOpenedAt) {
    const updated = await prisma.bookStorySlot.update({
      where: { id: slot.id },
      data: { guestFirstOpenedAt: new Date() },
      include: {
        campaign: {
          select: {
            id: true,
            slug: true,
            title: true,
            subtitle: true,
            chaptersJson: true,
            teamJson: true,
            organizer: { select: { name: true } },
          },
        },
      },
    });
    return serializeGuestDossierPayload(updated);
  }

  return serializeGuestDossierPayload(slot);
}

export interface SaveGuestInterviewDraftInput {
  bookSlug: string;
  guestToken: string;
  factChecks?: Record<string, FactCheckEntry>;
  writtenAnswers?: Record<string, string>;
  mediaResponses?: GuestMediaEntry[];
  callPreferenceChannel?: CallChannelOption | '';
  callPreferredWindow?: string;
  callTimezone?: string;
  consentTier?: GuestConsentTier | '';
  consentSignedName?: string;
}

export async function saveGuestInterviewDraftByToken(
  input: SaveGuestInterviewDraftInput
): Promise<{
  success: boolean;
  dossier?: VipGuestDossierPayload;
  error?: string;
}> {
  const slot = await findSlotByBookSlugAndToken(
    input?.bookSlug || '',
    input?.guestToken || ''
  );
  if (!slot) {
    return {
      success: false,
      error: 'This private interview link is invalid or has been revoked.',
    };
  }

  if (slot.status === 'locked') {
    return {
      success: false,
      error:
        'This chapter story is already locked for print. Reach out to the editorial desk for updates.',
    };
  }

  const nextFactChecksJson =
    input.factChecks !== undefined
      ? JSON.stringify(sanitizeFactChecks(input.factChecks))
      : slot.factChecksJson;

  const nextWrittenAnswersJson =
    input.writtenAnswers !== undefined
      ? JSON.stringify(sanitizeWrittenAnswers(input.writtenAnswers))
      : slot.writtenAnswersJson;

  const nextMediaResponsesJson =
    input.mediaResponses !== undefined
      ? JSON.stringify(sanitizeMediaResponses(input.mediaResponses))
      : slot.mediaResponsesJson;

  const nextCallChannel =
    input.callPreferenceChannel !== undefined
      ? normalizeCallChannel(input.callPreferenceChannel)
      : normalizeCallChannel(slot.callPreferenceChannel);

  const nextCallWindow =
    input.callPreferredWindow !== undefined
      ? input.callPreferredWindow.trim().slice(0, 300)
      : slot.callPreferredWindow;

  const nextCallTimezone =
    input.callTimezone !== undefined
      ? input.callTimezone.trim().slice(0, 80) || 'Africa/Lagos'
      : slot.callTimezone || 'Africa/Lagos';

  const nextConsentTier =
    input.consentTier !== undefined
      ? normalizeConsentTier(input.consentTier)
      : normalizeConsentTier(slot.consentTier);

  const nextConsentSignedName =
    input.consentSignedName !== undefined
      ? input.consentSignedName.trim().slice(0, 160)
      : slot.consentSignedName;

  const updated = await prisma.bookStorySlot.update({
    where: { id: slot.id },
    data: {
      factChecksJson: nextFactChecksJson,
      writtenAnswersJson: nextWrittenAnswersJson,
      mediaResponsesJson: nextMediaResponsesJson,
      callPreferenceChannel: nextCallChannel,
      callPreferredWindow: nextCallWindow,
      callTimezone: nextCallTimezone,
      consentTier: nextConsentTier,
      consentSignedName: nextConsentSignedName,
      guestSavedAt: new Date(),
    },
    include: {
      campaign: {
        select: {
          id: true,
          slug: true,
          title: true,
          subtitle: true,
          chaptersJson: true,
          teamJson: true,
          organizer: { select: { name: true } },
        },
      },
    },
  });

  return {
    success: true,
    dossier: serializeGuestDossierPayload(updated),
  };
}

export interface SubmitGuestInterviewInput extends SaveGuestInterviewDraftInput {
  consentTier: GuestConsentTier;
  consentSignedName: string;
}

export async function submitGuestInterviewByToken(
  input: SubmitGuestInterviewInput
): Promise<{
  success: boolean;
  dossier?: VipGuestDossierPayload;
  error?: string;
}> {
  const slot = await findSlotByBookSlugAndToken(
    input?.bookSlug || '',
    input?.guestToken || ''
  );
  if (!slot) {
    return {
      success: false,
      error: 'This private interview link is invalid or has been revoked.',
    };
  }

  if (slot.status === 'locked') {
    return {
      success: false,
      error:
        'This story is already locked for print. Please contact the editorial desk if you need a change.',
    };
  }

  const consentTier = normalizeConsentTier(input.consentTier);
  if (!consentTier) {
    return {
      success: false,
      error: 'Please choose one of the three name-credit options before submitting.',
    };
  }

  const consentSignedName = (input.consentSignedName || '').trim().slice(0, 160);
  if (consentSignedName.length < 2) {
    return {
      success: false,
      error: 'Please type your full name to sign the attribution consent.',
    };
  }

  const factChecks =
    input.factChecks !== undefined
      ? sanitizeFactChecks(input.factChecks)
      : sanitizeFactChecks(parseJsonSafe(slot.factChecksJson, {}));

  const writtenAnswers =
    input.writtenAnswers !== undefined
      ? sanitizeWrittenAnswers(input.writtenAnswers)
      : sanitizeWrittenAnswers(parseJsonSafe(slot.writtenAnswersJson, {}));

  const mediaResponses =
    input.mediaResponses !== undefined
      ? sanitizeMediaResponses(input.mediaResponses)
      : sanitizeMediaResponses(parseJsonSafe(slot.mediaResponsesJson, []));

  const callPreferenceChannel =
    input.callPreferenceChannel !== undefined
      ? normalizeCallChannel(input.callPreferenceChannel)
      : normalizeCallChannel(slot.callPreferenceChannel);

  const callPreferredWindow =
    input.callPreferredWindow !== undefined
      ? input.callPreferredWindow.trim().slice(0, 300)
      : slot.callPreferredWindow;

  const callTimezone =
    input.callTimezone !== undefined
      ? input.callTimezone.trim().slice(0, 80) || 'Africa/Lagos'
      : slot.callTimezone || 'Africa/Lagos';

  const hasCallBooking =
    Boolean(callPreferenceChannel) && callPreferredWindow.trim().length >= 3;
  const hasWrittenAnswer = Object.values(writtenAnswers).some(
    (v) => v.trim().length > 0
  );
  const hasMediaResponse = mediaResponses.length > 0;
  const hasFactCheck = Object.keys(factChecks).length > 0;

  if (
    !hasCallBooking &&
    !hasWrittenAnswer &&
    !hasMediaResponse &&
    !hasFactCheck
  ) {
    return {
      success: false,
      error:
        'Please complete at least one item before submitting: check a timeline fact, book a 25-minute call, record or upload media, or type an answer.',
    };
  }

  const now = new Date();
  const clientIp = await getClientIp();

  const updated = await prisma.bookStorySlot.update({
    where: { id: slot.id },
    data: {
      factChecksJson: JSON.stringify(factChecks),
      writtenAnswersJson: JSON.stringify(writtenAnswers),
      mediaResponsesJson: JSON.stringify(mediaResponses),
      callPreferenceChannel,
      callPreferredWindow,
      callTimezone,
      callBookedAt: hasCallBooking ? slot.callBookedAt || now : slot.callBookedAt,
      consentVersion: GUEST_CONSENT_VERSION,
      consentTier,
      consentSignedName,
      consentSignedAt: now,
      consentSignedIp: clientIp,
      guestSavedAt: now,
      guestSubmittedAt: now,
      status: slot.status === 'locked' ? 'locked' : 'guest_responded',
    },
    include: {
      campaign: {
        select: {
          id: true,
          slug: true,
          title: true,
          subtitle: true,
          chaptersJson: true,
          teamJson: true,
          organizer: { select: { name: true } },
        },
      },
    },
  });

  revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);

  return {
    success: true,
    dossier: serializeGuestDossierPayload(updated),
  };
}

export interface SubmitGuestInnerCircleInput {
  bookSlug: string;
  guestToken: string;
  complimentaryCopyRequested?: boolean;
  complimentaryCopyAddress?: string;
  newPeerReferrals?: Array<{
    fullName: string;
    roleOrContext?: string;
    countryOrRegion?: string;
    contactInfo: string;
    note?: string;
  }>;
  sponsorCopiesCount?: number | null;
  sponsorRecipientGroup?: string | null;
  sponsorName?: string;
  sponsorEmail?: string;
  sponsorDetails?: string;
  sponsorPublicCreditOk?: boolean;
}

export async function submitGuestInnerCircleByToken(
  input: SubmitGuestInnerCircleInput
): Promise<{
  success: boolean;
  dossier?: VipGuestDossierPayload;
  contributionId?: string | null;
  error?: string;
}> {
  const slot = await findSlotByBookSlugAndToken(
    input?.bookSlug || '',
    input?.guestToken || ''
  );
  if (!slot) {
    return {
      success: false,
      error: 'This private interview link is invalid or has been revoked.',
    };
  }

  const nextCompRequested =
    input.complimentaryCopyRequested !== undefined
      ? Boolean(input.complimentaryCopyRequested)
      : slot.complimentaryCopyRequested;

  const nextCompAddress =
    input.complimentaryCopyAddress !== undefined
      ? input.complimentaryCopyAddress.trim().slice(0, 500)
      : slot.complimentaryCopyAddress;

  if (nextCompRequested && nextCompAddress.length < 4) {
    return {
      success: false,
      error:
        'Please enter your city and delivery address (or email for digital copy) to claim your complimentary copy.',
    };
  }

  const existingReferrals = sanitizePeerReferrals(
    parseJsonSafe(slot.peerReferralsJson, [])
  );
  const incomingReferrals = Array.isArray(input.newPeerReferrals)
    ? sanitizePeerReferrals(
        input.newPeerReferrals.slice(0, 2).map((ref, idx) => ({
          id: `ref-${Date.now()}-${idx}`,
          fullName: ref.fullName,
          roleOrContext: ref.roleOrContext || '',
          countryOrRegion: ref.countryOrRegion || '',
          contactInfo: ref.contactInfo,
          note: ref.note || '',
          submittedAt: new Date().toISOString(),
        }))
      )
    : [];

  const mergedReferrals = [...existingReferrals, ...incomingReferrals].slice(
    0,
    10
  );

  const rawCopies =
    input.sponsorCopiesCount !== undefined && input.sponsorCopiesCount !== null
      ? Math.floor(Number(input.sponsorCopiesCount))
      : 0;

  if (
    input.sponsorCopiesCount !== undefined &&
    input.sponsorCopiesCount !== null &&
    rawCopies !== 0 &&
    (!Number.isFinite(rawCopies) || rawCopies < 1 || rawCopies > 10000)
  ) {
    return {
      success: false,
      error: 'Sponsored copies count must be between 1 and 10,000.',
    };
  }

  let contributionId: string | null = slot.guestSponsoredContributionId;

  if (rawCopies > 0 && !slot.guestSponsoredContributionId) {
    const sponsorName = (
      input.sponsorName ||
      slot.consentSignedName ||
      slot.subjectFullName ||
      'Book Guest'
    )
      .trim()
      .slice(0, 120);
    const candidateEmail = (input.sponsorEmail || slot.contactEmail || '')
      .trim()
      .toLowerCase();
    const sponsorEmail = EMAIL_PATTERN.test(candidateEmail)
      ? candidateEmail
      : 'guest-sponsor@foodnerve.com';
    const recipientGroup =
      (input.sponsorRecipientGroup || '').trim().slice(0, 160) ||
      'Schools and youth libraries';
    const details =
      (input.sponsorDetails || '').trim().slice(0, 1500) ||
      `VIP guest sponsorship pledge for ${rawCopies} copies (${recipientGroup}).`;
    const isPublicCreditOk =
      input.sponsorPublicCreditOk !== undefined
        ? Boolean(input.sponsorPublicCreditOk)
        : slot.consentTier !== 'pseudonym';

    const [createdContribution, updatedSlot] = await prisma.$transaction([
      prisma.campaignContribution.create({
        data: {
          campaignId: slot.campaign.id,
          userId: null,
          contributionType: 'copies',
          contributorName: sponsorName,
          contributorEmail: sponsorEmail,
          contributorPhone: (slot.contactWhatsapp || '').slice(0, 40),
          copiesCount: rawCopies,
          recipientGroup,
          details,
          isPublicCreditOk,
          status: 'pending',
          npAwarded: 0,
        },
        select: { id: true },
      }),
      prisma.bookStorySlot.update({
        where: { id: slot.id },
        data: {
          complimentaryCopyRequested: nextCompRequested,
          complimentaryCopyAddress: nextCompAddress,
          peerReferralsJson: JSON.stringify(mergedReferrals),
        },
        include: {
          campaign: {
            select: {
              id: true,
              slug: true,
              title: true,
              subtitle: true,
              chaptersJson: true,
              teamJson: true,
              organizer: { select: { name: true } },
            },
          },
        },
      }),
      prisma.campaign.update({
        where: { id: slot.campaign.id },
        data: { backerCount: { increment: 1 } },
      }),
    ]);

    contributionId = createdContribution.id;

    const linkedSlot = await prisma.bookStorySlot.update({
      where: { id: updatedSlot.id },
      data: { guestSponsoredContributionId: contributionId },
      include: {
        campaign: {
          select: {
            id: true,
            slug: true,
            title: true,
            subtitle: true,
            chaptersJson: true,
            teamJson: true,
            organizer: { select: { name: true } },
          },
        },
      },
    });

    revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);

    return {
      success: true,
      dossier: serializeGuestDossierPayload(linkedSlot),
      contributionId,
    };
  }

  const updated = await prisma.bookStorySlot.update({
    where: { id: slot.id },
    data: {
      complimentaryCopyRequested: nextCompRequested,
      complimentaryCopyAddress: nextCompAddress,
      peerReferralsJson: JSON.stringify(mergedReferrals),
    },
    include: {
      campaign: {
        select: {
          id: true,
          slug: true,
          title: true,
          subtitle: true,
          chaptersJson: true,
          teamJson: true,
          organizer: { select: { name: true } },
        },
      },
    },
  });

  revalidateBookAndSupportPaths(slot.campaign.id, slot.campaign.slug);

  return {
    success: true,
    dossier: serializeGuestDossierPayload(updated),
    contributionId,
  };
}

// ============================================================
// 6. LINKED WORKER CHARACTER WORKBENCH & PUBLIC CHARACTER READS
// ============================================================

function sanitizeSafeCharacterPhotoUrl(raw?: string | null): {
  valid: boolean;
  value: string | null;
} {
  if (raw === undefined || raw === null) {
    return { valid: true, value: null };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, value: null };
  }
  if (trimmed.length > 600) {
    return { valid: false, value: null };
  }
  if (trimmed.startsWith('/images/') && !trimmed.includes('..')) {
    return { valid: true, value: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { valid: true, value: trimmed };
    }
  } catch {
    return { valid: false, value: null };
  }
  return { valid: false, value: null };
}

function findCharacterCmsProfileHref(name: string): string | null {
  const norm = name
    .replace(/^Dr\.?\s+/i, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (!norm) return null;
  const people = foodTenantConfig.people || [];
  const matched = people.find(
    (p) =>
      p.name
        .replace(/^Dr\.?\s+/i, '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ') === norm
  );
  return matched ? `/team/${matched.slug}` : null;
}

function serializeWorkerCharacterDraft(
  row: {
    id: string;
    campaignId: string;
    chapterNumber: number;
    slotKind: string;
    slotIndex: number;
    subjectFullName: string;
    subjectRoleOrHeadline: string;
    continent: string;
    country: string;
    publicPhotoUrl: string | null;
    publicResearchSummary: string;
    publicFactsJson: string;
    factChecksJson: string;
    consentTier: string;
    isPublicOnBook: boolean;
    status: string;
    lastEditedByUserId: string | null;
    updatedAt: Date;
  },
  editorNameMap?: Map<string, string>
): WorkerBookCharacterDraft {
  return {
    id: row.id,
    campaignId: row.campaignId,
    chapterNumber: row.chapterNumber,
    slotKind: normalizeSlotKind(row.slotKind),
    slotIndex: row.slotIndex,
    subjectFullName: row.subjectFullName,
    subjectRoleOrHeadline: row.subjectRoleOrHeadline,
    continent: normalizeContinent(row.continent),
    country: row.country,
    publicPhotoUrl: row.publicPhotoUrl ?? null,
    publicResearchSummary: row.publicResearchSummary || '',
    publicFacts: sanitizePublicFacts(parseJsonSafe(row.publicFactsJson, [])),
    factChecks: sanitizeFactChecks(parseJsonSafe(row.factChecksJson, {})),
    consentTier: normalizeConsentTier(row.consentTier),
    isPublicOnBook: Boolean(row.isPublicOnBook),
    status: normalizeSlotStatus(row.status),
    lastEditedByName: row.lastEditedByUserId
      ? editorNameMap?.get(row.lastEditedByUserId) ?? null
      : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getWorkerChapterCharacters(
  campaignId: string,
  idToken: string,
  fallbackUid?: string | null
): Promise<{
  allowed: boolean;
  canPublish: boolean;
  characters: WorkerBookCharacterDraft[];
  error?: string;
}> {
  try {
    const actor = await resolveBookActorRole(campaignId, idToken, fallbackUid);
    if (!actor.canEditCharacters) {
      return {
        allowed: false,
        canPublish: false,
        characters: [],
        error: 'Only linked book team members or admins can access character drafts.',
      };
    }

    const cleanKey = (campaignId || '').trim();
    const campaign = await prisma.campaign.findFirst({
      where: { OR: [{ id: cleanKey }, { slug: cleanKey }] },
      select: { id: true },
    });
    if (!campaign) {
      return {
        allowed: false,
        canPublish: false,
        characters: [],
        error: 'Book campaign not found.',
      };
    }

    const rows = await prisma.bookStorySlot.findMany({
      where: { campaignId: campaign.id },
      select: {
        id: true,
        campaignId: true,
        chapterNumber: true,
        slotKind: true,
        slotIndex: true,
        subjectFullName: true,
        subjectRoleOrHeadline: true,
        continent: true,
        country: true,
        publicPhotoUrl: true,
        publicResearchSummary: true,
        publicFactsJson: true,
        factChecksJson: true,
        consentTier: true,
        isPublicOnBook: true,
        status: true,
        lastEditedByUserId: true,
        updatedAt: true,
      },
    });

    const editorIds = Array.from(
      new Set(
        rows
          .map((r) => r.lastEditedByUserId)
          .filter((v): v is string => Boolean(v))
      )
    );
    const editors =
      editorIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: editorIds } },
            select: { id: true, name: true },
          })
        : [];
    const editorNameMap = new Map(editors.map((u) => [u.id, u.name]));

    const ordered = sortCanonicalSlots(rows);
    return {
      allowed: true,
      canPublish: actor.canPublishCharacters,
      characters: ordered.map((row) =>
        serializeWorkerCharacterDraft(row, editorNameMap)
      ),
    };
  } catch (error) {
    console.error('Error loading worker chapter characters:', error);
    return {
      allowed: false,
      canPublish: false,
      characters: [],
      error: 'Could not load chapter characters.',
    };
  }
}

export interface CreateOrUpdateBookCharacterInput {
  campaignId: string;
  idToken: string;
  fallbackUid?: string | null;
  slotId?: string | null;
  chapterNumber: number;
  slotKind?: StorySlotKind;
  subjectFullName: string;
  subjectRoleOrHeadline?: string;
  continent?: ContinentOption | '';
  country?: string;
  publicPhotoUrl?: string | null;
  publicResearchSummary?: string;
  publicFacts?: PublicFactItem[];
  consentTier?: GuestConsentTier | '';
}

export async function createOrUpdateBookCharacter(
  input: CreateOrUpdateBookCharacterInput
): Promise<{
  success: boolean;
  character?: WorkerBookCharacterDraft;
  error?: string;
}> {
  try {
    const actor = await resolveBookActorRole(
      input.campaignId,
      input.idToken,
      input.fallbackUid
    );
    if (!actor.canEditCharacters || !actor.userId) {
      return {
        success: false,
        error: 'Only linked book team members or admins can create or edit characters.',
      };
    }

    const cleanCampaignKey = (input.campaignId || '').trim();
    const campaign = await prisma.campaign.findFirst({
      where: { OR: [{ id: cleanCampaignKey }, { slug: cleanCampaignKey }] },
      select: { id: true, slug: true },
    });
    if (!campaign) {
      return { success: false, error: 'Book campaign not found.' };
    }

    const subjectFullName = (input.subjectFullName || '').trim().slice(0, 160);
    if (subjectFullName.length < 2) {
      return {
        success: false,
        error: 'Character name must be at least 2 characters.',
      };
    }

    const chapterNumber = Math.floor(Number(input.chapterNumber));
    if (!Number.isFinite(chapterNumber) || chapterNumber < 1 || chapterNumber > 99) {
      return {
        success: false,
        error: 'Chapter number must be between 1 and 99.',
      };
    }

    const slotKind = normalizeSlotKind(input.slotKind || 'human_story');
    const subjectRoleOrHeadline = (input.subjectRoleOrHeadline || '')
      .trim()
      .slice(0, 220);
    const continent = normalizeContinent(input.continent);
    if (
      input.continent !== undefined &&
      input.continent.trim() !== '' &&
      !continent
    ) {
      return { success: false, error: 'Please select a valid continent.' };
    }
    const country = (input.country || '').trim().slice(0, 100);
    const photoCheck = sanitizeSafeCharacterPhotoUrl(input.publicPhotoUrl);
    if (!photoCheck.valid) {
      return {
        success: false,
        error: 'Photo URL must be a valid http(s) link or /images/... path.',
      };
    }
    const publicResearchSummary = (input.publicResearchSummary || '')
      .trim()
      .slice(0, 4000);
    const consentTier = normalizeConsentTier(input.consentTier);

    const sanitizedFacts =
      input.publicFacts !== undefined
        ? sanitizePublicFacts(input.publicFacts)
        : undefined;
    if (sanitizedFacts) {
      for (const fact of sanitizedFacts) {
        if (fact.sourceUrl && !/^https?:\/\//i.test(fact.sourceUrl)) {
          return {
            success: false,
            error: 'Every fact source link must start with http:// or https://.',
          };
        }
      }
    }

    const editorNameMap = new Map<string, string>();
    if (actor.displayName) {
      editorNameMap.set(actor.userId, actor.displayName);
    }

    const cleanSlotId = (input.slotId || '').trim();
    if (cleanSlotId) {
      const existing = await prisma.bookStorySlot.findFirst({
        where: { id: cleanSlotId, campaignId: campaign.id },
        select: { id: true, status: true, publicFactsJson: true, publicPhotoUrl: true },
      });
      if (!existing) {
        return { success: false, error: 'Character slot not found for this book.' };
      }

      const nextStatus = existing.status === 'empty' ? 'mapping' : existing.status;
      // Never allow this worker action to modify isPublicOnBook or factChecksJson
      const updated = await prisma.bookStorySlot.update({
        where: { id: existing.id },
        data: {
          subjectFullName,
          ...(input.subjectRoleOrHeadline !== undefined
            ? { subjectRoleOrHeadline }
            : {}),
          ...(input.continent !== undefined ? { continent } : {}),
          ...(input.country !== undefined ? { country } : {}),
          ...(input.publicPhotoUrl !== undefined
            ? { publicPhotoUrl: photoCheck.value }
            : {}),
          ...(input.publicResearchSummary !== undefined
            ? { publicResearchSummary }
            : {}),
          ...(sanitizedFacts !== undefined
            ? { publicFactsJson: JSON.stringify(sanitizedFacts) }
            : {}),
          ...(input.consentTier !== undefined ? { consentTier } : {}),
          status: nextStatus,
          lastEditedByUserId: actor.userId,
        },
        select: {
          id: true,
          campaignId: true,
          chapterNumber: true,
          slotKind: true,
          slotIndex: true,
          subjectFullName: true,
          subjectRoleOrHeadline: true,
          continent: true,
          country: true,
          publicPhotoUrl: true,
          publicResearchSummary: true,
          publicFactsJson: true,
          factChecksJson: true,
          consentTier: true,
          isPublicOnBook: true,
          status: true,
          lastEditedByUserId: true,
          updatedAt: true,
        },
      });

      revalidateBookAndSupportPaths(campaign.id, campaign.slug, updated.id);
      return {
        success: true,
        character: serializeWorkerCharacterDraft(updated, editorNameMap),
      };
    }

    const maxAgg = await prisma.bookStorySlot.aggregate({
      where: {
        campaignId: campaign.id,
        chapterNumber,
        slotKind,
      },
      _max: { slotIndex: true },
    });
    const nextSlotIndex = (maxAgg._max.slotIndex ?? 0) + 1;

    const created = await prisma.bookStorySlot.create({
      data: {
        campaignId: campaign.id,
        chapterNumber,
        slotKind,
        slotIndex: nextSlotIndex,
        status: 'mapping',
        subjectFullName,
        subjectRoleOrHeadline,
        continent,
        country,
        publicPhotoUrl: photoCheck.value,
        publicResearchSummary,
        publicFactsJson: JSON.stringify(sanitizedFacts ?? []),
        consentTier,
        isPublicOnBook: false,
        lastEditedByUserId: actor.userId,
      },
      select: {
        id: true,
        campaignId: true,
        chapterNumber: true,
        slotKind: true,
        slotIndex: true,
        subjectFullName: true,
        subjectRoleOrHeadline: true,
        continent: true,
        country: true,
        publicPhotoUrl: true,
        publicResearchSummary: true,
        publicFactsJson: true,
        factChecksJson: true,
        consentTier: true,
        isPublicOnBook: true,
        status: true,
        lastEditedByUserId: true,
        updatedAt: true,
      },
    });

    revalidateBookAndSupportPaths(campaign.id, campaign.slug, created.id);
    return {
      success: true,
      character: serializeWorkerCharacterDraft(created, editorNameMap),
    };
  } catch (error) {
    console.error('Error creating or updating book character:', error);
    return {
      success: false,
      error: 'Could not save character draft right now.',
    };
  }
}

export interface SetCharacterPublicAndVerificationInput {
  campaignId: string;
  slotId: string;
  idToken: string;
  fallbackUid?: string | null;
  isPublicOnBook?: boolean;
  factChecks?: Record<string, FactCheckEntry>;
  status?: 'locked' | 'mapping';
}

export async function setCharacterPublicAndVerificationAdmin(
  input: SetCharacterPublicAndVerificationInput
): Promise<{
  success: boolean;
  character?: WorkerBookCharacterDraft;
  publicCard?: PublicBookCharacterCard;
  error?: string;
}> {
  try {
    const actor = await resolveBookActorRole(
      input.campaignId,
      input.idToken,
      input.fallbackUid
    );
    if (!actor.canPublishCharacters || !actor.userId) {
      return {
        success: false,
        error:
          'Only Society Admins or linked Co-Authors can publish characters or verify facts.',
      };
    }

    const cleanCampaignKey = (input.campaignId || '').trim();
    const cleanSlotId = (input.slotId || '').trim();
    if (!cleanCampaignKey || !cleanSlotId) {
      return { success: false, error: 'Missing campaign or character slot ID.' };
    }

    const campaign = await prisma.campaign.findFirst({
      where: { OR: [{ id: cleanCampaignKey }, { slug: cleanCampaignKey }] },
      select: { id: true, slug: true },
    });
    if (!campaign) {
      return { success: false, error: 'Book campaign not found.' };
    }

    const existing = await prisma.bookStorySlot.findFirst({
      where: { id: cleanSlotId, campaignId: campaign.id },
      select: { id: true, isCurrentMinor: true, subjectFullName: true },
    });
    if (!existing) {
      return { success: false, error: 'Character slot not found for this book.' };
    }

    if (input.isPublicOnBook === true && existing.isCurrentMinor) {
      return {
        success: false,
        error: 'Cannot publish a subject who is currently under 18 on the public book page.',
      };
    }

    if (
      input.status !== undefined &&
      input.status !== 'locked' &&
      input.status !== 'mapping'
    ) {
      return {
        success: false,
        error: 'Status toggle must be either "locked" or "mapping".',
      };
    }

    const sanitizedChecks =
      input.factChecks !== undefined
        ? sanitizeFactChecks(input.factChecks)
        : undefined;

    const updated = await prisma.bookStorySlot.update({
      where: { id: existing.id },
      data: {
        ...(input.isPublicOnBook !== undefined
          ? { isPublicOnBook: Boolean(input.isPublicOnBook) }
          : {}),
        ...(sanitizedChecks !== undefined
          ? { factChecksJson: JSON.stringify(sanitizedChecks) }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        lastEditedByUserId: actor.userId,
      },
      select: {
        id: true,
        campaignId: true,
        chapterNumber: true,
        slotKind: true,
        slotIndex: true,
        subjectFullName: true,
        subjectRoleOrHeadline: true,
        continent: true,
        country: true,
        publicPhotoUrl: true,
        publicResearchSummary: true,
        publicFactsJson: true,
        factChecksJson: true,
        consentTier: true,
        isPublicOnBook: true,
        status: true,
        lastEditedByUserId: true,
        updatedAt: true,
      },
    });

    const editorNameMap = new Map<string, string>();
    if (actor.displayName) {
      editorNameMap.set(actor.userId, actor.displayName);
    }

    revalidateBookAndSupportPaths(campaign.id, campaign.slug, updated.id);

    return {
      success: true,
      character: serializeWorkerCharacterDraft(updated, editorNameMap),
      publicCard: buildPublicBookCharacterCard(updated),
    };
  } catch (error) {
    console.error('Error updating character publication/verification:', error);
    return {
      success: false,
      error: 'Could not update character visibility or verification right now.',
    };
  }
}

export async function getPublicBookCharacterById(
  bookSlug: string,
  slotId: string
): Promise<PublicBookCharacterDetail | null> {
  const cleanSlug = (bookSlug || '').trim();
  const cleanSlotId = (slotId || '').trim();
  if (!cleanSlug || !cleanSlotId) return null;

  // Strictly public-safe select: NEVER queries private contact, vetting, guest answers, or media
  const row = await prisma.bookStorySlot.findFirst({
    where: {
      id: cleanSlotId,
      isPublicOnBook: true,
      campaign: {
        tier: 'book',
        OR: [{ slug: cleanSlug }, { id: cleanSlug }],
      },
    },
    select: {
      id: true,
      campaignId: true,
      chapterNumber: true,
      slotKind: true,
      status: true,
      isPublicOnBook: true,
      subjectFullName: true,
      subjectRoleOrHeadline: true,
      continent: true,
      country: true,
      publicPhotoUrl: true,
      publicResearchSummary: true,
      publicFactsJson: true,
      factChecksJson: true,
      consentTier: true,
      assignedUserId: true,
      lastEditedByUserId: true,
      guestLinkUnlockedAt: true,
      updatedAt: true,
      campaign: {
        select: {
          id: true,
          slug: true,
          title: true,
          chaptersJson: true,
        },
      },
    },
  });

  if (!row || !row.isPublicOnBook) {
    return null;
  }

  const allFacts = sanitizePublicFacts(parseJsonSafe(row.publicFactsJson, []));
  const factChecks = sanitizeFactChecks(parseJsonSafe(row.factChecksJson, {}));
  const verifiedFacts = allFacts
    .filter((fact) => factChecks[fact.id]?.verdict === 'accurate')
    .map((fact) => ({
      id: fact.id,
      dateOrYear: fact.dateOrYear,
      statement: fact.statement,
      sourceTitle: fact.sourceTitle,
      sourceUrl: fact.sourceUrl,
    }));

  const isPseudonym = row.consentTier === 'pseudonym';
  const continent = normalizeContinent(row.continent);
  const displayName = isPseudonym
    ? 'Protected Subject (Pseudonym)'
    : row.subjectFullName.trim();
  const country = isPseudonym ? '' : row.country.trim();
  const publicPhotoUrl = isPseudonym ? null : row.publicPhotoUrl ?? null;

  const { chapterTitle, chapterQuestion } = extractChapterMeta(
    row.campaign.chaptersJson,
    row.chapterNumber
  );

  let researcherCredit: PublicBookCharacterDetail['researcherCredit'] = null;
  const creditUserId = row.lastEditedByUserId || row.assignedUserId;
  if (creditUserId) {
    const researcher = await prisma.user.findUnique({
      where: { id: creditUserId },
      select: {
        name: true,
        username: true,
        avatarUrl: true,
      },
    });
    if (researcher) {
      researcherCredit = {
        name: researcher.name,
        username: researcher.username ?? null,
        avatarUrl: researcher.avatarUrl ?? null,
        profileHref: findCharacterCmsProfileHref(researcher.name),
      };
    }
  }

  const status = normalizeSlotStatus(row.status);
  const isVerified = status === 'locked' || verifiedFacts.length > 0;
  const hasGuestSelfUpdateFlow = Boolean(
    row.guestLinkUnlockedAt &&
      (status === 'guest_invited' ||
        status === 'guest_responded' ||
        status === 'locked')
  );

  return {
    id: row.id,
    campaignId: row.campaignId,
    bookSlug: row.campaign.slug || row.campaign.id,
    bookTitle: row.campaign.title,
    chapterNumber: row.chapterNumber,
    chapterTitle,
    chapterQuestion,
    slotKind: normalizeSlotKind(row.slotKind),
    isVerified,
    displayName,
    roleOrHeadline: row.subjectRoleOrHeadline.trim(),
    continent,
    country,
    publicPhotoUrl,
    publicResearchSummary: (row.publicResearchSummary || '').trim(),
    verifiedFacts,
    researcherCredit,
    hasGuestSelfUpdateFlow,
    updatedAt: row.updatedAt.toISOString(),
  };
}
