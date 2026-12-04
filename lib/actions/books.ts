'use server';

import crypto from 'crypto';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db/client';
import { BOOK_LAUNCH_CONFIG } from '@/lib/config/bookLaunch';
import {
  generateAuditStageReflection,
  synthesizeParentSonAudit,
  type AuditContextInput,
  type AuditScores,
  type AuditSynthesisResult,
  type AuditTurn,
  type PrescribedChapter,
  type SonActionItem,
  type SonObservationNote,
} from '@/lib/books/auditEngine';

const VALID_TIERS = new Set(['single', 'sponsor_5', 'institutional']);
const VALID_AGES = new Set(['under_10', '10_13', '14_17', '18_24', 'self']);
const VALID_CHANNELS = new Set([
  'online_meeting',
  'youtube_live',
  'instagram_live',
  'tiktok_live',
]);
const VALID_PERIODS = new Set(['morning', 'afternoon', 'evening']);
const VALID_ROLES = new Set(['mother', 'father', 'guardian', 'self', 'parent']);
const VALID_ACTION_STATUSES = new Set(['pending', 'done', 'trying', 'blocked']);
const VALID_NOTE_TAGS = new Set(['win', 'friction', 'conversation', 'reminder']);

function getStudioPasscode(): string {
  return process.env.BOOK_STUDIO_PASSCODE?.trim() || 'darkpore-author';
}

function generateFamilyAccessCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `SON-${suffix}`;
}

function normalizePhoneDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export interface PublicBookStats {
  reservedCopies: number;
  paidCopies: number;
  totalCommittedCopies: number;
  goalCopies: number;
  rsvpCount: number;
  questionCount: number;
  auditsCompletedCount: number;
  callRequestsCount: number;
}

export async function getPublicBookStats(): Promise<PublicBookStats> {
  try {
    const [preorders, rsvpCount, questionCount, auditsCompletedCount, callRequestsCount] =
      await Promise.all([
        prisma.bookPreorder.findMany({
          where: {
            bookSlug: BOOK_LAUNCH_CONFIG.slug,
            status: { in: ['reserved', 'paid'] },
          },
          select: { quantity: true, status: true },
        }),
        prisma.bookSessionRsvp.count({
          where: { bookSlug: BOOK_LAUNCH_CONFIG.slug },
        }),
        prisma.bookSessionRsvp.count({
          where: {
            bookSlug: BOOK_LAUNCH_CONFIG.slug,
            anonymousQuestion: { not: null },
          },
        }),
        prisma.sonProfile.count({
          where: { bookSlug: BOOK_LAUNCH_CONFIG.slug },
        }),
        prisma.bookCallBooking.count({
          where: {
            bookSlug: BOOK_LAUNCH_CONFIG.slug,
            status: { not: 'cancelled' },
          },
        }),
      ]);

    let reservedCopies = 0;
    let paidCopies = 0;
    for (const p of preorders) {
      if (p.status === 'paid') paidCopies += p.quantity;
      else reservedCopies += p.quantity;
    }

    return {
      reservedCopies,
      paidCopies,
      totalCommittedCopies: reservedCopies + paidCopies,
      goalCopies: BOOK_LAUNCH_CONFIG.preorderGoalCopies,
      rsvpCount,
      questionCount,
      auditsCompletedCount,
      callRequestsCount,
    };
  } catch (error) {
    console.error('Error loading public book stats:', error);
    return {
      reservedCopies: 0,
      paidCopies: 0,
      totalCommittedCopies: 0,
      goalCopies: BOOK_LAUNCH_CONFIG.preorderGoalCopies,
      rsvpCount: 0,
      questionCount: 0,
      auditsCompletedCount: 0,
      callRequestsCount: 0,
    };
  }
}

// ════════════════════════════════════════════════════════
// 1. PRE-ORDER RESERVATIONS
// ════════════════════════════════════════════════════════

export interface PreorderInput {
  fullName: string;
  email: string;
  whatsapp: string;
  city?: string;
  tier: string;
  quantity: number;
  referralSource?: string;
  note?: string;
}

export async function submitBookPreorder(input: PreorderInput) {
  try {
    const fullName = (input.fullName || '').trim();
    const email = (input.email || '').trim().toLowerCase();
    const whatsapp = (input.whatsapp || '').trim();
    const city = (input.city || '').trim().slice(0, 120) || null;
    const note = (input.note || '').trim().slice(0, 400) || null;
    const referralSource = (input.referralSource || 'direct').trim().slice(0, 60);

    if (fullName.length < 2 || fullName.length > 120) {
      return { success: false, error: 'Please enter your full name.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }
    if (normalizePhoneDigits(whatsapp).length < 8) {
      return { success: false, error: 'Please enter a valid WhatsApp phone number.' };
    }
    if (!VALID_TIERS.has(input.tier)) {
      return { success: false, error: 'Invalid pre-order tier selected.' };
    }

    const tierConfig = BOOK_LAUNCH_CONFIG.preorderTiers.find((t) => t.id === input.tier);
    if (!tierConfig) {
      return { success: false, error: 'Selected tier could not be found.' };
    }

    const quantity = Math.floor(Number(input.quantity));
    if (
      !Number.isFinite(quantity) ||
      quantity < tierConfig.minQuantity ||
      quantity > tierConfig.maxQuantity
    ) {
      return {
        success: false,
        error: `Quantity for ${tierConfig.name} must be between ${tierConfig.minQuantity} and ${tierConfig.maxQuantity}.`,
      };
    }

    const unitPriceNgn = tierConfig.unitPriceNgn;
    const totalAmountNgn = unitPriceNgn * quantity;

    const record = await prisma.bookPreorder.create({
      data: {
        bookSlug: BOOK_LAUNCH_CONFIG.slug,
        fullName,
        email,
        whatsapp,
        city,
        tier: tierConfig.id,
        quantity,
        unitPriceNgn,
        totalAmountNgn,
        status: 'reserved',
        referralSource,
        note,
      },
      select: {
        id: true,
        quantity: true,
        totalAmountNgn: true,
        tier: true,
        status: true,
      },
    });

    revalidatePath('/books');
    revalidatePath('/books/studio');

    return {
      success: true,
      reservation: record,
      paystackLive: BOOK_LAUNCH_CONFIG.paystackPreorderLive,
    };
  } catch (error) {
    console.error('Error creating book preorder:', error);
    return { success: false, error: 'Could not save your reservation. Please try again.' };
  }
}

// ════════════════════════════════════════════════════════
// 2. WEEKEND LIVE PARENT ADVISORY RSVP
// ════════════════════════════════════════════════════════

export interface SessionRsvpInput {
  parentName: string;
  whatsapp: string;
  email?: string;
  sonAgeGroup: string;
  joinChannel: string;
  anonymousQuestion?: string;
}

export async function submitWeekendSessionRsvp(input: SessionRsvpInput) {
  try {
    const parentName = (input.parentName || '').trim();
    const whatsapp = (input.whatsapp || '').trim();
    const emailRaw = (input.email || '').trim().toLowerCase();
    const email = emailRaw ? emailRaw : null;
    const rawQuestion = (input.anonymousQuestion || '').trim();
    const anonymousQuestion = rawQuestion ? rawQuestion.slice(0, 600) : null;

    if (parentName.length < 2 || parentName.length > 120) {
      return { success: false, error: 'Please enter your name.' };
    }
    if (normalizePhoneDigits(whatsapp).length < 8) {
      return { success: false, error: 'Please enter a valid WhatsApp number so we can send the link.' };
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { success: false, error: 'Please enter a valid email address (or leave it blank).' };
    }
    if (!VALID_AGES.has(input.sonAgeGroup)) {
      return { success: false, error: 'Please pick your son’s age range.' };
    }
    if (!VALID_CHANNELS.has(input.joinChannel)) {
      return { success: false, error: 'Please pick how you prefer to join.' };
    }

    const rsvp = await prisma.bookSessionRsvp.create({
      data: {
        bookSlug: BOOK_LAUNCH_CONFIG.slug,
        sessionLabel: BOOK_LAUNCH_CONFIG.nextWeekendSession.label,
        parentName,
        whatsapp,
        email,
        sonAgeGroup: input.sonAgeGroup,
        joinChannel: input.joinChannel,
        anonymousQuestion,
      },
      select: {
        id: true,
        sessionLabel: true,
        joinChannel: true,
      },
    });

    revalidatePath('/books');
    revalidatePath('/books/studio');

    return { success: true, rsvp };
  } catch (error) {
    console.error('Error saving weekend session RSVP:', error);
    return { success: false, error: 'Could not save your RSVP. Please try again.' };
  }
}

// ════════════════════════════════════════════════════════
// 3. 1-ON-1 PARENT CLARITY CALL BOOKING
// ════════════════════════════════════════════════════════

export interface CallBookingInput {
  parentName: string;
  email: string;
  whatsapp: string;
  timezone: string;
  period: string;
  slotIso: string;
  slotLabel: string;
  sonAgeGroup: string;
  auditCode?: string;
  auditSummary?: string;
  primaryConcern?: string;
}

export async function submitBookCallBooking(input: CallBookingInput) {
  try {
    const parentName = (input.parentName || '').trim();
    const email = (input.email || '').trim().toLowerCase();
    const whatsapp = (input.whatsapp || '').trim();
    const timezone = (input.timezone || 'Africa/Lagos').trim().slice(0, 64);
    const period = VALID_PERIODS.has(input.period) ? input.period : 'evening';
    const slotIso = (input.slotIso || '').trim();
    const slotLabel = (input.slotLabel || '').trim().slice(0, 120);
    const sonAgeGroup = VALID_AGES.has(input.sonAgeGroup) ? input.sonAgeGroup : '14_17';
    const auditCode = (input.auditCode || '').trim().toUpperCase().slice(0, 16) || null;
    const auditSummary = (input.auditSummary || '').trim().slice(0, 1200) || null;
    const primaryConcern = (input.primaryConcern || '').trim().slice(0, 600) || null;

    if (parentName.length < 2 || parentName.length > 120) {
      return { success: false, error: 'Please enter your full name.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }
    if (normalizePhoneDigits(whatsapp).length < 8) {
      return { success: false, error: 'Please enter a valid WhatsApp number.' };
    }
    if (!slotIso || !slotLabel) {
      return { success: false, error: 'Please select a preferred call time slot.' };
    }

    const booking = await prisma.bookCallBooking.create({
      data: {
        bookSlug: BOOK_LAUNCH_CONFIG.slug,
        parentName,
        email,
        whatsapp,
        timezone,
        period,
        slotIso,
        slotLabel,
        sonAgeGroup,
        auditCode,
        auditSummary,
        primaryConcern,
        status: 'requested',
      },
      select: {
        id: true,
        slotIso: true,
        slotLabel: true,
        period: true,
        status: true,
      },
    });

    revalidatePath('/books');
    revalidatePath('/books/studio');
    revalidatePath('/books/my-son');

    return { success: true, booking };
  } catch (error) {
    console.error('Error saving 1-on-1 call booking:', error);
    return { success: false, error: 'Could not confirm your call slot. Please try again.' };
  }
}

// ════════════════════════════════════════════════════════
// 4. PARENT-SON 5-STAGE CONVERSATIONAL AUDIT
// ════════════════════════════════════════════════════════

export async function getAuditReflection(params: {
  stage: number;
  sonNickname: string;
  sonAgeGroup: string;
  parentAnswer: string;
}) {
  const reflection = await generateAuditStageReflection(params);
  return { reflection };
}

export async function completeParentSonAudit(
  input: AuditContextInput
): Promise<{ success: true; result: AuditSynthesisResult } | { success: false; error: string }> {
  try {
    if (!input.dailyHabitsAnswer?.trim() || !input.correctionAnswer?.trim()) {
      return {
        success: false,
        error: 'Please share a bit about his daily habits and how correction goes before scoring.',
      };
    }

    const result = await synthesizeParentSonAudit({
      parentRole: VALID_ROLES.has(input.parentRole) ? input.parentRole : 'parent',
      sonNickname: (input.sonNickname || 'My Son').trim().slice(0, 60),
      sonAgeGroup: VALID_AGES.has(input.sonAgeGroup) ? input.sonAgeGroup : '14_17',
      location: input.location === 'diaspora' ? 'diaspora' : 'nigeria',
      initialFocus: input.initialFocus,
      dailyHabitsAnswer: input.dailyHabitsAnswer.trim().slice(0, 1200),
      correctionAnswer: input.correctionAnswer.trim().slice(0, 1200),
      peerAndDriveAnswer: (input.peerAndDriveAnswer || '').trim().slice(0, 1200),
      biggestWishAnswer: (input.biggestWishAnswer || '').trim().slice(0, 1200),
    });

    return { success: true, result };
  } catch (error) {
    console.error('Error completing parent-son audit:', error);
    return { success: false, error: 'Could not score the audit right now. Please try again.' };
  }
}

// ════════════════════════════════════════════════════════
// 5. SINGLE "MY SON" MANAGEMENT PAGE ACTIONS
// ════════════════════════════════════════════════════════

export interface HydratedSonProfile {
  id: string;
  accessCode: string;
  parentName: string;
  parentRole: string;
  whatsapp: string;
  email: string | null;
  location: string;
  sonNickname: string;
  sonAgeGroup: string;
  sonStrengths: string | null;
  coreChallenge: string | null;
  outcomePath: string;
  mirrorSummary: string | null;
  scores: AuditScores | null;
  prescribedChapters: PrescribedChapter[];
  actionPlan: SonActionItem[];
  notes: SonObservationNote[];
  lastAuditedAt: string | null;
  createdAt: string;
  updatedAt: string;
  linkedBookings: Array<{
    id: string;
    slotLabel: string;
    slotIso: string;
    status: string;
    period: string;
  }>;
  linkedPreorders: Array<{
    id: string;
    tier: string;
    quantity: number;
    totalAmountNgn: number;
    status: string;
  }>;
}

function hydrateSonProfile(
  record: {
    id: string;
    accessCode: string;
    parentName: string;
    parentRole: string;
    whatsapp: string;
    email: string | null;
    location: string;
    sonNickname: string;
    sonAgeGroup: string;
    sonStrengths: string | null;
    coreChallenge: string | null;
    outcomePath: string;
    mirrorSummary: string | null;
    scoresJson: string | null;
    prescribedChaptersJson: string | null;
    actionPlanJson: string | null;
    notesJson: string | null;
    lastAuditedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  },
  linkedBookings: HydratedSonProfile['linkedBookings'] = [],
  linkedPreorders: HydratedSonProfile['linkedPreorders'] = []
): HydratedSonProfile {
  return {
    id: record.id,
    accessCode: record.accessCode,
    parentName: record.parentName,
    parentRole: record.parentRole,
    whatsapp: record.whatsapp,
    email: record.email,
    location: record.location,
    sonNickname: record.sonNickname,
    sonAgeGroup: record.sonAgeGroup,
    sonStrengths: record.sonStrengths,
    coreChallenge: record.coreChallenge,
    outcomePath: record.outcomePath,
    mirrorSummary: record.mirrorSummary,
    scores: safeJsonParse<AuditScores | null>(record.scoresJson, null),
    prescribedChapters: safeJsonParse<PrescribedChapter[]>(record.prescribedChaptersJson, []),
    actionPlan: safeJsonParse<SonActionItem[]>(record.actionPlanJson, []),
    notes: safeJsonParse<SonObservationNote[]>(record.notesJson, []),
    lastAuditedAt: record.lastAuditedAt ? record.lastAuditedAt.toISOString() : null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    linkedBookings,
    linkedPreorders,
  };
}

export async function saveSonProfileFromAudit(input: {
  existingAccessCode?: string;
  parentName: string;
  parentRole: string;
  whatsapp: string;
  email?: string;
  location: string;
  sonNickname: string;
  sonAgeGroup: string;
  sonStrengths?: string;
  coreChallenge?: string;
  synthesis: AuditSynthesisResult;
  transcript?: AuditTurn[];
}) {
  try {
    const parentName = (input.parentName || '').trim();
    const whatsapp = (input.whatsapp || '').trim();
    const sonNickname = (input.sonNickname || '').trim();
    const emailRaw = (input.email || '').trim().toLowerCase();
    const email = emailRaw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : null;

    if (parentName.length < 2) {
      return { success: false as const, error: 'Please enter your name.' };
    }
    if (normalizePhoneDigits(whatsapp).length < 8) {
      return { success: false as const, error: 'Please enter a valid WhatsApp number so you can reopen his page anytime.' };
    }
    if (sonNickname.length < 1) {
      return { success: false as const, error: 'Please enter your son’s first name or nickname.' };
    }

    const existingCode = (input.existingAccessCode || '').trim().toUpperCase();
    if (existingCode) {
      const existing = await prisma.sonProfile.findUnique({ where: { accessCode: existingCode } });
      if (existing) {
        const updated = await prisma.sonProfile.update({
          where: { id: existing.id },
          data: {
            parentName,
            parentRole: VALID_ROLES.has(input.parentRole) ? input.parentRole : existing.parentRole,
            whatsapp,
            email: email ?? existing.email,
            location: input.location === 'diaspora' ? 'diaspora' : 'nigeria',
            sonNickname: sonNickname.slice(0, 60),
            sonAgeGroup: VALID_AGES.has(input.sonAgeGroup) ? input.sonAgeGroup : existing.sonAgeGroup,
            sonStrengths: (input.sonStrengths || '').trim().slice(0, 300) || existing.sonStrengths,
            coreChallenge: (input.coreChallenge || '').trim().slice(0, 300) || existing.coreChallenge,
            outcomePath: input.synthesis.outcomePath,
            mirrorSummary: input.synthesis.mirrorSummary,
            scoresJson: JSON.stringify(input.synthesis.scores),
            prescribedChaptersJson: JSON.stringify(input.synthesis.prescribedChapters),
            actionPlanJson: JSON.stringify(input.synthesis.actionPlan),
            auditTranscriptJson: input.transcript ? JSON.stringify(input.transcript) : existing.auditTranscriptJson,
            lastAuditedAt: new Date(),
          },
        });
        revalidatePath('/books/my-son');
        revalidatePath('/books/studio');
        return { success: true as const, accessCode: updated.accessCode, profile: hydrateSonProfile(updated) };
      }
    }

    let accessCode = generateFamilyAccessCode();
    for (let attempt = 0; attempt < 4; attempt++) {
      const clash = await prisma.sonProfile.findUnique({ where: { accessCode } });
      if (!clash) break;
      accessCode = generateFamilyAccessCode();
    }

    const created = await prisma.sonProfile.create({
      data: {
        accessCode,
        bookSlug: BOOK_LAUNCH_CONFIG.slug,
        parentName: parentName.slice(0, 120),
        parentRole: VALID_ROLES.has(input.parentRole) ? input.parentRole : 'parent',
        whatsapp: whatsapp.slice(0, 32),
        email,
        location: input.location === 'diaspora' ? 'diaspora' : 'nigeria',
        sonNickname: sonNickname.slice(0, 60),
        sonAgeGroup: VALID_AGES.has(input.sonAgeGroup) ? input.sonAgeGroup : '14_17',
        sonStrengths: (input.sonStrengths || '').trim().slice(0, 300) || null,
        coreChallenge: (input.coreChallenge || '').trim().slice(0, 300) || null,
        outcomePath: input.synthesis.outcomePath,
        mirrorSummary: input.synthesis.mirrorSummary,
        scoresJson: JSON.stringify(input.synthesis.scores),
        prescribedChaptersJson: JSON.stringify(input.synthesis.prescribedChapters),
        actionPlanJson: JSON.stringify(input.synthesis.actionPlan),
        notesJson: JSON.stringify([]),
        auditTranscriptJson: input.transcript ? JSON.stringify(input.transcript) : null,
        lastAuditedAt: new Date(),
      },
    });

    revalidatePath('/books');
    revalidatePath('/books/my-son');
    revalidatePath('/books/studio');

    return { success: true as const, accessCode: created.accessCode, profile: hydrateSonProfile(created) };
  } catch (error) {
    console.error('Error saving son profile:', error);
    return { success: false as const, error: 'Could not save your son’s page right now. Please try again.' };
  }
}

export async function createManualSonProfile(input: {
  parentName: string;
  parentRole: string;
  whatsapp: string;
  email?: string;
  location: string;
  sonNickname: string;
  sonAgeGroup: string;
  sonStrengths?: string;
  coreChallenge?: string;
}) {
  const defaultActions: SonActionItem[] = [
    {
      id: 'act-1',
      dayLabel: 'Day 1',
      title: '15-minute phone-free connection (zero lectures)',
      detail: 'Spend 15 relaxed minutes with your son without mentioning chores, grades, or mistakes.',
      status: 'pending',
    },
    {
      id: 'act-2',
      dayLabel: 'Day 3',
      title: 'Agree on one evening routine rule together',
      detail: 'Set one clear standard in two calm sentences and let him propose how to keep it.',
      status: 'pending',
    },
    {
      id: 'act-3',
      dayLabel: 'Day 7',
      title: 'Sunday 2-question check-in',
      detail: 'Ask: "What went well this week?" and "Where did you feel stuck?" Log it below.',
      status: 'pending',
    },
  ];

  const parentName = (input.parentName || '').trim();
  const whatsapp = (input.whatsapp || '').trim();
  const sonNickname = (input.sonNickname || '').trim();
  const emailRaw = (input.email || '').trim().toLowerCase();
  const email = emailRaw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : null;

  if (parentName.length < 2) return { success: false as const, error: 'Please enter your name.' };
  if (normalizePhoneDigits(whatsapp).length < 8) {
    return { success: false as const, error: 'Please enter a valid WhatsApp number.' };
  }
  if (sonNickname.length < 1) {
    return { success: false as const, error: 'Please enter your son’s first name or nickname.' };
  }

  let accessCode = generateFamilyAccessCode();
  for (let attempt = 0; attempt < 4; attempt++) {
    const clash = await prisma.sonProfile.findUnique({ where: { accessCode } });
    if (!clash) break;
    accessCode = generateFamilyAccessCode();
  }

  try {
    const created = await prisma.sonProfile.create({
      data: {
        accessCode,
        bookSlug: BOOK_LAUNCH_CONFIG.slug,
        parentName: parentName.slice(0, 120),
        parentRole: VALID_ROLES.has(input.parentRole) ? input.parentRole : 'parent',
        whatsapp: whatsapp.slice(0, 32),
        email,
        location: input.location === 'diaspora' ? 'diaspora' : 'nigeria',
        sonNickname: sonNickname.slice(0, 60),
        sonAgeGroup: VALID_AGES.has(input.sonAgeGroup) ? input.sonAgeGroup : '14_17',
        sonStrengths: (input.sonStrengths || '').trim().slice(0, 300) || null,
        coreChallenge: (input.coreChallenge || '').trim().slice(0, 300) || null,
        outcomePath: 'habit_reset',
        actionPlanJson: JSON.stringify(defaultActions),
        notesJson: JSON.stringify([]),
      },
    });

    revalidatePath('/books/my-son');
    return { success: true as const, accessCode: created.accessCode, profile: hydrateSonProfile(created) };
  } catch (error) {
    console.error('Error creating manual son profile:', error);
    return { success: false as const, error: 'Could not create profile. Please try again.' };
  }
}

export async function lookupSonProfile(query: string): Promise<{
  found: boolean;
  profile?: HydratedSonProfile;
  error?: string;
}> {
  const cleaned = (query || '').trim();
  if (!cleaned) return { found: false, error: 'Enter your Family Access Code (e.g. SON-4829) or WhatsApp number.' };

  try {
    const upper = cleaned.toUpperCase();
    let record = await prisma.sonProfile.findUnique({
      where: { accessCode: upper },
    });

    if (!record) {
      const digits = normalizePhoneDigits(cleaned);
      if (digits.length >= 7) {
        const tail = digits.slice(-9);
        const candidates = await prisma.sonProfile.findMany({
          where: { bookSlug: BOOK_LAUNCH_CONFIG.slug },
          orderBy: { updatedAt: 'desc' },
          take: 100,
        });
        record =
          candidates.find((c) => normalizePhoneDigits(c.whatsapp).endsWith(tail)) || null;
      }
    }

    if (!record) {
      return { found: false, error: 'No Son Profile matched that code or WhatsApp number yet.' };
    }

    const phoneTail = normalizePhoneDigits(record.whatsapp).slice(-9);
    const [bookings, preorders] = await Promise.all([
      prisma.bookCallBooking.findMany({
        where: {
          bookSlug: BOOK_LAUNCH_CONFIG.slug,
          OR: [
            { auditCode: record.accessCode },
            ...(record.email ? [{ email: record.email }] : []),
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.bookPreorder.findMany({
        where: {
          bookSlug: BOOK_LAUNCH_CONFIG.slug,
          ...(record.email ? { email: record.email } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    const filteredPreorders = record.email
      ? preorders
      : preorders.filter((p) => phoneTail && normalizePhoneDigits(p.whatsapp).endsWith(phoneTail));

    return {
      found: true,
      profile: hydrateSonProfile(
        record,
        bookings.map((b) => ({
          id: b.id,
          slotLabel: b.slotLabel,
          slotIso: b.slotIso,
          status: b.status,
          period: b.period,
        })),
        filteredPreorders.map((p) => ({
          id: p.id,
          tier: p.tier,
          quantity: p.quantity,
          totalAmountNgn: p.totalAmountNgn,
          status: p.status,
        }))
      ),
    };
  } catch (error) {
    console.error('Error looking up son profile:', error);
    return { found: false, error: 'Could not look up that profile right now.' };
  }
}

export async function updateSonBasicInfo(input: {
  accessCode: string;
  sonNickname: string;
  sonAgeGroup: string;
  sonStrengths?: string;
  coreChallenge?: string;
  parentName?: string;
}) {
  try {
    const code = (input.accessCode || '').trim().toUpperCase();
    const existing = await prisma.sonProfile.findUnique({ where: { accessCode: code } });
    if (!existing) return { success: false as const, error: 'Profile not found.' };

    const updated = await prisma.sonProfile.update({
      where: { id: existing.id },
      data: {
        sonNickname: (input.sonNickname || existing.sonNickname).trim().slice(0, 60),
        sonAgeGroup: VALID_AGES.has(input.sonAgeGroup) ? input.sonAgeGroup : existing.sonAgeGroup,
        sonStrengths: (input.sonStrengths ?? '').trim().slice(0, 300) || null,
        coreChallenge: (input.coreChallenge ?? '').trim().slice(0, 300) || null,
        parentName: input.parentName?.trim()
          ? input.parentName.trim().slice(0, 120)
          : existing.parentName,
      },
    });
    revalidatePath('/books/my-son');
    return { success: true as const, profile: hydrateSonProfile(updated) };
  } catch (error) {
    console.error('Error updating son basic info:', error);
    return { success: false as const, error: 'Could not update details.' };
  }
}

export async function updateSonActionStatus(input: {
  accessCode: string;
  actionId: string;
  status: 'pending' | 'done' | 'trying' | 'blocked';
}) {
  if (!VALID_ACTION_STATUSES.has(input.status)) {
    return { success: false as const, error: 'Invalid status.' };
  }
  try {
    const code = (input.accessCode || '').trim().toUpperCase();
    const existing = await prisma.sonProfile.findUnique({ where: { accessCode: code } });
    if (!existing) return { success: false as const, error: 'Profile not found.' };

    const actions = safeJsonParse<SonActionItem[]>(existing.actionPlanJson, []);
    const nextActions = actions.map((item) =>
      item.id === input.actionId
        ? { ...item, status: input.status, updatedAt: new Date().toISOString() }
        : item
    );

    await prisma.sonProfile.update({
      where: { id: existing.id },
      data: { actionPlanJson: JSON.stringify(nextActions) },
    });

    revalidatePath('/books/my-son');
    return { success: true as const, actionPlan: nextActions };
  } catch (error) {
    console.error('Error updating son action:', error);
    return { success: false as const, error: 'Could not update habit check-in.' };
  }
}

export async function addSonObservationNote(input: {
  accessCode: string;
  text: string;
  tag: 'win' | 'friction' | 'conversation' | 'reminder';
}) {
  const text = (input.text || '').trim().slice(0, 500);
  if (text.length < 3) return { success: false as const, error: 'Please write a short observation note.' };
  const tag = VALID_NOTE_TAGS.has(input.tag) ? input.tag : 'conversation';

  try {
    const code = (input.accessCode || '').trim().toUpperCase();
    const existing = await prisma.sonProfile.findUnique({ where: { accessCode: code } });
    if (!existing) return { success: false as const, error: 'Profile not found.' };

    const notes = safeJsonParse<SonObservationNote[]>(existing.notesJson, []);
    const nextNote: SonObservationNote = {
      id: `note-${Date.now().toString(36)}`,
      text,
      tag,
      createdAt: new Date().toISOString(),
    };
    const nextNotes = [nextNote, ...notes].slice(0, 50);

    await prisma.sonProfile.update({
      where: { id: existing.id },
      data: { notesJson: JSON.stringify(nextNotes) },
    });

    revalidatePath('/books/my-son');
    return { success: true as const, notes: nextNotes };
  } catch (error) {
    console.error('Error adding observation note:', error);
    return { success: false as const, error: 'Could not save observation note.' };
  }
}

export async function deleteSonObservationNote(input: { accessCode: string; noteId: string }) {
  try {
    const code = (input.accessCode || '').trim().toUpperCase();
    const existing = await prisma.sonProfile.findUnique({ where: { accessCode: code } });
    if (!existing) return { success: false as const, error: 'Profile not found.' };

    const notes = safeJsonParse<SonObservationNote[]>(existing.notesJson, []);
    const nextNotes = notes.filter((n) => n.id !== input.noteId);

    await prisma.sonProfile.update({
      where: { id: existing.id },
      data: { notesJson: JSON.stringify(nextNotes) },
    });

    revalidatePath('/books/my-son');
    return { success: true as const, notes: nextNotes };
  } catch (error) {
    console.error('Error deleting observation note:', error);
    return { success: false as const, error: 'Could not remove note.' };
  }
}

// ════════════════════════════════════════════════════════
// 6. AUTHOR LAUNCH STUDIO DATA & MANAGEMENT
// ════════════════════════════════════════════════════════

export async function getAuthorStudioData(passcode: string) {
  if ((passcode || '').trim() !== getStudioPasscode()) {
    return { authorized: false as const, error: 'Invalid author studio passcode.' };
  }

  const [preorders, rsvps, callBookings, sonProfiles] = await Promise.all([
    prisma.bookPreorder.findMany({
      where: { bookSlug: BOOK_LAUNCH_CONFIG.slug },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.bookSessionRsvp.findMany({
      where: { bookSlug: BOOK_LAUNCH_CONFIG.slug },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.bookCallBooking.findMany({
      where: { bookSlug: BOOK_LAUNCH_CONFIG.slug },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.sonProfile.findMany({
      where: { bookSlug: BOOK_LAUNCH_CONFIG.slug },
      orderBy: { updatedAt: 'desc' },
    }),
  ]);

  let totalCopies = 0;
  let totalPipelineNgn = 0;
  let paidNgn = 0;
  for (const p of preorders) {
    if (p.status !== 'cancelled') {
      totalCopies += p.quantity;
      totalPipelineNgn += p.totalAmountNgn;
      if (p.status === 'paid') paidNgn += p.totalAmountNgn;
    }
  }

  const channelCounts: Record<string, number> = {
    online_meeting: 0,
    youtube_live: 0,
    instagram_live: 0,
    tiktok_live: 0,
  };
  const ageCounts: Record<string, number> = {
    under_10: 0,
    '10_13': 0,
    '14_17': 0,
    '18_24': 0,
    self: 0,
  };

  for (const r of rsvps) {
    if (r.joinChannel in channelCounts) channelCounts[r.joinChannel] += 1;
    if (r.sonAgeGroup in ageCounts) ageCounts[r.sonAgeGroup] += 1;
  }

  // Aggregate anonymized Parent-Son Audit intelligence
  const pillarTotals = {
    coachability: 0,
    discipline: 0,
    drive: 0,
    emotionalControl: 0,
    mentorship: 0,
    overall: 0,
  };
  const outcomeCounts: Record<string, number> = {
    strong_foundation: 0,
    habit_reset: 0,
    deep_dive: 0,
    guided_intervention: 0,
  };
  let scoredAudits = 0;
  for (const sp of sonProfiles) {
    if (sp.outcomePath in outcomeCounts) outcomeCounts[sp.outcomePath] += 1;
    const s = safeJsonParse<AuditScores | null>(sp.scoresJson, null);
    if (s) {
      scoredAudits += 1;
      pillarTotals.coachability += s.coachability;
      pillarTotals.discipline += s.discipline;
      pillarTotals.drive += s.drive;
      pillarTotals.emotionalControl += s.emotionalControl;
      pillarTotals.mentorship += s.mentorship;
      pillarTotals.overall += s.overall;
    }
  }

  const pillarAverages =
    scoredAudits > 0
      ? {
          coachability: Math.round(pillarTotals.coachability / scoredAudits),
          discipline: Math.round(pillarTotals.discipline / scoredAudits),
          drive: Math.round(pillarTotals.drive / scoredAudits),
          emotionalControl: Math.round(pillarTotals.emotionalControl / scoredAudits),
          mentorship: Math.round(pillarTotals.mentorship / scoredAudits),
          overall: Math.round(pillarTotals.overall / scoredAudits),
        }
      : null;

  return {
    authorized: true as const,
    summary: {
      totalCopies,
      goalCopies: BOOK_LAUNCH_CONFIG.preorderGoalCopies,
      totalPipelineNgn,
      paidNgn,
      preorderCount: preorders.length,
      rsvpCount: rsvps.length,
      questionCount: rsvps.filter((r) => Boolean(r.anonymousQuestion)).length,
      callBookingCount: callBookings.length,
      sonProfileCount: sonProfiles.length,
      scoredAuditCount: scoredAudits,
      channelCounts,
      ageCounts,
      outcomeCounts,
      pillarAverages,
    },
    preorders: preorders.map((p) => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
    })),
    rsvps: rsvps.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
    callBookings: callBookings.map((b) => ({
      ...b,
      createdAt: b.createdAt.toISOString(),
    })),
    anonymizedAudits: sonProfiles.map((sp) => ({
      id: sp.id,
      accessCode: sp.accessCode,
      sonAgeGroup: sp.sonAgeGroup,
      location: sp.location,
      outcomePath: sp.outcomePath,
      scores: safeJsonParse<AuditScores | null>(sp.scoresJson, null),
      coreChallenge: sp.coreChallenge,
      mirrorSummary: sp.mirrorSummary,
      updatedAt: sp.updatedAt.toISOString(),
    })),
  };
}

export async function toggleQuestionAnswered(
  rsvpId: string,
  isAnswered: boolean,
  passcode: string
) {
  if ((passcode || '').trim() !== getStudioPasscode()) {
    return { success: false, error: 'Unauthorized.' };
  }
  try {
    await prisma.bookSessionRsvp.update({
      where: { id: rsvpId },
      data: { isAnswered: Boolean(isAnswered) },
    });
    revalidatePath('/books/studio');
    return { success: true };
  } catch (error) {
    console.error('Error toggling question status:', error);
    return { success: false, error: 'Could not update question.' };
  }
}

export async function updateCallBookingStatus(
  bookingId: string,
  status: 'requested' | 'confirmed' | 'completed' | 'cancelled',
  passcode: string
) {
  if ((passcode || '').trim() !== getStudioPasscode()) {
    return { success: false, error: 'Unauthorized.' };
  }
  const allowed = new Set(['requested', 'confirmed', 'completed', 'cancelled']);
  if (!allowed.has(status)) return { success: false, error: 'Invalid status.' };

  try {
    await prisma.bookCallBooking.update({
      where: { id: bookingId },
      data: { status },
    });
    revalidatePath('/books/studio');
    return { success: true };
  } catch (error) {
    console.error('Error updating call booking status:', error);
    return { success: false, error: 'Could not update booking status.' };
  }
}
