'use server';

import crypto from 'crypto';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { Resend } from 'resend';
import { prisma } from '@/lib/db/client';
import { adminAuth } from '@/lib/firebase/admin';
import { verifySocietyAdmin } from '@/lib/actions/booksAndProjects';
import {
  AGREEMENT_VERSION,
  buildContributorChangesRequestedEmail,
  buildContributorChangesRequestedWhatsAppUrl,
  buildContributorInviteEmail,
  buildContributorInviteWhatsAppUrl,
  buildContributorInviteUrl,
  buildContributorVerifiedEmail,
  doesAccountNameMatchLegal,
  type ContributorOnboardingRecord,
  type ContributorOnboardingStatus,
  type ContributorPayoutMode,
  type ContributorWorkMode,
  type GovIdType,
} from '@/lib/contributors/contributorConstants';

const VALID_WORK_MODES = new Set<ContributorWorkMode>(['remote', 'on_site']);
const VALID_PAYOUT_MODES = new Set<ContributorPayoutMode>([
  'weekly_stipend',
  'per_deliverable',
  'volunteer',
]);
const VALID_GOV_ID_TYPES = new Set<Exclude<GovIdType, ''>>([
  'nin',
  'passport',
  'drivers_license',
  'voters_card',
]);
const VALID_STATUSES = new Set<ContributorOnboardingStatus>([
  'invited',
  'in_progress',
  'submitted',
  'changes_requested',
  'verified',
]);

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

function normalizeEmail(email: string): string {
  return (email || '').trim().toLowerCase();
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

function serializeRecord(row: {
  id: string;
  email: string;
  inviteToken: string;
  userId: string | null;
  writerApplicationId: string | null;
  fullName: string;
  whatsappPhone: string;
  workMode: string;
  payoutMode: string;
  payoutRateNote: string | null;
  invitedAt: Date;
  inviteEmailSentAt: Date | null;
  inviteWaSentAt: Date | null;
  acceptedAt: Date | null;
  agreementVersion: string;
  acceptedWorkForHire: boolean;
  acceptedNda: boolean;
  acceptedSourceHonesty: boolean;
  acceptedOnsiteRules: boolean;
  signedLegalName: string;
  signedAt: Date | null;
  signedIp: string | null;
  signedPdfUrl: string | null;
  schoolAgeProofUrl: string;
  govIdType: string;
  govIdNumber: string;
  govIdDocumentUrl: string;
  residentialAddress: string;
  nokName: string;
  nokRelationship: string;
  nokPhone: string;
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  accountMismatchNote: string | null;
  status: string;
  submittedAt: Date | null;
  verifiedAt: Date | null;
  verifiedById: string | null;
  adminReviewNote: string | null;
  createdAt: Date;
  updatedAt: Date;
}): ContributorOnboardingRecord {
  const workMode: ContributorWorkMode = VALID_WORK_MODES.has(
    row.workMode as ContributorWorkMode
  )
    ? (row.workMode as ContributorWorkMode)
    : 'remote';
  const payoutMode: ContributorPayoutMode = VALID_PAYOUT_MODES.has(
    row.payoutMode as ContributorPayoutMode
  )
    ? (row.payoutMode as ContributorPayoutMode)
    : 'per_deliverable';
  const govIdType: GovIdType = VALID_GOV_ID_TYPES.has(
    row.govIdType as Exclude<GovIdType, ''>
  )
    ? (row.govIdType as GovIdType)
    : '';
  const status: ContributorOnboardingStatus = VALID_STATUSES.has(
    row.status as ContributorOnboardingStatus
  )
    ? (row.status as ContributorOnboardingStatus)
    : 'invited';

  return {
    id: row.id,
    email: row.email,
    inviteToken: row.inviteToken,
    userId: row.userId,
    writerApplicationId: row.writerApplicationId,
    fullName: row.fullName,
    whatsappPhone: row.whatsappPhone,
    workMode,
    payoutMode,
    payoutRateNote: row.payoutRateNote,
    invitedAt: row.invitedAt.toISOString(),
    inviteEmailSentAt: row.inviteEmailSentAt
      ? row.inviteEmailSentAt.toISOString()
      : null,
    inviteWaSentAt: row.inviteWaSentAt
      ? row.inviteWaSentAt.toISOString()
      : null,
    acceptedAt: row.acceptedAt ? row.acceptedAt.toISOString() : null,
    agreementVersion: row.agreementVersion,
    acceptedWorkForHire: row.acceptedWorkForHire,
    acceptedNda: row.acceptedNda,
    acceptedSourceHonesty: row.acceptedSourceHonesty,
    acceptedOnsiteRules: row.acceptedOnsiteRules,
    signedLegalName: row.signedLegalName,
    signedAt: row.signedAt ? row.signedAt.toISOString() : null,
    signedIp: row.signedIp,
    signedPdfUrl: row.signedPdfUrl,
    schoolAgeProofUrl: row.schoolAgeProofUrl,
    govIdType,
    govIdNumber: row.govIdNumber,
    govIdDocumentUrl: row.govIdDocumentUrl,
    residentialAddress: row.residentialAddress,
    nokName: row.nokName,
    nokRelationship: row.nokRelationship,
    nokPhone: row.nokPhone,
    bankName: row.bankName,
    accountNumber: row.accountNumber,
    accountHolderName: row.accountHolderName,
    accountMismatchNote: row.accountMismatchNote,
    status,
    submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    verifiedById: row.verifiedById,
    adminReviewNote: row.adminReviewNote,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function resolveAuthenticatedUser(
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<
  | { ok: true; user: { id: string; firebaseUid: string; email: string; name: string; role: string } }
  | { ok: false; error: string }
> {
  let verifiedUid: string | null = null;
  let verifiedEmail: string | null = null;

  const trimmedToken = (idToken || '').trim();
  const trimmedFallbackUid = (fallbackUid || '').trim();

  if (trimmedToken) {
    try {
      const decoded = await adminAuth.verifyIdToken(trimmedToken);
      verifiedUid = typeof decoded.uid === 'string' ? decoded.uid : null;
      verifiedEmail =
        typeof decoded.email === 'string' ? decoded.email.toLowerCase().trim() : null;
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
    select: {
      id: true,
      firebaseUid: true,
      email: true,
      name: true,
      role: true,
    },
  });

  if (!user) {
    return { ok: false, error: 'Society user record not found.' };
  }

  return { ok: true, user };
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
    // headers() may throw outside Next.js request context (e.g. standalone test scripts)
  }
  return 'unknown';
}

// ============================================================
// 1. RECRUITER ACTIONS (/writers/review passcode auth)
// ============================================================

export interface InviteContributorInput {
  passcode: string;
  writerApplicationId?: string | null;
  fullName?: string;
  email?: string;
  whatsappPhone?: string;
  workMode: ContributorWorkMode;
  payoutMode: ContributorPayoutMode;
  payoutRateNote?: string | null;
  sendEmail?: boolean;
}

export async function inviteContributorFromWritersAdmin(
  input: InviteContributorInput
): Promise<{
  success: boolean;
  record?: ContributorOnboardingRecord;
  inviteUrl?: string;
  whatsappUrl?: string;
  emailSent?: boolean;
  emailError?: string;
  error?: string;
}> {
  if ((input.passcode || '').trim() !== getWritersAdminPasscode()) {
    return { success: false, error: 'Invalid admin passcode.' };
  }

  const workMode: ContributorWorkMode = VALID_WORK_MODES.has(input.workMode)
    ? input.workMode
    : 'remote';
  const payoutMode: ContributorPayoutMode = VALID_PAYOUT_MODES.has(
    input.payoutMode
  )
    ? input.payoutMode
    : 'per_deliverable';
  const payoutRateNote = (input.payoutRateNote || '').trim() || null;

  let linkedApp: {
    id: string;
    fullName: string;
    email: string;
    whatsappPhone: string;
    schoolAgeProofUrl: string;
    status: string;
  } | null = null;

  if (input.writerApplicationId?.trim()) {
    linkedApp = await prisma.writerApplication.findUnique({
      where: { id: input.writerApplicationId.trim() },
      select: {
        id: true,
        fullName: true,
        email: true,
        whatsappPhone: true,
        schoolAgeProofUrl: true,
        status: true,
      },
    });
    if (!linkedApp) {
      return { success: false, error: 'Writer application not found.' };
    }
  }

  const cleanEmail = normalizeEmail(input.email || linkedApp?.email || '');
  if (!cleanEmail || !isValidEmail(cleanEmail)) {
    return { success: false, error: 'A valid email address is required.' };
  }

  const cleanFullName = (input.fullName || linkedApp?.fullName || '').trim();
  const cleanPhone = (
    input.whatsappPhone ||
    linkedApp?.whatsappPhone ||
    ''
  ).trim();
  const proofUrl = (linkedApp?.schoolAgeProofUrl || '').trim();

  try {
    const existingByEmail = await prisma.contributorOnboarding.findUnique({
      where: { email: cleanEmail },
    });

    const existingByApp =
      !existingByEmail && linkedApp
        ? await prisma.contributorOnboarding.findUnique({
            where: { writerApplicationId: linkedApp.id },
          })
        : null;

    const existing = existingByEmail || existingByApp;
    const now = new Date();
    let row;

    if (existing) {
      row = await prisma.contributorOnboarding.update({
        where: { id: existing.id },
        data: {
          email: cleanEmail,
          writerApplicationId: linkedApp?.id || existing.writerApplicationId,
          fullName: cleanFullName || existing.fullName,
          whatsappPhone: cleanPhone || existing.whatsappPhone,
          schoolAgeProofUrl: existing.schoolAgeProofUrl || proofUrl,
          workMode,
          payoutMode,
          payoutRateNote,
        },
      });
    } else {
      row = await prisma.contributorOnboarding.create({
        data: {
          email: cleanEmail,
          inviteToken: crypto.randomBytes(18).toString('hex'),
          writerApplicationId: linkedApp?.id || null,
          fullName: cleanFullName,
          whatsappPhone: cleanPhone,
          schoolAgeProofUrl: proofUrl,
          workMode,
          payoutMode,
          payoutRateNote,
          invitedAt: now,
          status: 'invited',
        },
      });
    }

    if (linkedApp) {
      const nextStatus =
        linkedApp.status === 'retained'
          ? 'retained'
          : workMode === 'on_site'
            ? 'on_site'
            : linkedApp.status === 'on_site'
              ? 'on_site'
              : 'invited';
      if (nextStatus !== linkedApp.status) {
        await prisma.writerApplication.update({
          where: { id: linkedApp.id },
          data: { status: nextStatus },
        });
      }
    }

    const inviteUrl = buildContributorInviteUrl(row.inviteToken, row.email);
    const whatsappUrl = buildContributorInviteWhatsAppUrl({
      whatsappPhone: row.whatsappPhone,
      fullName: row.fullName,
      inviteUrl,
      workMode,
      payoutMode,
      payoutRateNote,
    });

    let emailSent = false;
    let emailError: string | undefined;

    if (input.sendEmail !== false) {
      const emailPayload = buildContributorInviteEmail({
        fullName: row.fullName,
        email: row.email,
        inviteUrl,
        workMode,
        payoutMode,
        payoutRateNote,
      });
      const sendRes = await sendEmailSafe({
        to: row.email,
        subject: emailPayload.subject,
        html: emailPayload.html,
        text: emailPayload.text,
      });
      emailSent = sendRes.emailSent;
      emailError = sendRes.emailError;

      if (emailSent) {
        row = await prisma.contributorOnboarding.update({
          where: { id: row.id },
          data: { inviteEmailSentAt: new Date() },
        });
      }
    }

    revalidatePath('/innovations/writers/review');
    return {
      success: true,
      record: serializeRecord(row),
      inviteUrl,
      whatsappUrl,
      emailSent,
      emailError,
    };
  } catch (error: unknown) {
    console.error('inviteContributorFromWritersAdmin error:', error);
    const message =
      error instanceof Error ? error.message : 'Unable to send invite.';
    return { success: false, error: message };
  }
}

export async function markContributorInviteWaSentAdmin(
  passcode: string,
  onboardingId: string
): Promise<{
  success: boolean;
  record?: ContributorOnboardingRecord;
  error?: string;
}> {
  if ((passcode || '').trim() !== getWritersAdminPasscode()) {
    return { success: false, error: 'Invalid admin passcode.' };
  }
  const cleanId = (onboardingId || '').trim();
  if (!cleanId) {
    return { success: false, error: 'Missing onboarding ID.' };
  }

  try {
    const updated = await prisma.contributorOnboarding.update({
      where: { id: cleanId },
      data: { inviteWaSentAt: new Date() },
    });
    revalidatePath('/innovations/writers/review');
    return { success: true, record: serializeRecord(updated) };
  } catch (error: unknown) {
    console.error('markContributorInviteWaSentAdmin error:', error);
    return { success: false, error: 'Unable to mark WhatsApp invite as sent.' };
  }
}

// ============================================================
// 2. CONTRIBUTOR SELF-SERVICE ACTIONS (/profile?block=compliance)
// ============================================================

export interface ContributorOnboardingFormInput {
  fullName?: string;
  whatsappPhone?: string;
  acceptedWorkForHire?: boolean;
  acceptedNda?: boolean;
  acceptedSourceHonesty?: boolean;
  acceptedOnsiteRules?: boolean;
  signedLegalName?: string;
  signedPdfUrl?: string | null;
  schoolAgeProofUrl?: string;
  govIdType?: GovIdType;
  govIdNumber?: string;
  govIdDocumentUrl?: string;
  residentialAddress?: string;
  nokName?: string;
  nokRelationship?: string;
  nokPhone?: string;
  bankName?: string;
  accountNumber?: string;
  accountHolderName?: string;
  accountMismatchNote?: string | null;
  reopenForEdit?: boolean;
}

async function findAndLinkOnboardingForUser(user: {
  id: string;
  email: string;
  name: string;
}) {
  const emailLower = normalizeEmail(user.email);
  let row = await prisma.contributorOnboarding.findFirst({
    where: {
      OR: [{ userId: user.id }, { email: emailLower }],
    },
  });

  if (!row) return null;

  const updates: Record<string, unknown> = {};
  if (!row.userId) {
    updates.userId = user.id;
  }
  if (!row.acceptedAt) {
    updates.acceptedAt = new Date();
  }
  if (row.status === 'invited') {
    updates.status = 'in_progress';
  }
  if (!row.fullName && user.name) {
    updates.fullName = user.name;
  }

  if (row.writerApplicationId && (!row.schoolAgeProofUrl || !row.whatsappPhone)) {
    const app = await prisma.writerApplication.findUnique({
      where: { id: row.writerApplicationId },
      select: { schoolAgeProofUrl: true, whatsappPhone: true, fullName: true },
    });
    if (app) {
      if (!row.schoolAgeProofUrl && app.schoolAgeProofUrl) {
        updates.schoolAgeProofUrl = app.schoolAgeProofUrl;
      }
      if (!row.whatsappPhone && app.whatsappPhone) {
        updates.whatsappPhone = app.whatsappPhone;
      }
      if (!row.fullName && app.fullName) {
        updates.fullName = app.fullName;
      }
    }
  }

  if (Object.keys(updates).length > 0) {
    row = await prisma.contributorOnboarding.update({
      where: { id: row.id },
      data: updates,
    });
  }

  return row;
}

export async function getMyContributorOnboarding(
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  record: ContributorOnboardingRecord | null;
  error?: string;
}> {
  const authRes = await resolveAuthenticatedUser(idToken, fallbackUid);
  if ('error' in authRes) {
    return { success: false, record: null, error: authRes.error };
  }

  try {
    const row = await findAndLinkOnboardingForUser(authRes.user);
    return {
      success: true,
      record: row ? serializeRecord(row) : null,
    };
  } catch (error: unknown) {
    console.error('getMyContributorOnboarding error:', error);
    return {
      success: false,
      record: null,
      error: 'Unable to load onboarding record.',
    };
  }
}

export async function saveMyContributorOnboardingDraft(
  input: ContributorOnboardingFormInput,
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  record?: ContributorOnboardingRecord;
  error?: string;
}> {
  const authRes = await resolveAuthenticatedUser(idToken, fallbackUid);
  if ('error' in authRes) {
    return { success: false, error: authRes.error };
  }

  try {
    const existing = await findAndLinkOnboardingForUser(authRes.user);
    if (!existing) {
      return {
        success: false,
        error: 'No contributor onboarding record found for your account.',
      };
    }

    if (existing.status === 'verified' && !input.reopenForEdit) {
      return {
        success: false,
        error:
          'Your file is already verified. Choose Update Details & Re-Verify to make changes.',
      };
    }

    const nextGovIdType =
      input.govIdType !== undefined
        ? VALID_GOV_ID_TYPES.has(input.govIdType as Exclude<GovIdType, ''>)
          ? input.govIdType
          : ''
        : existing.govIdType;

    const nextStatus =
      existing.status === 'invited' ||
      (existing.status === 'verified' && input.reopenForEdit)
        ? 'in_progress'
        : existing.status;

    const updated = await prisma.contributorOnboarding.update({
      where: { id: existing.id },
      data: {
        userId: existing.userId || authRes.user.id,
        fullName:
          input.fullName !== undefined
            ? input.fullName.trim()
            : existing.fullName,
        whatsappPhone:
          input.whatsappPhone !== undefined
            ? input.whatsappPhone.trim()
            : existing.whatsappPhone,
        acceptedWorkForHire:
          input.acceptedWorkForHire !== undefined
            ? Boolean(input.acceptedWorkForHire)
            : existing.acceptedWorkForHire,
        acceptedNda:
          input.acceptedNda !== undefined
            ? Boolean(input.acceptedNda)
            : existing.acceptedNda,
        acceptedSourceHonesty:
          input.acceptedSourceHonesty !== undefined
            ? Boolean(input.acceptedSourceHonesty)
            : existing.acceptedSourceHonesty,
        acceptedOnsiteRules:
          input.acceptedOnsiteRules !== undefined
            ? Boolean(input.acceptedOnsiteRules)
            : existing.acceptedOnsiteRules,
        signedLegalName:
          input.signedLegalName !== undefined
            ? input.signedLegalName.trim()
            : existing.signedLegalName,
        signedPdfUrl:
          input.signedPdfUrl !== undefined
            ? input.signedPdfUrl?.trim() || null
            : existing.signedPdfUrl,
        schoolAgeProofUrl:
          input.schoolAgeProofUrl !== undefined
            ? input.schoolAgeProofUrl.trim()
            : existing.schoolAgeProofUrl,
        govIdType: nextGovIdType,
        govIdNumber:
          input.govIdNumber !== undefined
            ? input.govIdNumber.trim()
            : existing.govIdNumber,
        govIdDocumentUrl:
          input.govIdDocumentUrl !== undefined
            ? input.govIdDocumentUrl.trim()
            : existing.govIdDocumentUrl,
        residentialAddress:
          input.residentialAddress !== undefined
            ? input.residentialAddress.trim()
            : existing.residentialAddress,
        nokName:
          input.nokName !== undefined ? input.nokName.trim() : existing.nokName,
        nokRelationship:
          input.nokRelationship !== undefined
            ? input.nokRelationship.trim()
            : existing.nokRelationship,
        nokPhone:
          input.nokPhone !== undefined
            ? input.nokPhone.trim()
            : existing.nokPhone,
        bankName:
          input.bankName !== undefined
            ? input.bankName.trim()
            : existing.bankName,
        accountNumber:
          input.accountNumber !== undefined
            ? input.accountNumber.replace(/\D/g, '').slice(0, 10)
            : existing.accountNumber,
        accountHolderName:
          input.accountHolderName !== undefined
            ? input.accountHolderName.trim()
            : existing.accountHolderName,
        accountMismatchNote:
          input.accountMismatchNote !== undefined
            ? input.accountMismatchNote?.trim() || null
            : existing.accountMismatchNote,
        status: nextStatus,
        agreementVersion: AGREEMENT_VERSION,
      },
    });

    return { success: true, record: serializeRecord(updated) };
  } catch (error: unknown) {
    console.error('saveMyContributorOnboardingDraft error:', error);
    return { success: false, error: 'Unable to save draft right now.' };
  }
}

export async function submitMyContributorOnboarding(
  input: ContributorOnboardingFormInput,
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  record?: ContributorOnboardingRecord;
  error?: string;
}> {
  const authRes = await resolveAuthenticatedUser(idToken, fallbackUid);
  if ('error' in authRes) {
    return { success: false, error: authRes.error };
  }

  try {
    const existing = await findAndLinkOnboardingForUser(authRes.user);
    if (!existing) {
      return {
        success: false,
        error: 'No contributor onboarding record found for your account.',
      };
    }

    const acceptedWorkForHire = Boolean(
      input.acceptedWorkForHire ?? existing.acceptedWorkForHire
    );
    const acceptedNda = Boolean(input.acceptedNda ?? existing.acceptedNda);
    const acceptedSourceHonesty = Boolean(
      input.acceptedSourceHonesty ?? existing.acceptedSourceHonesty
    );
    const acceptedOnsiteRules = Boolean(
      input.acceptedOnsiteRules ?? existing.acceptedOnsiteRules
    );
    const signedLegalName = (
      input.signedLegalName ?? existing.signedLegalName
    ).trim();
    const signedPdfUrl =
      input.signedPdfUrl !== undefined
        ? input.signedPdfUrl?.trim() || null
        : existing.signedPdfUrl;
    const schoolAgeProofUrl = (
      input.schoolAgeProofUrl ?? existing.schoolAgeProofUrl
    ).trim();
    const govIdType = (input.govIdType ?? existing.govIdType).trim();
    const govIdNumber = (input.govIdNumber ?? existing.govIdNumber).trim();
    const govIdDocumentUrl = (
      input.govIdDocumentUrl ?? existing.govIdDocumentUrl
    ).trim();
    const residentialAddress = (
      input.residentialAddress ?? existing.residentialAddress
    ).trim();
    const nokName = (input.nokName ?? existing.nokName).trim();
    const nokRelationship = (
      input.nokRelationship ?? existing.nokRelationship
    ).trim();
    const nokPhone = (input.nokPhone ?? existing.nokPhone).trim();
    const bankName = (input.bankName ?? existing.bankName).trim();
    const accountNumber = (
      input.accountNumber ?? existing.accountNumber
    ).trim();
    const accountHolderName = (
      input.accountHolderName ?? existing.accountHolderName
    ).trim();
    const accountMismatchNote = (
      input.accountMismatchNote ?? existing.accountMismatchNote ?? ''
    ).trim();

    if (!acceptedWorkForHire || !acceptedNda || !acceptedSourceHonesty) {
      return {
        success: false,
        error:
          'Please tick all three required agreement clauses before submitting.',
      };
    }
    if (existing.workMode === 'on_site' && !acceptedOnsiteRules) {
      return {
        success: false,
        error:
          'On-site contributors must accept the House Rules & Camera Consent clause.',
      };
    }
    if (signedLegalName.length < 3) {
      return {
        success: false,
        error: 'Please type your full legal name to sign the agreement.',
      };
    }
    if (!VALID_GOV_ID_TYPES.has(govIdType as Exclude<GovIdType, ''>)) {
      return {
        success: false,
        error: 'Please pick a valid government ID type.',
      };
    }
    if (!govIdNumber) {
      return {
        success: false,
        error: 'Please enter your government ID number.',
      };
    }
    if (!govIdDocumentUrl) {
      return {
        success: false,
        error: 'Please upload a photo or PDF of your government ID.',
      };
    }
    if (!residentialAddress) {
      return {
        success: false,
        error: 'Please enter your residential address.',
      };
    }
    if (!nokName || !nokRelationship || !nokPhone) {
      return {
        success: false,
        error:
          'Please fill in Next-of-Kin name, relationship, and phone number.',
      };
    }

    if (existing.payoutMode !== 'volunteer') {
      if (!bankName) {
        return {
          success: false,
          error: 'Please pick your bank or fintech name for payouts.',
        };
      }
      if (!/^\d{10}$/.test(accountNumber)) {
        return {
          success: false,
          error: 'Bank account number (NUBAN) must be exactly 10 digits.',
        };
      }
      if (!accountHolderName) {
        return {
          success: false,
          error: 'Please enter the account holder name on the bank account.',
        };
      }
      if (
        !doesAccountNameMatchLegal(accountHolderName, signedLegalName) &&
        !accountMismatchNote
      ) {
        return {
          success: false,
          error:
            'Your bank account name differs from your legal name. Please add a short note explaining why.',
        };
      }
    }

    const signedIp = await getClientIp();
    const now = new Date();

    const updated = await prisma.contributorOnboarding.update({
      where: { id: existing.id },
      data: {
        userId: existing.userId || authRes.user.id,
        fullName:
          input.fullName !== undefined && input.fullName.trim()
            ? input.fullName.trim()
            : existing.fullName || signedLegalName,
        whatsappPhone:
          input.whatsappPhone !== undefined
            ? input.whatsappPhone.trim()
            : existing.whatsappPhone,
        agreementVersion: AGREEMENT_VERSION,
        acceptedWorkForHire,
        acceptedNda,
        acceptedSourceHonesty,
        acceptedOnsiteRules,
        signedLegalName,
        signedAt: now,
        signedIp,
        signedPdfUrl,
        schoolAgeProofUrl,
        govIdType,
        govIdNumber,
        govIdDocumentUrl,
        residentialAddress,
        nokName,
        nokRelationship,
        nokPhone,
        bankName: existing.payoutMode === 'volunteer' ? '' : bankName,
        accountNumber: existing.payoutMode === 'volunteer' ? '' : accountNumber,
        accountHolderName:
          existing.payoutMode === 'volunteer' ? '' : accountHolderName,
        accountMismatchNote:
          existing.payoutMode === 'volunteer'
            ? null
            : accountMismatchNote || null,
        status: 'submitted',
        submittedAt: now,
        adminReviewNote: null,
      },
    });

    return { success: true, record: serializeRecord(updated) };
  } catch (error: unknown) {
    console.error('submitMyContributorOnboarding error:', error);
    return { success: false, error: 'Unable to submit onboarding file.' };
  }
}

// ============================================================
// 3. SOCIETY ORG ADMIN ACTIONS (/profile OrgFrontstage Block 06)
// ============================================================

export interface ContributorOnboardingAdminSummary {
  total: number;
  invited: number;
  inProgress: number;
  submitted: number;
  changesRequested: number;
  verified: number;
  remoteCount: number;
  onsiteCount: number;
  weeklyStipendCount: number;
  perDeliverableCount: number;
  volunteerCount: number;
}

export async function getContributorOnboardingsOrgAdmin(
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  records: ContributorOnboardingRecord[];
  summary: ContributorOnboardingAdminSummary;
  error?: string;
}> {
  const emptySummary: ContributorOnboardingAdminSummary = {
    total: 0,
    invited: 0,
    inProgress: 0,
    submitted: 0,
    changesRequested: 0,
    verified: 0,
    remoteCount: 0,
    onsiteCount: 0,
    weeklyStipendCount: 0,
    perDeliverableCount: 0,
    volunteerCount: 0,
  };

  const adminRes = await verifySocietyAdmin(idToken, fallbackUid);
  if (!adminRes.ok) {
    return {
      success: false,
      records: [],
      summary: emptySummary,
      error: adminRes.error,
    };
  }

  try {
    const rows = await prisma.contributorOnboarding.findMany({
      orderBy: [{ updatedAt: 'desc' }],
    });

    const records = rows.map(serializeRecord);
    const summary: ContributorOnboardingAdminSummary = { ...emptySummary };
    summary.total = records.length;

    for (const r of records) {
      if (r.status === 'invited') summary.invited += 1;
      else if (r.status === 'in_progress') summary.inProgress += 1;
      else if (r.status === 'submitted') summary.submitted += 1;
      else if (r.status === 'changes_requested') summary.changesRequested += 1;
      else if (r.status === 'verified') summary.verified += 1;

      if (r.workMode === 'on_site') summary.onsiteCount += 1;
      else summary.remoteCount += 1;

      if (r.payoutMode === 'weekly_stipend') summary.weeklyStipendCount += 1;
      else if (r.payoutMode === 'volunteer') summary.volunteerCount += 1;
      else summary.perDeliverableCount += 1;
    }

    return { success: true, records, summary };
  } catch (error: unknown) {
    console.error('getContributorOnboardingsOrgAdmin error:', error);
    return {
      success: false,
      records: [],
      summary: emptySummary,
      error: 'Unable to load contributor onboarding records.',
    };
  }
}

export async function reviewContributorOnboardingOrgAdmin(
  input: {
    onboardingId: string;
    decision: 'verified' | 'changes_requested';
    adminReviewNote?: string | null;
  },
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  record?: ContributorOnboardingRecord;
  emailSent?: boolean;
  emailError?: string;
  whatsappUrl?: string;
  error?: string;
}> {
  const adminRes = await verifySocietyAdmin(idToken, fallbackUid);
  if (!adminRes.ok) {
    return { success: false, error: adminRes.error };
  }

  const onboardingId = (input.onboardingId || '').trim();
  if (!onboardingId) {
    return { success: false, error: 'Missing onboarding ID.' };
  }

  const existing = await prisma.contributorOnboarding.findUnique({
    where: { id: onboardingId },
  });
  if (!existing) {
    return { success: false, error: 'Onboarding record not found.' };
  }

  if (input.decision === 'changes_requested') {
    const note = (input.adminReviewNote || '').trim();
    if (!note) {
      return {
        success: false,
        error: 'Please enter a short review note explaining what to fix.',
      };
    }

    try {
      const updated = await prisma.contributorOnboarding.update({
        where: { id: existing.id },
        data: {
          status: 'changes_requested',
          adminReviewNote: note,
          verifiedAt: null,
          verifiedById: null,
        },
      });

      const emailPayload = buildContributorChangesRequestedEmail({
        fullName: updated.fullName || updated.signedLegalName,
        adminReviewNote: note,
      });
      const sendRes = await sendEmailSafe({
        to: updated.email,
        subject: emailPayload.subject,
        html: emailPayload.html,
        text: emailPayload.text,
      });

      const whatsappUrl = buildContributorChangesRequestedWhatsAppUrl({
        whatsappPhone: updated.whatsappPhone,
        fullName: updated.fullName || updated.signedLegalName,
        adminReviewNote: note,
      });

      return {
        success: true,
        record: serializeRecord(updated),
        emailSent: sendRes.emailSent,
        emailError: sendRes.emailError,
        whatsappUrl,
      };
    } catch (error: unknown) {
      console.error('reviewContributorOnboardingOrgAdmin error:', error);
      return { success: false, error: 'Unable to save change request.' };
    }
  }

  if (input.decision === 'verified') {
    try {
      const now = new Date();
      const updated = await prisma.contributorOnboarding.update({
        where: { id: existing.id },
        data: {
          status: 'verified',
          verifiedAt: now,
          verifiedById: adminRes.user.id,
          adminReviewNote: null,
        },
      });

      if (updated.userId) {
        await prisma.user.update({
          where: { id: updated.userId },
          data: {
            hasKYC: true,
            verified: true,
            verifiedAt: now,
          },
        });
      }

      const serialized = serializeRecord(updated);
      const emailPayload = buildContributorVerifiedEmail({
        fullName: serialized.fullName || serialized.signedLegalName,
        payoutMode: serialized.payoutMode,
      });
      const sendRes = await sendEmailSafe({
        to: serialized.email,
        subject: emailPayload.subject,
        html: emailPayload.html,
        text: emailPayload.text,
      });

      return {
        success: true,
        record: serialized,
        emailSent: sendRes.emailSent,
        emailError: sendRes.emailError,
      };
    } catch (error: unknown) {
      console.error('reviewContributorOnboardingOrgAdmin error:', error);
      return { success: false, error: 'Unable to verify contributor.' };
    }
  }

  return { success: false, error: 'Invalid review decision.' };
}

export async function updateContributorTermsOrgAdmin(
  input: {
    onboardingId: string;
    workMode: ContributorWorkMode;
    payoutMode: ContributorPayoutMode;
    payoutRateNote?: string | null;
  },
  idToken?: string | null,
  fallbackUid?: string | null
): Promise<{
  success: boolean;
  record?: ContributorOnboardingRecord;
  error?: string;
}> {
  const adminRes = await verifySocietyAdmin(idToken, fallbackUid);
  if (!adminRes.ok) {
    return { success: false, error: adminRes.error };
  }

  const onboardingId = (input.onboardingId || '').trim();
  if (!onboardingId) {
    return { success: false, error: 'Missing onboarding ID.' };
  }

  if (!VALID_WORK_MODES.has(input.workMode)) {
    return { success: false, error: 'Invalid work mode.' };
  }
  if (!VALID_PAYOUT_MODES.has(input.payoutMode)) {
    return { success: false, error: 'Invalid payout mode.' };
  }

  try {
    const updated = await prisma.contributorOnboarding.update({
      where: { id: onboardingId },
      data: {
        workMode: input.workMode,
        payoutMode: input.payoutMode,
        payoutRateNote: (input.payoutRateNote || '').trim() || null,
      },
    });
    return { success: true, record: serializeRecord(updated) };
  } catch (error: unknown) {
    console.error('updateContributorTermsOrgAdmin error:', error);
    return { success: false, error: 'Unable to update contributor terms.' };
  }
}
