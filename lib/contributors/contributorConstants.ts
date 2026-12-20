export type ContributorWorkMode = 'remote' | 'on_site';

export type ContributorPayoutMode =
  | 'weekly_stipend'
  | 'per_deliverable'
  | 'volunteer';

export type ContributorOnboardingStatus =
  | 'invited'
  | 'in_progress'
  | 'submitted'
  | 'changes_requested'
  | 'verified';

export type GovIdType =
  | 'nin'
  | 'passport'
  | 'drivers_license'
  | 'voters_card'
  | '';

export interface ContributorOnboardingSummary {
  id: string;
  email: string;
  inviteToken: string;
  status: ContributorOnboardingStatus;
  workMode: ContributorWorkMode;
  payoutMode: ContributorPayoutMode;
  payoutRateNote: string | null;
  invitedAt: string;
  inviteEmailSentAt: string | null;
  inviteWaSentAt: string | null;
  acceptedAt: string | null;
  submittedAt: string | null;
  verifiedAt: string | null;
  userId: string | null;
  writerApplicationId: string | null;
}

export interface ContributorOnboardingRecord {
  id: string;
  email: string;
  inviteToken: string;
  userId: string | null;
  writerApplicationId: string | null;
  fullName: string;
  whatsappPhone: string;
  workMode: ContributorWorkMode;
  payoutMode: ContributorPayoutMode;
  payoutRateNote: string | null;
  invitedAt: string;
  inviteEmailSentAt: string | null;
  inviteWaSentAt: string | null;
  acceptedAt: string | null;
  agreementVersion: string;
  acceptedWorkForHire: boolean;
  acceptedNda: boolean;
  acceptedSourceHonesty: boolean;
  acceptedOnsiteRules: boolean;
  signedLegalName: string;
  signedAt: string | null;
  signedIp: string | null;
  signedPdfUrl: string | null;
  schoolAgeProofUrl: string;
  govIdType: GovIdType;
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
  status: ContributorOnboardingStatus;
  submittedAt: string | null;
  verifiedAt: string | null;
  verifiedById: string | null;
  adminReviewNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export const AGREEMENT_VERSION = '2026-12-v1';

export const WORK_MODE_OPTIONS: Array<{
  value: ContributorWorkMode;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: 'remote',
    label: 'Remote Contributor',
    shortLabel: 'Remote',
    description: 'Works from home or campus and files tasks online.',
  },
  {
    value: 'on_site',
    label: 'On-Site Residency',
    shortLabel: 'On-Site',
    description: 'Stays and works at the FoodNerve house in Ikorodu.',
  },
];

export const PAYOUT_MODE_OPTIONS: Array<{
  value: ContributorPayoutMode;
  label: string;
  shortLabel: string;
  description: string;
  defaultNote?: string;
}> = [
  {
    value: 'weekly_stipend',
    label: 'Weekly Stipend',
    shortLabel: 'Weekly Stipend',
    description: 'Paid weekly to your verified Nigerian bank account.',
    defaultNote: '₦25,000/week',
  },
  {
    value: 'per_deliverable',
    label: 'Per Deliverable',
    shortLabel: 'Per Deliverable',
    description: 'Paid for each approved story, report, or task.',
    defaultNote: '₦10,000/approved dossier',
  },
  {
    value: 'volunteer',
    label: 'Volunteer / Custom',
    shortLabel: 'Volunteer',
    description: 'No bank account needed right now.',
  },
];

export const GOV_ID_OPTIONS: Array<{
  value: Exclude<GovIdType, ''>;
  label: string;
  hint: string;
}> = [
  {
    value: 'nin',
    label: 'NIN Slip or Card',
    hint: '11-digit National Identification Number',
  },
  {
    value: 'passport',
    label: 'International Passport',
    hint: 'Passport number on the photo page',
  },
  {
    value: 'drivers_license',
    label: "Driver's Licence",
    hint: 'FRSC licence number',
  },
  {
    value: 'voters_card',
    label: "Voter's Card (PVC)",
    hint: 'VIN number printed on your PVC',
  },
];

export const STATUS_META: Record<
  ContributorOnboardingStatus,
  {
    label: string;
    shortLabel: string;
    color: 'default' | 'info' | 'warning' | 'error' | 'success';
    hex: string;
    bgHex: string;
  }
> = {
  invited: {
    label: 'Invited (Not Started)',
    shortLabel: 'Invited',
    color: 'info',
    hex: '#0369a1',
    bgHex: '#e0f2fe',
  },
  in_progress: {
    label: 'In Progress',
    shortLabel: 'In Progress',
    color: 'default',
    hex: '#475569',
    bgHex: '#f1f5f9',
  },
  submitted: {
    label: 'Submitted for Review',
    shortLabel: 'Submitted',
    color: 'warning',
    hex: '#b45309',
    bgHex: '#fef3c7',
  },
  changes_requested: {
    label: 'Fix Requested',
    shortLabel: 'Fix Needed',
    color: 'error',
    hex: '#b91c1c',
    bgHex: '#fee2e2',
  },
  verified: {
    label: 'Verified & Payout Unlocked',
    shortLabel: 'Verified',
    color: 'success',
    hex: '#15803d',
    bgHex: '#dcfce7',
  },
};

export const NIGERIAN_BANKS: string[] = [
  'Access Bank',
  'Carbon',
  'Citibank Nigeria',
  'Ecobank Nigeria',
  'FairMoney MFB',
  'FCMB',
  'Fidelity Bank',
  'First Bank of Nigeria',
  'Globus Bank',
  'GTBank',
  'Jaiz Bank',
  'Keystone Bank',
  'Kuda Bank',
  'Lotus Bank',
  'Moniepoint MFB',
  'OPay',
  'PalmPay',
  'Parallex Bank',
  'Polaris Bank',
  'PremiumTrust Bank',
  'Providus Bank',
  'Sparkle',
  'Stanbic IBTC Bank',
  'Standard Chartered',
  'Sterling Bank',
  'SunTrust Bank',
  'Titan Trust Bank',
  'UBA',
  'Union Bank',
  'Unity Bank',
  'VFD Microfinance Bank',
  'Wema Bank',
  'Zenith Bank',
];

export interface AgreementClauseDef {
  id: 'workForHire' | 'nda' | 'sourceHonesty' | 'onsiteRules';
  field:
    | 'acceptedWorkForHire'
    | 'acceptedNda'
    | 'acceptedSourceHonesty'
    | 'acceptedOnsiteRules';
  title: string;
  shortLabel: string;
  summary: string;
  fullText: string[];
  onSiteOnly: boolean;
}

export const AGREEMENT_CLAUSES: AgreementClauseDef[] = [
  {
    id: 'workForHire',
    field: 'acceptedWorkForHire',
    title: 'Work-for-Hire & Ownership',
    shortLabel: 'FoodNerve owns all paid work I make for this project.',
    summary:
      'Everything you write, record, edit, or research for FoodNerve belongs to FoodNerve.',
    fullText: [
      'All drafts, stories, notes, photos, videos, sheets, and designs you make for FoodNerve belong to FoodNerve from day one.',
      'You cannot sell, post, or reuse this work anywhere else unless a lead gives you written permission first.',
      'If you leave the team, you still keep your pay for approved work, and FoodNerve still owns all files you made.',
    ],
    onSiteOnly: false,
  },
  {
    id: 'nda',
    field: 'acceptedNda',
    title: 'Privacy & Safe Names',
    shortLabel: 'I will keep private team notes and real people safe.',
    summary:
      'Do not share private files, pay terms, or names of real people you interview.',
    fullText: [
      'Private drafts, plans, team chats, and pay numbers must stay inside FoodNerve. Do not screenshot or post them online.',
      'When a story involves real kids, parents, or other living people, hide their real names, faces, schools, and home streets.',
      'This promise still holds even after your time with FoodNerve ends.',
    ],
    onSiteOnly: false,
  },
  {
    id: 'sourceHonesty',
    field: 'acceptedSourceHonesty',
    title: 'Real Sources & No Copy-Paste AI',
    shortLabel: 'I will use real facts and write in my own words.',
    summary:
      'No fake quotes, no stolen text, and no pasting AI text as your own work.',
    fullText: [
      'Every fact, link, quote, and number you turn in must be real and checked from its source.',
      'Never copy someone else’s writing and pass it off as yours. Always credit outside quotes and data.',
      'Do not submit raw AI text as your own writing. Tell your lead if you use a tool for quick spelling checks or research leads.',
    ],
    onSiteOnly: false,
  },
  {
    id: 'onsiteRules',
    field: 'acceptedOnsiteRules',
    title: 'House Rules & Camera Consent (On-Site)',
    shortLabel: 'I agree to the house rules and team filming at the residency.',
    summary:
      'Respect the shared house, care for work gear, and allow short behind-the-scenes clips.',
    fullText: [
      'Keep shared rooms clean, quiet, and safe for everyone staying at the Ikorodu house.',
      'Take good care of any laptop, mic, power pack, or other gear given to you. Report damage right away.',
      'You allow FoodNerve to take and share short work photos or clips of the team for updates. Tell a lead first if you want a clip left out.',
      'Follow the lead’s safety rules when entering or leaving the house. You may be asked to leave if you break house safety rules.',
    ],
    onSiteOnly: true,
  },
];

export function normalizeNameForComparison(name: string): string {
  return (name || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function doesAccountNameMatchLegal(
  accountHolderName: string,
  signedLegalName: string
): boolean {
  const holder = normalizeNameForComparison(accountHolderName);
  const legal = normalizeNameForComparison(signedLegalName);
  if (!holder || !legal) return false;
  if (holder === legal) return true;

  const holderTokens = new Set(holder.split(' ').filter((t) => t.length >= 2));
  const legalTokens = new Set(legal.split(' ').filter((t) => t.length >= 2));
  if (holderTokens.size === 0 || legalTokens.size === 0) return false;

  const sortedHolder = Array.from(holderTokens).sort().join(' ');
  const sortedLegal = Array.from(legalTokens).sort().join(' ');
  if (sortedHolder === sortedLegal) return true;

  return false;
}

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function toWaDigits(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  if (digits.length === 10 && /^[789]/.test(digits)) {
    return `234${digits}`;
  }
  return digits;
}

function getSocietyBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SOCIETY_URL?.trim().replace(/\/+$/, '') ||
    'https://society.foodnerve.com'
  );
}

export function getWorkModeLabel(mode: ContributorWorkMode): string {
  return mode === 'on_site' ? 'On-Site Residency' : 'Remote Contributor';
}

export function getPayoutModeLabel(mode: ContributorPayoutMode): string {
  if (mode === 'weekly_stipend') return 'Weekly Stipend';
  if (mode === 'volunteer') return 'Volunteer / Custom';
  return 'Per Deliverable';
}

export function buildContributorInviteUrl(
  inviteToken: string,
  email: string
): string {
  const base = getSocietyBaseUrl();
  const params = new URLSearchParams({
    invite: inviteToken,
    email: email.trim().toLowerCase(),
    returnUrl: '/profile?block=compliance',
  });
  return `${base}/join?${params.toString()}`;
}

export function buildContributorInviteEmail(params: {
  fullName: string;
  email: string;
  inviteUrl: string;
  workMode: ContributorWorkMode;
  payoutMode: ContributorPayoutMode;
  payoutRateNote?: string | null;
}): { subject: string; html: string; text: string } {
  const firstName =
    (params.fullName || '').trim().split(/\s+/)[0] || 'there';
  const modeLabel = getWorkModeLabel(params.workMode);
  const payLabel = getPayoutModeLabel(params.payoutMode);
  const rateLine = params.payoutRateNote?.trim()
    ? `${payLabel} (${params.payoutRateNote.trim()})`
    : payLabel;
  const bankNote =
    params.payoutMode === 'volunteer'
      ? 'Sign the short agreement and add your ID and next-of-kin contact.'
      : 'Sign the short agreement, add your ID and next-of-kin contact, and enter your Nigerian bank details for payouts.';

  const subject = `Welcome to FoodNerve: Set up your contributor account`;
  const text = [
    `Hi ${firstName},`,
    '',
    `You are invited to join FoodNerve Society as a ${modeLabel}.`,
    `Pay plan: ${rateLine}.`,
    '',
    `Open your private link to sign in:`,
    params.inviteUrl,
    '',
    `Next steps:`,
    `1. Sign in with ${params.email} (Google or email magic link).`,
    `2. ${bankNote}`,
    `3. Send it in for quick admin review.`,
    '',
    `Thank you,`,
    `FoodNerve Team`,
  ].join('\n');

  const html = `
  <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto; line-height: 1.55;">
    <div style="background: #0f2414; color: #ffffff; padding: 20px 24px; border-radius: 10px 10px 0 0;">
      <div style="font-size: 18px; font-weight: 800; letter-spacing: 0.4px;">FOODNERVE</div>
      <div style="font-size: 12px; color: #d97706; font-weight: 700; margin-top: 2px;">CONTRIBUTOR ONBOARDING</div>
    </div>
    <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 10px 10px;">
      <p style="margin: 0 0 14px;">Hi ${escapeHtml(firstName)},</p>
      <p style="margin: 0 0 14px;">You are invited to set up your FoodNerve Society contributor account.</p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; margin: 0 0 18px; font-size: 14px;">
        <div><strong>Role type:</strong> ${escapeHtml(modeLabel)}</div>
        <div style="margin-top: 4px;"><strong>Pay plan:</strong> ${escapeHtml(rateLine)}</div>
      </div>
      <p style="margin: 0 0 18px;">
        <a href="${escapeHtml(params.inviteUrl)}" style="display: inline-block; background: #10b981; color: #ffffff; text-decoration: none; font-weight: 700; padding: 12px 20px; border-radius: 8px;">
          Activate My Account
        </a>
      </p>
      <p style="margin: 0 0 8px; font-weight: 700; font-size: 14px;">What you will do next:</p>
      <ol style="margin: 0 0 16px; padding-left: 18px; font-size: 14px; color: #334155;">
        <li>Sign in with <strong>${escapeHtml(params.email)}</strong> using Google or the email link.</li>
        <li>${escapeHtml(bankNote)}</li>
        <li>Click Submit so our team can verify your file.</li>
      </ol>
      <p style="margin: 0; font-size: 12px; color: #64748b;">If the button does not open, copy this link:<br/>${escapeHtml(params.inviteUrl)}</p>
    </div>
  </div>`;

  return { subject, html, text };
}

export function buildContributorInviteWhatsAppUrl(params: {
  whatsappPhone: string;
  fullName: string;
  inviteUrl: string;
  workMode: ContributorWorkMode;
  payoutMode: ContributorPayoutMode;
  payoutRateNote?: string | null;
}): string {
  const firstName =
    (params.fullName || '').trim().split(/\s+/)[0] || 'there';
  const modeLabel = getWorkModeLabel(params.workMode);
  const payLabel = getPayoutModeLabel(params.payoutMode);
  const ratePart = params.payoutRateNote?.trim()
    ? `${payLabel} (${params.payoutRateNote.trim()})`
    : payLabel;
  const message = [
    `Hi ${firstName}, welcome to FoodNerve!`,
    `Your contributor account is ready (${modeLabel}, ${ratePart}).`,
    `Please tap this link to sign in, read and sign the short agreement, upload your ID${params.payoutMode === 'volunteer' ? '' : ', and add your bank details'}:`,
    params.inviteUrl,
  ].join('\n\n');
  const digits = toWaDigits(params.whatsappPhone);
  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildContributorChangesRequestedEmail(params: {
  fullName: string;
  adminReviewNote: string;
  complianceUrl?: string;
}): { subject: string; html: string; text: string } {
  const firstName =
    (params.fullName || '').trim().split(/\s+/)[0] || 'there';
  const url =
    params.complianceUrl || `${getSocietyBaseUrl()}/profile?block=compliance`;
  const subject = 'Action needed on your FoodNerve onboarding file';
  const text = [
    `Hi ${firstName},`,
    '',
    `We checked your FoodNerve onboarding details and need one quick fix:`,
    `"${params.adminReviewNote.trim()}"`,
    '',
    `Open your profile to update it:`,
    url,
    '',
    `Thank you,`,
    `FoodNerve Team`,
  ].join('\n');

  const html = `
  <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto; line-height: 1.55;">
    <div style="background: #0f2414; color: #ffffff; padding: 20px 24px; border-radius: 10px 10px 0 0;">
      <div style="font-size: 18px; font-weight: 800;">FOODNERVE</div>
      <div style="font-size: 12px; color: #fbbf24; font-weight: 700; margin-top: 2px;">ACTION NEEDED</div>
    </div>
    <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 10px 10px;">
      <p style="margin: 0 0 14px;">Hi ${escapeHtml(firstName)},</p>
      <p style="margin: 0 0 14px;">We checked your contributor onboarding file. Please fix this item so we can approve it:</p>
      <div style="background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; border-radius: 8px; padding: 12px 14px; margin: 0 0 18px; font-size: 14px;">
        ${escapeHtml(params.adminReviewNote.trim())}
      </div>
      <p style="margin: 0 0 16px;">
        <a href="${escapeHtml(url)}" style="display: inline-block; background: #0f2414; color: #ffffff; text-decoration: none; font-weight: 700; padding: 12px 20px; border-radius: 8px;">
          Update My File
        </a>
      </p>
      <p style="margin: 0; font-size: 12px; color: #64748b;">Link: ${escapeHtml(url)}</p>
    </div>
  </div>`;

  return { subject, html, text };
}

export function buildContributorChangesRequestedWhatsAppUrl(params: {
  whatsappPhone: string;
  fullName: string;
  adminReviewNote: string;
  complianceUrl?: string;
}): string {
  const firstName =
    (params.fullName || '').trim().split(/\s+/)[0] || 'there';
  const url =
    params.complianceUrl || `${getSocietyBaseUrl()}/profile?block=compliance`;
  const message = [
    `Hi ${firstName}, we checked your FoodNerve onboarding file and need a quick update:`,
    params.adminReviewNote.trim(),
    `Please open this link to fix and send it again:`,
    url,
  ].join('\n\n');
  const digits = toWaDigits(params.whatsappPhone);
  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildContributorVerifiedEmail(params: {
  fullName: string;
  payoutMode: ContributorPayoutMode;
  profileUrl?: string;
}): { subject: string; html: string; text: string } {
  const firstName =
    (params.fullName || '').trim().split(/\s+/)[0] || 'there';
  const url =
    params.profileUrl || `${getSocietyBaseUrl()}/profile?block=compliance`;
  const payoutText =
    params.payoutMode === 'volunteer'
      ? 'Your contributor profile is now verified and active.'
      : 'Your identity and bank payout account are now verified and ready for payouts.';

  const subject = 'Your FoodNerve contributor file is verified';
  const text = [
    `Hi ${firstName},`,
    '',
    payoutText,
    '',
    `View your verified status:`,
    url,
    '',
    `Thank you,`,
    `FoodNerve Team`,
  ].join('\n');

  const html = `
  <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto; line-height: 1.55;">
    <div style="background: #0f2414; color: #ffffff; padding: 20px 24px; border-radius: 10px 10px 0 0;">
      <div style="font-size: 18px; font-weight: 800;">FOODNERVE</div>
      <div style="font-size: 12px; color: #34d399; font-weight: 700; margin-top: 2px;">VERIFIED</div>
    </div>
    <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 10px 10px;">
      <p style="margin: 0 0 14px;">Hi ${escapeHtml(firstName)},</p>
      <p style="margin: 0 0 16px;">${escapeHtml(payoutText)}</p>
      <p style="margin: 0 0 16px;">
        <a href="${escapeHtml(url)}" style="display: inline-block; background: #10b981; color: #ffffff; text-decoration: none; font-weight: 700; padding: 12px 20px; border-radius: 8px;">
          Open My Profile
        </a>
      </p>
      <p style="margin: 0; font-size: 12px; color: #64748b;">Link: ${escapeHtml(url)}</p>
    </div>
  </div>`;

  return { subject, html, text };
}

export function buildSignedAgreementReceiptText(
  record: ContributorOnboardingRecord
): string {
  const lines: string[] = [
    'FOODNERVE CONTRIBUTOR AGREEMENT RECEIPT',
    `Agreement Version: ${record.agreementVersion}`,
    `Legal Name: ${record.signedLegalName || record.fullName}`,
    `Email: ${record.email}`,
    `Role Type: ${getWorkModeLabel(record.workMode)}`,
    `Pay Plan: ${getPayoutModeLabel(record.payoutMode)}${
      record.payoutRateNote ? ` (${record.payoutRateNote})` : ''
    }`,
    `Signed At: ${record.signedAt || 'Not signed yet'}`,
    `Signed IP: ${record.signedIp || 'Not recorded'}`,
    `Status: ${STATUS_META[record.status]?.label || record.status}`,
    '',
    'CLAUSES ACCEPTED',
  ];

  for (const clause of AGREEMENT_CLAUSES) {
    if (clause.onSiteOnly && record.workMode !== 'on_site') continue;
    const accepted = Boolean(record[clause.field]);
    lines.push(
      `[${accepted ? 'X' : ' '}] ${clause.title}: ${clause.shortLabel}`
    );
    for (const para of clause.fullText) {
      lines.push(`    - ${para}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
