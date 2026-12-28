export type StorySlotKind = 'human_story' | 'countercase';

export type StorySlotStatus =
  | 'empty'
  | 'claim_pending'
  | 'mapping'
  | 'ready_for_outreach'
  | 'changes_requested'
  | 'guest_invited'
  | 'guest_responded'
  | 'locked';

export type ContinentOption =
  | 'Africa'
  | 'Europe'
  | 'North America'
  | 'South America'
  | 'Asia'
  | 'Oceania';

export type FactCheckVerdict = 'accurate' | 'needs_correction' | 'add_context';

export type GuestConsentTier =
  | 'named_on_record'
  | 'named_after_quote_review'
  | 'pseudonym';

export type CallChannelOption =
  | 'google_meet'
  | 'zoom'
  | 'whatsapp_call'
  | 'phone_call';

export interface PublicFactItem {
  id: string;
  dateOrYear: string;
  statement: string;
  sourceTitle: string;
  sourceUrl: string;
}

export interface MissingQuestionItem {
  id: string;
  question: string;
  whyNeeded: string;
}

export interface FactCheckEntry {
  verdict: FactCheckVerdict;
  note?: string;
  updatedAt?: string;
}

export interface GuestMediaEntry {
  id: string;
  url: string;
  fileName: string;
  contentType: string;
  mediaKind: 'video' | 'audio' | 'pdf';
  durationSeconds?: number | null;
  questionId?: string | null;
  caption?: string;
  uploadedAt: string;
}

export interface PeerReferralEntry {
  id: string;
  fullName: string;
  roleOrContext: string;
  countryOrRegion?: string;
  contactInfo: string;
  note?: string;
  submittedAt: string;
}

export interface PublicChapterStoryStats {
  chapterNumber: number;
  totalSlots: number;
  mappedCount: number;
  interviewsCount: number;
  lockedCount: number;
  continentsCount: number;
}

export interface PublicBookStoryRollup {
  totalSlots: number;
  mappedCount: number;
  interviewsCount: number;
  lockedCount: number;
  continentsCount: number;
  byChapter: PublicChapterStoryStats[];
}

export interface PublicBookCharacterCard {
  id: string;
  chapterNumber: number;
  slotKind: StorySlotKind;
  slotIndex: number;
  isPublicOnBook: boolean;
  isVerified: boolean;
  status: StorySlotStatus;
  displayName: string;
  roleOrHeadline: string;
  region: string;
  publicPhotoUrl: string | null;
  verifiedFactsCount: number;
}

export interface PublicBookCharacterDetail {
  id: string;
  campaignId: string;
  bookSlug: string;
  bookTitle: string;
  chapterNumber: number;
  chapterTitle: string;
  chapterQuestion: string;
  slotKind: StorySlotKind;
  isVerified: boolean;
  displayName: string;
  roleOrHeadline: string;
  continent: ContinentOption | '';
  country: string;
  publicPhotoUrl: string | null;
  publicResearchSummary: string;
  verifiedFacts: Array<{
    id: string;
    dateOrYear: string;
    statement: string;
    sourceTitle: string;
    sourceUrl: string;
  }>;
  researcherCredit: {
    name: string;
    username: string | null;
    avatarUrl: string | null;
    profileHref: string | null;
  } | null;
  hasGuestSelfUpdateFlow: boolean;
  updatedAt: string;
}

export interface WorkerBookCharacterDraft {
  id: string;
  campaignId: string;
  chapterNumber: number;
  slotKind: StorySlotKind;
  slotIndex: number;
  subjectFullName: string;
  subjectRoleOrHeadline: string;
  continent: ContinentOption | '';
  country: string;
  publicPhotoUrl: string | null;
  publicResearchSummary: string;
  publicFacts: PublicFactItem[];
  factChecks: Record<string, FactCheckEntry>;
  consentTier: GuestConsentTier | '';
  isPublicOnBook: boolean;
  status: StorySlotStatus;
  lastEditedByName: string | null;
  updatedAt: string;
}

export interface RedactedStorySlotCard {
  id: string;
  campaignId: string;
  chapterNumber: number;
  slotKind: StorySlotKind;
  slotIndex: 1 | 2;
  status: StorySlotStatus;
  continent: ContinentOption | '';
  isAssigned: boolean;
  isAssignedToMe: boolean;
  isClaimedByMe: boolean;
  isClaimedByOther: boolean;
  updatedAt: string;
}

export interface FullBookStorySlotRecord {
  id: string;
  campaignId: string;
  chapterNumber: number;
  slotKind: StorySlotKind;
  slotIndex: 1 | 2;
  assignedUserId: string | null;
  assignedUserName: string | null;
  assignedUserEmail: string | null;
  claimedByUserId: string | null;
  claimedByUserName: string | null;
  claimedByUserEmail: string | null;
  status: StorySlotStatus;
  adminReviewNote: string | null;
  subjectFullName: string;
  subjectRoleOrHeadline: string;
  isCurrentMinor: boolean;
  turningPointAge: number | null;
  continent: ContinentOption | '';
  country: string;
  killSwitchPassed: boolean;
  vettingNotes: string | null;
  contactEmail: string;
  contactWhatsapp: string;
  contactSocialUrl: string;
  warmIntroNotes: string | null;
  publicFacts: PublicFactItem[];
  missingQuestions: MissingQuestionItem[];
  guestToken: string | null;
  editorialWelcomeNote: string | null;
  guestLinkUnlockedAt: string | null;
  guestInviteEmailSentAt: string | null;
  guestInviteWaSentAt: string | null;
  guestFirstOpenedAt: string | null;
  guestSavedAt: string | null;
  guestSubmittedAt: string | null;
  factChecks: Record<string, FactCheckEntry>;
  writtenAnswers: Record<string, string>;
  mediaResponses: GuestMediaEntry[];
  callPreferenceChannel: CallChannelOption | '';
  callPreferredWindow: string;
  callTimezone: string;
  callBookedAt: string | null;
  consentVersion: string;
  consentTier: GuestConsentTier | '';
  consentSignedName: string;
  consentSignedAt: string | null;
  consentSignedIp: string | null;
  complimentaryCopyRequested: boolean;
  complimentaryCopyAddress: string;
  peerReferrals: PeerReferralEntry[];
  guestSponsoredContributionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssignableContributorOption {
  id: string;
  name: string;
  email: string;
  role: string;
  isVerified: boolean;
}

export interface DeskPeerReferralRow {
  id: string;
  slotId: string;
  chapterNumber: number;
  slotKind: StorySlotKind;
  slotIndex: 1 | 2;
  nominatedBySubjectName: string;
  fullName: string;
  roleOrContext: string;
  countryOrRegion: string;
  contactInfo: string;
  note: string;
  submittedAt: string;
}

export interface VipGuestDossierPayload {
  slotId: string;
  bookId: string;
  bookSlug: string;
  bookTitle: string;
  bookSubtitle: string | null;
  authorName: string;
  chapterNumber: number;
  chapterTitle: string;
  chapterQuestion: string;
  slotKind: StorySlotKind;
  status: StorySlotStatus;
  subjectFullName: string;
  subjectRoleOrHeadline: string;
  continent: ContinentOption | '';
  country: string;
  editorialWelcomeNote: string;
  publicFacts: PublicFactItem[];
  missingQuestions: MissingQuestionItem[];
  factChecks: Record<string, FactCheckEntry>;
  writtenAnswers: Record<string, string>;
  mediaResponses: GuestMediaEntry[];
  callPreferenceChannel: CallChannelOption | '';
  callPreferredWindow: string;
  callTimezone: string;
  callBookedAt: string | null;
  consentVersion: string;
  consentTier: GuestConsentTier | '';
  consentSignedName: string;
  consentSignedAt: string | null;
  consentSignedIp: string | null;
  guestSavedAt: string | null;
  guestSubmittedAt: string | null;
  complimentaryCopyRequested: boolean;
  complimentaryCopyAddress: string;
  peerReferrals: PeerReferralEntry[];
  guestSponsoredContributionId: string | null;
  isLocked: boolean;
}

export const GUEST_CONSENT_VERSION = '2026-12-guest-v1';

export const CONTINENT_OPTIONS: ContinentOption[] = [
  'Africa',
  'Europe',
  'North America',
  'South America',
  'Asia',
  'Oceania',
];

export const STORY_STATUS_META: Record<
  StorySlotStatus,
  {
    label: string;
    shortLabel: string;
    hex: string;
    bgHex: string;
    borderHex: string;
    description: string;
  }
> = {
  empty: {
    label: 'Open Slot',
    shortLabel: 'Open',
    hex: '#475569',
    bgHex: '#F1F5F9',
    borderHex: '#CBD5E1',
    description: 'No researcher or subject is assigned yet.',
  },
  claim_pending: {
    label: 'Claim Requested',
    shortLabel: 'Claim Pending',
    hex: '#9A3412',
    bgHex: '#FFEDD5',
    borderHex: '#FDBA74',
    description: 'A verified researcher asked to take this slot.',
  },
  mapping: {
    label: 'Mapping Facts',
    shortLabel: 'Mapping',
    hex: '#1D4ED8',
    bgHex: '#DBEAFE',
    borderHex: '#93C5FD',
    description: 'Researcher is adding public facts, sources, and questions.',
  },
  ready_for_outreach: {
    label: 'Ready for Vetting',
    shortLabel: 'Ready',
    hex: '#B45309',
    bgHex: '#FEF3C7',
    borderHex: '#FCD34D',
    description: 'Waiting for admin review before unlocking the guest link.',
  },
  changes_requested: {
    label: 'Fix Requested',
    shortLabel: 'Fix Needed',
    hex: '#B91C1C',
    bgHex: '#FEE2E2',
    borderHex: '#FCA5A5',
    description: 'Admin asked the researcher to update facts or questions.',
  },
  guest_invited: {
    label: 'Guest Link Active',
    shortLabel: 'Invited',
    hex: '#6D28D9',
    bgHex: '#EDE9FE',
    borderHex: '#C4B5FD',
    description: 'Private VIP link is live and waiting for the guest.',
  },
  guest_responded: {
    label: 'Guest Responded',
    shortLabel: 'Responded',
    hex: '#0F766E',
    bgHex: '#CCFBF1',
    borderHex: '#5EEAD4',
    description: 'Guest submitted fact-checks, answers, or a call request.',
  },
  locked: {
    label: 'Locked for Chapter',
    shortLabel: 'Locked',
    hex: '#1B5E20',
    bgHex: '#DCFCE7',
    borderHex: '#86EFAC',
    description: 'Story is verified, consented, and locked for print.',
  },
};

export const CONSENT_TIER_OPTIONS: Array<{
  value: GuestConsentTier;
  label: string;
  shortLabel: string;
  summary: string;
  detail: string;
}> = [
  {
    value: 'named_on_record',
    label: 'Named On the Record',
    shortLabel: 'Named On Record',
    summary: 'You may use my real name and my approved story in the book.',
    detail:
      'FoodNerve Books may print my real name, role, and story in the book and related teaching materials.',
  },
  {
    value: 'named_after_quote_review',
    label: 'Named After Quote Review',
    shortLabel: 'Quote Review First',
    summary: 'Send me my exact quotes to approve before you print my real name.',
    detail:
      'You may use my real name only after I read and approve the exact quotes and summary from my chapter.',
  },
  {
    value: 'pseudonym',
    label: 'Pseudonym / Protected Identity',
    shortLabel: 'Pseudonym Only',
    summary: 'Use a changed name and hide details that identify me or my family.',
    detail:
      'You may share the lessons from my story, but you must change my name and remove details that point to me.',
  },
];

export const CALL_CHANNEL_OPTIONS: Array<{
  value: CallChannelOption;
  label: string;
  hint: string;
}> = [
  {
    value: 'google_meet',
    label: 'Google Meet',
    hint: 'We send a private calendar link to your email.',
  },
  {
    value: 'zoom',
    label: 'Zoom',
    hint: 'We send a private Zoom room link before the call.',
  },
  {
    value: 'whatsapp_call',
    label: 'WhatsApp Call',
    hint: 'Audio or video call right on WhatsApp.',
  },
  {
    value: 'phone_call',
    label: 'Direct Phone Call',
    hint: 'We call your phone number at the time you pick.',
  },
];

const MAPPED_STATUS_SET = new Set<string>([
  'mapping',
  'ready_for_outreach',
  'changes_requested',
  'guest_invited',
  'guest_responded',
  'locked',
]);

const INTERVIEW_RECORDED_STATUS_SET = new Set<string>([
  'guest_responded',
  'locked',
]);

const VALID_CONTINENT_SET = new Set<string>(CONTINENT_OPTIONS);

export function isMappedStoryStatus(status: string): boolean {
  return MAPPED_STATUS_SET.has(status);
}

export function isInterviewRecordedStatus(status: string): boolean {
  return INTERVIEW_RECORDED_STATUS_SET.has(status);
}

export function getSlotKindLabel(slotKind: StorySlotKind): string {
  return slotKind === 'countercase' ? 'Countercase' : 'Human Story';
}

const VALID_STORY_STATUS_SET = new Set<StorySlotStatus>([
  'empty',
  'claim_pending',
  'mapping',
  'ready_for_outreach',
  'changes_requested',
  'guest_invited',
  'guest_responded',
  'locked',
]);

export function buildPublicBookCharacterCard(row: {
  id: string;
  chapterNumber: number;
  slotKind: string;
  slotIndex: number;
  isPublicOnBook: boolean;
  status: string;
  subjectFullName: string;
  subjectRoleOrHeadline: string;
  continent: string;
  country: string;
  publicPhotoUrl: string | null;
  publicFactsJson: string;
  factChecksJson: string;
  consentTier: string;
}): PublicBookCharacterCard {
  const slotKind: StorySlotKind =
    row.slotKind === 'countercase' ? 'countercase' : 'human_story';
  const status: StorySlotStatus = VALID_STORY_STATUS_SET.has(
    row.status as StorySlotStatus,
  )
    ? (row.status as StorySlotStatus)
    : 'empty';
  const cleanContinent = VALID_CONTINENT_SET.has((row.continent || '').trim())
    ? (row.continent || '').trim()
    : '';

  if (!row.isPublicOnBook) {
    return {
      id: row.id,
      chapterNumber: row.chapterNumber,
      slotKind,
      slotIndex: row.slotIndex,
      isPublicOnBook: false,
      isVerified: false,
      status,
      displayName: '',
      roleOrHeadline: '',
      region: cleanContinent,
      publicPhotoUrl: null,
      verifiedFactsCount: 0,
    };
  }

  let parsedFacts: Array<{ id?: unknown }> = [];
  let parsedChecks: Record<string, { verdict?: unknown }> = {};
  try {
    const f = JSON.parse(row.publicFactsJson || '[]');
    if (Array.isArray(f)) parsedFacts = f;
  } catch {
    parsedFacts = [];
  }
  try {
    const c = JSON.parse(row.factChecksJson || '{}');
    if (c && typeof c === 'object' && !Array.isArray(c)) {
      parsedChecks = c as Record<string, { verdict?: unknown }>;
    }
  } catch {
    parsedChecks = {};
  }

  let verifiedFactsCount = 0;
  for (const fact of parsedFacts) {
    const id = typeof fact?.id === 'string' ? fact.id.trim() : '';
    if (id && parsedChecks[id]?.verdict === 'accurate') {
      verifiedFactsCount += 1;
    }
  }

  const isPseudonym = row.consentTier === 'pseudonym';
  const displayName = isPseudonym
    ? 'Protected Subject (Pseudonym)'
    : (row.subjectFullName || '').trim();
  const roleOrHeadline = (row.subjectRoleOrHeadline || '').trim();
  const region = isPseudonym
    ? cleanContinent
    : [(row.country || '').trim(), cleanContinent].filter(Boolean).join(', ');
  const publicPhotoUrl = isPseudonym ? null : row.publicPhotoUrl || null;
  const isVerified = status === 'locked' || verifiedFactsCount > 0;

  return {
    id: row.id,
    chapterNumber: row.chapterNumber,
    slotKind,
    slotIndex: row.slotIndex,
    isPublicOnBook: true,
    isVerified,
    status,
    displayName,
    roleOrHeadline,
    region,
    publicPhotoUrl,
    verifiedFactsCount,
  };
}

export function computePublicBookStoryRollup(
  rows: Array<{ chapterNumber: number; status: string; continent: string }>
): PublicBookStoryRollup {
  const globalContinents = new Set<string>();
  const chapterMap = new Map<
    number,
    {
      totalSlots: number;
      mappedCount: number;
      interviewsCount: number;
      lockedCount: number;
      continents: Set<string>;
    }
  >();

  let mappedCount = 0;
  let interviewsCount = 0;
  let lockedCount = 0;

  for (const row of rows) {
    const chNum = Math.floor(Number(row.chapterNumber));
    if (!Number.isFinite(chNum) || chNum < 1) continue;

    let entry = chapterMap.get(chNum);
    if (!entry) {
      entry = {
        totalSlots: 0,
        mappedCount: 0,
        interviewsCount: 0,
        lockedCount: 0,
        continents: new Set<string>(),
      };
      chapterMap.set(chNum, entry);
    }

    entry.totalSlots += 1;

    const isMapped = MAPPED_STATUS_SET.has(row.status);
    const isInterview = INTERVIEW_RECORDED_STATUS_SET.has(row.status);
    const isLocked = row.status === 'locked';

    if (isMapped) {
      mappedCount += 1;
      entry.mappedCount += 1;
      const cleanContinent = (row.continent || '').trim();
      if (VALID_CONTINENT_SET.has(cleanContinent)) {
        globalContinents.add(cleanContinent);
        entry.continents.add(cleanContinent);
      }
    }

    if (isInterview) {
      interviewsCount += 1;
      entry.interviewsCount += 1;
    }

    if (isLocked) {
      lockedCount += 1;
      entry.lockedCount += 1;
    }
  }

  const byChapter: PublicChapterStoryStats[] = Array.from(chapterMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([chapterNumber, stats]) => ({
      chapterNumber,
      totalSlots: stats.totalSlots,
      mappedCount: stats.mappedCount,
      interviewsCount: stats.interviewsCount,
      lockedCount: stats.lockedCount,
      continentsCount: stats.continents.size,
    }));

  return {
    totalSlots: rows.length,
    mappedCount,
    interviewsCount,
    lockedCount,
    continentsCount: globalContinents.size,
    byChapter,
  };
}

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toWaDigits(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  if (digits.length === 10 && /^[789]/.test(digits)) {
    return `234${digits}`;
  }
  return digits;
}

function getPublicSiteBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') ||
    'https://foodnerve.com'
  );
}

export function buildVipGuestInterviewUrl(
  bookSlug: string,
  guestToken: string
): string {
  const base = getPublicSiteBaseUrl();
  const cleanSlug = encodeURIComponent((bookSlug || '').trim());
  const cleanToken = encodeURIComponent((guestToken || '').trim());
  return `${base}/books/${cleanSlug}/guest/${cleanToken}`;
}

export function buildVipGuestInviteEmail(params: {
  subjectFullName: string;
  bookTitle: string;
  chapterNumber: number;
  chapterTitle?: string;
  authorName?: string;
  editorialWelcomeNote?: string | null;
  guestUrl: string;
}): { subject: string; html: string; text: string } {
  const firstName =
    (params.subjectFullName || '').trim().split(/\s+/)[0] || 'there';
  const bookTitle = (params.bookTitle || 'FoodNerve Books').trim();
  const authorName = (params.authorName || 'FoodNerve Editorial Desk').trim();
  const chapterLine = params.chapterTitle?.trim()
    ? `Chapter ${params.chapterNumber}: ${params.chapterTitle.trim()}`
    : `Chapter ${params.chapterNumber}`;
  const note = (params.editorialWelcomeNote || '').trim();

  const subject = `Private fact-check and interview link for ${bookTitle}`;

  const textLines = [
    `Hi ${firstName},`,
    '',
    `We are writing ${bookTitle} and would love to get your story right for ${chapterLine}.`,
    ...(note ? ['', note] : []),
    '',
    'We prepared a short private page for you. No account or password is needed:',
    params.guestUrl,
    '',
    'On that page, you can:',
    '1. Check the public dates and facts we found about your journey.',
    '2. Pick how you want to answer 3 to 6 short questions: book a 25-minute call, record a quick video or voice note, or type your answers.',
    '3. Choose how you want your name credited before anything goes to print.',
    '',
    'This link is private and will not show up on Google.',
    '',
    'Warm regards,',
    authorName,
    'FoodNerve Books',
  ];

  const html = `
  <div style="font-family: Georgia, serif; color: #111827; max-width: 580px; margin: 0 auto; line-height: 1.65; background: #FAFBF9; padding: 20px;">
    <div style="background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 12px; overflow: hidden;">
      <div style="background: #1B5E20; color: #FFFFFF; padding: 22px 26px;">
        <div style="font-family: Arial, sans-serif; font-size: 11px; letter-spacing: 1.2px; text-transform: uppercase; opacity: 0.9;">FoodNerve Books</div>
        <div style="font-size: 21px; font-weight: 700; margin-top: 4px;">${escapeHtml(bookTitle)}</div>
        <div style="font-family: Arial, sans-serif; font-size: 13px; margin-top: 4px; opacity: 0.92;">${escapeHtml(chapterLine)}</div>
      </div>
      <div style="padding: 26px; font-family: Arial, sans-serif; font-size: 15px; color: #1F2937;">
        <p style="margin: 0 0 14px;">Hi ${escapeHtml(firstName)},</p>
        <p style="margin: 0 0 14px;">We are writing <strong>${escapeHtml(bookTitle)}</strong> and would be honored to include your real experience in ${escapeHtml(chapterLine)}.</p>
        ${
          note
            ? `<div style="background: #F4F7F2; border-left: 3px solid #1B5E20; padding: 12px 16px; margin: 0 0 18px; color: #1F2937;">${escapeHtml(note)}</div>`
            : ''
        }
        <p style="margin: 0 0 18px;">We built a private page just for you. You do not need to sign in or create an account.</p>
        <p style="margin: 0 0 20px;">
          <a href="${escapeHtml(params.guestUrl)}" style="display: inline-block; background: #1B5E20; color: #FFFFFF; text-decoration: none; font-weight: 700; padding: 13px 22px; border-radius: 8px;">
            Open My Private Dossier
          </a>
        </p>
        <p style="margin: 0 0 8px; font-weight: 700;">Inside your private page:</p>
        <ol style="margin: 0 0 18px; padding-left: 20px; color: #374151;">
          <li style="margin-bottom: 6px;">Check the public timeline facts we gathered and mark anything we should fix.</li>
          <li style="margin-bottom: 6px;">Answer 3 to 6 short questions by booking a 25-minute call, recording a quick video or voice note, or typing your replies.</li>
          <li>Choose whether you want your real name printed, quote review first, or a changed name.</li>
        </ol>
        <p style="margin: 0 0 14px; font-size: 13px; color: #4B5563;">This page is private and hidden from search engines.</p>
        <p style="margin: 0; font-size: 13px; color: #4B5563;">Warm regards,<br/><strong>${escapeHtml(authorName)}</strong><br/>FoodNerve Books</p>
        <p style="margin: 16px 0 0; font-size: 12px; color: #6B7280; word-break: break-all;">Direct link: ${escapeHtml(params.guestUrl)}</p>
      </div>
    </div>
  </div>`;

  return {
    subject,
    html,
    text: textLines.join('\n'),
  };
}

export function buildVipGuestInviteWhatsAppUrl(params: {
  contactWhatsapp: string;
  subjectFullName: string;
  bookTitle: string;
  chapterNumber: number;
  editorialWelcomeNote?: string | null;
  guestUrl: string;
}): string {
  const firstName =
    (params.subjectFullName || '').trim().split(/\s+/)[0] || 'there';
  const bookTitle = (params.bookTitle || 'FoodNerve Books').trim();
  const note = (params.editorialWelcomeNote || '').trim();

  const parts = [
    `Hi ${firstName}, we are writing "${bookTitle}" (Chapter ${params.chapterNumber}) and would love to get your real story right.`,
    ...(note ? [note] : []),
    `Here is your private fact-check and interview link (no login needed). You can check the dates we found, book a 25-minute call, record a short video or voice note, or type your replies:`,
    params.guestUrl,
  ];

  const message = parts.join('\n\n');
  const digits = toWaDigits(params.contactWhatsapp);

  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildGuestConsentReceiptText(params: {
  bookTitle: string;
  chapterNumber: number;
  subjectFullName: string;
  consentVersion: string;
  consentTier: GuestConsentTier | '';
  consentSignedName: string;
  consentSignedAt: string | null;
  consentSignedIp?: string | null;
  callPreferenceChannel?: CallChannelOption | '';
  callPreferredWindow?: string;
  callTimezone?: string;
  writtenAnswersCount?: number;
  mediaResponsesCount?: number;
  factChecksCount?: number;
}): string {
  const tierDef = CONSENT_TIER_OPTIONS.find(
    (opt) => opt.value === params.consentTier
  );
  const channelDef = CALL_CHANNEL_OPTIONS.find(
    (opt) => opt.value === params.callPreferenceChannel
  );

  const lines: string[] = [
    'FOODNERVE BOOKS - GUEST INTERVIEW & CONSENT RECEIPT',
    '====================================================',
    `Book: ${params.bookTitle}`,
    `Chapter: Chapter ${params.chapterNumber}`,
    `Guest Name: ${params.subjectFullName}`,
    '',
    'ATTRIBUTION CONSENT',
    `Consent Version: ${params.consentVersion || GUEST_CONSENT_VERSION}`,
    `Chosen Credit Option: ${tierDef ? tierDef.label : 'Not selected yet'}`,
    `What This Means: ${tierDef ? tierDef.detail : 'Pending guest confirmation.'}`,
    `Signed Name: ${params.consentSignedName || 'Not signed yet'}`,
    `Signed At: ${params.consentSignedAt || 'Not signed yet'}`,
    `Recorded IP: ${params.consentSignedIp || 'Not recorded'}`,
    '',
    'RESPONSE SUMMARY',
    `Timeline Fact-Checks Saved: ${params.factChecksCount ?? 0}`,
    `Written Answers Saved: ${params.writtenAnswersCount ?? 0}`,
    `Uploaded Video/Voice/PDF Files: ${params.mediaResponsesCount ?? 0}`,
    `Call Request: ${
      channelDef && params.callPreferredWindow
        ? `${channelDef.label} (${params.callPreferredWindow}, ${params.callTimezone || 'Africa/Lagos'})`
        : 'None requested'
    }`,
    '',
    'Keep this file for your records. You can reply to our editorial team anytime if you want to update your quote or name preference before print.',
  ];

  return lines.join('\n');
}
