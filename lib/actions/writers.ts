'use server';

import crypto from 'crypto';
import { revalidatePath } from 'next/cache';
import { Resend } from 'resend';
import { prisma } from '@/lib/db/client';
import WriterReferralEmail from '@/emails/WriterReferralEmail';
import type {
  ContributorOnboardingStatus,
  ContributorOnboardingSummary,
  ContributorPayoutMode,
  ContributorWorkMode,
} from '@/lib/contributors/contributorConstants';
import {
  buildCompletedMeetingInviteCopy,
  buildCompletedTodayCorrectionEmail,
  buildIncompleteTodayCorrectionEmail,
  buildOfficeHourEmail,
  buildProspectApplyInviteEmail,
  buildProspectOptOutUrl,
  buildStageEmailContent,
  buildWriterOptOutUrl,
  classifyDraftDropOff,
  computeExactAgeFromDob,
  DEFAULT_MEETING_ISO,
  getCurrentCheckInSession,
  getNextOfficeHourSession,
  isLagosOgunUniversity,
  matchesOfficeHourFilter,
  OFFICE_HOUR_MEET_LINK,
  renderMeetingInviteHtml,
  renderRejectionEmailHtml,
  WRITER_MAX_AGE,
  WRITER_MIN_AGE,
  WRITER_WITHDRAW_REASON_OPTIONS,
  type DraftDropOffStage,
  type OfficeHourFilterOptions,
  type OfficeHourGenderFilter,
} from '@/lib/writers/draftStages';

export type WriterRoleTrack = 'student_writer' | 'staff_writer';

export type WriterPlannedDuration =
  | '1_week'
  | '2_weeks'
  | '3_weeks'
  | '4_weeks'
  | '4_plus_weeks';

export type WriterApplicationStatus =
  | 'draft'
  | 'new'
  | 'reviewing'
  | 'shortlisted'
  | 'joined_call'
  | 'invited'
  | 'on_site'
  | 'retained'
  | 'rejected'
  | 'withdrawn'
  | 'archived';

export type WriterProspectStatus =
  | 'pending'
  | 'invited'
  | 'applied'
  | 'archived'
  | 'opted_out';

export interface WriterProspectDetails {
  cgpa: string;
  ageOrDob: string;
  academicLevel: string;
  fieldOfStudy: string;
  collaboration: string;
  availableStart: string;
  researchExperience: string;
  dataAnalysis: string;
  skillsOrTools: string;
  writingPrompt: string;
  writingSample: string;
  videoUrl: string;
  proofUrl: string;
  portfolioUrl: string;
  heardFrom: string;
  referralsText: string;
  allResponses: Array<{ label: string; value: string }>;
}

export interface WriterProspectRecord {
  id: string;
  sourceCsv: string;
  fullName: string;
  email: string;
  whatsappPhone: string;
  gender: string;
  roleOrTrack: string;
  universityOrCity: string;
  relocateReady: string;
  flatmateReady: string;
  computerReady: string;
  submittedCsvAt: string;
  status: WriterProspectStatus;
  inviteSentAt: string | null;
  inviteCount: number;
  waSentAt: string | null;
  linkedApplicationId: string | null;
  linkedAppState: 'none' | 'draft' | 'completed';
  linkedAppStatus: WriterApplicationStatus | null;
  linkedAppStageLabel: string | null;
  linkedAppUpdatedAt: string | null;
  emailOptOutAt: string | null;
  notes: string | null;
  details: WriterProspectDetails | null;
  createdAt: string;
  updatedAt: string;
}

export interface WriterProspectStats {
  total: number;
  pending: number;
  invited: number;
  applied: number;
  startedDraft: number;
  completedApp: number;
  archived: number;
  optedOut: number;
  waSent: number;
  bySourceCsv: Record<string, number>;
}

export interface WriterCallAttendanceRecord {
  id: string;
  sessionKey: string;
  sessionLabel: string;
  fullName: string;
  email: string;
  whatsappPhone: string;
  note: string | null;
  linkedApplicationId: string | null;
  linkedProspectId: string | null;
  checkedInAt: string;
  pipelineStage: 'completed' | 'draft' | 'past_lead' | 'guest';
  pipelineLabel: string;
}

export type UnifiedNextCallScope =
  | 'completed_uninvited'
  | 'filtered_incomplete'
  | 'both';

export interface UnifiedNextCallEmailOptions {
  scope: UnifiedNextCallScope;
  meetingLink?: string;
  meetingTime?: string;
  targetIso?: string;
  genderFilter?: OfficeHourGenderFilter;
  lagosOgunOnly?: boolean;
  adults18to30Only?: boolean;
  hideWaSent?: boolean;
  uninvitedCompletedOnly?: boolean;
  skipAiFlagged?: boolean;
  applicationIds?: string[];
}

export interface WriterReferralInput {
  friendName: string;
  friendWhatsapp?: string;
  friendEmail?: string;
  inviteStatus?: string;
}

export interface WriterConfirmedPerks {
  weeklyPayFriday: boolean;
  onsiteIkoroduWeekendsFree: boolean;
  sharedFlatSolarStarlink: boolean;
  selfCateredKitchen: boolean;
  bookSprintToRetainedAndAmbassador: boolean;
}

export interface SubmitWriterApplicationInput {
  applicationId?: string;
  draftToken?: string;
  roleTrack: WriterRoleTrack;
  fullName: string;
  email: string;
  whatsappPhone: string;
  dateOfBirth: string;
  gender: string;
  university: string;
  academicLevel: string;
  fieldOfStudy: string;
  lastCgpa?: string;
  interestedAmbassador: boolean;
  collaborationScore: number;
  hasLaptop: boolean;
  writingExperience?: string;
  availableStartDate: string;
  plannedDuration: WriterPlannedDuration;
  flatmateOk: boolean;
  personalAntiAiText: string;
  personalAntiAiPasted: boolean;
  boyStoryText: string;
  boyStoryPasted: boolean;
  aiFounderSearchText: string;
  videoMethod: 'r2_upload' | 'google_drive' | 'external_link';
  videoUrl: string;
  schoolAgeProofUrl: string;
  confirmedPerks: WriterConfirmedPerks;
  referrals?: WriterReferralInput[];
}

export interface SaveWriterDraftInput {
  applicationId?: string;
  draftToken?: string;
  currentPage?: number;
  roleTrack?: WriterRoleTrack | '';
  fullName?: string;
  email?: string;
  whatsappPhone?: string;
  dateOfBirth?: string;
  gender?: string;
  university?: string;
  academicLevel?: string;
  fieldOfStudy?: string;
  lastCgpa?: string;
  interestedAmbassador?: boolean;
  collaborationScore?: number | null;
  hasLaptop?: boolean | null;
  writingExperience?: string;
  availableStartDate?: string;
  plannedDuration?: WriterPlannedDuration | '';
  flatmateOk?: boolean | null;
  personalAntiAiText?: string;
  personalAntiAiPasted?: boolean;
  boyStoryText?: string;
  boyStoryPasted?: boolean;
  aiFounderSearchText?: string;
  videoMethod?: 'r2_upload' | 'google_drive' | 'external_link' | '';
  videoUrl?: string;
  schoolAgeProofUrl?: string;
  confirmedPerks?: WriterConfirmedPerks;
}

export interface WriterDraftData {
  roleTrack: WriterRoleTrack | '';
  fullName: string;
  email: string;
  whatsappPhone: string;
  dateOfBirth: string;
  gender: string;
  university: string;
  academicLevel: string;
  fieldOfStudy: string;
  lastCgpa: string;
  interestedAmbassador: boolean;
  collaborationScore: number | null;
  hasLaptop: boolean | null;
  writingExperience: string;
  availableStartDate: string;
  plannedDuration: WriterPlannedDuration | '';
  flatmateOk: boolean | null;
  personalAntiAiText: string;
  personalAntiAiPasted: boolean;
  boyStoryText: string;
  boyStoryPasted: boolean;
  aiFounderSearchText: string;
  videoMethod: 'r2_upload' | 'google_drive' | 'external_link' | '';
  videoUrl: string;
  schoolAgeProofUrl: string;
  confirmedPerks: WriterConfirmedPerks;
  currentPage: number;
  updatedAt: string;
}

export interface WriterReferralRecord {
  id: string;
  applicationId: string | null;
  referrerName: string;
  referrerEmail: string | null;
  friendName: string;
  friendWhatsapp: string | null;
  friendEmail: string | null;
  inviteStatus: string;
  emailSentAt: string | null;
  createdAt: string;
}

export interface WriterApplicationRecord {
  id: string;
  roleTrack: WriterRoleTrack | '';
  fullName: string;
  email: string;
  whatsappPhone: string;
  dateOfBirth: string;
  gender: string;
  university: string;
  academicLevel: string;
  fieldOfStudy: string;
  lastCgpa: string | null;
  interestedAmbassador: boolean;
  collaborationScore: number | null;
  hasLaptop: boolean | null;
  writingExperience: string;
  availableStartDate: string;
  plannedDuration: WriterPlannedDuration | '';
  flatmateOk: boolean | null;
  personalAntiAiText: string;
  personalAntiAiPasted: boolean;
  boyStoryText: string;
  boyStoryPasted: boolean;
  aiFounderSearchText: string;
  videoMethod: 'r2_upload' | 'google_drive' | 'external_link' | '';
  videoUrl: string;
  schoolAgeProofUrl: string;
  confirmedPerks: WriterConfirmedPerks;
  status: WriterApplicationStatus;
  isCompleted: boolean;
  submittedAt: string | null;
  currentPage: number;
  reminderSentAt: string | null;
  reminderCount: number;
  meetingInviteSentAt: string | null;
  waOfficeHourSentAt: string | null;
  waOfficeHourSession: string | null;
  emailOptOutAt: string | null;
  withdrawReason: string | null;
  futureBatchOk: boolean | null;
  archivedAt: string | null;
  archiveReason: string | null;
  resumeUrl: string | null;
  rating: number | null;
  internalNotes: string | null;
  referrals: WriterReferralRecord[];
  contributorOnboarding: ContributorOnboardingSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface WriterAdminStats {
  total: number;
  completedCount: number;
  incompleteCount: number;
  incompleteWithEmailCount: number;
  withdrawnCount: number;
  archivedCount: number;
  joinedCallCount: number;
  futureBatchCount: number;
  shortlisted: number;
  invitedOrOnSite: number;
  studentCount: number;
  staffCount: number;
  ambassadorCount: number;
  referralEmailsSent: number;
  byUniversity: Record<string, number>;
}

const VALID_ROLE_TRACKS = new Set<WriterRoleTrack>([
  'student_writer',
  'staff_writer',
]);

const VALID_PLANNED_DURATIONS = new Set<WriterPlannedDuration>([
  '1_week',
  '2_weeks',
  '3_weeks',
  '4_weeks',
  '4_plus_weeks',
]);

const VALID_VIDEO_METHODS = new Set<
  'r2_upload' | 'google_drive' | 'external_link'
>([
  'r2_upload',
  'google_drive',
  'external_link',
]);

const VALID_STATUSES = new Set<WriterApplicationStatus>([
  'draft',
  'new',
  'reviewing',
  'shortlisted',
  'joined_call',
  'invited',
  'on_site',
  'retained',
  'rejected',
  'withdrawn',
  'archived',
]);

const VALID_PROSPECT_STATUSES = new Set<WriterProspectStatus>([
  'pending',
  'invited',
  'applied',
  'archived',
  'opted_out',
]);

const VALID_USER_WITHDRAW_REASONS = new Set<string>(
  WRITER_WITHDRAW_REASON_OPTIONS.map((opt) => opt.code)
);

const DEFAULT_PERKS: WriterConfirmedPerks = {
  weeklyPayFriday: false,
  onsiteIkoroduWeekendsFree: false,
  sharedFlatSolarStarlink: false,
  selfCateredKitchen: false,
  bookSprintToRetainedAndAmbassador: false,
};

function getWritersAdminPasscode(): string {
  return (
    process.env.WRITERS_ADMIN_PASSCODE?.trim() ||
    process.env.BOOK_STUDIO_PASSCODE?.trim() ||
    'darkpore-author'
  );
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function safeParsePerks(raw: string | null | undefined): WriterConfirmedPerks {
  if (!raw) return { ...DEFAULT_PERKS };
  try {
    const parsed = JSON.parse(raw) as Partial<WriterConfirmedPerks>;
    return {
      weeklyPayFriday: Boolean(parsed.weeklyPayFriday),
      onsiteIkoroduWeekendsFree: Boolean(parsed.onsiteIkoroduWeekendsFree),
      sharedFlatSolarStarlink: Boolean(parsed.sharedFlatSolarStarlink),
      selfCateredKitchen: Boolean(parsed.selfCateredKitchen),
      bookSprintToRetainedAndAmbassador: Boolean(
        parsed.bookSprintToRetainedAndAmbassador
      ),
    };
  } catch {
    return { ...DEFAULT_PERKS };
  }
}

function serializeReferral(row: {
  id: string;
  applicationId: string | null;
  referrerName: string;
  referrerEmail: string | null;
  friendName: string;
  friendWhatsapp: string | null;
  friendEmail: string | null;
  inviteStatus: string;
  emailSentAt: Date | null;
  createdAt: Date;
}): WriterReferralRecord {
  return {
    id: row.id,
    applicationId: row.applicationId,
    referrerName: row.referrerName,
    referrerEmail: row.referrerEmail,
    friendName: row.friendName,
    friendWhatsapp: row.friendWhatsapp,
    friendEmail: row.friendEmail,
    inviteStatus: row.inviteStatus,
    emailSentAt: row.emailSentAt ? row.emailSentAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export interface WritersLiveStatus {
  totalCount: number;
  shortlistedCount: number;
  lastSubmittedAt: string | null;
  lastReviewerName: string | null;
  lastReviewedAt: string | null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) return `234${digits.slice(1)}`;
  if (digits.length === 10 && /^[789]/.test(digits)) return `234${digits}`;
  return digits;
}

function normalizePhoneForMatch(phone?: string | null): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('234') && digits.length >= 13) return digits.slice(0, 13);
  if (digits.startsWith('0') && digits.length === 11) return `234${digits.slice(1)}`;
  if (digits.length === 10 && /^[789]/.test(digits)) return `234${digits}`;
  return digits.length >= 10 ? digits : '';
}

function formatReviewerLabel(raw: string | null | undefined): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9 .'-]/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 32);
  if (!cleaned || cleaned.toLowerCase() === 'raphael') return 'Mr Ifiok';
  if (cleaned.toLowerCase() === 'adefolami') return 'Dr Adefolami';
  return cleaned;
}

export async function getWritersLiveStatus(): Promise<WritersLiveStatus> {
  try {
    const [totalCount, shortlistedCount, latest, reviewActivity] = await Promise.all([
      prisma.writerApplication.count({
        where: { isCompleted: true },
      }),
      prisma.writerApplication.count({
        where: {
          isCompleted: true,
          status: { in: ['shortlisted', 'invited', 'on_site', 'retained'] },
        },
      }),
      prisma.writerApplication.findFirst({
        where: { isCompleted: true },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      }),
      prisma.writerReviewActivity.findUnique({
        where: { id: 'latest' },
        select: { reviewerFirstName: true, viewedAt: true },
      }),
    ]);
    return {
      totalCount,
      shortlistedCount,
      lastSubmittedAt: latest?.createdAt ? latest.createdAt.toISOString() : null,
      lastReviewerName: reviewActivity?.reviewerFirstName
        ? formatReviewerLabel(reviewActivity.reviewerFirstName)
        : null,
      lastReviewedAt: reviewActivity?.viewedAt ? reviewActivity.viewedAt.toISOString() : null,
    };
  } catch {
    return {
      totalCount: 0,
      shortlistedCount: 0,
      lastSubmittedAt: null,
      lastReviewerName: null,
      lastReviewedAt: null,
    };
  }
}

function buildDraftPayload(input: SaveWriterDraftInput) {
  const roleTrack =
    input.roleTrack && VALID_ROLE_TRACKS.has(input.roleTrack as WriterRoleTrack)
      ? input.roleTrack
      : '';
  const fullName = (input.fullName || '').trim();
  const email = (input.email || '').trim().toLowerCase();
  const whatsappPhone = (input.whatsappPhone || '').trim();
  const dateOfBirth = (input.dateOfBirth || '').trim();
  const gender = (input.gender || '').trim();
  const university = (input.university || '').trim();
  const academicLevel = (input.academicLevel || '').trim();
  const fieldOfStudy = (input.fieldOfStudy || '').trim();
  const lastCgpa = (input.lastCgpa || '').trim() || null;
  const writingExperience = (input.writingExperience || '').trim();
  const availableStartDate = (input.availableStartDate || '').trim();
  const plannedDuration =
    input.plannedDuration &&
    VALID_PLANNED_DURATIONS.has(input.plannedDuration as WriterPlannedDuration)
      ? input.plannedDuration
      : '';
  const personalAntiAiText = (input.personalAntiAiText || '').trim();
  const boyStoryText = (input.boyStoryText || '').trim();
  const aiFounderSearchText = (input.aiFounderSearchText || '').trim();
  const videoMethod =
    input.videoMethod &&
    VALID_VIDEO_METHODS.has(
      input.videoMethod as 'r2_upload' | 'google_drive' | 'external_link'
    )
      ? input.videoMethod
      : '';
  const videoUrl = (input.videoUrl || '').trim();
  const schoolAgeProofUrl = (input.schoolAgeProofUrl || '').trim();

  let collaborationScore: number | null = null;
  if (
    input.collaborationScore !== null &&
    input.collaborationScore !== undefined
  ) {
    const rounded = Math.round(Number(input.collaborationScore));
    if (Number.isFinite(rounded) && rounded >= 1 && rounded <= 10) {
      collaborationScore = rounded;
    }
  }

  const hasLaptop =
    typeof input.hasLaptop === 'boolean' ? input.hasLaptop : null;
  const flatmateOk =
    typeof input.flatmateOk === 'boolean' ? input.flatmateOk : null;

  const rawPage = Number(input.currentPage);
  const currentPage = Number.isFinite(rawPage)
    ? Math.min(4, Math.max(1, Math.round(rawPage)))
    : 1;

  const perks: WriterConfirmedPerks = {
    weeklyPayFriday: Boolean(input.confirmedPerks?.weeklyPayFriday),
    onsiteIkoroduWeekendsFree: Boolean(
      input.confirmedPerks?.onsiteIkoroduWeekendsFree
    ),
    sharedFlatSolarStarlink: Boolean(
      input.confirmedPerks?.sharedFlatSolarStarlink
    ),
    selfCateredKitchen: Boolean(input.confirmedPerks?.selfCateredKitchen),
    bookSprintToRetainedAndAmbassador: Boolean(
      input.confirmedPerks?.bookSprintToRetainedAndAmbassador
    ),
  };

  return {
    roleTrack,
    fullName,
    email,
    whatsappPhone,
    dateOfBirth,
    gender,
    university,
    academicLevel,
    fieldOfStudy,
    lastCgpa,
    interestedAmbassador: Boolean(input.interestedAmbassador),
    collaborationScore,
    hasLaptop,
    writingExperience,
    availableStartDate,
    plannedDuration,
    flatmateOk,
    personalAntiAiText,
    personalAntiAiPasted: Boolean(input.personalAntiAiPasted),
    boyStoryText,
    boyStoryPasted: Boolean(input.boyStoryPasted),
    aiFounderSearchText,
    videoMethod,
    videoUrl,
    schoolAgeProofUrl,
    confirmedPerksJson: JSON.stringify(perks),
    currentPage,
    perks,
  };
}

export async function saveWriterApplicationDraft(
  input: SaveWriterDraftInput
): Promise<{
  success: boolean;
  applicationId?: string;
  draftToken?: string;
  savedAt?: string;
  alreadyCompleted?: boolean;
  alreadyWithdrawn?: boolean;
  error?: string;
}> {
  try {
    const payload = buildDraftPayload(input);
    const { perks, ...dbData } = payload;

    const cleanId = (input.applicationId || '').trim();
    const cleanToken = (input.draftToken || '').trim();

    if (cleanId && cleanToken) {
      const existing = await prisma.writerApplication.findUnique({
        where: { id: cleanId },
        select: {
          id: true,
          draftToken: true,
          isCompleted: true,
          status: true,
          emailOptOutAt: true,
        },
      });

      if (existing && existing.draftToken === cleanToken) {
        if (existing.isCompleted) {
          return {
            success: false,
            alreadyCompleted: true,
            applicationId: existing.id,
          };
        }
        if (existing.status === 'withdrawn' || existing.emailOptOutAt !== null) {
          return {
            success: false,
            alreadyWithdrawn: true,
            applicationId: existing.id,
          };
        }

        const updated = await prisma.writerApplication.update({
          where: { id: existing.id },
          data: {
            ...dbData,
            status: 'draft',
            isCompleted: false,
          },
          select: { id: true, draftToken: true, updatedAt: true },
        });

        return {
          success: true,
          applicationId: updated.id,
          draftToken: updated.draftToken || cleanToken,
          savedAt: updated.updatedAt.toISOString(),
        };
      }
    }

    const hasAnyContent =
      Boolean(dbData.roleTrack) ||
      Boolean(dbData.fullName) ||
      Boolean(dbData.email) ||
      Boolean(dbData.whatsappPhone) ||
      Boolean(dbData.dateOfBirth) ||
      Boolean(dbData.gender) ||
      Boolean(dbData.university) ||
      Boolean(dbData.academicLevel) ||
      Boolean(dbData.fieldOfStudy) ||
      Boolean(dbData.lastCgpa) ||
      dbData.interestedAmbassador ||
      dbData.collaborationScore !== null ||
      dbData.hasLaptop !== null ||
      Boolean(dbData.writingExperience) ||
      Boolean(dbData.availableStartDate) ||
      Boolean(dbData.plannedDuration) ||
      dbData.flatmateOk !== null ||
      Boolean(dbData.personalAntiAiText) ||
      Boolean(dbData.boyStoryText) ||
      Boolean(dbData.aiFounderSearchText) ||
      Boolean(dbData.videoUrl) ||
      Boolean(dbData.schoolAgeProofUrl) ||
      Object.values(perks).some(Boolean);

    if (!hasAnyContent) {
      return { success: false, error: 'Nothing to save yet.' };
    }

    const generatedToken = crypto.randomBytes(16).toString('hex');
    const created = await prisma.writerApplication.create({
      data: {
        ...dbData,
        status: 'draft',
        isCompleted: false,
        draftToken: generatedToken,
      },
      select: { id: true, draftToken: true, updatedAt: true },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      applicationId: created.id,
      draftToken: created.draftToken || generatedToken,
      savedAt: created.updatedAt.toISOString(),
    };
  } catch (error) {
    console.error('Error saving writer application draft:', error);
    return {
      success: false,
      error: 'Unable to save draft progress right now.',
    };
  }
}

export async function getWriterApplicationDraft(
  applicationId: string,
  draftToken: string
): Promise<
  | { found: false }
  | {
      found: true;
      isCompleted: true;
      applicationId: string;
      fullName: string;
      whatsappPhone: string;
    }
  | {
      found: true;
      isCompleted: false;
      isWithdrawn: boolean;
      withdrawReason: string | null;
      futureBatchOk: boolean | null;
      applicationId: string;
      draft: WriterDraftData;
    }
> {
  try {
    const cleanId = (applicationId || '').trim();
    const cleanToken = (draftToken || '').trim();
    if (!cleanId || !cleanToken) return { found: false };

    const row = await prisma.writerApplication.findUnique({
      where: { id: cleanId },
    });

    if (!row || !row.draftToken || row.draftToken !== cleanToken) {
      return { found: false };
    }

    if (row.isCompleted) {
      return {
        found: true,
        isCompleted: true,
        applicationId: row.id,
        fullName: row.fullName,
        whatsappPhone: row.whatsappPhone,
      };
    }

    return {
      found: true,
      isCompleted: false,
      isWithdrawn: row.status === 'withdrawn' || row.emailOptOutAt !== null,
      withdrawReason: row.withdrawReason ?? null,
      futureBatchOk: row.futureBatchOk ?? null,
      applicationId: row.id,
      draft: {
        roleTrack: (VALID_ROLE_TRACKS.has(row.roleTrack as WriterRoleTrack)
          ? row.roleTrack
          : '') as WriterRoleTrack | '',
        fullName: row.fullName,
        email: row.email,
        whatsappPhone: row.whatsappPhone,
        dateOfBirth: row.dateOfBirth,
        gender: row.gender,
        university: row.university,
        academicLevel: row.academicLevel,
        fieldOfStudy: row.fieldOfStudy,
        lastCgpa: row.lastCgpa || '',
        interestedAmbassador: row.interestedAmbassador,
        collaborationScore: row.collaborationScore,
        hasLaptop: row.hasLaptop,
        writingExperience: row.writingExperience,
        availableStartDate: row.availableStartDate,
        plannedDuration: (VALID_PLANNED_DURATIONS.has(
          row.plannedDuration as WriterPlannedDuration
        )
          ? row.plannedDuration
          : '') as WriterPlannedDuration | '',
        flatmateOk: row.flatmateOk,
        personalAntiAiText: row.personalAntiAiText,
        personalAntiAiPasted: row.personalAntiAiPasted,
        boyStoryText: row.boyStoryText,
        boyStoryPasted: row.boyStoryPasted,
        aiFounderSearchText: row.aiFounderSearchText,
        videoMethod: (VALID_VIDEO_METHODS.has(
          row.videoMethod as 'r2_upload' | 'google_drive' | 'external_link'
        )
          ? row.videoMethod
          : '') as 'r2_upload' | 'google_drive' | 'external_link' | '',
        videoUrl: row.videoUrl,
        schoolAgeProofUrl: row.schoolAgeProofUrl,
        confirmedPerks: safeParsePerks(row.confirmedPerksJson),
        currentPage: Math.min(4, Math.max(1, row.currentPage || 1)),
        updatedAt: row.updatedAt.toISOString(),
      },
    };
  } catch (error) {
    console.error('Error loading writer application draft:', error);
    return { found: false };
  }
}

export async function submitWriterApplication(
  input: SubmitWriterApplicationInput
): Promise<{ success: boolean; applicationId?: string; draftToken?: string; error?: string }> {
  try {
    const roleTrack = input.roleTrack;
    if (!VALID_ROLE_TRACKS.has(roleTrack)) {
      return { success: false, error: 'Please select a valid role track.' };
    }

    const fullName = (input.fullName || '').trim();
    const email = (input.email || '').trim().toLowerCase();
    const whatsappPhone = (input.whatsappPhone || '').trim();
    const dateOfBirth = (input.dateOfBirth || '').trim();
    const gender = (input.gender || '').trim();
    const university = (input.university || '').trim();
    const academicLevel = (input.academicLevel || '').trim();
    const fieldOfStudy = (input.fieldOfStudy || '').trim();
    const lastCgpa = (input.lastCgpa || '').trim() || null;
    const writingExperience = (input.writingExperience || '').trim();
    const availableStartDate = (input.availableStartDate || '').trim();
    const plannedDuration = input.plannedDuration;
    const personalAntiAiText = (input.personalAntiAiText || '').trim();
    const boyStoryText = (input.boyStoryText || '').trim();
    const aiFounderSearchText = (input.aiFounderSearchText || '').trim();
    const videoMethod = input.videoMethod;
    const videoUrl = (input.videoUrl || '').trim();
    const schoolAgeProofUrl = (input.schoolAgeProofUrl || '').trim();

    if (
      !fullName ||
      !email ||
      !whatsappPhone ||
      !dateOfBirth ||
      !gender ||
      !university ||
      !academicLevel ||
      !fieldOfStudy ||
      !availableStartDate
    ) {
      return {
        success: false,
        error: 'Please complete all required profile and schedule fields.',
      };
    }

    if (!lastCgpa) {
      return {
        success: false,
        error: 'Please enter your last GPA or CGPA (e.g. 4.15 / 5.0).',
      };
    }

    if (!isValidEmail(email)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }

    const applicantAge = computeExactAgeFromDob(dateOfBirth);
    if (applicantAge === null) {
      return { success: false, error: 'Please enter a valid date of birth.' };
    }
    if (applicantAge < WRITER_MIN_AGE || applicantAge > WRITER_MAX_AGE) {
      return {
        success: false,
        error: `Your date of birth shows age ${applicantAge}. This cohort only accepts writers aged ${WRITER_MIN_AGE} to ${WRITER_MAX_AGE}.`,
      };
    }

    if (!VALID_PLANNED_DURATIONS.has(plannedDuration)) {
      return {
        success: false,
        error: 'Please select a valid planned residency duration.',
      };
    }

    if (typeof input.hasLaptop !== 'boolean' || typeof input.flatmateOk !== 'boolean') {
      return {
        success: false,
        error: 'Please answer all required yes/no readiness questions.',
      };
    }

    const collaborationScore = Math.round(Number(input.collaborationScore));
    if (
      !Number.isFinite(collaborationScore) ||
      collaborationScore < 1 ||
      collaborationScore > 10
    ) {
      return {
        success: false,
        error: 'Collaboration score must be between 1 and 10.',
      };
    }

    const antiAiWordCount = countWords(personalAntiAiText);
    if (antiAiWordCount < 50) {
      return {
        success: false,
        error:
          antiAiWordCount === 0
            ? 'Please answer the personal life prompt (minimum 50 words).'
            : `Your personal life prompt is ${antiAiWordCount} words. Please write at least 50 words.`,
      };
    }

    if (!boyStoryText) {
      return {
        success: false,
        error: 'Please complete the lived story prompt.',
      };
    }

    if (!aiFounderSearchText) {
      return {
        success: false,
        error: 'Please paste your brief AI check summary of who founded the company.',
      };
    }

    if (!VALID_VIDEO_METHODS.has(videoMethod) || !videoUrl) {
      return {
        success: false,
        error: 'Please record, upload, or provide a link to your 60-second contrarian video.',
      };
    }

    if (!schoolAgeProofUrl) {
      return {
        success: false,
        error: 'Please upload your Proof of School & Age document.',
      };
    }

    const perks = input.confirmedPerks;
    if (
      !perks ||
      !perks.weeklyPayFriday ||
      !perks.onsiteIkoroduWeekendsFree ||
      !perks.sharedFlatSolarStarlink ||
      !perks.selfCateredKitchen ||
      !perks.bookSprintToRetainedAndAmbassador
    ) {
      return {
        success: false,
        error: 'Please confirm all 5 residency terms before submitting.',
      };
    }

    const cleanDraftId = (input.applicationId || '').trim();
    const cleanDraftToken = (input.draftToken || '').trim();

    // Duplicate email 24h guard only across completed applications
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentDuplicate = await prisma.writerApplication.findFirst({
      where: {
        email,
        isCompleted: true,
        createdAt: { gte: twentyFourHoursAgo },
        ...(cleanDraftId ? { id: { not: cleanDraftId } } : {}),
      },
      select: { id: true },
    });

    if (recentDuplicate) {
      return {
        success: false,
        error:
          'An application with this email was already submitted in the last 24 hours. Please reach out on WhatsApp if you need to update it.',
      };
    }

    const confirmedPayload = {
      roleTrack,
      fullName,
      email,
      whatsappPhone,
      dateOfBirth,
      gender,
      university,
      academicLevel,
      fieldOfStudy,
      lastCgpa,
      interestedAmbassador: Boolean(input.interestedAmbassador),
      collaborationScore,
      hasLaptop: Boolean(input.hasLaptop),
      writingExperience,
      availableStartDate,
      plannedDuration,
      flatmateOk: Boolean(input.flatmateOk),
      personalAntiAiText,
      personalAntiAiPasted: Boolean(input.personalAntiAiPasted),
      boyStoryText,
      boyStoryPasted: Boolean(input.boyStoryPasted),
      aiFounderSearchText,
      videoMethod,
      videoUrl,
      schoolAgeProofUrl,
      confirmedPerksJson: JSON.stringify({
        weeklyPayFriday: true,
        onsiteIkoroduWeekendsFree: true,
        sharedFlatSolarStarlink: true,
        selfCateredKitchen: true,
        bookSprintToRetainedAndAmbassador: true,
      }),
      status: 'new',
      isCompleted: true,
      submittedAt: new Date(),
      currentPage: 4,
      archivedAt: null,
      archiveReason: null,
    };

    let createdId: string | null = null;
    let createdToken: string | undefined;
    if (cleanDraftId && cleanDraftToken) {
      const existingDraft = await prisma.writerApplication.findUnique({
        where: { id: cleanDraftId },
        select: { id: true, draftToken: true, isCompleted: true },
      });

      if (
        existingDraft &&
        !existingDraft.isCompleted &&
        existingDraft.draftToken === cleanDraftToken
      ) {
        const updated = await prisma.writerApplication.update({
          where: { id: existingDraft.id },
          data: {
            ...confirmedPayload,
            emailOptOutAt: null,
            withdrawReason: null,
            futureBatchOk: null,
          },
          select: { id: true, draftToken: true },
        });
        createdId = updated.id;
        createdToken = updated.draftToken || cleanDraftToken;
      }
    }

    if (!createdId) {
      const generatedToken = crypto.randomBytes(16).toString('hex');
      const created = await prisma.writerApplication.create({
        data: {
          ...confirmedPayload,
          draftToken: generatedToken,
        },
        select: { id: true, draftToken: true },
      });
      createdId = created.id;
      createdToken = created.draftToken || generatedToken;
    }

    const created = { id: createdId };

    // Link any pre-existing unlinked referrals sent by this applicant's email
    await prisma.writerReferral.updateMany({
      where: {
        applicationId: null,
        referrerEmail: email,
      },
      data: {
        applicationId: created.id,
      },
    });

    // Reconcile any matching past CSV prospect row immediately
    try {
      await prisma.writerProspect.updateMany({
        where: {
          email,
          status: { not: 'opted_out' },
        },
        data: {
          status: 'applied',
          linkedApplicationId: created.id,
        },
      });
    } catch {
      // Non-blocking reconciliation (getWriterProspectsAdmin also reconciles live)
    }

    // Persist any optional referrals included in the submission that aren't already linked
    if (Array.isArray(input.referrals) && input.referrals.length > 0) {
      const existingForApp = await prisma.writerReferral.findMany({
        where: { applicationId: created.id },
        select: { friendEmail: true, friendName: true },
      });
      const existingEmails = new Set(
        existingForApp
          .map((r) => r.friendEmail?.trim().toLowerCase())
          .filter(Boolean) as string[]
      );

      for (const ref of input.referrals.slice(0, 3)) {
        const friendName = (ref.friendName || '').trim();
        const friendEmail = (ref.friendEmail || '').trim().toLowerCase() || null;
        const friendWhatsapp = (ref.friendWhatsapp || '').trim() || null;

        if (!friendName) continue;
        if (friendEmail && existingEmails.has(friendEmail)) continue;

        await prisma.writerReferral.create({
          data: {
            applicationId: created.id,
            referrerName: fullName,
            referrerEmail: email,
            friendName,
            friendWhatsapp,
            friendEmail,
            inviteStatus: (ref.inviteStatus || '').trim() || 'recorded',
          },
        });

        if (friendEmail) existingEmails.add(friendEmail);
      }
    }

    revalidatePath('/innovations/writers');
    revalidatePath('/innovations/writers/review');

    // Non-blocking Resend notifications: Admin instant alert + Applicant confirmation receipt
    if (!process.env.RESEND_API_KEY) {
      console.error('RESEND_API_KEY is not configured; skipping writer completion notification emails.');
    } else {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const fromEmail =
          process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>';
        const envRecipients = (process.env.WRITERS_NOTIFY_EMAIL || '')
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        const adminRecipients = Array.from(
          new Set(['inyangraphael@gmail.com', ...envRecipients])
        );

        const waDigits = toWaNumber(whatsappPhone);
        const waHref = waDigits
          ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
              `Hi ${fullName.split(' ')[0]}, we received your FoodNerve Batch 3 Writers application!`
            )}`
          : 'https://wa.me/2349050737183';
        const trackLabel =
          roleTrack === 'student_writer' ? 'Student Writer' : 'Staff Writer';

        const adminPromise = resend.emails.send({
          from: fromEmail,
          to: adminRecipients,
          subject: `New Batch 3 Writer Application: ${fullName} (${trackLabel} · ${university})`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111827; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #E5E7EB; border-radius: 14px;">
              <h2 style="margin: 0 0 8px; color: #1B5E20;">New Batch 3 Writer Application</h2>
              <p style="margin: 0 0 16px; color: #4B5563; font-size: 14px;">
                <strong>${escapeHtml(fullName)}</strong> · ${escapeHtml(trackLabel)} · ${escapeHtml(university)} (${escapeHtml(academicLevel)})
              </p>
              <div style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 10px; padding: 14px; font-size: 14px; line-height: 1.6; margin-bottom: 16px;">
                <div><strong>WhatsApp:</strong> ${escapeHtml(whatsappPhone)}</div>
                <div><strong>Email:</strong> ${escapeHtml(email)}</div>
                <div><strong>Start Date:</strong> ${escapeHtml(availableStartDate)} (${escapeHtml(plannedDuration)})</div>
                <div><strong>Course:</strong> ${escapeHtml(fieldOfStudy)}${lastCgpa ? ` · CGPA: ${escapeHtml(lastCgpa)}` : ''}</div>
              </div>
              <p style="margin: 0 0 6px; font-size: 13px; font-weight: 700; color: #374151;">Personal prompt (50+ words):</p>
              <p style="margin: 0 0 14px; font-size: 14px; color: #111827; background: #FAFBFA; padding: 10px 12px; border-radius: 8px; border: 1px solid #E5E7EB;">${escapeHtml(personalAntiAiText)}</p>
              ${writingExperience ? `
              <p style="margin: 0 0 6px; font-size: 13px; font-weight: 700; color: #374151;">Writing / Research Experience:</p>
              <p style="margin: 0 0 14px; font-size: 14px; color: #111827; background: #FAFBFA; padding: 10px 12px; border-radius: 8px; border: 1px solid #E5E7EB;">${escapeHtml(writingExperience)}</p>
              ` : ''}
              ${aiFounderSearchText ? `
              <p style="margin: 0 0 6px; font-size: 13px; font-weight: 700; color: #374151;">AI Founder check:</p>
              <p style="margin: 0 0 18px; font-size: 14px; color: #111827; background: #FAFBFA; padding: 10px 12px; border-radius: 8px; border: 1px solid #E5E7EB;">${escapeHtml(aiFounderSearchText)}</p>
              ` : ''}
              <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <a href="https://foodnerve.com/writers/review" style="background: #1B5E20; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; font-size: 14px;">Open Review Dashboard</a>
                <a href="${waHref}" style="background: #F3F4F6; color: #111827; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; font-size: 14px; border: 1px solid #D1D5DB;">Chat on WhatsApp</a>
                <a href="${escapeHtml(videoUrl)}" style="color: #1B5E20; padding: 10px 8px; font-weight: 600; font-size: 14px;">Watch 60s Video</a>
                ${schoolAgeProofUrl ? `<a href="${escapeHtml(schoolAgeProofUrl)}" style="color: #1B5E20; padding: 10px 8px; font-weight: 600; font-size: 14px;">View Proof Doc</a>` : ''}
              </div>
            </div>
          `,
        });

        const applicantPromise = resend.emails.send({
          from: fromEmail,
          to: email,
          subject: 'We received your FoodNerve Writers application (Batch 3)',
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111827; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #E5E7EB; border-radius: 14px;">
              <h2 style="margin: 0 0 10px; color: #1B5E20;">Application Received</h2>
              <p style="font-size: 15px; line-height: 1.6; color: #374151;">
                Hi ${escapeHtml(fullName.split(' ')[0])},
              </p>
              <p style="font-size: 15px; line-height: 1.6; color: #374151;">
                Your Batch 3 application to join the FoodNerve Writers team has reached our editorial leads (Reference: <strong>${escapeHtml(created.id)}</strong>).
              </p>
              <p style="font-size: 15px; line-height: 1.6; color: #374151;">
                We review submissions daily and message shortlisted candidates directly on WhatsApp (<strong>${escapeHtml(whatsappPhone)}</strong>).
              </p>
              <p style="font-size: 14px; line-height: 1.6; color: #6B7280; margin-top: 18px;">
                Questions in the meantime? Message us on WhatsApp at <a href="https://wa.me/2349050737183" style="color: #1B5E20;">+234 905 073 7183</a>.
              </p>
            </div>
          `,
        });

        const [adminOutcome, applicantOutcome] = await Promise.allSettled([
          adminPromise,
          applicantPromise,
        ]);

        if (adminOutcome.status === 'rejected') {
          console.error('Admin notification email promise rejected:', adminOutcome.reason);
        } else if (adminOutcome.value?.error) {
          console.error('Resend rejected admin notification email:', adminOutcome.value.error);
        }

        if (applicantOutcome.status === 'rejected') {
          console.error('Applicant receipt email promise rejected:', applicantOutcome.reason);
        } else if (applicantOutcome.value?.error) {
          console.error('Resend rejected applicant receipt email:', applicantOutcome.value.error);
        }
      } catch (notifyErr) {
        console.error('Non-blocking notification email error:', notifyErr);
      }
    }

    return { success: true, applicationId: created.id, draftToken: createdToken };
  } catch (error) {
    console.error('Error submitting writer application:', error);
    return {
      success: false,
      error: 'Unable to submit your application right now. Please try again.',
    };
  }
}

export async function sendWriterReferralInvite(input: {
  referrerName: string;
  referrerEmail?: string;
  friendName: string;
  friendEmail: string;
  friendWhatsapp?: string;
  applicationId?: string;
}): Promise<{
  success: boolean;
  referralId?: string;
  alreadySent?: boolean;
  error?: string;
}> {
  try {
    const referrerName = (input.referrerName || '').trim() || 'A fellow writer';
    const referrerEmail = (input.referrerEmail || '').trim().toLowerCase() || null;
    const friendName = (input.friendName || '').trim();
    const friendEmail = (input.friendEmail || '').trim().toLowerCase();
    const friendWhatsapp = (input.friendWhatsapp || '').trim() || null;
    const applicationId = (input.applicationId || '').trim() || null;

    if (!friendName) {
      return { success: false, error: "Please enter your friend's name." };
    }

    if (!friendEmail || !isValidEmail(friendEmail)) {
      return {
        success: false,
        error: "Please enter a valid email address for your friend.",
      };
    }

    if (referrerEmail && referrerEmail === friendEmail) {
      return {
        success: false,
        error: 'You cannot send a referral invite to your own email address.',
      };
    }

    // 7-day dedupe by friendEmail
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const existingRecent = await prisma.writerReferral.findFirst({
      where: {
        friendEmail,
        emailSentAt: { gte: sevenDaysAgo },
      },
      select: { id: true, applicationId: true },
    });

    if (existingRecent) {
      if (applicationId && !existingRecent.applicationId) {
        await prisma.writerReferral.update({
          where: { id: existingRecent.id },
          data: { applicationId },
        });
      }
      return {
        success: true,
        referralId: existingRecent.id,
        alreadySent: true,
      };
    }

    // Cap max 5 invites per referrerEmail
    if (referrerEmail) {
      const sentCount = await prisma.writerReferral.count({
        where: {
          referrerEmail,
          inviteStatus: 'email_sent',
        },
      });
      if (sentCount >= 5) {
        return {
          success: false,
          error: 'You have reached the maximum of 5 referral email invites.',
        };
      }
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        error: 'Email delivery is not configured yet. Please share via WhatsApp instead.',
      };
    }

    const resend = new Resend(apiKey);
    const fromEmail =
      process.env.RESEND_FROM_EMAIL || 'FoodNerve <onboarding@resend.dev>';

    const emailResult = await resend.emails.send({
      from: fromEmail,
      to: friendEmail,
      subject: `${referrerName} invited you: Get Paid ₦25,000/week to Write (FoodNerve × Darkpore)`,
      react: WriterReferralEmail({ friendName, referrerName }),
    });

    if (emailResult.error) {
      console.error('Resend error sending writer referral:', emailResult.error);
      return {
        success: false,
        error:
          emailResult.error.message ||
          'Could not send the invite email. You can still ping them on WhatsApp.',
      };
    }

    const created = await prisma.writerReferral.create({
      data: {
        applicationId,
        referrerName,
        referrerEmail,
        friendName,
        friendWhatsapp,
        friendEmail,
        inviteStatus: 'email_sent',
        emailSentAt: new Date(),
      },
      select: { id: true },
    });

    revalidatePath('/darkpore/writers');

    return {
      success: true,
      referralId: created.id,
      alreadySent: false,
    };
  } catch (error) {
    console.error('Error sending writer referral invite:', error);
    return {
      success: false,
      error: 'Unexpected error sending referral invite.',
    };
  }
}

export async function getWriterApplicationsAdmin(
  passcode: string,
  filters?: {
    completion?: 'all' | 'completed' | 'incomplete';
    status?: string;
    roleTrack?: string;
    university?: string;
    duration?: string;
    ambassadorOnly?: boolean;
    search?: string;
  },
  reviewerFirstName?: string
): Promise<
  | {
      authorized: true;
      applications: WriterApplicationRecord[];
      referrals: WriterReferralRecord[];
      stats: WriterAdminStats;
    }
  | { authorized: false; error: string }
> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { authorized: false, error: 'Invalid admin passcode.' };
    }

    const cleanedReviewer = formatReviewerLabel(reviewerFirstName);

    try {
      await prisma.writerReviewActivity.upsert({
        where: { id: 'latest' },
        update: {
          reviewerFirstName: cleanedReviewer,
          viewedAt: new Date(),
        },
        create: {
          id: 'latest',
          reviewerFirstName: cleanedReviewer,
          viewedAt: new Date(),
        },
      });
      revalidatePath('/innovations/writers');
    } catch {
      // Non-blocking heartbeat update
    }

    const [rawApplications, rawReferrals] = await Promise.all([
      prisma.writerApplication.findMany({
        orderBy: { updatedAt: 'desc' },
        include: {
          referrals: {
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
      prisma.writerReferral.findMany({
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const appIds = rawApplications.map((app) => app.id);
    const normalizedEmails = Array.from(
      new Set(
        rawApplications
          .map((app) => (app.email || '').trim().toLowerCase())
          .filter(Boolean)
      )
    );

    const onboardingByAppId = new Map<string, ContributorOnboardingSummary>();
    const onboardingByEmail = new Map<string, ContributorOnboardingSummary>();

    if (appIds.length > 0 || normalizedEmails.length > 0) {
      const orFilters: Array<
        | { writerApplicationId: { in: string[] } }
        | { email: { in: string[] } }
      > = [];
      if (appIds.length > 0) {
        orFilters.push({ writerApplicationId: { in: appIds } });
      }
      if (normalizedEmails.length > 0) {
        orFilters.push({ email: { in: normalizedEmails } });
      }

      const rawOnboardings = await prisma.contributorOnboarding.findMany({
        where: { OR: orFilters },
        select: {
          id: true,
          email: true,
          inviteToken: true,
          status: true,
          workMode: true,
          payoutMode: true,
          payoutRateNote: true,
          invitedAt: true,
          inviteEmailSentAt: true,
          inviteWaSentAt: true,
          acceptedAt: true,
          submittedAt: true,
          verifiedAt: true,
          userId: true,
          writerApplicationId: true,
        },
      });

      const validWorkModes = new Set<ContributorWorkMode>(['remote', 'on_site']);
      const validPayoutModes = new Set<ContributorPayoutMode>([
        'weekly_stipend',
        'per_deliverable',
        'volunteer',
      ]);
      const validOnboardingStatuses = new Set<ContributorOnboardingStatus>([
        'invited',
        'in_progress',
        'submitted',
        'changes_requested',
        'verified',
      ]);

      for (const row of rawOnboardings) {
        const summary: ContributorOnboardingSummary = {
          id: row.id,
          email: row.email,
          inviteToken: row.inviteToken,
          status: validOnboardingStatuses.has(
            row.status as ContributorOnboardingStatus
          )
            ? (row.status as ContributorOnboardingStatus)
            : 'invited',
          workMode: validWorkModes.has(row.workMode as ContributorWorkMode)
            ? (row.workMode as ContributorWorkMode)
            : 'remote',
          payoutMode: validPayoutModes.has(
            row.payoutMode as ContributorPayoutMode
          )
            ? (row.payoutMode as ContributorPayoutMode)
            : 'per_deliverable',
          payoutRateNote: row.payoutRateNote,
          invitedAt: row.invitedAt.toISOString(),
          inviteEmailSentAt: row.inviteEmailSentAt
            ? row.inviteEmailSentAt.toISOString()
            : null,
          inviteWaSentAt: row.inviteWaSentAt
            ? row.inviteWaSentAt.toISOString()
            : null,
          acceptedAt: row.acceptedAt ? row.acceptedAt.toISOString() : null,
          submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
          verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
          userId: row.userId,
          writerApplicationId: row.writerApplicationId,
        };
        if (row.writerApplicationId) {
          onboardingByAppId.set(row.writerApplicationId, summary);
        }
        const cleanEmail = (row.email || '').trim().toLowerCase();
        if (cleanEmail) {
          onboardingByEmail.set(cleanEmail, summary);
        }
      }
    }

    const allApplications: WriterApplicationRecord[] = rawApplications.map(
      (app) => {
        const normEmail = (app.email || '').trim().toLowerCase();
        const contributorOnboarding =
          onboardingByAppId.get(app.id) ??
          (normEmail ? onboardingByEmail.get(normEmail) : undefined) ??
          null;
        return {
        id: app.id,
        roleTrack: (VALID_ROLE_TRACKS.has(app.roleTrack as WriterRoleTrack)
          ? app.roleTrack
          : '') as WriterRoleTrack | '',
        fullName: app.fullName,
        email: app.email,
        whatsappPhone: app.whatsappPhone,
        dateOfBirth: app.dateOfBirth,
        gender: app.gender,
        university: app.university,
        academicLevel: app.academicLevel,
        fieldOfStudy: app.fieldOfStudy,
        lastCgpa: app.lastCgpa,
        interestedAmbassador: app.interestedAmbassador,
        collaborationScore: app.collaborationScore,
        hasLaptop: app.hasLaptop,
        writingExperience: app.writingExperience,
        availableStartDate: app.availableStartDate,
        plannedDuration: (VALID_PLANNED_DURATIONS.has(
          app.plannedDuration as WriterPlannedDuration
        )
          ? app.plannedDuration
          : '') as WriterPlannedDuration | '',
        flatmateOk: app.flatmateOk,
        personalAntiAiText: app.personalAntiAiText,
        personalAntiAiPasted: app.personalAntiAiPasted,
        boyStoryText: app.boyStoryText,
        boyStoryPasted: app.boyStoryPasted,
        aiFounderSearchText: app.aiFounderSearchText,
        videoMethod: (VALID_VIDEO_METHODS.has(
          app.videoMethod as 'r2_upload' | 'google_drive' | 'external_link'
        )
          ? app.videoMethod
          : '') as 'r2_upload' | 'google_drive' | 'external_link' | '',
        videoUrl: app.videoUrl,
        schoolAgeProofUrl: app.schoolAgeProofUrl,
        confirmedPerks: safeParsePerks(app.confirmedPerksJson),
        status: (VALID_STATUSES.has(app.status as WriterApplicationStatus)
          ? app.status
          : app.isCompleted
            ? 'new'
            : 'draft') as WriterApplicationStatus,
        isCompleted: app.isCompleted,
        submittedAt: app.submittedAt ? app.submittedAt.toISOString() : null,
        currentPage: app.currentPage || 1,
        reminderSentAt: app.reminderSentAt
          ? app.reminderSentAt.toISOString()
          : null,
        reminderCount: app.reminderCount ?? 0,
        meetingInviteSentAt: app.meetingInviteSentAt
          ? app.meetingInviteSentAt.toISOString()
          : null,
        waOfficeHourSentAt: app.waOfficeHourSentAt
          ? app.waOfficeHourSentAt.toISOString()
          : null,
        waOfficeHourSession: app.waOfficeHourSession ?? null,
        emailOptOutAt: app.emailOptOutAt
          ? app.emailOptOutAt.toISOString()
          : null,
        withdrawReason: app.withdrawReason ?? null,
        futureBatchOk: app.futureBatchOk ?? null,
        archivedAt: app.archivedAt ? app.archivedAt.toISOString() : null,
        archiveReason: app.archiveReason ?? null,
        resumeUrl:
          !app.isCompleted && app.draftToken
            ? `https://foodnerve.com/writers?resume=${encodeURIComponent(app.id)}&token=${encodeURIComponent(app.draftToken)}`
            : null,
        rating: app.rating,
        internalNotes: app.internalNotes,
        referrals: app.referrals.map(serializeReferral),
        contributorOnboarding,
        createdAt: app.createdAt.toISOString(),
        updatedAt: app.updatedAt.toISOString(),
      };
      }
    );

    const allReferrals: WriterReferralRecord[] =
      rawReferrals.map(serializeReferral);

    const byUniversity: Record<string, number> = {};
    let completedCount = 0;
    let incompleteCount = 0;
    let incompleteWithEmailCount = 0;
    let withdrawnCount = 0;
    let archivedCount = 0;
    let joinedCallCount = 0;
    let futureBatchCount = 0;
    let shortlisted = 0;
    let invitedOrOnSite = 0;
    let studentCount = 0;
    let staffCount = 0;
    let ambassadorCount = 0;

    for (const app of allApplications) {
      const isOptedOut = app.status === 'withdrawn' || app.emailOptOutAt !== null;
      const isArchived = app.status === 'archived';
      if (isOptedOut) {
        withdrawnCount += 1;
        if (app.futureBatchOk === true) futureBatchCount += 1;
      }
      if (isArchived) {
        archivedCount += 1;
      }
      if (app.status === 'joined_call') {
        joinedCallCount += 1;
      }

      if (!app.isCompleted) {
        if (!isOptedOut && !isArchived) {
          incompleteCount += 1;
          if (isValidEmail(app.email)) {
            incompleteWithEmailCount += 1;
          }
        }
        continue;
      }

      completedCount += 1;
      if (app.status === 'shortlisted') shortlisted += 1;
      if (app.status === 'invited' || app.status === 'on_site') {
        invitedOrOnSite += 1;
      }
      if (app.roleTrack === 'student_writer') studentCount += 1;
      if (app.roleTrack === 'staff_writer') staffCount += 1;
      if (app.interestedAmbassador) ambassadorCount += 1;

      const uniKey = app.university.trim() || 'Unspecified';
      byUniversity[uniKey] = (byUniversity[uniKey] || 0) + 1;
    }

    const referralEmailsSent = allReferrals.filter(
      (r) => r.inviteStatus === 'email_sent' || r.emailSentAt !== null
    ).length;

    const stats: WriterAdminStats = {
      total: completedCount,
      completedCount,
      incompleteCount,
      incompleteWithEmailCount,
      withdrawnCount,
      archivedCount,
      joinedCallCount,
      futureBatchCount,
      shortlisted,
      invitedOrOnSite,
      studentCount,
      staffCount,
      ambassadorCount,
      referralEmailsSent,
      byUniversity,
    };

    const completionFilter = filters?.completion ?? 'all';
    const statusFilter = filters?.status?.trim();
    const roleFilter = filters?.roleTrack?.trim();
    const uniFilter = filters?.university?.trim().toLowerCase();
    const durationFilter = filters?.duration?.trim();
    const searchFilter = filters?.search?.trim().toLowerCase();

    const filteredApplications = allApplications
      .filter((app) => {
        if (completionFilter === 'completed' && !app.isCompleted) {
          return false;
        }
        if (completionFilter === 'incomplete' && app.isCompleted) {
          return false;
        }
        if (statusFilter && statusFilter !== 'all' && app.status !== statusFilter) {
          return false;
        }
        if (roleFilter && roleFilter !== 'all' && app.roleTrack !== roleFilter) {
          return false;
        }
        if (uniFilter && uniFilter !== 'all') {
          const appUni = app.university.trim().toLowerCase();
          if (uniFilter === 'other') {
            if (['unilag', 'lasu', 'lasustech'].includes(appUni)) return false;
          } else if (appUni !== uniFilter) {
            return false;
          }
        }
        if (
          durationFilter &&
          durationFilter !== 'all' &&
          app.plannedDuration !== durationFilter
        ) {
          return false;
        }
        if (filters?.ambassadorOnly && !app.interestedAmbassador) {
          return false;
        }
        if (searchFilter) {
          const haystack = [
            app.fullName,
            app.email,
            app.whatsappPhone,
            app.university,
            app.fieldOfStudy,
            app.personalAntiAiText,
            app.writingExperience,
            app.boyStoryText,
            app.aiFounderSearchText,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(searchFilter)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aTime =
          completionFilter === 'incomplete'
            ? new Date(a.updatedAt).getTime()
            : new Date(a.submittedAt || a.createdAt).getTime();
        const bTime =
          completionFilter === 'incomplete'
            ? new Date(b.updatedAt).getTime()
            : new Date(b.submittedAt || b.createdAt).getTime();
        return bTime - aTime;
      });

    return {
      authorized: true,
      applications: filteredApplications,
      referrals: allReferrals,
      stats,
    };
  } catch (error) {
    console.error('Error fetching writer applications admin:', error);
    return {
      authorized: false,
      error: 'Failed to load writer applications.',
    };
  }
}

export async function sendWriterDraftReminderEmail(
  passcode: string,
  applicationId: string
): Promise<{
  success: boolean;
  reminderSentAt?: string;
  reminderCount?: number;
  stage?: DraftDropOffStage;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (applicationId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Application ID is required.' };
    }

    const row = await prisma.writerApplication.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        fullName: true,
        email: true,
        currentPage: true,
        boyStoryText: true,
        aiFounderSearchText: true,
        videoUrl: true,
        schoolAgeProofUrl: true,
        isCompleted: true,
        status: true,
        emailOptOutAt: true,
        draftToken: true,
      },
    });

    if (!row) {
      return { success: false, error: 'Draft application not found.' };
    }
    if (row.status === 'archived') {
      return {
        success: false,
        error: 'This draft is archived. Unarchive it first before sending emails.',
      };
    }
    if (row.status === 'withdrawn' || row.emailOptOutAt !== null) {
      return {
        success: false,
        error: 'This applicant opted out of follow-up emails.',
      };
    }
    if (row.isCompleted) {
      return { success: false, error: 'This application has already been submitted.' };
    }
    if (!row.email || !isValidEmail(row.email)) {
      return { success: false, error: 'No valid email address was saved on this draft yet.' };
    }

    const token = await ensureDraftToken(row.id, row.draftToken);

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        error: 'Email delivery (RESEND_API_KEY) is not configured on this server.',
      };
    }

    const resumeUrl = `https://foodnerve.com/writers?resume=${encodeURIComponent(row.id)}&token=${encodeURIComponent(token)}`;
    const optOutUrl = buildWriterOptOutUrl(row.id, token);
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>';
    const { subject, html, text, stageInfo } = buildStageEmailContent(
      row,
      resumeUrl,
      { optOutUrl }
    );

    const resend = new Resend(apiKey);
    const emailResult = await resend.emails.send({
      from: fromEmail,
      to: row.email,
      subject,
      html,
      text,
      headers: buildOptOutHeaders(optOutUrl),
    });

    if (emailResult.error) {
      return {
        success: false,
        error: emailResult.error.message || 'Failed to send reminder email via Resend.',
      };
    }

    const updated = await prisma.writerApplication.update({
      where: { id: row.id },
      data: {
        reminderSentAt: new Date(),
        reminderCount: { increment: 1 },
      },
      select: { reminderSentAt: true, reminderCount: true },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      reminderSentAt: updated.reminderSentAt
        ? updated.reminderSentAt.toISOString()
        : new Date().toISOString(),
      reminderCount: updated.reminderCount,
      stage: stageInfo.stage,
    };
  } catch (error) {
    console.error('Error sending writer draft reminder email:', error);
    return {
      success: false,
      error: 'Unexpected error sending reminder email.',
    };
  }
}

const RESEND_BATCH_MAX = 100;

interface BulkEmailTarget<TMeta = undefined> {
  id: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
  meta?: TMeta;
}

function buildOptOutHeaders(optOutUrl: string): Record<string, string> {
  return { 'List-Unsubscribe': `<${optOutUrl}>` };
}

async function getOptedOutEmailSet(): Promise<Set<string>> {
  const [appRows, prospectRows] = await Promise.all([
    prisma.writerApplication.findMany({
      where: {
        OR: [{ emailOptOutAt: { not: null } }, { status: 'withdrawn' }],
      },
      select: { email: true },
    }),
    prisma.writerProspect.findMany({
      where: {
        OR: [{ emailOptOutAt: { not: null } }, { status: 'opted_out' }],
      },
      select: { email: true },
    }),
  ]);
  const set = new Set<string>();
  for (const r of appRows) {
    const e = (r.email || '').trim().toLowerCase();
    if (e) set.add(e);
  }
  for (const r of prospectRows) {
    const e = (r.email || '').trim().toLowerCase();
    if (e) set.add(e);
  }
  return set;
}

async function ensureDraftToken(
  id: string,
  existingToken: string | null
): Promise<string> {
  if (existingToken) return existingToken;
  const token = crypto.randomBytes(16).toString('hex');
  await prisma.writerApplication.update({
    where: { id },
    data: { draftToken: token },
  });
  return token;
}

async function sendResendBatchChunked<TMeta = undefined>(
  resend: Resend,
  fromEmail: string,
  targets: BulkEmailTarget<TMeta>[]
): Promise<{
  sentTargets: BulkEmailTarget<TMeta>[];
  failedCount: number;
  errors: string[];
}> {
  const sentTargets: BulkEmailTarget<TMeta>[] = [];
  let failedCount = 0;
  const errors: string[] = [];

  for (let i = 0; i < targets.length; i += RESEND_BATCH_MAX) {
    const chunk = targets.slice(i, i + RESEND_BATCH_MAX);
    let result;
    try {
      result = await resend.batch.send(
        chunk.map((item) => ({
          from: fromEmail,
          to: item.to,
          subject: item.subject,
          html: item.html,
          text: item.text,
          ...(item.headers ? { headers: item.headers } : {}),
        })),
        { batchValidation: 'permissive' }
      );
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Resend batch error';
      failedCount += chunk.length;
      for (const item of chunk) {
        errors.push(`${item.to}: ${errMsg}`);
      }
      continue;
    }

    if (result.error) {
      const errMsg = result.error.message || 'Resend error';
      failedCount += chunk.length;
      for (const item of chunk) {
        errors.push(`${item.to}: ${errMsg}`);
      }
    } else {
      const failedByIndex = new Map<number, string>();
      for (const itemError of result.data?.errors ?? []) {
        failedByIndex.set(itemError.index, itemError.message || 'Resend error');
      }

      chunk.forEach((item, idx) => {
        const itemErr = failedByIndex.get(idx);
        if (itemErr !== undefined) {
          failedCount += 1;
          errors.push(`${item.to}: ${itemErr}`);
        } else {
          sentTargets.push(item);
        }
      });
    }

    if (i + RESEND_BATCH_MAX < targets.length) {
      await new Promise((resolve) => setTimeout(resolve, 550));
    }
  }

  return { sentTargets, failedCount, errors };
}

export async function sendBulkWriterDraftReminders(
  passcode: string,
  scope: 'page3' | 'all_unreminded' | 'all_incomplete',
  options?: { meetingTime?: string }
): Promise<{
  success: boolean;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
  errors: string[];
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Invalid admin passcode.',
      };
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Email delivery (RESEND_API_KEY) is not configured on this server.',
      };
    }

    const [incompleteDrafts, completedRows, optedOutEmails] = await Promise.all([
      prisma.writerApplication.findMany({
        where: { isCompleted: false },
        orderBy: [{ currentPage: 'desc' }, { updatedAt: 'desc' }],
        select: {
          id: true,
          fullName: true,
          email: true,
          currentPage: true,
          boyStoryText: true,
          aiFounderSearchText: true,
          videoUrl: true,
          schoolAgeProofUrl: true,
          status: true,
          emailOptOutAt: true,
          draftToken: true,
          reminderSentAt: true,
          reminderCount: true,
        },
      }),
      prisma.writerApplication.findMany({
        where: { isCompleted: true },
        select: { email: true },
      }),
      getOptedOutEmailSet(),
    ]);

    const completedEmails = new Set(
      completedRows
        .map((r) => r.email.trim().toLowerCase())
        .filter(Boolean)
    );
    const archivedDraftEmails = new Set(
      incompleteDrafts
        .filter((r) => r.status === 'archived')
        .map((r) => (r.email || '').trim().toLowerCase())
        .filter(Boolean)
    );
    const seenEmails = new Set<string>();
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>';
    const resend = new Resend(apiKey);
    const cooldown12h = Date.now() - 12 * 60 * 60 * 1000;
    const cooldown4h = Date.now() - 4 * 60 * 60 * 1000;

    let skippedCount = 0;
    const targets: BulkEmailTarget[] = [];

    for (const row of incompleteDrafts) {
      if (
        row.status === 'withdrawn' ||
        row.status === 'archived' ||
        row.status === 'joined_call' ||
        row.emailOptOutAt !== null
      ) {
        skippedCount += 1;
        continue;
      }

      const cleanEmail = (row.email || '').trim();
      const normEmail = cleanEmail.toLowerCase();
      if (!cleanEmail || !isValidEmail(cleanEmail)) {
        skippedCount += 1;
        continue;
      }

      if (
        optedOutEmails.has(normEmail) ||
        archivedDraftEmails.has(normEmail) ||
        completedEmails.has(normEmail) ||
        seenEmails.has(normEmail)
      ) {
        skippedCount += 1;
        continue;
      }

      const stageInfo = classifyDraftDropOff(row);
      if (scope === 'page3') {
        if (!stageInfo.isPage3) {
          skippedCount += 1;
          continue;
        }
        if (row.reminderSentAt && row.reminderSentAt.getTime() >= cooldown12h) {
          skippedCount += 1;
          continue;
        }
      } else if (scope === 'all_incomplete') {
        if (row.reminderSentAt && row.reminderSentAt.getTime() >= cooldown4h) {
          skippedCount += 1;
          continue;
        }
      } else if ((row.reminderCount ?? 0) > 0 || row.reminderSentAt !== null) {
        skippedCount += 1;
        continue;
      }

      seenEmails.add(normEmail);

      const token = await ensureDraftToken(row.id, row.draftToken);
      const resumeUrl = `https://foodnerve.com/writers?resume=${encodeURIComponent(row.id)}&token=${encodeURIComponent(token)}`;
      const optOutUrl = buildWriterOptOutUrl(row.id, token);
      const { subject, html, text } = buildStageEmailContent(row, resumeUrl, {
        meetingTime: options?.meetingTime,
        optOutUrl,
      });

      targets.push({
        id: row.id,
        to: cleanEmail,
        subject,
        html,
        text,
        headers: buildOptOutHeaders(optOutUrl),
      });
    }

    const { sentTargets, failedCount, errors } = await sendResendBatchChunked(
      resend,
      fromEmail,
      targets
    );

    if (sentTargets.length > 0) {
      await prisma.writerApplication.updateMany({
        where: { id: { in: sentTargets.map((t) => t.id) } },
        data: {
          reminderSentAt: new Date(),
          reminderCount: { increment: 1 },
        },
      });
    }

    const sentCount = sentTargets.length;
    revalidatePath('/innovations/writers/review');

    return {
      success: sentCount > 0 || failedCount === 0,
      sentCount,
      skippedCount,
      failedCount,
      errors,
    };
  } catch (error) {
    console.error('Error sending bulk writer draft reminders:', error);
    return {
      success: false,
      sentCount: 0,
      skippedCount: 0,
      failedCount: 0,
      errors: [],
      error: 'Unexpected error sending bulk draft reminders.',
    };
  }
}

export async function sendWriterMeetingInviteEmail(
  passcode: string,
  applicationId: string,
  payload: {
    subject: string;
    bodyText: string;
    meetingLink?: string;
    meetingTime?: string;
  }
): Promise<{
  success: boolean;
  meetingInviteSentAt?: string;
  status?: WriterApplicationStatus;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (applicationId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Application ID is required.' };
    }

    const cleanSubject = (payload.subject || '').trim();
    const cleanBody = (payload.bodyText || '').trim();
    if (!cleanSubject || !cleanBody) {
      return { success: false, error: 'Subject and invite message body are required.' };
    }

    const row = await prisma.writerApplication.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        email: true,
        fullName: true,
        status: true,
        emailOptOutAt: true,
        draftToken: true,
      },
    });

    if (!row) {
      return { success: false, error: 'Applicant not found.' };
    }
    if (row.status === 'archived') {
      return {
        success: false,
        error: 'This applicant is archived. Unarchive them first before sending emails.',
      };
    }
    if (row.status === 'withdrawn' || row.emailOptOutAt !== null) {
      return {
        success: false,
        error: 'This applicant opted out of follow-up emails.',
      };
    }
    if (!row.email || !isValidEmail(row.email)) {
      return { success: false, error: 'No valid email address is saved on this application.' };
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        error: 'Email delivery (RESEND_API_KEY) is not configured on this server.',
      };
    }

    const token = await ensureDraftToken(row.id, row.draftToken);
    const optOutUrl = buildWriterOptOutUrl(row.id, token);
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>';
    const html = renderMeetingInviteHtml({
      subject: cleanSubject,
      bodyText: cleanBody,
      meetingLink: payload.meetingLink,
      meetingTime: payload.meetingTime,
      optOutUrl,
    });
    const textWithOptOut = `${cleanBody}\n\nNot pursuing Batch 3? Stop follow-up emails here: ${optOutUrl}`;

    const resend = new Resend(apiKey);
    const emailResult = await resend.emails.send({
      from: fromEmail,
      to: row.email.trim(),
      subject: cleanSubject,
      html,
      text: textWithOptOut,
      headers: buildOptOutHeaders(optOutUrl),
    });

    if (emailResult.error) {
      return {
        success: false,
        error: emailResult.error.message || 'Failed to send invite email via Resend.',
      };
    }

    const sentAt = new Date();
    await prisma.writerApplication.update({
      where: { id: row.id },
      data: {
        meetingInviteSentAt: sentAt,
        status: 'invited',
      },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      meetingInviteSentAt: sentAt.toISOString(),
      status: 'invited',
    };
  } catch (error) {
    console.error('Error sending writer meeting invite email:', error);
    return {
      success: false,
      error: 'Unexpected error sending meeting invite email.',
    };
  }
}

export async function markWriterMeetingInvited(
  passcode: string,
  applicationId: string
): Promise<{
  success: boolean;
  meetingInviteSentAt?: string;
  status?: WriterApplicationStatus;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (applicationId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Application ID is required.' };
    }

    const sentAt = new Date();
    await prisma.writerApplication.update({
      where: { id: cleanId },
      data: {
        meetingInviteSentAt: sentAt,
        status: 'invited',
      },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      meetingInviteSentAt: sentAt.toISOString(),
      status: 'invited',
    };
  } catch (error) {
    console.error('Error stamping writer meeting invite:', error);
    return {
      success: false,
      error: 'Failed to stamp meeting invite.',
    };
  }
}

export async function markWriterWhatsAppOfficeHourSent(
  passcode: string,
  applicationId: string,
  sessionKey?: string
): Promise<{
  success: boolean;
  waOfficeHourSentAt?: string;
  waOfficeHourSession?: string;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (applicationId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Application ID is required.' };
    }

    const resolvedSession = (sessionKey || getNextOfficeHourSession().sessionKey)
      .trim()
      .slice(0, 32);
    const sentAt = new Date();

    await prisma.writerApplication.update({
      where: { id: cleanId },
      data: {
        waOfficeHourSentAt: sentAt,
        waOfficeHourSession: resolvedSession,
      },
    });

    return {
      success: true,
      waOfficeHourSentAt: sentAt.toISOString(),
      waOfficeHourSession: resolvedSession,
    };
  } catch (error) {
    console.error('Error stamping writer WhatsApp Office Hour send:', error);
    return {
      success: false,
      error: 'Failed to save WhatsApp sent status.',
    };
  }
}

export async function clearWriterWhatsAppOfficeHourSession(
  passcode: string,
  sessionKey?: string
): Promise<{
  success: boolean;
  clearedCount?: number;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const resolvedSession = (sessionKey || getNextOfficeHourSession().sessionKey)
      .trim()
      .slice(0, 32);

    const result = await prisma.writerApplication.updateMany({
      where: { waOfficeHourSession: resolvedSession },
      data: { waOfficeHourSession: null },
    });

    return {
      success: true,
      clearedCount: result.count,
    };
  } catch (error) {
    console.error('Error clearing writer WhatsApp session checkmarks:', error);
    return {
      success: false,
      error: 'Failed to clear WhatsApp checkmarks.',
    };
  }
}

export async function sendWriterRejectionEmail(
  passcode: string,
  applicationId: string,
  payload: {
    subject: string;
    bodyText: string;
  }
): Promise<{
  success: boolean;
  status?: WriterApplicationStatus;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (applicationId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Application ID is required.' };
    }

    const cleanSubject = (payload.subject || '').trim();
    const cleanBody = (payload.bodyText || '').trim();
    if (!cleanSubject || !cleanBody) {
      return { success: false, error: 'Subject and rejection message body are required.' };
    }

    const row = await prisma.writerApplication.findUnique({
      where: { id: cleanId },
      select: { id: true, email: true, fullName: true },
    });

    if (!row) {
      return { success: false, error: 'Applicant not found.' };
    }
    if (!row.email || !isValidEmail(row.email)) {
      return { success: false, error: 'No valid email address is saved on this application.' };
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        error: 'Email delivery (RESEND_API_KEY) is not configured on this server.',
      };
    }

    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>';
    const html = renderRejectionEmailHtml({
      subject: cleanSubject,
      bodyText: cleanBody,
    });

    const resend = new Resend(apiKey);
    const emailResult = await resend.emails.send({
      from: fromEmail,
      to: row.email.trim(),
      subject: cleanSubject,
      html,
      text: cleanBody,
    });

    if (emailResult.error) {
      return {
        success: false,
        error: emailResult.error.message || 'Failed to send rejection email via Resend.',
      };
    }

    await prisma.writerApplication.update({
      where: { id: row.id },
      data: {
        status: 'rejected',
      },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      status: 'rejected',
    };
  } catch (error) {
    console.error('Error sending writer rejection email:', error);
    return {
      success: false,
      error: 'Unexpected error sending rejection email.',
    };
  }
}

export async function sendBulkCompletedMeetingInvites(
  passcode: string,
  options?: {
    meetingLink?: string;
    meetingTime?: string;
    skipAiFlagged?: boolean;
  }
): Promise<{
  success: boolean;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
  errors: string[];
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Invalid admin passcode.',
      };
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Email delivery (RESEND_API_KEY) is not configured on this server.',
      };
    }

    const [completedRows, optedOutEmails] = await Promise.all([
      prisma.writerApplication.findMany({
        where: {
          isCompleted: true,
          status: {
            notIn: ['rejected', 'withdrawn', 'archived', 'joined_call', 'on_site', 'retained'],
          },
          meetingInviteSentAt: null,
        },
        orderBy: { submittedAt: 'desc' },
        select: {
          id: true,
          fullName: true,
          email: true,
          status: true,
          emailOptOutAt: true,
          draftToken: true,
          personalAntiAiPasted: true,
          boyStoryPasted: true,
        },
      }),
      getOptedOutEmailSet(),
    ]);

    const seenEmails = new Set<string>();
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>';
    const resend = new Resend(apiKey);
    const skipAiFlagged = options?.skipAiFlagged ?? true;

    let skippedCount = 0;
    const targets: BulkEmailTarget[] = [];

    for (const row of completedRows) {
      if (
        row.status === 'withdrawn' ||
        row.status === 'archived' ||
        row.status === 'joined_call' ||
        row.emailOptOutAt !== null
      ) {
        skippedCount += 1;
        continue;
      }

      const cleanEmail = (row.email || '').trim();
      const normEmail = cleanEmail.toLowerCase();
      if (
        !cleanEmail ||
        !isValidEmail(cleanEmail) ||
        optedOutEmails.has(normEmail) ||
        seenEmails.has(normEmail)
      ) {
        skippedCount += 1;
        continue;
      }

      if (skipAiFlagged && (row.personalAntiAiPasted || row.boyStoryPasted)) {
        skippedCount += 1;
        continue;
      }

      seenEmails.add(normEmail);

      const token = await ensureDraftToken(row.id, row.draftToken);
      const optOutUrl = buildWriterOptOutUrl(row.id, token);
      const { subject, bodyText } = buildCompletedMeetingInviteCopy({
        fullName: row.fullName,
        meetingLink: options?.meetingLink,
        meetingTime: options?.meetingTime,
        mode: 'standard',
      });
      const html = renderMeetingInviteHtml({
        subject,
        bodyText,
        meetingLink: options?.meetingLink,
        meetingTime: options?.meetingTime,
        optOutUrl,
      });

      targets.push({
        id: row.id,
        to: cleanEmail,
        subject,
        html,
        text: `${bodyText}\n\nNot pursuing Batch 3? Stop follow-up emails here: ${optOutUrl}`,
        headers: buildOptOutHeaders(optOutUrl),
      });
    }

    const { sentTargets, failedCount, errors } = await sendResendBatchChunked(
      resend,
      fromEmail,
      targets
    );

    if (sentTargets.length > 0) {
      await prisma.writerApplication.updateMany({
        where: { id: { in: sentTargets.map((t) => t.id) } },
        data: {
          meetingInviteSentAt: new Date(),
          status: 'invited',
        },
      });
    }

    const sentCount = sentTargets.length;
    revalidatePath('/innovations/writers/review');

    return {
      success: sentCount > 0 || failedCount === 0,
      sentCount,
      skippedCount,
      failedCount,
      errors,
    };
  } catch (error) {
    console.error('Error sending bulk completed meeting invites:', error);
    return {
      success: false,
      sentCount: 0,
      skippedCount: 0,
      failedCount: 0,
      errors: [],
      error: 'Unexpected error sending bulk meeting invites.',
    };
  }
}

export async function sendBulkCompletedTodayCorrectionEmails(
  passcode: string,
  options?: {
    meetingLink?: string;
    meetingTime?: string;
    targetIso?: string;
  }
): Promise<{
  success: boolean;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
  errors: string[];
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Invalid admin passcode.',
      };
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Email delivery (RESEND_API_KEY) is not configured on this server.',
      };
    }

    const [completedRows, optedOutEmails] = await Promise.all([
      prisma.writerApplication.findMany({
        where: {
          isCompleted: true,
          status: {
            notIn: ['rejected', 'withdrawn', 'archived', 'joined_call', 'on_site', 'retained'],
          },
        },
        orderBy: { submittedAt: 'desc' },
        select: {
          id: true,
          fullName: true,
          email: true,
          status: true,
          emailOptOutAt: true,
          draftToken: true,
          meetingInviteSentAt: true,
        },
      }),
      getOptedOutEmailSet(),
    ]);

    const seenEmails = new Set<string>();
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>';
    const resend = new Resend(apiKey);
    const targetIso = options?.targetIso || DEFAULT_MEETING_ISO;

    let skippedCount = 0;
    const targets: BulkEmailTarget<{
      hasMeetingInviteSentAt: boolean;
      shouldAdvanceStatus: boolean;
    }>[] = [];

    for (const row of completedRows) {
      if (
        row.status === 'withdrawn' ||
        row.status === 'archived' ||
        row.status === 'joined_call' ||
        row.emailOptOutAt !== null
      ) {
        skippedCount += 1;
        continue;
      }

      const cleanEmail = (row.email || '').trim();
      const normEmail = cleanEmail.toLowerCase();
      if (
        !cleanEmail ||
        !isValidEmail(cleanEmail) ||
        optedOutEmails.has(normEmail) ||
        seenEmails.has(normEmail)
      ) {
        skippedCount += 1;
        continue;
      }

      seenEmails.add(normEmail);

      const token = await ensureDraftToken(row.id, row.draftToken);
      const optOutUrl = buildWriterOptOutUrl(row.id, token);
      const { subject, html, text } = buildCompletedTodayCorrectionEmail({
        fullName: row.fullName,
        meetingLink: options?.meetingLink,
        meetingTime: options?.meetingTime,
        targetIso,
        recipientKey: row.id,
        optOutUrl,
      });

      targets.push({
        id: row.id,
        to: cleanEmail,
        subject,
        html,
        text,
        headers: buildOptOutHeaders(optOutUrl),
        meta: {
          hasMeetingInviteSentAt: row.meetingInviteSentAt !== null,
          shouldAdvanceStatus:
            row.status === 'new' ||
            row.status === 'reviewing' ||
            row.status === 'shortlisted',
        },
      });
    }

    const { sentTargets, failedCount, errors } = await sendResendBatchChunked(
      resend,
      fromEmail,
      targets
    );

    if (sentTargets.length > 0) {
      const now = new Date();
      const needsInviteStampIds = sentTargets
        .filter((t) => !t.meta?.hasMeetingInviteSentAt)
        .map((t) => t.id);
      const advanceStatusIds = sentTargets
        .filter((t) => t.meta?.shouldAdvanceStatus)
        .map((t) => t.id);

      await Promise.all([
        needsInviteStampIds.length > 0
          ? prisma.writerApplication.updateMany({
              where: { id: { in: needsInviteStampIds } },
              data: { meetingInviteSentAt: now },
            })
          : Promise.resolve(),
        advanceStatusIds.length > 0
          ? prisma.writerApplication.updateMany({
              where: { id: { in: advanceStatusIds } },
              data: { status: 'invited' },
            })
          : Promise.resolve(),
      ]);
    }

    const sentCount = sentTargets.length;
    revalidatePath('/innovations/writers/review');

    return {
      success: sentCount > 0 || failedCount === 0,
      sentCount,
      skippedCount,
      failedCount,
      errors,
    };
  } catch (error) {
    console.error('Error sending bulk completed Today correction emails:', error);
    return {
      success: false,
      sentCount: 0,
      skippedCount: 0,
      failedCount: 0,
      errors: [],
      error: 'Unexpected error sending Today correction emails.',
    };
  }
}

export async function sendBulkIncompleteTodayCorrectionEmails(
  passcode: string,
  options?: {
    meetingTime?: string;
    targetIso?: string;
  }
): Promise<{
  success: boolean;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
  errors: string[];
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Invalid admin passcode.',
      };
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Email delivery (RESEND_API_KEY) is not configured on this server.',
      };
    }

    const [incompleteDrafts, completedRows, optedOutEmails] = await Promise.all([
      prisma.writerApplication.findMany({
        where: { isCompleted: false },
        orderBy: [{ currentPage: 'desc' }, { updatedAt: 'desc' }],
        select: {
          id: true,
          fullName: true,
          email: true,
          currentPage: true,
          boyStoryText: true,
          aiFounderSearchText: true,
          videoUrl: true,
          schoolAgeProofUrl: true,
          status: true,
          emailOptOutAt: true,
          draftToken: true,
          reminderSentAt: true,
        },
      }),
      prisma.writerApplication.findMany({
        where: { isCompleted: true },
        select: { email: true },
      }),
      getOptedOutEmailSet(),
    ]);

    const completedEmails = new Set(
      completedRows.map((r) => r.email.trim().toLowerCase()).filter(Boolean)
    );
    const archivedDraftEmails = new Set(
      incompleteDrafts
        .filter((r) => r.status === 'archived')
        .map((r) => (r.email || '').trim().toLowerCase())
        .filter(Boolean)
    );
    const seenEmails = new Set<string>();
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>';
    const resend = new Resend(apiKey);
    const targetIso = options?.targetIso || DEFAULT_MEETING_ISO;
    const cooldown10m = Date.now() - 10 * 60 * 1000;

    let skippedCount = 0;
    const targets: BulkEmailTarget[] = [];

    for (const row of incompleteDrafts) {
      if (
        row.status === 'withdrawn' ||
        row.status === 'archived' ||
        row.status === 'joined_call' ||
        row.emailOptOutAt !== null
      ) {
        skippedCount += 1;
        continue;
      }

      const cleanEmail = (row.email || '').trim();
      const normEmail = cleanEmail.toLowerCase();
      if (!cleanEmail || !isValidEmail(cleanEmail)) {
        skippedCount += 1;
        continue;
      }

      if (
        optedOutEmails.has(normEmail) ||
        archivedDraftEmails.has(normEmail) ||
        completedEmails.has(normEmail) ||
        seenEmails.has(normEmail)
      ) {
        skippedCount += 1;
        continue;
      }

      if (row.reminderSentAt && row.reminderSentAt.getTime() >= cooldown10m) {
        skippedCount += 1;
        continue;
      }

      seenEmails.add(normEmail);

      const token = await ensureDraftToken(row.id, row.draftToken);
      const resumeUrl = `https://foodnerve.com/writers?resume=${encodeURIComponent(row.id)}&token=${encodeURIComponent(token)}`;
      const optOutUrl = buildWriterOptOutUrl(row.id, token);
      const { subject, html, text } = buildIncompleteTodayCorrectionEmail(row, resumeUrl, {
        meetingTime: options?.meetingTime,
        targetIso,
        recipientKey: row.id,
        optOutUrl,
      });

      targets.push({
        id: row.id,
        to: cleanEmail,
        subject,
        html,
        text,
        headers: buildOptOutHeaders(optOutUrl),
      });
    }

    const { sentTargets, failedCount, errors } = await sendResendBatchChunked(
      resend,
      fromEmail,
      targets
    );

    if (sentTargets.length > 0) {
      await prisma.writerApplication.updateMany({
        where: { id: { in: sentTargets.map((t) => t.id) } },
        data: {
          reminderSentAt: new Date(),
          reminderCount: { increment: 1 },
        },
      });
    }

    const sentCount = sentTargets.length;
    revalidatePath('/innovations/writers/review');

    return {
      success: sentCount > 0 || failedCount === 0,
      sentCount,
      skippedCount,
      failedCount,
      errors,
    };
  } catch (error) {
    console.error('Error sending bulk incomplete Today correction emails:', error);
    return {
      success: false,
      sentCount: 0,
      skippedCount: 0,
      failedCount: 0,
      errors: [],
      error: 'Unexpected error sending incomplete Today correction emails.',
    };
  }
}

export async function sendBulkOfficeHourInvites(
  passcode: string,
  options: OfficeHourFilterOptions & {
    meetingLink?: string;
    meetingTime?: string;
    targetIso?: string;
  }
): Promise<{
  success: boolean;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
  errors: string[];
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Invalid admin passcode.',
      };
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Email delivery (RESEND_API_KEY) is not configured on this server.',
      };
    }

    const [allRows, optedOutEmails] = await Promise.all([
      prisma.writerApplication.findMany({
        orderBy: [{ isCompleted: 'desc' }, { currentPage: 'desc' }, { updatedAt: 'desc' }],
        select: {
          id: true,
          fullName: true,
          email: true,
          gender: true,
          university: true,
          dateOfBirth: true,
          isCompleted: true,
          status: true,
          emailOptOutAt: true,
          currentPage: true,
          boyStoryText: true,
          aiFounderSearchText: true,
          videoUrl: true,
          schoolAgeProofUrl: true,
          draftToken: true,
          reminderSentAt: true,
          meetingInviteSentAt: true,
        },
      }),
      getOptedOutEmailSet(),
    ]);

    const completedEmails = new Set(
      allRows
        .filter((r) => r.isCompleted)
        .map((r) => (r.email || '').trim().toLowerCase())
        .filter(Boolean)
    );
    const archivedDraftEmails = new Set(
      allRows
        .filter((r) => !r.isCompleted && r.status === 'archived')
        .map((r) => (r.email || '').trim().toLowerCase())
        .filter(Boolean)
    );

    const seenEmails = new Set<string>();
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>';
    const resend = new Resend(apiKey);
    const session = getNextOfficeHourSession();
    const meetingLink = (options.meetingLink || OFFICE_HOUR_MEET_LINK).trim();
    const meetingTime = (options.meetingTime || session.timeLabel).trim();
    const targetIso = (options.targetIso || session.startIso).trim();
    const cooldown10m = Date.now() - 10 * 60 * 1000;

    let skippedCount = 0;
    const targets: BulkEmailTarget<{ isCompleted: boolean }>[] = [];

    for (const row of allRows) {
      if (
        row.emailOptOutAt !== null ||
        row.status === 'withdrawn' ||
        row.status === 'archived' ||
        row.status === 'joined_call'
      ) {
        skippedCount += 1;
        continue;
      }

      const cleanEmail = (row.email || '').trim();
      const normEmail = cleanEmail.toLowerCase();

      if (!cleanEmail || !isValidEmail(cleanEmail) || optedOutEmails.has(normEmail)) {
        skippedCount += 1;
        continue;
      }

      if (!row.isCompleted && (completedEmails.has(normEmail) || archivedDraftEmails.has(normEmail))) {
        skippedCount += 1;
        continue;
      }

      if (!matchesOfficeHourFilter(row, options)) {
        skippedCount += 1;
        continue;
      }

      if (seenEmails.has(normEmail)) {
        skippedCount += 1;
        continue;
      }

      const lastSentAt = row.isCompleted ? row.meetingInviteSentAt : row.reminderSentAt;
      if (lastSentAt && lastSentAt.getTime() >= cooldown10m) {
        skippedCount += 1;
        continue;
      }

      seenEmails.add(normEmail);

      const token = await ensureDraftToken(row.id, row.draftToken);
      const optOutUrl = buildWriterOptOutUrl(row.id, token);

      const resumeUrl = !row.isCompleted
        ? `https://foodnerve.com/writers?resume=${encodeURIComponent(row.id)}&token=${encodeURIComponent(token)}`
        : 'https://foodnerve.com/writers';

      const { subject, html, text } = buildOfficeHourEmail(row, resumeUrl, {
        meetingLink,
        meetingTime,
        targetIso,
        endIso: targetIso === session.startIso ? session.endIso : undefined,
        recipientKey: row.id,
        optOutUrl,
      });

      targets.push({
        id: row.id,
        to: cleanEmail,
        subject,
        html,
        text,
        headers: buildOptOutHeaders(optOutUrl),
        meta: { isCompleted: row.isCompleted },
      });
    }

    const { sentTargets, failedCount, errors } = await sendResendBatchChunked(
      resend,
      fromEmail,
      targets
    );

    if (sentTargets.length > 0) {
      const now = new Date();
      const completedSentIds = sentTargets
        .filter((t) => t.meta?.isCompleted)
        .map((t) => t.id);
      const draftSentIds = sentTargets
        .filter((t) => !t.meta?.isCompleted)
        .map((t) => t.id);

      await Promise.all([
        completedSentIds.length > 0
          ? prisma.writerApplication.updateMany({
              where: { id: { in: completedSentIds } },
              data: { meetingInviteSentAt: now },
            })
          : Promise.resolve(),
        draftSentIds.length > 0
          ? prisma.writerApplication.updateMany({
              where: { id: { in: draftSentIds } },
              data: {
                reminderSentAt: now,
                reminderCount: { increment: 1 },
              },
            })
          : Promise.resolve(),
      ]);
    }

    const sentCount = sentTargets.length;
    revalidatePath('/innovations/writers/review');

    return {
      success: sentCount > 0 || failedCount === 0,
      sentCount,
      skippedCount,
      failedCount,
      errors,
    };
  } catch (error) {
    console.error('Error sending bulk Office Hour invites:', error);
    return {
      success: false,
      sentCount: 0,
      skippedCount: 0,
      failedCount: 0,
      errors: [],
      error: 'Unexpected error sending Office Hour invites.',
    };
  }
}

export async function updateWriterApplicationReview(
  passcode: string,
  id: string,
  patch: {
    status?: WriterApplicationStatus;
    rating?: number | null;
    internalNotes?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (id || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Application ID is required.' };
    }

    const data: {
      status?: string;
      archivedAt?: Date | null;
      archiveReason?: string | null;
      rating?: number | null;
      internalNotes?: string | null;
    } = {};

    if (patch.status !== undefined) {
      if (!VALID_STATUSES.has(patch.status)) {
        return { success: false, error: 'Invalid application status.' };
      }
      data.status = patch.status;
      if (patch.status === 'archived') {
        data.archivedAt = new Date();
      } else {
        data.archivedAt = null;
        data.archiveReason = null;
      }
    }

    if (patch.rating !== undefined) {
      if (patch.rating === null) {
        data.rating = null;
      } else {
        const num = Math.round(Number(patch.rating));
        if (!Number.isFinite(num) || num < 1 || num > 5) {
          return { success: false, error: 'Rating must be between 1 and 5.' };
        }
        data.rating = num;
      }
    }

    if (patch.internalNotes !== undefined) {
      data.internalNotes = patch.internalNotes;
    }

    if (Object.keys(data).length === 0) {
      return { success: true };
    }

    await prisma.writerApplication.update({
      where: { id: cleanId },
      data,
    });

    revalidatePath('/darkpore/writers');

    return { success: true };
  } catch (error) {
    console.error('Error updating writer application review:', error);
    return {
      success: false,
      error: 'Failed to update application review.',
    };
  }
}

export async function getWriterOptOutContext(
  applicationId: string,
  draftToken: string
): Promise<{
  found: boolean;
  firstName?: string;
  isCompleted?: boolean;
  alreadyWithdrawn?: boolean;
  withdrawReason?: string | null;
  futureBatchOk?: boolean | null;
  blockedActiveHire?: boolean;
}> {
  try {
    const cleanId = (applicationId || '').trim();
    const cleanToken = (draftToken || '').trim();
    if (!cleanId || !cleanToken) return { found: false };

    const row = await prisma.writerApplication.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        fullName: true,
        draftToken: true,
        isCompleted: true,
        status: true,
        emailOptOutAt: true,
        withdrawReason: true,
        futureBatchOk: true,
      },
    });

    if (!row || !row.draftToken || row.draftToken !== cleanToken) {
      return { found: false };
    }

    const firstName = (row.fullName || '').trim().split(/\s+/)[0] || undefined;
    const blockedActiveHire = row.status === 'on_site' || row.status === 'retained';
    const alreadyWithdrawn = row.status === 'withdrawn' || row.emailOptOutAt !== null;

    return {
      found: true,
      firstName,
      isCompleted: row.isCompleted,
      alreadyWithdrawn,
      withdrawReason: row.withdrawReason ?? null,
      futureBatchOk: row.futureBatchOk ?? null,
      blockedActiveHire,
    };
  } catch (error) {
    console.error('Error loading writer opt-out context:', error);
    return { found: false };
  }
}

export async function withdrawWriterApplication(input: {
  applicationId?: string;
  draftToken?: string;
  email?: string;
  phoneLast4?: string;
  reasonCode: string;
  customNote?: string;
  futureBatchOk?: boolean;
}): Promise<{
  success: boolean;
  firstName?: string;
  alreadyWithdrawn?: boolean;
  error?: string;
}> {
  try {
    const reasonCode = (input.reasonCode || '').trim();
    if (!reasonCode || !VALID_USER_WITHDRAW_REASONS.has(reasonCode)) {
      return { success: false, error: 'Please choose why you are stopping.' };
    }

    const cleanNote = (input.customNote || '').trim().slice(0, 140);
    const storedReason = cleanNote ? `${reasonCode}: ${cleanNote}` : reasonCode;

    const cleanId = (input.applicationId || '').trim();
    const cleanToken = (input.draftToken || '').trim();

    let matchedRow: {
      id: string;
      fullName: string;
      email: string;
      status: string;
      emailOptOutAt: Date | null;
    } | null = null;

    if (cleanId && cleanToken) {
      const row = await prisma.writerApplication.findUnique({
        where: { id: cleanId },
        select: {
          id: true,
          fullName: true,
          email: true,
          status: true,
          emailOptOutAt: true,
          draftToken: true,
        },
      });
      if (!row || !row.draftToken || row.draftToken !== cleanToken) {
        return {
          success: false,
          error: 'We could not verify that saved form link.',
        };
      }
      matchedRow = row;
    } else {
      const normEmail = (input.email || '').trim().toLowerCase();
      if (!normEmail || !isValidEmail(normEmail)) {
        return {
          success: false,
          error: 'Please enter the email address you used on the form.',
        };
      }

      const emailMatches = await prisma.writerApplication.findMany({
        where: { email: normEmail },
        orderBy: [{ isCompleted: 'desc' }, { updatedAt: 'desc' }],
        select: {
          id: true,
          fullName: true,
          email: true,
          whatsappPhone: true,
          status: true,
          emailOptOutAt: true,
        },
      });

      if (emailMatches.length === 0) {
        // Fallback: check past CSV prospects so leads without a WriterApplication row can opt out cleanly
        const prospect = await prisma.writerProspect.findUnique({
          where: { email: normEmail },
          select: {
            id: true,
            fullName: true,
            whatsappPhone: true,
            status: true,
            emailOptOutAt: true,
          },
        });

        if (!prospect) {
          return {
            success: false,
            error: 'We could not find an application with that email address.',
          };
        }

        const inputLast4 = (input.phoneLast4 || '').replace(/\D/g, '').slice(-4);
        const prospectDigits = (prospect.whatsappPhone || '').replace(/\D/g, '');
        if (prospectDigits.length >= 4 && !(inputLast4.length === 4 && prospectDigits.endsWith(inputLast4))) {
          return {
            success: false,
            error: 'Enter the last 4 digits of the WhatsApp number you used.',
          };
        }

        const wasAlreadyOptedOut =
          prospect.status === 'opted_out' || prospect.emailOptOutAt !== null;
        const firstName =
          (prospect.fullName || '').trim().split(/\s+/)[0] || undefined;

        await prisma.writerProspect.update({
          where: { id: prospect.id },
          data: {
            status: 'opted_out',
            emailOptOutAt: new Date(),
            notes: storedReason,
          },
        });

        revalidatePath('/innovations/writers/review');
        return {
          success: true,
          firstName,
          alreadyWithdrawn: wasAlreadyOptedOut,
        };
      }

      const inputLast4 = (input.phoneLast4 || '').replace(/\D/g, '').slice(-4);
      const verifiedMatch = emailMatches.find((row) => {
        const rowDigits = (row.whatsappPhone || '').replace(/\D/g, '');
        if (rowDigits.length < 4) return true;
        return inputLast4.length === 4 && rowDigits.endsWith(inputLast4);
      });

      if (!verifiedMatch) {
        return {
          success: false,
          error: 'Enter the last 4 digits of the WhatsApp number you used.',
        };
      }
      matchedRow = verifiedMatch;
    }

    if (matchedRow.status === 'on_site' || matchedRow.status === 'retained') {
      return {
        success: false,
        error:
          'Your account is marked active on the team. Please message Raphael on WhatsApp (+234 905 073 7183).',
      };
    }

    const firstName =
      (matchedRow.fullName || '').trim().split(/\s+/)[0] || undefined;
    const wasAlreadyWithdrawn =
      matchedRow.status === 'withdrawn' || matchedRow.emailOptOutAt !== null;
    const now = new Date();
    const futureBatchOk = Boolean(input.futureBatchOk);
    const normMatchedEmail = (matchedRow.email || '').trim().toLowerCase();

    await prisma.writerApplication.update({
      where: { id: matchedRow.id },
      data: {
        status: 'withdrawn',
        emailOptOutAt: now,
        withdrawReason: storedReason,
        futureBatchOk,
      },
    });

    if (normMatchedEmail) {
      await Promise.all([
        prisma.writerApplication.updateMany({
          where: {
            id: { not: matchedRow.id },
            email: normMatchedEmail,
            status: { notIn: ['on_site', 'retained'] },
          },
          data: {
            status: 'withdrawn',
            emailOptOutAt: now,
            withdrawReason: storedReason,
            futureBatchOk,
          },
        }),
        prisma.writerProspect.updateMany({
          where: { email: normMatchedEmail },
          data: {
            status: 'opted_out',
            emailOptOutAt: now,
          },
        }),
      ]);
    }

    revalidatePath('/innovations/writers');
    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      firstName,
      alreadyWithdrawn: wasAlreadyWithdrawn,
    };
  } catch (error) {
    console.error('Error withdrawing writer application:', error);
    return {
      success: false,
      error: 'Unable to stop follow-up messages right now. Please try again.',
    };
  }
}

export async function reopenWriterApplicationDraft(
  applicationId: string,
  draftToken: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const cleanId = (applicationId || '').trim();
    const cleanToken = (draftToken || '').trim();
    if (!cleanId || !cleanToken) {
      return { success: false, error: 'Saved draft link is missing.' };
    }

    const row = await prisma.writerApplication.findUnique({
      where: { id: cleanId },
      select: { id: true, draftToken: true, isCompleted: true },
    });

    if (!row || !row.draftToken || row.draftToken !== cleanToken) {
      return { success: false, error: 'Saved draft not found.' };
    }
    if (row.isCompleted) {
      return {
        success: false,
        error: 'This application has already been submitted.',
      };
    }

    await prisma.writerApplication.update({
      where: { id: row.id },
      data: {
        status: 'draft',
        emailOptOutAt: null,
        withdrawReason: null,
        futureBatchOk: null,
        archivedAt: null,
        archiveReason: null,
      },
    });

    revalidatePath('/innovations/writers/review');
    return { success: true };
  } catch (error) {
    console.error('Error reopening writer application draft:', error);
    return {
      success: false,
      error: 'Unable to reopen your draft right now.',
    };
  }
}

export async function markWriterNotMovingForwardAdmin(
  passcode: string,
  applicationId: string,
  note?: string
): Promise<{
  success: boolean;
  status?: WriterApplicationStatus;
  emailOptOutAt?: string;
  withdrawReason?: string;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (applicationId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Application ID is required.' };
    }

    const now = new Date();
    const reason = note?.trim() || 'closed_by_reviewer';

    await prisma.writerApplication.update({
      where: { id: cleanId },
      data: {
        status: 'withdrawn',
        emailOptOutAt: now,
        withdrawReason: reason,
        futureBatchOk: false,
      },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      status: 'withdrawn',
      emailOptOutAt: now.toISOString(),
      withdrawReason: reason,
    };
  } catch (error) {
    console.error('Error marking writer application not moving forward:', error);
    return {
      success: false,
      error: 'Failed to close application.',
    };
  }
}

export async function archiveWriterDraftAdmin(
  passcode: string,
  applicationId: string,
  reason?: string
): Promise<{
  success: boolean;
  status?: WriterApplicationStatus;
  archivedAt?: string;
  archiveReason?: string;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (applicationId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Application ID is required.' };
    }

    const now = new Date();
    const cleanReason = (reason || '').trim().slice(0, 140) || 'Archived by reviewer';

    await prisma.writerApplication.update({
      where: { id: cleanId },
      data: {
        status: 'archived',
        archivedAt: now,
        archiveReason: cleanReason,
      },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      status: 'archived',
      archivedAt: now.toISOString(),
      archiveReason: cleanReason,
    };
  } catch (error) {
    console.error('Error archiving writer draft:', error);
    return {
      success: false,
      error: 'Failed to archive application.',
    };
  }
}

export async function unarchiveWriterDraftAdmin(
  passcode: string,
  applicationId: string
): Promise<{
  success: boolean;
  status?: WriterApplicationStatus;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (applicationId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Application ID is required.' };
    }

    const existing = await prisma.writerApplication.findUnique({
      where: { id: cleanId },
      select: { id: true, isCompleted: true },
    });

    if (!existing) {
      return { success: false, error: 'Application not found.' };
    }

    const restoredStatus: WriterApplicationStatus = existing.isCompleted ? 'new' : 'draft';

    await prisma.writerApplication.update({
      where: { id: existing.id },
      data: {
        status: restoredStatus,
        archivedAt: null,
        archiveReason: null,
      },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      status: restoredStatus,
    };
  } catch (error) {
    console.error('Error unarchiving writer draft:', error);
    return {
      success: false,
      error: 'Failed to restore archived application.',
    };
  }
}

export async function markWriterJoinedCallAdmin(
  passcode: string,
  applicationId: string
): Promise<{
  success: boolean;
  status?: WriterApplicationStatus;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (applicationId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Application ID is required.' };
    }

    await prisma.writerApplication.update({
      where: { id: cleanId },
      data: {
        status: 'joined_call',
        archivedAt: null,
        archiveReason: null,
      },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      status: 'joined_call',
    };
  } catch (error) {
    console.error('Error marking writer joined call:', error);
    return {
      success: false,
      error: 'Failed to mark applicant as Joined Call.',
    };
  }
}

const UNIFIED_SUPPRESSED_STATUSES = new Set([
  'archived',
  'joined_call',
  'withdrawn',
  'rejected',
  'on_site',
  'retained',
]);

export async function sendUnifiedNextCallEmails(
  passcode: string,
  opts: UnifiedNextCallEmailOptions
): Promise<{
  success: boolean;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
  errors: string[];
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Invalid admin passcode.',
      };
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Email delivery (RESEND_API_KEY) is not configured on this server.',
      };
    }

    const [allRows, optedOutEmails] = await Promise.all([
      prisma.writerApplication.findMany({
        orderBy: [{ isCompleted: 'desc' }, { currentPage: 'desc' }, { updatedAt: 'desc' }],
        select: {
          id: true,
          fullName: true,
          email: true,
          gender: true,
          university: true,
          dateOfBirth: true,
          isCompleted: true,
          status: true,
          emailOptOutAt: true,
          currentPage: true,
          boyStoryText: true,
          aiFounderSearchText: true,
          videoUrl: true,
          schoolAgeProofUrl: true,
          personalAntiAiPasted: true,
          boyStoryPasted: true,
          draftToken: true,
          reminderSentAt: true,
          meetingInviteSentAt: true,
          waOfficeHourSession: true,
        },
      }),
      getOptedOutEmailSet(),
    ]);

    const completedEmails = new Set(
      allRows
        .filter((r) => r.isCompleted)
        .map((r) => (r.email || '').trim().toLowerCase())
        .filter(Boolean)
    );
    const archivedDraftEmails = new Set(
      allRows
        .filter((r) => !r.isCompleted && r.status === 'archived')
        .map((r) => (r.email || '').trim().toLowerCase())
        .filter(Boolean)
    );

    const allowedIds =
      Array.isArray(opts.applicationIds) && opts.applicationIds.length > 0
        ? new Set(opts.applicationIds.map((id) => id.trim()).filter(Boolean))
        : null;

    const session = getNextOfficeHourSession();
    const meetingLink = (opts.meetingLink || OFFICE_HOUR_MEET_LINK).trim();
    const meetingTime = (opts.meetingTime || session.timeLabel).trim();
    const targetIso = (opts.targetIso || session.startIso).trim();
    const genderFilter = opts.genderFilter ?? 'all';
    const lagosOgunOnly = Boolean(opts.lagosOgunOnly);
    const adults18to30Only = Boolean(opts.adults18to30Only);
    const hideWaSent = Boolean(opts.hideWaSent);
    const uninvitedCompletedOnly = opts.uninvitedCompletedOnly ?? true;
    const skipAiFlagged = Boolean(opts.skipAiFlagged);
    const cooldown10m = Date.now() - 10 * 60 * 1000;

    const includeCompleted =
      opts.scope === 'completed_uninvited' || opts.scope === 'both';
    const includeIncomplete =
      opts.scope === 'filtered_incomplete' || opts.scope === 'both';

    const seenEmails = new Set<string>();
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>';
    const resend = new Resend(apiKey);

    let skippedCount = 0;
    const targets: BulkEmailTarget<{ isCompleted: boolean }>[] = [];

    for (const row of allRows) {
      if (allowedIds && !allowedIds.has(row.id)) continue;

      if (row.isCompleted && !includeCompleted) continue;
      if (!row.isCompleted && !includeIncomplete) continue;

      const st = (row.status || '').trim().toLowerCase();
      if (UNIFIED_SUPPRESSED_STATUSES.has(st) || row.emailOptOutAt !== null) {
        skippedCount += 1;
        continue;
      }

      const cleanEmail = (row.email || '').trim();
      const normEmail = cleanEmail.toLowerCase();
      if (!cleanEmail || !isValidEmail(cleanEmail) || optedOutEmails.has(normEmail)) {
        skippedCount += 1;
        continue;
      }

      if (!row.isCompleted && (completedEmails.has(normEmail) || archivedDraftEmails.has(normEmail))) {
        skippedCount += 1;
        continue;
      }

      if (seenEmails.has(normEmail)) {
        skippedCount += 1;
        continue;
      }

      if (hideWaSent && row.waOfficeHourSession === session.sessionKey) {
        skippedCount += 1;
        continue;
      }

      if (row.isCompleted) {
        if (uninvitedCompletedOnly && row.meetingInviteSentAt !== null) {
          skippedCount += 1;
          continue;
        }
        if (skipAiFlagged && (row.personalAntiAiPasted || row.boyStoryPasted)) {
          skippedCount += 1;
          continue;
        }
        if (genderFilter !== 'all') {
          const g = (row.gender || '').trim().toLowerCase();
          if (genderFilter === 'male' && !g.startsWith('m')) {
            skippedCount += 1;
            continue;
          }
          if (genderFilter === 'female' && !g.startsWith('f')) {
            skippedCount += 1;
            continue;
          }
        }
        if (lagosOgunOnly && !isLagosOgunUniversity(row.university)) {
          skippedCount += 1;
          continue;
        }
        if (adults18to30Only) {
          const age = computeExactAgeFromDob(row.dateOfBirth);
          if (age === null || age < WRITER_MIN_AGE || age > WRITER_MAX_AGE) {
            skippedCount += 1;
            continue;
          }
        }
      } else {
        if (
          !matchesOfficeHourFilter(row, {
            includeDrafts: true,
            includeSilentCompleted: false,
            genderFilter,
            lagosOgunOnly,
            adults18to30Only,
          })
        ) {
          skippedCount += 1;
          continue;
        }
      }

      const lastSentAt = row.isCompleted ? row.meetingInviteSentAt : row.reminderSentAt;
      if (lastSentAt && lastSentAt.getTime() >= cooldown10m) {
        skippedCount += 1;
        continue;
      }

      seenEmails.add(normEmail);

      const token = await ensureDraftToken(row.id, row.draftToken);
      const optOutUrl = buildWriterOptOutUrl(row.id, token);
      const resumeUrl = !row.isCompleted
        ? `https://foodnerve.com/writers?resume=${encodeURIComponent(row.id)}&token=${encodeURIComponent(token)}`
        : 'https://foodnerve.com/writers';

      const { subject, html, text } = buildOfficeHourEmail(row, resumeUrl, {
        meetingLink,
        meetingTime,
        targetIso,
        endIso: targetIso === session.startIso ? session.endIso : undefined,
        recipientKey: row.id,
        optOutUrl,
      });

      targets.push({
        id: row.id,
        to: cleanEmail,
        subject,
        html,
        text,
        headers: buildOptOutHeaders(optOutUrl),
        meta: { isCompleted: row.isCompleted },
      });
    }

    const { sentTargets, failedCount, errors } = await sendResendBatchChunked(
      resend,
      fromEmail,
      targets
    );

    if (sentTargets.length > 0) {
      const now = new Date();
      const completedSentIds = sentTargets
        .filter((t) => t.meta?.isCompleted)
        .map((t) => t.id);
      const draftSentIds = sentTargets
        .filter((t) => !t.meta?.isCompleted)
        .map((t) => t.id);

      await Promise.all([
        completedSentIds.length > 0
          ? prisma.writerApplication.updateMany({
              where: { id: { in: completedSentIds } },
              data: { meetingInviteSentAt: now },
            })
          : Promise.resolve(),
        draftSentIds.length > 0
          ? prisma.writerApplication.updateMany({
              where: { id: { in: draftSentIds } },
              data: {
                reminderSentAt: now,
                reminderCount: { increment: 1 },
              },
            })
          : Promise.resolve(),
      ]);
    }

    const sentCount = sentTargets.length;
    revalidatePath('/innovations/writers/review');

    return {
      success: sentCount > 0 || failedCount === 0,
      sentCount,
      skippedCount,
      failedCount,
      errors,
    };
  } catch (error) {
    console.error('Error sending unified next-call emails:', error);
    return {
      success: false,
      sentCount: 0,
      skippedCount: 0,
      failedCount: 0,
      errors: [],
      error: 'Unexpected error sending next-call emails.',
    };
  }
}

function safeParseProspectDetails(raw?: string | null): WriterProspectDetails | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<WriterProspectDetails>;
    return {
      cgpa: String(parsed.cgpa || '').trim(),
      ageOrDob: String(parsed.ageOrDob || '').trim(),
      academicLevel: String(parsed.academicLevel || '').trim(),
      fieldOfStudy: String(parsed.fieldOfStudy || '').trim(),
      collaboration: String(parsed.collaboration || '').trim(),
      availableStart: String(parsed.availableStart || '').trim(),
      researchExperience: String(parsed.researchExperience || '').trim(),
      dataAnalysis: String(parsed.dataAnalysis || '').trim(),
      skillsOrTools: String(parsed.skillsOrTools || '').trim(),
      writingPrompt: String(parsed.writingPrompt || '').trim(),
      writingSample: String(parsed.writingSample || '').trim(),
      videoUrl: String(parsed.videoUrl || '').trim(),
      proofUrl: String(parsed.proofUrl || '').trim(),
      portfolioUrl: String(parsed.portfolioUrl || '').trim(),
      heardFrom: String(parsed.heardFrom || '').trim(),
      referralsText: String(parsed.referralsText || '').trim(),
      allResponses: Array.isArray(parsed.allResponses)
        ? parsed.allResponses
            .filter((item) => item && typeof item.label === 'string' && typeof item.value === 'string')
            .map((item) => ({ label: item.label, value: item.value }))
        : [],
    };
  } catch {
    return null;
  }
}

function serializeProspect(row: {
  id: string;
  sourceCsv: string;
  fullName: string;
  email: string;
  whatsappPhone: string;
  gender: string;
  roleOrTrack: string;
  universityOrCity: string;
  relocateReady: string;
  flatmateReady: string;
  computerReady: string;
  submittedCsvAt: string;
  status: string;
  inviteSentAt: Date | null;
  inviteCount: number;
  waSentAt: Date | null;
  linkedApplicationId: string | null;
  emailOptOutAt: Date | null;
  notes: string | null;
  detailsJson?: string | null;
  createdAt: Date;
  updatedAt: Date;
}, linkedMeta?: {
  state: 'none' | 'draft' | 'completed';
  status: WriterApplicationStatus | null;
  stageLabel: string | null;
  updatedAt: string | null;
}): WriterProspectRecord {
  return {
    id: row.id,
    sourceCsv: row.sourceCsv,
    fullName: row.fullName,
    email: row.email,
    whatsappPhone: row.whatsappPhone,
    gender: row.gender,
    roleOrTrack: row.roleOrTrack,
    universityOrCity: row.universityOrCity,
    relocateReady: row.relocateReady,
    flatmateReady: row.flatmateReady,
    computerReady: row.computerReady,
    submittedCsvAt: row.submittedCsvAt,
    status: (VALID_PROSPECT_STATUSES.has(row.status as WriterProspectStatus)
      ? row.status
      : 'pending') as WriterProspectStatus,
    inviteSentAt: row.inviteSentAt ? row.inviteSentAt.toISOString() : null,
    inviteCount: row.inviteCount ?? 0,
    waSentAt: row.waSentAt ? row.waSentAt.toISOString() : null,
    linkedApplicationId: row.linkedApplicationId ?? null,
    linkedAppState: linkedMeta?.state ?? 'none',
    linkedAppStatus: linkedMeta?.status ?? null,
    linkedAppStageLabel: linkedMeta?.stageLabel ?? null,
    linkedAppUpdatedAt: linkedMeta?.updatedAt ?? null,
    emailOptOutAt: row.emailOptOutAt ? row.emailOptOutAt.toISOString() : null,
    notes: row.notes ?? null,
    details: safeParseProspectDetails(row.detailsJson),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getWriterProspectsAdmin(
  passcode: string
): Promise<
  | {
      authorized: true;
      prospects: WriterProspectRecord[];
      stats: WriterProspectStats;
    }
  | { authorized: false; error: string }
> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { authorized: false, error: 'Invalid admin passcode.' };
    }

    const [rawProspects, applications] = await Promise.all([
      prisma.writerProspect.findMany({
        orderBy: [{ createdAt: 'desc' }, { fullName: 'asc' }],
      }),
      prisma.writerApplication.findMany({
        orderBy: [{ isCompleted: 'desc' }, { updatedAt: 'desc' }],
        select: {
          id: true,
          fullName: true,
          email: true,
          whatsappPhone: true,
          isCompleted: true,
          status: true,
          currentPage: true,
          boyStoryText: true,
          aiFounderSearchText: true,
          videoUrl: true,
          schoolAgeProofUrl: true,
          emailOptOutAt: true,
          submittedAt: true,
          updatedAt: true,
        },
      }),
    ]);

    const appByEmail = new Map<string, (typeof applications)[number]>();
    const appByPhone = new Map<string, (typeof applications)[number]>();
    const optedOutAppEmails = new Set<string>();

    for (const app of applications) {
      const normEmail = (app.email || '').trim().toLowerCase();
      const normPhone = normalizePhoneForMatch(app.whatsappPhone);
      if (normEmail && !appByEmail.has(normEmail)) {
        appByEmail.set(normEmail, app);
      }
      if (normPhone && !appByPhone.has(normPhone)) {
        appByPhone.set(normPhone, app);
      }
      if (normEmail && (app.status === 'withdrawn' || app.emailOptOutAt !== null)) {
        optedOutAppEmails.add(normEmail);
      }
    }

    const now = new Date();
    const reconcileUpdates: Promise<unknown>[] = [];

    const reconciledProspects: WriterProspectRecord[] = rawProspects.map((row) => {
      const normEmail = (row.email || '').trim().toLowerCase();
      const normPhone = normalizePhoneForMatch(row.whatsappPhone);
      const matchedApp =
        (normEmail ? appByEmail.get(normEmail) : undefined) ||
        (normPhone ? appByPhone.get(normPhone) : undefined);

      let nextStatus = row.status;
      let nextLinkedId = row.linkedApplicationId;
      let nextOptOutAt = row.emailOptOutAt;

      if (normEmail && optedOutAppEmails.has(normEmail) && row.status !== 'opted_out') {
        nextStatus = 'opted_out';
        nextOptOutAt = row.emailOptOutAt ?? now;
        reconcileUpdates.push(
          prisma.writerProspect.update({
            where: { id: row.id },
            data: { status: 'opted_out', emailOptOutAt: nextOptOutAt },
          })
        );
      } else if (
        matchedApp &&
        row.status !== 'opted_out' &&
        row.emailOptOutAt === null &&
        (row.status !== 'applied' || row.linkedApplicationId !== matchedApp.id)
      ) {
        nextStatus = 'applied';
        nextLinkedId = matchedApp.id;
        reconcileUpdates.push(
          prisma.writerProspect.update({
            where: { id: row.id },
            data: {
              status: 'applied',
              linkedApplicationId: matchedApp.id,
            },
          })
        );
      }

      const linkedMeta = matchedApp
        ? {
            state: (matchedApp.isCompleted ? 'completed' : 'draft') as 'draft' | 'completed',
            status: (VALID_STATUSES.has(matchedApp.status as WriterApplicationStatus)
              ? matchedApp.status
              : matchedApp.isCompleted
                ? 'new'
                : 'draft') as WriterApplicationStatus,
            stageLabel: matchedApp.isCompleted
              ? 'Completed Application'
              : classifyDraftDropOff(matchedApp).label,
            updatedAt: (matchedApp.submittedAt || matchedApp.updatedAt).toISOString(),
          }
        : {
            state: 'none' as const,
            status: null,
            stageLabel: null,
            updatedAt: null,
          };

      return serializeProspect(
        {
          ...row,
          status: nextStatus,
          linkedApplicationId: nextLinkedId,
          emailOptOutAt: nextOptOutAt,
        },
        linkedMeta
      );
    });

    if (reconcileUpdates.length > 0) {
      await Promise.allSettled(reconcileUpdates);
    }

    const bySourceCsv: Record<string, number> = {};
    let pending = 0;
    let invited = 0;
    let applied = 0;
    let startedDraft = 0;
    let completedApp = 0;
    let archived = 0;
    let optedOut = 0;
    let waSent = 0;

    for (const p of reconciledProspects) {
      bySourceCsv[p.sourceCsv] = (bySourceCsv[p.sourceCsv] || 0) + 1;
      if (p.waSentAt) waSent += 1;
      if (p.linkedAppState === 'completed') completedApp += 1;
      else if (p.linkedAppState === 'draft') startedDraft += 1;
      switch (p.status) {
        case 'pending':
          pending += 1;
          break;
        case 'invited':
          invited += 1;
          break;
        case 'applied':
          applied += 1;
          break;
        case 'archived':
          archived += 1;
          break;
        case 'opted_out':
          optedOut += 1;
          break;
      }
    }

    return {
      authorized: true,
      prospects: reconciledProspects,
      stats: {
        total: reconciledProspects.length,
        pending,
        invited,
        applied,
        startedDraft,
        completedApp,
        archived,
        optedOut,
        waSent,
        bySourceCsv,
      },
    };
  } catch (error) {
    console.error('Error loading writer prospects admin:', error);
    return {
      authorized: false,
      error: 'Failed to load past leads.',
    };
  }
}

export async function sendBatchProspectApplyInvites(
  passcode: string,
  prospectIds: string[],
  maxBatch: number = 50,
  meetingOptions?: {
    meetingLink?: string;
    meetingTime?: string;
  }
): Promise<{
  success: boolean;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
  errors: string[];
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Invalid admin passcode.',
      };
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Email delivery (RESEND_API_KEY) is not configured on this server.',
      };
    }

    const cleanIds = Array.from(
      new Set((prospectIds || []).map((id) => (id || '').trim()).filter(Boolean))
    );
    if (cleanIds.length === 0) {
      return {
        success: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        errors: [],
        error: 'Select at least one lead to invite.',
      };
    }

    const effectiveCap = Math.min(100, Math.max(1, Math.round(Number(maxBatch) || 50)));

    const [rows, applications, optedOutEmails] = await Promise.all([
      prisma.writerProspect.findMany({
        where: { id: { in: cleanIds } },
      }),
      prisma.writerApplication.findMany({
        select: { id: true, email: true, whatsappPhone: true },
      }),
      getOptedOutEmailSet(),
    ]);

    const appByEmail = new Map<string, string>();
    const appByPhone = new Map<string, string>();
    for (const app of applications) {
      const e = (app.email || '').trim().toLowerCase();
      const p = normalizePhoneForMatch(app.whatsappPhone);
      if (e && !appByEmail.has(e)) appByEmail.set(e, app.id);
      if (p && !appByPhone.has(p)) appByPhone.set(p, app.id);
    }

    const rowById = new Map(rows.map((r) => [r.id, r]));
    const orderedRows = cleanIds
      .map((id) => rowById.get(id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));

    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'FoodNerve <onboarding@resend.dev>';
    const resend = new Resend(apiKey);
    const cooldown10m = Date.now() - 10 * 60 * 1000;
    const seenEmails = new Set<string>();

    let skippedCount = cleanIds.length - orderedRows.length;
    const targets: BulkEmailTarget[] = [];
    const autoAppliedUpdates: Promise<unknown>[] = [];

    for (const row of orderedRows) {
      if (
        row.status === 'applied' ||
        row.status === 'archived' ||
        row.status === 'opted_out' ||
        row.emailOptOutAt !== null
      ) {
        skippedCount += 1;
        continue;
      }

      const cleanEmail = (row.email || '').trim();
      const normEmail = cleanEmail.toLowerCase();
      if (!cleanEmail || !isValidEmail(cleanEmail) || optedOutEmails.has(normEmail) || seenEmails.has(normEmail)) {
        skippedCount += 1;
        continue;
      }

      const normPhone = normalizePhoneForMatch(row.whatsappPhone);
      const matchedAppId = appByEmail.get(normEmail) || (normPhone ? appByPhone.get(normPhone) : undefined);
      if (matchedAppId) {
        skippedCount += 1;
        autoAppliedUpdates.push(
          prisma.writerProspect.update({
            where: { id: row.id },
            data: { status: 'applied', linkedApplicationId: matchedAppId },
          })
        );
        continue;
      }

      if (row.inviteSentAt && row.inviteSentAt.getTime() >= cooldown10m) {
        skippedCount += 1;
        continue;
      }

      if (targets.length >= effectiveCap) {
        skippedCount += 1;
        continue;
      }

      seenEmails.add(normEmail);

      let token = (row.optOutToken || '').trim();
      if (!token) {
        token = crypto.randomBytes(16).toString('hex');
        await prisma.writerProspect.update({
          where: { id: row.id },
          data: { optOutToken: token },
        });
      }

      const optOutUrl = buildProspectOptOutUrl(row.id, token);
      // Primary /writers CTA + dynamic Sun/Tue 8-9 PM WAT live Q&A link
      const { subject, html, text } = buildProspectApplyInviteEmail({
        fullName: row.fullName,
        sourceCsv: row.sourceCsv,
        optOutUrl,
        meetingLink: meetingOptions?.meetingLink,
        meetingTime: meetingOptions?.meetingTime,
      });

      targets.push({
        id: row.id,
        to: cleanEmail,
        subject,
        html,
        text,
        headers: buildOptOutHeaders(optOutUrl),
      });
    }

    if (autoAppliedUpdates.length > 0) {
      await Promise.allSettled(autoAppliedUpdates);
    }

    const { sentTargets, failedCount, errors } = await sendResendBatchChunked(
      resend,
      fromEmail,
      targets
    );

    if (sentTargets.length > 0) {
      await prisma.writerProspect.updateMany({
        where: { id: { in: sentTargets.map((t) => t.id) } },
        data: {
          status: 'invited',
          inviteSentAt: new Date(),
          inviteCount: { increment: 1 },
        },
      });
    }

    const sentCount = sentTargets.length;
    revalidatePath('/innovations/writers/review');

    return {
      success: sentCount > 0 || failedCount === 0,
      sentCount,
      skippedCount,
      failedCount,
      errors,
    };
  } catch (error) {
    console.error('Error sending batch prospect apply invites:', error);
    return {
      success: false,
      sentCount: 0,
      skippedCount: 0,
      failedCount: 0,
      errors: [],
      error: 'Unexpected error sending apply invites.',
    };
  }
}

export async function markProspectWhatsAppSentAdmin(
  passcode: string,
  prospectId: string
): Promise<{
  success: boolean;
  waSentAt?: string;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (prospectId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Prospect ID is required.' };
    }

    const now = new Date();
    await prisma.writerProspect.update({
      where: { id: cleanId },
      data: { waSentAt: now },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      waSentAt: now.toISOString(),
    };
  } catch (error) {
    console.error('Error marking prospect WhatsApp sent:', error);
    return {
      success: false,
      error: 'Failed to save WhatsApp sent status.',
    };
  }
}

export async function archiveProspectAdmin(
  passcode: string,
  prospectId: string,
  reason?: string
): Promise<{
  success: boolean;
  status?: WriterProspectStatus;
  notes?: string | null;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (prospectId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Prospect ID is required.' };
    }

    const cleanReason = (reason || '').trim().slice(0, 240);
    const updated = await prisma.writerProspect.update({
      where: { id: cleanId },
      data: {
        status: 'archived',
        ...(cleanReason ? { notes: cleanReason } : {}),
      },
      select: { notes: true },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      status: 'archived',
      notes: updated.notes ?? null,
    };
  } catch (error) {
    console.error('Error archiving writer prospect:', error);
    return {
      success: false,
      error: 'Failed to archive lead.',
    };
  }
}

export async function unarchiveProspectAdmin(
  passcode: string,
  prospectId: string
): Promise<{
  success: boolean;
  status?: WriterProspectStatus;
  error?: string;
}> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { success: false, error: 'Invalid admin passcode.' };
    }

    const cleanId = (prospectId || '').trim();
    if (!cleanId) {
      return { success: false, error: 'Prospect ID is required.' };
    }

    const existing = await prisma.writerProspect.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        inviteCount: true,
        inviteSentAt: true,
        linkedApplicationId: true,
        emailOptOutAt: true,
      },
    });

    if (!existing) {
      return { success: false, error: 'Lead not found.' };
    }

    const restoredStatus: WriterProspectStatus = existing.emailOptOutAt
      ? 'opted_out'
      : existing.linkedApplicationId
        ? 'applied'
        : existing.inviteSentAt || existing.inviteCount > 0
          ? 'invited'
          : 'pending';

    await prisma.writerProspect.update({
      where: { id: existing.id },
      data: { status: restoredStatus },
    });

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      status: restoredStatus,
    };
  } catch (error) {
    console.error('Error unarchiving writer prospect:', error);
    return {
      success: false,
      error: 'Failed to restore archived lead.',
    };
  }
}

export async function getProspectOptOutContext(
  prospectId: string,
  token: string
): Promise<{
  found: boolean;
  firstName?: string;
  alreadyOptedOut?: boolean;
  notes?: string | null;
}> {
  try {
    const cleanId = (prospectId || '').trim();
    const cleanToken = (token || '').trim();
    if (!cleanId || !cleanToken) return { found: false };

    const row = await prisma.writerProspect.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        fullName: true,
        optOutToken: true,
        status: true,
        emailOptOutAt: true,
        notes: true,
      },
    });

    if (!row || !row.optOutToken || row.optOutToken !== cleanToken) {
      return { found: false };
    }

    const firstName = (row.fullName || '').trim().split(/\s+/)[0] || undefined;
    const alreadyOptedOut = row.status === 'opted_out' || row.emailOptOutAt !== null;

    return {
      found: true,
      firstName,
      alreadyOptedOut,
      notes: row.notes ?? null,
    };
  } catch (error) {
    console.error('Error loading prospect opt-out context:', error);
    return { found: false };
  }
}

export async function optOutWriterProspect(input: {
  prospectId: string;
  token: string;
  reasonCode?: string;
  customNote?: string;
}): Promise<{
  success: boolean;
  firstName?: string;
  alreadyOptedOut?: boolean;
  error?: string;
}> {
  try {
    const cleanId = (input.prospectId || '').trim();
    const cleanToken = (input.token || '').trim();
    if (!cleanId || !cleanToken) {
      return { success: false, error: 'We could not verify that unsubscribe link.' };
    }

    const row = await prisma.writerProspect.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        fullName: true,
        email: true,
        optOutToken: true,
        status: true,
        emailOptOutAt: true,
      },
    });

    if (!row || !row.optOutToken || row.optOutToken !== cleanToken) {
      return { success: false, error: 'We could not verify that unsubscribe link.' };
    }

    const firstName = (row.fullName || '').trim().split(/\s+/)[0] || undefined;
    const wasAlreadyOptedOut = row.status === 'opted_out' || row.emailOptOutAt !== null;
    const reasonCode = (input.reasonCode || '').trim();
    const cleanNote = (input.customNote || '').trim().slice(0, 140);
    const storedNotes = reasonCode
      ? cleanNote
        ? `${reasonCode}: ${cleanNote}`
        : reasonCode
      : cleanNote || 'opted_out_via_link';

    const now = new Date();
    const normEmail = (row.email || '').trim().toLowerCase();

    await prisma.writerProspect.update({
      where: { id: row.id },
      data: {
        status: 'opted_out',
        emailOptOutAt: now,
        notes: storedNotes,
      },
    });

    if (normEmail) {
      await prisma.writerApplication.updateMany({
        where: {
          email: normEmail,
          status: { notIn: ['on_site', 'retained'] },
          emailOptOutAt: null,
        },
        data: { emailOptOutAt: now },
      });
    }

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      firstName,
      alreadyOptedOut: wasAlreadyOptedOut,
    };
  } catch (error) {
    console.error('Error opting out writer prospect:', error);
    return {
      success: false,
      error: 'Unable to unsubscribe right now. Please try again.',
    };
  }
}

const CALL_CHECKIN_UPGRADEABLE_STATUSES = new Set([
  'draft',
  'new',
  'reviewing',
  'invited',
]);

export async function checkInWriterCallAttendance(input: {
  fullName: string;
  email: string;
  whatsappPhone?: string;
  note?: string;
  sessionKey?: string;
  sessionLabel?: string;
}): Promise<{
  success: boolean;
  alreadyCheckedIn?: boolean;
  firstName?: string;
  sessionKey?: string;
  sessionLabel?: string;
  applicationState?: 'completed' | 'draft' | 'none';
  error?: string;
}> {
  try {
    const fullName = (input.fullName || '').trim().slice(0, 120);
    const normEmail = (input.email || '').trim().toLowerCase();
    const whatsappPhone = (input.whatsappPhone || '').trim().slice(0, 40);
    const note = (input.note || '').trim().slice(0, 280) || null;

    if (fullName.length < 2) {
      return { success: false, error: 'Please enter your full name.' };
    }
    if (!normEmail || !isValidEmail(normEmail)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }

    const currentSession = getCurrentCheckInSession();
    const sessionKey = (input.sessionKey || '').trim().slice(0, 32) || currentSession.sessionKey;
    const sessionLabel =
      (input.sessionLabel || '').trim().slice(0, 120) || currentSession.sessionLabel;

    const normPhone = normalizePhoneForMatch(whatsappPhone);

    const [existingAttendance, candidateApps, candidateProspect] = await Promise.all([
      prisma.writerCallAttendance.findUnique({
        where: { sessionKey_email: { sessionKey, email: normEmail } },
        select: { id: true },
      }),
      prisma.writerApplication.findMany({
        where: { email: normEmail },
        orderBy: [{ isCompleted: 'desc' }, { updatedAt: 'desc' }],
        take: 1,
        select: { id: true, isCompleted: true, status: true },
      }),
      prisma.writerProspect.findUnique({
        where: { email: normEmail },
        select: { id: true },
      }),
    ]);

    let matchedApp = candidateApps[0] ?? null;
    let matchedProspectId = candidateProspect?.id ?? null;

    // Fallback match by normalized WhatsApp phone when email wasn't found
    if ((!matchedApp || !matchedProspectId) && normPhone) {
      if (!matchedApp) {
        const recentApps = await prisma.writerApplication.findMany({
          orderBy: [{ isCompleted: 'desc' }, { updatedAt: 'desc' }],
          select: { id: true, whatsappPhone: true, isCompleted: true, status: true },
        });
        matchedApp =
          recentApps.find((a) => normalizePhoneForMatch(a.whatsappPhone) === normPhone) ?? null;
      }
      if (!matchedProspectId) {
        const allProspects = await prisma.writerProspect.findMany({
          select: { id: true, whatsappPhone: true },
        });
        matchedProspectId =
          allProspects.find((p) => normalizePhoneForMatch(p.whatsappPhone) === normPhone)?.id ??
          null;
      }
    }

    const now = new Date();
    await prisma.writerCallAttendance.upsert({
      where: { sessionKey_email: { sessionKey, email: normEmail } },
      create: {
        sessionKey,
        sessionLabel,
        fullName,
        email: normEmail,
        whatsappPhone,
        note,
        linkedApplicationId: matchedApp?.id ?? null,
        linkedProspectId: matchedProspectId,
        checkedInAt: now,
      },
      update: {
        fullName,
        ...(whatsappPhone ? { whatsappPhone } : {}),
        ...(note ? { note } : {}),
        linkedApplicationId: matchedApp?.id ?? undefined,
        linkedProspectId: matchedProspectId ?? undefined,
      },
    });

    if (matchedApp && CALL_CHECKIN_UPGRADEABLE_STATUSES.has(matchedApp.status)) {
      await prisma.writerApplication.update({
        where: { id: matchedApp.id },
        data: { status: 'joined_call' },
      });
    }

    revalidatePath('/innovations/writers/review');

    return {
      success: true,
      alreadyCheckedIn: Boolean(existingAttendance),
      firstName: fullName.split(/\s+/)[0] || fullName,
      sessionKey,
      sessionLabel,
      applicationState: matchedApp
        ? matchedApp.isCompleted
          ? 'completed'
          : 'draft'
        : 'none',
    };
  } catch (error) {
    console.error('Error recording writer call attendance:', error);
    return {
      success: false,
      error: 'Could not save your attendance right now. Please try again.',
    };
  }
}

export async function getWriterCallAttendancesAdmin(
  passcode: string
): Promise<
  | {
      authorized: true;
      attendances: WriterCallAttendanceRecord[];
      sessions: Array<{ sessionKey: string; sessionLabel: string; count: number }>;
    }
  | { authorized: false; error: string }
> {
  try {
    if (!passcode || passcode.trim() !== getWritersAdminPasscode()) {
      return { authorized: false, error: 'Invalid admin passcode.' };
    }

    const [rows, applications, prospects] = await Promise.all([
      prisma.writerCallAttendance.findMany({
        orderBy: [{ checkedInAt: 'desc' }],
      }),
      prisma.writerApplication.findMany({
        orderBy: [{ isCompleted: 'desc' }, { updatedAt: 'desc' }],
        select: {
          id: true,
          email: true,
          whatsappPhone: true,
          isCompleted: true,
          status: true,
          currentPage: true,
          boyStoryText: true,
          aiFounderSearchText: true,
          videoUrl: true,
          schoolAgeProofUrl: true,
        },
      }),
      prisma.writerProspect.findMany({
        select: { id: true, email: true, whatsappPhone: true },
      }),
    ]);

    const appById = new Map(applications.map((a) => [a.id, a]));
    const appByEmail = new Map<string, (typeof applications)[number]>();
    const appByPhone = new Map<string, (typeof applications)[number]>();
    for (const app of applications) {
      const e = (app.email || '').trim().toLowerCase();
      const p = normalizePhoneForMatch(app.whatsappPhone);
      if (e && !appByEmail.has(e)) appByEmail.set(e, app);
      if (p && !appByPhone.has(p)) appByPhone.set(p, app);
    }

    const prospectByEmail = new Map<string, string>();
    const prospectByPhone = new Map<string, string>();
    for (const pr of prospects) {
      const e = (pr.email || '').trim().toLowerCase();
      const p = normalizePhoneForMatch(pr.whatsappPhone);
      if (e && !prospectByEmail.has(e)) prospectByEmail.set(e, pr.id);
      if (p && !prospectByPhone.has(p)) prospectByPhone.set(p, pr.id);
    }

    const sessionMap = new Map<string, { sessionKey: string; sessionLabel: string; count: number }>();

    const attendances: WriterCallAttendanceRecord[] = rows.map((row) => {
      const normEmail = (row.email || '').trim().toLowerCase();
      const normPhone = normalizePhoneForMatch(row.whatsappPhone);
      const matchedApp =
        (row.linkedApplicationId ? appById.get(row.linkedApplicationId) : undefined) ||
        (normEmail ? appByEmail.get(normEmail) : undefined) ||
        (normPhone ? appByPhone.get(normPhone) : undefined);

      const matchedProspectId =
        row.linkedProspectId ||
        (normEmail ? prospectByEmail.get(normEmail) : undefined) ||
        (normPhone ? prospectByPhone.get(normPhone) : undefined) ||
        null;

      let pipelineStage: WriterCallAttendanceRecord['pipelineStage'] = 'guest';
      let pipelineLabel = 'New Guest (Not Applied Yet)';
      if (matchedApp) {
        if (matchedApp.isCompleted) {
          pipelineStage = 'completed';
          pipelineLabel = 'Completed Application';
        } else {
          pipelineStage = 'draft';
          pipelineLabel = `Draft · ${classifyDraftDropOff(matchedApp).label}`;
        }
      } else if (matchedProspectId) {
        pipelineStage = 'past_lead';
        pipelineLabel = 'Past Lead (Not Applied Yet)';
      }

      const existingSession = sessionMap.get(row.sessionKey);
      if (existingSession) {
        existingSession.count += 1;
      } else {
        sessionMap.set(row.sessionKey, {
          sessionKey: row.sessionKey,
          sessionLabel: row.sessionLabel || row.sessionKey,
          count: 1,
        });
      }

      return {
        id: row.id,
        sessionKey: row.sessionKey,
        sessionLabel: row.sessionLabel || row.sessionKey,
        fullName: row.fullName,
        email: row.email,
        whatsappPhone: row.whatsappPhone,
        note: row.note ?? null,
        linkedApplicationId: matchedApp?.id ?? row.linkedApplicationId ?? null,
        linkedProspectId: matchedProspectId,
        checkedInAt: row.checkedInAt.toISOString(),
        pipelineStage,
        pipelineLabel,
      };
    });

    const sessions = Array.from(sessionMap.values()).sort((a, b) =>
      b.sessionKey.localeCompare(a.sessionKey)
    );

    return {
      authorized: true,
      attendances,
      sessions,
    };
  } catch (error) {
    console.error('Error loading writer call attendances:', error);
    return {
      authorized: false,
      error: 'Failed to load call attendance.',
    };
  }
}
