export type DraftDropOffStage =
  | 'proof_stuck'
  | 'video_stuck'
  | 'page3_writing'
  | 'page2_prompt'
  | 'page1_profile';

export const DEFAULT_MEETING_LINK = 'https://meet.google.com/owa-yxrj-vqz';
export const DEFAULT_MEETING_TIME_LABEL = 'Sunday, December 13 · 8:00 – 9:00 PM (WAT)';
export const DEFAULT_MEETING_ISO = '2026-12-13T20:00:00+01:00';

export const OFFICE_HOUR_MEET_LINK = 'https://meet.google.com/owa-yxrj-vqz';
export const OFFICE_HOUR_TIME_LABEL = 'Sunday, December 13 · 8:00 – 9:00 PM (WAT)';
export const OFFICE_HOUR_ISO = '2026-12-13T20:00:00+01:00';
export const OFFICE_HOUR_END_ISO = '2026-12-13T21:00:00+01:00';
export const OFFICE_HOUR_COUNTDOWN_LABEL = 'FOODNERVE LIVE CALL · SUN, DEC 13 · 8:00 PM WAT';
export const OFFICE_HOUR_COUNTDOWN_FOOTER = 'Live countdown at open • Sunday, Dec 13 • 8:00 PM (Lagos / WAT)';

export const WRITER_MIN_AGE = 18;
export const WRITER_MAX_AGE = 28;
export const PAST_LEAD_APPLY_URL = 'https://foodnerve.com/writers';
export const WRITER_CALL_CHECKIN_URL = 'https://foodnerve.com/writers/check-in';

export const WRITER_ARCHIVE_REASON_OPTIONS = [
  'Messaged on WA - Not Finishing',
  'Not Relocating / Flatmate',
  'Schedule / Exams',
  'Other',
] as const;

/**
 * Returns the live countdown banner image URL for emails (shared across recipients for Edge caching).
 */
export function buildCountdownImageUrl(
  targetIso: string = DEFAULT_MEETING_ISO,
  _recipientKey?: string,
  label?: string,
  footer?: string,
): string {
  const cleanTarget = (targetIso || DEFAULT_MEETING_ISO).trim();
  const params = new URLSearchParams();
  params.set('target', cleanTarget);
  if (label?.trim()) params.set('label', label.trim());
  if (footer?.trim()) params.set('footer', footer.trim());
  return `https://foodnerve.com/api/writers/countdown?${params.toString()}`;
}

function renderCountdownImgHtml(
  targetIso: string = DEFAULT_MEETING_ISO,
  recipientKey?: string,
  label?: string,
  footer?: string,
): string {
  const safeSrc = escapeHtml(buildCountdownImageUrl(targetIso, recipientKey, label, footer));
  const safeAlt = escapeHtml(label?.trim() || 'Live countdown to our FoodNerve call');
  return `<div style="margin: 0 0 18px;">
    <img src="${safeSrc}" width="528" alt="${safeAlt}" style="display: block; width: 100%; max-width: 528px; height: auto; border-radius: 10px; border: 1px solid #0B221D;" />
  </div>`;
}

export type CompletedInviteMode = 'standard' | 'ai_personal' | 'reject_overqualified';

export interface StageMessagingOptions {
  meetingTime?: string;
  optOutUrl?: string;
}

export type WriterWithdrawReasonCode =
  | 'exams_schedule'
  | 'ikorodu_onsite'
  | 'shared_flat'
  | 'video_step'
  | 'pay_terms'
  | 'other_role'
  | 'closed_by_reviewer';

export const WRITER_WITHDRAW_REASON_OPTIONS = [
  {
    code: 'exams_schedule',
    label: 'Exams or school schedule right now',
    shortLabel: 'Exams / Schedule',
    suggestFutureBatch: true,
  },
  {
    code: 'ikorodu_onsite',
    label: "Can't stay on-site in Ikorodu",
    shortLabel: 'On-Site Ikorodu',
  },
  {
    code: 'shared_flat',
    label: "Can't live in a shared flat",
    shortLabel: 'Shared Flat',
  },
  {
    code: 'video_step',
    label: "Don't want to record the 60-second video",
    shortLabel: '60s Video',
  },
  {
    code: 'pay_terms',
    label: "Pay or terms don't fit what I need",
    shortLabel: 'Pay / Terms',
  },
  {
    code: 'other_role',
    label: 'Got another role / not interested',
    shortLabel: 'Other Role / Not Interested',
  },
] as const;

export function parseWithdrawReason(raw?: string | null): {
  code: string;
  label: string;
  shortLabel: string;
  note: string;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return {
      code: '',
      label: 'Stopped application',
      shortLabel: 'Withdrawn',
      note: '',
    };
  }

  const colonIdx = trimmed.indexOf(':');
  const candidateCode = (colonIdx >= 0 ? trimmed.slice(0, colonIdx) : trimmed).trim();
  const note = colonIdx >= 0 ? trimmed.slice(colonIdx + 1).trim() : '';

  if (candidateCode === 'closed_by_reviewer') {
    return {
      code: 'closed_by_reviewer',
      label: 'Closed by reviewer (not moving forward)',
      shortLabel: 'Closed by Reviewer',
      note,
    };
  }

  const matched = WRITER_WITHDRAW_REASON_OPTIONS.find((opt) => opt.code === candidateCode);
  if (matched) {
    return {
      code: matched.code,
      label: matched.label,
      shortLabel: matched.shortLabel,
      note,
    };
  }

  return {
    code: 'closed_by_reviewer',
    label: trimmed,
    shortLabel: trimmed.length > 28 ? `${trimmed.slice(0, 25)}...` : trimmed,
    note: '',
  };
}

export function buildWriterOptOutUrl(id?: string | null, token?: string | null): string {
  const cleanId = (id || '').trim();
  const cleanToken = (token || '').trim();
  if (cleanId && cleanToken) {
    return `https://foodnerve.com/writers/opt-out?id=${encodeURIComponent(cleanId)}&token=${encodeURIComponent(cleanToken)}`;
  }
  return 'https://foodnerve.com/writers/opt-out';
}

export function buildProspectOptOutUrl(prospectId?: string | null, token?: string | null): string {
  const cleanId = (prospectId || '').trim();
  const cleanToken = (token || '').trim();
  if (cleanId && cleanToken) {
    return `https://foodnerve.com/writers/opt-out?prospectId=${encodeURIComponent(cleanId)}&token=${encodeURIComponent(cleanToken)}`;
  }
  return 'https://foodnerve.com/writers/opt-out';
}

export interface CompletedInviteCopyInput {
  fullName?: string | null;
  meetingLink?: string;
  meetingTime?: string;
  mode: CompletedInviteMode;
  customNote?: string;
}

export interface DraftStageInput {
  currentPage?: number | null;
  fullName?: string | null;
  boyStoryText?: string | null;
  aiFounderSearchText?: string | null;
  videoUrl?: string | null;
  schoolAgeProofUrl?: string | null;
}

export interface DraftStageInfo {
  stage: DraftDropOffStage;
  label: string;
  shortReason: string;
  isPage3: boolean;
  chipColor: 'error' | 'warning' | 'info' | 'default';
}

export interface StageEmailContent {
  subject: string;
  html: string;
  text: string;
  stageInfo: DraftStageInfo;
}

function getFirstName(fullName?: string | null): string {
  const trimmed = fullName?.trim();
  if (!trimmed) return 'there';
  return trimmed.split(/\s+/)[0] || 'there';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Classifies an incomplete writer draft into its exact drop-off stage so
 * follow-up emails and WhatsApp messages address what stopped the applicant.
 */
export function classifyDraftDropOff(input: DraftStageInput): DraftStageInfo {
  const step = Number(input.currentPage ?? 1);
  const hasVideo = Boolean(input.videoUrl?.trim());
  const hasProof = Boolean(input.schoolAgeProofUrl?.trim());
  const hasBoyStory = Boolean(input.boyStoryText?.trim());
  const hasAiCheck = Boolean(input.aiFounderSearchText?.trim());

  if (step >= 3 || hasVideo || hasProof || hasBoyStory || hasAiCheck) {
    if (hasVideo && !hasProof) {
      return {
        stage: 'proof_stuck',
        label: 'Stopped at ID Proof',
        shortReason: 'Completed writing + 60s video; only Proof of School & Age upload left.',
        isPage3: true,
        chipColor: 'warning',
      };
    }
    if (!hasVideo && (hasBoyStory || hasAiCheck)) {
      return {
        stage: 'video_stuck',
        label: 'Stopped at 60s Video',
        shortReason: 'Filled Page 3 writing/AI check and stalled at the 60s video upload.',
        isPage3: true,
        chipColor: 'error',
      };
    }
    return {
      stage: 'page3_writing',
      label: 'Stopped on Page 3',
      shortReason: 'Reached Step 3 (availability, story, 60s video & ID proof remaining).',
      isPage3: true,
      chipColor: 'error',
    };
  }

  if (step === 2) {
    return {
      stage: 'page2_prompt',
      label: 'Stopped on Page 2',
      shortReason: 'Finished profile details; paused on the Step 2 writing prompt.',
      isPage3: false,
      chipColor: 'info',
    };
  }

  return {
    stage: 'page1_profile',
    label: 'Stopped on Page 1',
    shortReason: 'Started Step 1 profile details and saved an early draft.',
    isPage3: false,
    chipColor: 'default',
  };
}

function renderOptOutHtmlFooter(optOutUrl?: string): string {
  const clean = (optOutUrl || '').trim();
  if (!clean) return '';
  const safeUrl = escapeHtml(clean);
  return `<p style="margin: 10px 0 0; font-size: 12px; line-height: 1.5; color: #9CA3AF;">Not pursuing Batch 3? <a href="${safeUrl}" style="color: #6B7280; text-decoration: underline;">Stop follow-up emails here</a>.</p>`;
}

function renderOptOutTextFooter(optOutUrl?: string): string {
  const clean = (optOutUrl || '').trim();
  if (!clean) return '';
  return `\nNot pursuing Batch 3? Stop follow-up emails here: ${clean}`;
}

function wrapEmailHtml(params: {
  eyebrow: string;
  heading: string;
  bannerHtml?: string;
  paragraphsHtml: string[];
  calloutHtml?: string;
  ctaLabel: string;
  resumeUrl: string;
  optOutUrl?: string;
}): string {
  const safeUrl = escapeHtml(params.resumeUrl);
  const bodyParagraphs = params.paragraphsHtml
    .map(
      (p) =>
        `<p style="margin: 0 0 14px; font-size: 15px; line-height: 1.65; color: #374151;">${p}</p>`,
    )
    .join('\n');

  const callout = params.calloutHtml
    ? `<div style="margin: 18px 0; padding: 14px 16px; border-radius: 10px; background: #F0FDF4; border: 1px solid #BBF7D0; font-size: 14px; line-height: 1.6; color: #14532D;">${params.calloutHtml}</div>`
    : '';

  return `<!DOCTYPE html>
<html>
  <body style="margin: 0; padding: 24px 12px; background-color: #F6F4EF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111827;">
    <div style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2DDD2; border-radius: 14px; overflow: hidden;">
      <div style="padding: 22px 26px; background: #0B221D; color: #FFFFFF;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #F5C451; font-weight: 700; margin-bottom: 6px;">
          ${escapeHtml(params.eyebrow)}
        </div>
        <h1 style="margin: 0; font-size: 20px; line-height: 1.3; font-weight: 700; color: #FFFFFF;">
          ${escapeHtml(params.heading)}
        </h1>
      </div>
      <div style="padding: 24px 26px;">
        ${params.bannerHtml || ''}
        ${bodyParagraphs}
        ${callout}
        <div style="margin: 22px 0 18px;">
          <a href="${safeUrl}" style="display: inline-block; background: #0B221D; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 22px; border-radius: 8px;">
            ${escapeHtml(params.ctaLabel)}
          </a>
        </div>
        <p style="margin: 0 0 12px; font-size: 13px; line-height: 1.55; color: #6B7280;">
          If the button does not open directly, paste this saved link into your browser:<br/>
          <a href="${safeUrl}" style="color: #0B221D; word-break: break-all;">${safeUrl}</a>
        </p>
        <hr style="border: 0; border-top: 1px solid #E5E7EB; margin: 20px 0;" />
        <p style="margin: 0; font-size: 13px; line-height: 1.55; color: #6B7280;">
          Questions or need help finishing up? Reply to this email or message Raphael on WhatsApp at <strong>+234 905 073 7183</strong>.<br/>
          &mdash; FoodNerve Writers Cohort &bull; Darkpore Media Africa
        </p>
        ${renderOptOutHtmlFooter(params.optOutUrl)}
      </div>
    </div>
  </body>
</html>`;
}

/**
 * Generates editable email + WhatsApp copy for completed applicants,
 * supporting both the standard 6 PM invite and custom per-person follow-ups.
 */
export function buildCompletedMeetingInviteCopy(
  input: CompletedInviteCopyInput,
): { subject: string; bodyText: string } {
  const session = getNextOfficeHourSession();
  const firstName = getFirstName(input.fullName);
  const meetingTime = (input.meetingTime || session.timeLabel).trim();
  const meetingLink = (input.meetingLink || OFFICE_HOUR_MEET_LINK).trim();
  const shortSlot = `${session.shortDateLabel}, ${session.shortTimeLabel}`;

  if (input.mode === 'ai_personal') {
    const note =
      input.customNote?.trim() ||
      "I noticed a few parts sounded slightly AI-assisted, and because I care about knowing the real thinker behind the words, I'd really love to hear your natural voice live.";
    return {
      subject: `I read your FoodNerve application — join us on ${shortSlot}`,
      bodyText: [
        `Hi ${firstName},`,
        '',
        `Thank you so much for putting time into your FoodNerve Batch 3 application. I personally read through what you shared — ${note}`,
        '',
        `I'd love to invite you to our live meeting on ${meetingTime} so we can chat directly and see how you fit into the cohort.`,
        '',
        `Google Meet link: ${meetingLink}`,
        '',
        'Please reply or drop me a quick message on WhatsApp (+234 905 073 7183) once you see this so I can look out for you.',
        '',
        'Warmly,',
        'Raphael — FoodNerve',
      ].join('\n'),
    };
  }

  return {
    subject: `You're invited: FoodNerve Batch 3 Writers meeting (${shortSlot})`,
    bodyText: [
      `Hi ${firstName},`,
      '',
      `Thank you genuinely for completing your FoodNerve Batch 3 Writer application. I've reviewed your submission and I'd love for you to join our live selection and onboarding meeting on ${meetingTime}.`,
      '',
      `Google Meet link: ${meetingLink}`,
      '',
      'Please reply or send me a quick message on WhatsApp (+234 905 073 7183) to confirm you can make it.',
      '',
      'Warmly,',
      'Raphael — FoodNerve',
    ].join('\n'),
  };
}

/**
 * Generates warm, respectful copy for an applicant who is overqualified for this entry-level cohort.
 */
export function buildOverqualifiedRejectionCopy(params: {
  fullName?: string | null;
}): { subject: string; bodyText: string } {
  const firstName = getFirstName(params.fullName);
  return {
    subject: 'Update on your FoodNerve Batch 3 Writer application',
    bodyText: [
      `Hi ${firstName},`,
      '',
      'Thank you sincerely for taking the time to apply for our FoodNerve Batch 3 Writers cohort and share your story with us.',
      '',
      "After reviewing your profile carefully, we feel you are overqualified for this particular entry-level student cohort, so we won't be able to proceed with your application for Batch 3.",
      '',
      "We truly appreciate your interest in what we're building at FoodNerve and wish you every success in your studies and writing ahead.",
      '',
      'Warm regards,',
      'Raphael — FoodNerve',
    ].join('\n'),
  };
}

/**
 * Renders an editorial application-update / polite rejection email HTML cleanly.
 */
export function renderRejectionEmailHtml(params: {
  subject: string;
  bodyText: string;
}): string {
  const paragraphsHtml = params.bodyText
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((block) => {
      const escaped = escapeHtml(block.trim()).replace(/\n/g, '<br/>');
      return `<p style="margin: 0 0 14px; font-size: 15px; line-height: 1.65; color: #374151;">${escaped}</p>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html>
  <body style="margin: 0; padding: 24px 12px; background-color: #F6F4EF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111827;">
    <div style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2DDD2; border-radius: 14px; overflow: hidden;">
      <div style="padding: 22px 26px; background: #0B221D; color: #FFFFFF;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #F5C451; font-weight: 700; margin-bottom: 6px;">
          FoodNerve Batch 3 Writers &bull; Application Update
        </div>
        <h1 style="margin: 0; font-size: 20px; line-height: 1.3; font-weight: 700; color: #FFFFFF;">
          ${escapeHtml(params.subject)}
        </h1>
      </div>
      <div style="padding: 24px 26px;">
        ${paragraphsHtml}
        <hr style="border: 0; border-top: 1px solid #E5E7EB; margin: 20px 0;" />
        <p style="margin: 0; font-size: 13px; line-height: 1.55; color: #6B7280;">
          Questions? Reply to this email or reach us at <strong>foodnerve.com</strong>.<br/>
          &mdash; FoodNerve Writers Cohort &bull; Darkpore Media Africa
        </p>
      </div>
    </div>
  </body>
</html>`;
}

/**
 * Generates the Today 6 PM correction + live countdown email for completed applicants.
 */
export function buildCompletedTodayCorrectionEmail(params: {
  fullName?: string | null;
  meetingLink?: string;
  meetingTime?: string;
  targetIso?: string;
  recipientKey?: string;
  optOutUrl?: string;
}): { subject: string; html: string; text: string } {
  const firstName = getFirstName(params.fullName);
  const safeName = escapeHtml(firstName);
  const meetingLink = (params.meetingLink || DEFAULT_MEETING_LINK).trim();
  const safeLink = escapeHtml(meetingLink);
  const meetingTime = (params.meetingTime || DEFAULT_MEETING_TIME_LABEL).trim();
  const safeMeetingTime = escapeHtml(meetingTime);
  const targetIso = (params.targetIso || DEFAULT_MEETING_ISO).trim();
  const subject = 'Quick correction: FoodNerve Writers meeting is TODAY at 6:00 PM (in a few hours!)';

  const countdownBanner = renderCountdownImgHtml(targetIso, params.recipientKey);
  const html = `<!DOCTYPE html>
<html>
  <body style="margin: 0; padding: 24px 12px; background-color: #F6F4EF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111827;">
    <div style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2DDD2; border-radius: 14px; overflow: hidden;">
      <div style="padding: 22px 26px; background: #0B221D; color: #FFFFFF;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #F5C451; font-weight: 700; margin-bottom: 6px;">
          CORRECTION &bull; MEETING IS TODAY AT 6:00 PM
        </div>
        <h1 style="margin: 0; font-size: 20px; line-height: 1.3; font-weight: 700; color: #FFFFFF;">
          Our meeting is TODAY in just a few hours (6:00 PM WAT)
        </h1>
      </div>
      <div style="padding: 24px 26px;">
        ${countdownBanner}
        <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.65; color: #374151;">
          Hi ${safeName},
        </p>
        <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.65; color: #374151;">
          Quick correction — my earlier note said &ldquo;tomorrow&rdquo; because I drafted it last night, and it went out early this morning.
        </p>
        <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.65; color: #374151;">
          Our FoodNerve Batch 3 Writers meeting is <strong>TODAY (${safeMeetingTime})</strong> — just a few hours from now!
        </p>
        <div style="margin: 18px 0; padding: 14px 16px; border-radius: 10px; background: #F0FDF4; border: 1px solid #BBF7D0; font-size: 14px; line-height: 1.6; color: #14532D;">
          <strong>When:</strong> ${safeMeetingTime}<br/>
          <strong>Google Meet link:</strong> <a href="${safeLink}" style="color: #0B221D; word-break: break-all;">${safeLink}</a>
        </div>
        <div style="margin: 20px 0 16px;">
          <a href="${safeLink}" style="display: inline-block; background: #0B221D; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 22px; border-radius: 8px;">
            Join Google Meet at 6:00 PM
          </a>
        </div>
        <hr style="border: 0; border-top: 1px solid #E5E7EB; margin: 20px 0;" />
        <p style="margin: 0; font-size: 13px; line-height: 1.55; color: #6B7280;">
          Reply or message me on WhatsApp at <strong>+234 905 073 7183</strong> once you see this so I know you got the time update.<br/>
          &mdash; Raphael, FoodNerve
        </p>
        ${renderOptOutHtmlFooter(params.optOutUrl)}
      </div>
    </div>
  </body>
</html>`;

  const text = [
    `Hi ${firstName},`,
    '',
    'Quick correction — my earlier email said "tomorrow" because I drafted it last night before it went out this morning.',
    '',
    `Our FoodNerve Batch 3 Writers meeting is TODAY (${meetingTime}) — just a few hours away!`,
    '',
    `Google Meet link: ${meetingLink}`,
    '',
    'Reply or message me on WhatsApp at +234 905 073 7183 once you see this.',
    '— Raphael, FoodNerve',
    ...(params.optOutUrl?.trim() ? [renderOptOutTextFooter(params.optOutUrl)] : []),
  ].join('\n');

  return { subject, html, text };
}

/**
 * Generates a warm WhatsApp correction message telling completed applicants the meeting is TODAY.
 */
export function buildCompletedTodayCorrectionWhatsApp(params: {
  fullName?: string | null;
  meetingLink?: string;
  meetingTime?: string;
}): string {
  const firstName = getFirstName(params.fullName);
  const meetingLink = (params.meetingLink || DEFAULT_MEETING_LINK).trim();
  const meetingTime = (params.meetingTime || DEFAULT_MEETING_TIME_LABEL).trim();
  return [
    `Hi ${firstName}, hope you're having a peaceful Sunday!`,
    '',
    'Quick correction from Raphael at FoodNerve — my earlier note said "tomorrow" by mistake because I prepared it last night before sending it out this morning.',
    '',
    `Our Batch 3 Writers meeting is actually ${meetingTime} (just a few hours from now). Thank you again for putting in the effort to apply — I'd really love to have you on the call!`,
    '',
    `Google Meet link: ${meetingLink}`,
    '',
    'Just reply "Got it" here or reach out if anything comes up.',
  ].join('\n');
}

/**
 * Generates the Today 6 PM correction + live countdown email for incomplete applicants,
 * encouraging submission before 6 PM today and offering a live video call alternative.
 */
export function buildIncompleteTodayCorrectionEmail(
  input: DraftStageInput,
  resumeUrl: string,
  options?: StageMessagingOptions & { targetIso?: string; recipientKey?: string },
): StageEmailContent {
  const stageInfo = classifyDraftDropOff(input);
  const firstName = getFirstName(input.fullName);
  const safeName = escapeHtml(firstName);
  const meetingTime = (options?.meetingTime || DEFAULT_MEETING_TIME_LABEL).trim();
  const safeMeetingTime = escapeHtml(meetingTime);
  const targetIso = (options?.targetIso || DEFAULT_MEETING_ISO).trim();
  const subject = 'Quick correction: Meeting is TODAY at 6:00 PM — finish your FoodNerve form before 6 PM';

  const stageNoteHtml =
    stageInfo.stage === 'proof_stuck'
      ? 'You already finished your writing sample and 60-second video — only your <strong>Proof of School &amp; Age</strong> upload on Step 3 is left.'
      : stageInfo.isPage3
        ? 'Your Page 1 &amp; 2 answers are already saved (and we fixed the in-page 60s video uploader &amp; camera recorder on Step 3).'
        : 'Everything you typed so far is saved, so you will pick up right where you paused.';

  const countdownBanner = renderCountdownImgHtml(targetIso, options?.recipientKey);
  const html = wrapEmailHtml({
    eyebrow: 'CORRECTION • FINISH BEFORE 6:00 PM TODAY',
    heading: 'Quick correction: finish your form before 6:00 PM TODAY',
    bannerHtml: countdownBanner,
    paragraphsHtml: [
      `Hi ${safeName},`,
      `Quick correction — our earlier email said &ldquo;tomorrow&rdquo; because it was drafted last night before going out this morning. The Batch 3 Writers selection meeting is actually <strong>TODAY (${safeMeetingTime})</strong> — just a few hours away!`,
      `${stageNoteHtml} Please try to finish and submit your form <strong>before 6:00 PM today</strong> using your saved link below.`,
      `If you run into any issues at all, message me directly on WhatsApp at <strong>+234 905 073 7183</strong>. And if sending the 60-second video is what is holding you up, <strong>I am open to jumping on a quick live video call with you where you answer the question live</strong> &mdash; the video is simply so I am assured you are a real person and have good articulation of the English language.`,
    ],
    calloutHtml: `<strong>Deadline today:</strong> Finish before <strong>${safeMeetingTime}</strong>, or WhatsApp <strong>+234 905 073 7183</strong> right now for help or a quick live call.`,
    ctaLabel: 'Finish Before 6:00 PM Today',
    resumeUrl,
    optOutUrl: options?.optOutUrl,
  });

  const text = [
    `Hi ${firstName},`,
    '',
    `Quick correction — our earlier note said "tomorrow", but our FoodNerve Batch 3 Writers meeting is actually TODAY (${meetingTime}), just a few hours away!`,
    '',
    'Please try to complete your form before 6:00 PM today using your saved link:',
    resumeUrl,
    '',
    'If you have any issues at all, message me on WhatsApp at +234 905 073 7183. And if you cannot send in your 60-second video, I am open to having a quick live video call with you answering the question live — the video is just to be assured you are a real person and have good articulation of the English language.',
    '— Raphael, FoodNerve',
    ...(options?.optOutUrl?.trim() ? [renderOptOutTextFooter(options.optOutUrl)] : []),
  ].join('\n');

  return { subject, html, text, stageInfo };
}

/**
 * Wraps plain-text invite copy into clean FoodNerve editorial email HTML
 * with a Google Meet CTA button when a valid meeting URL is supplied.
 */
export function renderMeetingInviteHtml(params: {
  subject: string;
  bodyText: string;
  meetingLink?: string;
  meetingTime?: string;
  optOutUrl?: string;
}): string {
  const meetingLink = (params.meetingLink || '').trim();
  const hasHttpLink = /^https?:\/\//i.test(meetingLink);
  const safeLink = escapeHtml(meetingLink);
  const meetingTime = (params.meetingTime || DEFAULT_MEETING_TIME_LABEL).trim();

  const paragraphsHtml = params.bodyText
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((block) => {
      const escaped = escapeHtml(block.trim()).replace(/\n/g, '<br/>');
      return `<p style="margin: 0 0 14px; font-size: 15px; line-height: 1.65; color: #374151;">${escaped}</p>`;
    })
    .join('\n');

  const meetingCallout = hasHttpLink
    ? `<div style="margin: 18px 0; padding: 14px 16px; border-radius: 10px; background: #F0FDF4; border: 1px solid #BBF7D0; font-size: 14px; line-height: 1.6; color: #14532D;">
        <strong>Time:</strong> ${escapeHtml(meetingTime)}<br/>
        <strong>Video link:</strong> <a href="${safeLink}" style="color: #0B221D; word-break: break-all;">${safeLink}</a>
      </div>
      <div style="margin: 20px 0 16px;">
        <a href="${safeLink}" style="display: inline-block; background: #0B221D; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 22px; border-radius: 8px;">
          Join Google Meet
        </a>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html>
  <body style="margin: 0; padding: 24px 12px; background-color: #F6F4EF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111827;">
    <div style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2DDD2; border-radius: 14px; overflow: hidden;">
      <div style="padding: 22px 26px; background: #0B221D; color: #FFFFFF;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #F5C451; font-weight: 700; margin-bottom: 6px;">
          FoodNerve Batch 3 Writers &bull; Meeting Invitation
        </div>
        <h1 style="margin: 0; font-size: 20px; line-height: 1.3; font-weight: 700; color: #FFFFFF;">
          ${escapeHtml(params.subject)}
        </h1>
      </div>
      <div style="padding: 24px 26px;">
        ${paragraphsHtml}
        ${meetingCallout}
        <hr style="border: 0; border-top: 1px solid #E5E7EB; margin: 20px 0;" />
        <p style="margin: 0; font-size: 13px; line-height: 1.55; color: #6B7280;">
          Questions? Reply to this email or message Raphael on WhatsApp at <strong>+234 905 073 7183</strong>.<br/>
          &mdash; FoodNerve Writers Cohort &bull; Darkpore Media Africa
        </p>
        ${renderOptOutHtmlFooter(params.optOutUrl)}
      </div>
    </div>
  </body>
</html>`;
}

/**
 * Generates stage-specific reminder email subject, HTML, and plain text.
 * Reminds incomplete applicants about today's 6 PM meeting and offers
 * a quick live video call alternative for the 60s video requirement.
 */
export function buildStageEmailContent(
  input: DraftStageInput,
  resumeUrl: string,
  options?: StageMessagingOptions,
): StageEmailContent {
  const stageInfo = classifyDraftDropOff(input);
  const firstName = getFirstName(input.fullName);
  const safeName = escapeHtml(firstName);
  const meetingTime = (options?.meetingTime || DEFAULT_MEETING_TIME_LABEL).trim();
  const safeMeetingTime = escapeHtml(meetingTime);

  const videoCallHtmlNote =
    `If you run into any issue at all, reply or message me on WhatsApp at <strong>+234 905 073 7183</strong>. And if sending the 60-second video is what is holding you up, <strong>I am open to jumping on a quick live video call with you where you answer the question live</strong> &mdash; the video is simply so I am assured you are a real person and have good articulation of English.`;
  const videoCallPlainNote =
    `If you have any issues at all, message me on WhatsApp at +234 905 073 7183. And if you cannot send in your 60-second video, I am open to having a quick live video call with you where you answer the question live — the video is simply to be assured you are a real person and have good articulation of the English language.`;

  const optOutLines = options?.optOutUrl?.trim() ? [renderOptOutTextFooter(options.optOutUrl)] : [];

  switch (stageInfo.stage) {
    case 'video_stuck': {
      const subject = 'Meeting is today at 6 PM — finish your FoodNerve form (or do a quick live video call)';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Today 6 PM Meeting',
        heading: 'Wrap up Step 3 before today’s 6 PM meeting',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `We are holding our Batch 3 Writers selection meeting (${safeMeetingTime}), and I noticed you stopped right at the 60-second video step on Step 3 with your earlier writing already saved.`,
          `<strong>Two easy ways to finish before 6 PM:</strong> first, we fixed the in-page video upload &amp; camera recorder so submitting directly on the page now works cleanly. Second, if uploading still gives you any trouble, ${videoCallHtmlNote}`,
          `Open your saved link below to finish before 6:00 PM.`,
        ],
        calloutHtml:
          `<strong>Meeting time:</strong> ${safeMeetingTime}.<br/><strong>Stuck on the video?</strong> Message <strong>+234 905 073 7183</strong> on WhatsApp and we can do a quick live video call answering the prompt.`,
        ctaLabel: 'Resume & Submit Step 3',
        resumeUrl,
        optOutUrl: options?.optOutUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        `Quick update: our FoodNerve Batch 3 Writers meeting is scheduled for ${meetingTime}, and your application stopped right at the 60-second video on Step 3 with your earlier writing saved.`,
        '',
        'We fixed the in-page video upload and camera recorder, so you can submit right here before 6 PM:',
        resumeUrl,
        '',
        videoCallPlainNote,
        '- Raphael, FoodNerve',
        ...optOutLines,
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'proof_stuck': {
      const subject = 'One upload left before today’s 6 PM FoodNerve meeting';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Almost Done',
        heading: 'Upload your ID proof before today’s 6 PM meeting',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `Our Batch 3 Writers selection meeting is scheduled for ${safeMeetingTime}, and you already finished both your writing sample and 60-second video!`,
          `Literally only your <strong>Proof of School &amp; Age</strong> upload (Student ID, course form, admission letter, or ID — max 10 MB PDF/image) is left before you can submit.`,
          `${videoCallHtmlNote}`,
        ],
        calloutHtml:
          `<strong>Meeting time:</strong> ${safeMeetingTime}. Open your saved link below to attach your document and submit before 6 PM.`,
        ctaLabel: 'Upload Proof & Submit',
        resumeUrl,
        optOutUrl: options?.optOutUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        `Our FoodNerve Batch 3 Writers meeting is scheduled for ${meetingTime}, and you already completed your writing sample and 60-second video!`,
        '',
        'Only your Proof of School & Age upload (Student ID, course form, admission letter, or ID, max 10 MB PDF/image) is left before you can submit:',
        resumeUrl,
        '',
        videoCallPlainNote,
        '- Raphael, FoodNerve',
        ...optOutLines,
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'page3_writing': {
      const subject = 'FoodNerve meeting is today at 6 PM — complete Step 3 (video fixed or live call)';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Final Step',
        heading: 'Complete Step 3 before today’s 6 PM meeting',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `Quick reminder that our FoodNerve Batch 3 Writers meeting is scheduled for ${safeMeetingTime}. You already made it to the final page (Step 3 of 3) and your Step 1 &amp; 2 answers are saved.`,
          `Note that we also fixed the in-page video upload &amp; camera recorder if you hit a snag earlier. ${videoCallHtmlNote}`,
          `Use your saved link below to finish Step 3 before 6:00 PM.`,
        ],
        calloutHtml:
          `<strong>Meeting time:</strong> ${safeMeetingTime}. Need a quick live video call instead of uploading? Message <strong>+234 905 073 7183</strong> on WhatsApp.`,
        ctaLabel: 'Resume Step 3',
        resumeUrl,
        optOutUrl: options?.optOutUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        `Our FoodNerve Batch 3 Writers meeting is scheduled for ${meetingTime}, and you already reached the final page (Step 3 of 3) with your Page 1 & 2 answers saved.`,
        '',
        'We fixed the in-page video uploader & camera recorder, so you can continue right here:',
        resumeUrl,
        '',
        videoCallPlainNote,
        '- Raphael, FoodNerve',
        ...optOutLines,
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'page2_prompt': {
      const subject = 'Our FoodNerve meeting is today at 6 PM — finish your writing draft';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Saved Draft',
        heading: 'Finish Step 2 before today’s 6 PM meeting',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `Our FoodNerve Batch 3 Writers meeting is scheduled for ${safeMeetingTime}. Your Step 1 profile is saved — only the short Step 2 writing sample and final Step 3 are left.`,
          `${videoCallHtmlNote}`,
          `Continue right from where you stopped using your personal link below.`,
        ],
        calloutHtml:
          `<strong>Meeting time:</strong> ${safeMeetingTime}. Open your link below to complete Steps 2 &amp; 3 before 6 PM.`,
        ctaLabel: 'Continue Step 2',
        resumeUrl,
        optOutUrl: options?.optOutUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        `Our FoodNerve Batch 3 Writers meeting is scheduled for ${meetingTime}. Your Step 1 profile is saved — all that is left is your Step 2 writing sample and Step 3.`,
        '',
        'Continue your saved draft here:',
        resumeUrl,
        '',
        videoCallPlainNote,
        '- Raphael, FoodNerve',
        ...optOutLines,
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'page1_profile': {
      const subject = 'Our FoodNerve Writers meeting is today at 6 PM — finish your form';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Saved Draft',
        heading: 'Complete your application before today at 6 PM',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `Our FoodNerve Batch 3 Writers meeting is scheduled for ${safeMeetingTime}, and we saved the application you started earlier (<strong>&#8358;25,000/week paid weekly</strong>, 5 flexible work days/week, &#8358;0 rent with 24/7 solar power + Starlink in Ikorodu, no personal laptop needed).`,
          `${videoCallHtmlNote}`,
          `Pick up your saved draft below before 6:00 PM.`,
        ],
        calloutHtml:
          `<strong>Meeting time:</strong> ${safeMeetingTime}. Finish your form before 6 PM, or WhatsApp <strong>+234 905 073 7183</strong> if anything blocks you.`,
        ctaLabel: 'Resume Application',
        resumeUrl,
        optOutUrl: options?.optOutUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        `Our FoodNerve Batch 3 Writers meeting is scheduled for ${meetingTime}, and your saved draft is ready to finish before 6 PM:`,
        resumeUrl,
        '',
        videoCallPlainNote,
        '- Raphael, FoodNerve',
        ...optOutLines,
      ].join('\n');

      return { subject, html, text, stageInfo };
    }
  }
}

/**
 * Generates a tailored WhatsApp message matching where the applicant stopped,
 * telling them the meeting is today at 6 PM and offering a quick live
 * video call if they cannot upload/send the 60s video.
 */
export function buildStageWhatsAppMessage(
  input: DraftStageInput,
  resumeUrl: string,
  options?: StageMessagingOptions,
): string {
  const stageInfo = classifyDraftDropOff(input);
  const firstName = getFirstName(input.fullName);
  const meetingTime = (options?.meetingTime || DEFAULT_MEETING_TIME_LABEL).trim();
  const careFooter =
    "Please don't hesitate to message me right here if anything is giving you trouble. And if sending the 60s video is what's holding you up, please don't stress at all — I'm very happy to hop on a quick live video call with you where you just answer the question live. The video is simply so I'm sure you're a real person and communicate clearly in English. Rooting for you!";

  switch (stageInfo.stage) {
    case 'video_stuck':
      return [
        `Hi ${firstName}, happy Sunday! It's Raphael from FoodNerve.`,
        '',
        `Quick update: our Batch 3 Writers meeting is ${meetingTime}. I saw you made it all the way to Step 3 and your writing is safely saved — you only paused at the 60s video step (we fixed the in-page video uploader too!).`,
        '',
        `If you can wrap up before 6 PM today, your saved draft is waiting right here: ${resumeUrl}`,
        '',
        careFooter,
      ].join('\n');

    case 'proof_stuck':
      return [
        `Hi ${firstName}, happy Sunday! It's Raphael from FoodNerve.`,
        '',
        `Thank you for putting so much care into your application — I saw you already finished your writing and 60s video! Our Batch 3 meeting is ${meetingTime}, and only your Proof of School & Age upload is left before 6 PM: ${resumeUrl}`,
        '',
        'If anything is blocking you from uploading it, message me right here so I can help you sort it out quickly.',
      ].join('\n');

    case 'page3_writing':
      return [
        `Hi ${firstName}, happy Sunday! It's Raphael from FoodNerve.`,
        '',
        `Quick reminder that our Batch 3 Writers meeting is ${meetingTime}. You already got all the way to the final page (Step 3) with Pages 1 & 2 safely saved — finish before 6 PM here: ${resumeUrl}`,
        '',
        careFooter,
      ].join('\n');

    case 'page2_prompt':
      return [
        `Hi ${firstName}, happy Sunday! It's Raphael from FoodNerve.`,
        '',
        `Thanks for starting your Batch 3 Writer application — your Step 1 profile is saved. Our selection meeting is ${meetingTime}, so whenever you get a quiet moment before 6 PM, you can continue right here: ${resumeUrl}`,
        '',
        careFooter,
      ].join('\n');

    case 'page1_profile':
      return [
        `Hi ${firstName}, happy Sunday! It's Raphael from FoodNerve.`,
        '',
        `Saw you started applying for our Batch 3 Paid Writer cohort and wanted to check in gently — our meeting is ${meetingTime}. Your early draft is saved if you'd like to finish before 6 PM: ${resumeUrl}`,
        '',
        careFooter,
      ].join('\n');
  }
}

export type OfficeHourGenderFilter = 'all' | 'male' | 'female';

export interface OfficeHourFilterOptions {
  includeDrafts: boolean;
  includeSilentCompleted: boolean;
  genderFilter: OfficeHourGenderFilter;
  lagosOgunOnly: boolean;
  adults18to30Only?: boolean;
  /** @deprecated Legacy alias kept for compatibility; uses WRITER_MIN_AGE..WRITER_MAX_AGE (18-28) range. */
  adults18to26Only?: boolean;
}

const LAGOS_OGUN_UNI_REGEX =
  /unilag|lagos|lasu|lasustech|yaba|yabatech|oou|onabanjo|covenant|babcock|pan-atlantic|caleb|redeemer|funaab|abeokuta|tasued|tai solarin|trinity/i;

export function isLagosOgunUniversity(university?: string | null): boolean {
  return LAGOS_OGUN_UNI_REGEX.test((university || '').trim());
}

/**
 * Computes exact integer age from a YYYY-MM-DD (or parseable) date of birth string.
 */
export function computeExactAgeFromDob(
  dob?: string | null,
  refDate: Date = new Date(),
): number | null {
  const raw = (dob || '').trim();
  if (!raw) return null;

  let birthYear: number;
  let birthMonth: number; // 0-indexed
  let birthDay: number;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (isoMatch) {
    birthYear = Number(isoMatch[1]);
    birthMonth = Number(isoMatch[2]) - 1;
    birthDay = Number(isoMatch[3]);
    const check = new Date(birthYear, birthMonth, birthDay);
    if (
      check.getFullYear() !== birthYear ||
      check.getMonth() !== birthMonth ||
      check.getDate() !== birthDay
    ) {
      return null;
    }
  } else {
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return null;
    birthYear = parsed.getFullYear();
    birthMonth = parsed.getMonth();
    birthDay = parsed.getDate();
  }

  let age = refDate.getFullYear() - birthYear;
  const monthDiff = refDate.getMonth() - birthMonth;
  if (monthDiff < 0 || (monthDiff === 0 && refDate.getDate() < birthDay)) {
    age -= 1;
  }
  return age >= 0 && age < 120 ? age : null;
}

export function computeAgeFromDob(
  dateOfBirth?: string | null,
  refDate: Date = new Date(),
): number | null {
  const age = computeExactAgeFromDob(dateOfBirth, refDate);
  return age !== null && age > 10 && age < 90 ? age : null;
}

const MS_PER_YEAR = 365.2425 * 24 * 60 * 60 * 1000;

export interface ProspectAgeDisplay {
  label: string;
  numericAge: number | null;
  outOfRange: boolean;
  isEstimated: boolean;
}

/**
 * Formats a Past Lead's DOB or recorded age as their live decimal age right now
 * (e.g. "24.6 yrs"), flagging DOB typos and ages outside WRITER_MIN_AGE..WRITER_MAX_AGE.
 */
export function formatProspectDecimalAge(
  ageOrDob?: string | null,
  submittedCsvAt?: string | null,
  now: Date = new Date(),
): ProspectAgeDisplay | null {
  const raw = (ageOrDob || '').trim();
  if (!raw) return null;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    const d = Number(isoMatch[3]);
    const dob = new Date(Date.UTC(y, m, d));
    if (
      dob.getUTCFullYear() === y &&
      dob.getUTCMonth() === m &&
      dob.getUTCDate() === d
    ) {
      const exactYears = (now.getTime() - dob.getTime()) / MS_PER_YEAR;
      if (exactYears < 5 || exactYears > 100) {
        return {
          label: `Check DOB (${raw})`,
          numericAge: null,
          outOfRange: true,
          isEstimated: false,
        };
      }
      const rounded = Math.round(exactYears * 10) / 10;
      return {
        label: `${rounded.toFixed(1)} yrs`,
        numericAge: rounded,
        outOfRange: rounded < WRITER_MIN_AGE || rounded > WRITER_MAX_AGE,
        isEstimated: false,
      };
    }
  }

  // Integer age recorded in an older CSV (e.g. "21" submitted on 2025/10/06)
  if (/^\d{1,2}(\.\d+)?$/.test(raw)) {
    const baseAge = Number(raw);
    if (Number.isFinite(baseAge) && baseAge >= 10 && baseAge <= 90) {
      let elapsedYears = 0;
      const csvDateMatch = /^(\d{4})[/-](\d{2})[/-](\d{2})/.exec((submittedCsvAt || '').trim());
      if (csvDateMatch) {
        const subDate = new Date(
          Date.UTC(Number(csvDateMatch[1]), Number(csvDateMatch[2]) - 1, Number(csvDateMatch[3])),
        );
        if (!Number.isNaN(subDate.getTime()) && now.getTime() > subDate.getTime()) {
          elapsedYears = (now.getTime() - subDate.getTime()) / MS_PER_YEAR;
        }
      }
      const rounded = Math.round((baseAge + elapsedYears) * 10) / 10;
      return {
        label: elapsedYears > 0 ? `~${rounded.toFixed(1)} yrs` : `${rounded.toFixed(1)} yrs`,
        numericAge: rounded,
        outOfRange: rounded < WRITER_MIN_AGE || rounded > WRITER_MAX_AGE,
        isEstimated: elapsedYears > 0,
      };
    }
  }

  // Fallback for "Age bracket: Yes" / "Age bracket: No"
  return {
    label: raw,
    numericAge: null,
    outOfRange: /\bno\b/i.test(raw),
    isEstimated: false,
  };
}

const SUPPRESSED_OUTREACH_STATUSES = new Set([
  'archived',
  'joined_call',
  'withdrawn',
  'rejected',
  'on_site',
  'retained',
]);

const EXCLUDED_SILENT_STATUSES = new Set([
  'archived',
  'joined_call',
  'withdrawn',
  'rejected',
  'on_site',
  'retained',
  'shortlisted',
]);

export function matchesOfficeHourFilter(
  row: {
    isCompleted?: boolean;
    status?: string | null;
    emailOptOutAt?: string | Date | null;
    gender?: string | null;
    university?: string | null;
    dateOfBirth?: string | null;
    email?: string | null;
  },
  opts: OfficeHourFilterOptions,
): boolean {
  const st = (row.status || '').trim().toLowerCase();
  if (SUPPRESSED_OUTREACH_STATUSES.has(st) || Boolean(row.emailOptOutAt)) {
    return false;
  }

  const email = (row.email || '').trim();
  if (!email || !email.includes('@')) return false;

  if (row.isCompleted) {
    if (!opts.includeSilentCompleted) return false;
    if (EXCLUDED_SILENT_STATUSES.has(st)) return false;
  } else if (!opts.includeDrafts) {
    return false;
  }

  if (opts.genderFilter !== 'all') {
    const g = (row.gender || '').trim().toLowerCase();
    if (opts.genderFilter === 'male' && !g.startsWith('m')) return false;
    if (opts.genderFilter === 'female' && !g.startsWith('f')) return false;
  }

  if (opts.lagosOgunOnly && !isLagosOgunUniversity(row.university)) {
    return false;
  }

  const enforceAdultRange = Boolean(opts.adults18to30Only ?? opts.adults18to26Only);
  if (enforceAdultRange) {
    const age = computeExactAgeFromDob(row.dateOfBirth);
    if (age === null || age < WRITER_MIN_AGE || age > WRITER_MAX_AGE) return false;
  }

  return true;
}

function toGCalUtcTimestamp(iso: string, fallbackIso: string): string {
  const ms = Date.parse(iso);
  const date = Number.isFinite(ms) ? new Date(ms) : new Date(fallbackIso);
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const LONG_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export interface NextOfficeHourSession {
  sessionKey: string;
  title: string;
  startIso: string;
  endIso: string;
  shortDateLabel: string;
  shortTimeLabel: string;
  timeLabel: string;
  shortBannerLabel: string;
  countdownHeader: string;
  countdownFooter: string;
  calendarTitle: string;
}

/**
 * Returns the upcoming FoodNerve Live Q&A & Onboarding session in Africa/Lagos (WAT):
 * rolling Sundays and Tuesdays 8:00 – 9:00 PM WAT (20:00:00+01:00 to 21:00:00+01:00),
 * advancing to the next Sun/Tue slot once >= 21:00 WAT on a call day.
 */
export function getNextOfficeHourSession(now: Date = new Date()): NextOfficeHourSession {
  // Shift to Africa/Lagos (UTC+1) so Sunday/Tuesday rollover is consistent everywhere
  const watNow = new Date(now.getTime() + 60 * 60 * 1000);
  const day = watNow.getUTCDay(); // 0 = Sunday, 2 = Tuesday
  let daysAhead: number;
  if (day === 0) {
    daysAhead = watNow.getUTCHours() >= 21 ? 2 : 0;
  } else if (day === 1) {
    daysAhead = 1;
  } else if (day === 2) {
    daysAhead = watNow.getUTCHours() >= 21 ? 5 : 0;
  } else {
    daysAhead = 7 - day;
  }

  const nextCall = new Date(
    Date.UTC(
      watNow.getUTCFullYear(),
      watNow.getUTCMonth(),
      watNow.getUTCDate() + daysAhead,
      12,
      0,
      0,
    ),
  );

  const yyyy = nextCall.getUTCFullYear();
  const monthIdx = nextCall.getUTCMonth();
  const mm = String(monthIdx + 1).padStart(2, '0');
  const dayNum = nextCall.getUTCDate();
  const dd = String(dayNum).padStart(2, '0');
  const shortMonth = SHORT_MONTHS[monthIdx];
  const longMonth = LONG_MONTHS[monthIdx];
  const sessionKey = `${yyyy}-${mm}-${dd}`;
  const isSunday = nextCall.getUTCDay() === 0;
  const shortDay = isSunday ? 'Sun' : 'Tue';
  const shortDayUpper = isSunday ? 'SUN' : 'TUE';
  const longDay = isSunday ? 'Sunday' : 'Tuesday';

  return {
    sessionKey,
    title: 'FoodNerve Live Q&A & Onboarding',
    startIso: `${sessionKey}T20:00:00+01:00`,
    endIso: `${sessionKey}T21:00:00+01:00`,
    shortDateLabel: `${shortDay}, ${shortMonth} ${dayNum}`,
    shortTimeLabel: '8:00 PM WAT',
    timeLabel: `${longDay}, ${longMonth} ${dayNum} · 8:00 – 9:00 PM (WAT)`,
    shortBannerLabel: `${shortDay}, ${dayNum} ${shortMonth} · 8:00 PM WAT (Live Q&A)`,
    countdownHeader: `FOODNERVE LIVE CALL · ${shortDayUpper}, ${shortMonth.toUpperCase()} ${dayNum} · 8:00 PM WAT`,
    countdownFooter: `Live countdown at open • ${longDay}, ${shortMonth} ${dayNum} • 8:00 PM (Lagos / WAT)`,
    calendarTitle: 'FoodNerve Live Q&A & Onboarding (Writers Cohort)',
  };
}

/**
 * Returns the call session for live guest attendance check-in:
 * stays pinned to today's date all evening (until 23:59 WAT) on Sunday/Tuesday
 * so late check-ins right after 9:00 PM still record under today's call.
 */
export function getCurrentCheckInSession(now: Date = new Date()): {
  sessionKey: string;
  sessionLabel: string;
} {
  const watNow = new Date(now.getTime() + 60 * 60 * 1000);
  const day = watNow.getUTCDay();
  if (day === 0 || day === 2) {
    const yyyy = watNow.getUTCFullYear();
    const monthIdx = watNow.getUTCMonth();
    const mm = String(monthIdx + 1).padStart(2, '0');
    const dayNum = watNow.getUTCDate();
    const dd = String(dayNum).padStart(2, '0');
    const longDay = day === 0 ? 'Sunday' : 'Tuesday';
    const longMonth = LONG_MONTHS[monthIdx];
    return {
      sessionKey: `${yyyy}-${mm}-${dd}`,
      sessionLabel: `${longDay}, ${longMonth} ${dayNum} · 8:00 – 9:00 PM (WAT)`,
    };
  }
  const next = getNextOfficeHourSession(now);
  return {
    sessionKey: next.sessionKey,
    sessionLabel: next.timeLabel,
  };
}

export function buildGoogleCalendarUrl(params?: {
  title?: string;
  startIso?: string;
  endIso?: string;
  meetingLink?: string;
  details?: string;
}): string {
  const session = getNextOfficeHourSession();
  const title = (params?.title || session.calendarTitle).trim();
  const startUtc = toGCalUtcTimestamp(params?.startIso || session.startIso, session.startIso);
  const endUtc = toGCalUtcTimestamp(params?.endIso || session.endIso, session.endIso);
  const meetingLink = (params?.meetingLink || OFFICE_HOUR_MEET_LINK).trim();
  const details = (
    params?.details ||
    `Open Q&A with Raphael & Dr. Adefolami for FoodNerve Batch 3 Writers.\nJoin on Google Meet: ${meetingLink}`
  ).trim();

  const qs = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startUtc}/${endUtc}`,
    location: meetingLink,
    details,
  });
  return `https://calendar.google.com/calendar/render?${qs.toString()}`;
}

/**
 * Generates the stage-aware FoodNerve Office Hour / Weekend Onboarding Q&A email
 * using explicit calendar dates so copy stays accurate as days roll forward.
 */
export function buildOfficeHourEmail(
  input: DraftStageInput & { isCompleted?: boolean },
  resumeUrl: string,
  options?: {
    meetingLink?: string;
    meetingTime?: string;
    targetIso?: string;
    endIso?: string;
    recipientKey?: string;
    now?: Date;
    sessionTitle?: string;
    optOutUrl?: string;
  },
): { subject: string; html: string; text: string } {
  const session = getNextOfficeHourSession(options?.now);
  const firstName = getFirstName(input.fullName);
  const safeName = escapeHtml(firstName);
  const isCompleted = Boolean(input.isCompleted);
  const stageInfo = classifyDraftDropOff(input);
  const sessionTitle = (options?.sessionTitle || session.title).trim();
  const safeSessionTitle = escapeHtml(sessionTitle);
  const meetingLink = (options?.meetingLink || OFFICE_HOUR_MEET_LINK).trim();
  const safeLink = escapeHtml(meetingLink);
  const meetingTime = (options?.meetingTime || session.timeLabel).trim();
  const safeMeetingTime = escapeHtml(meetingTime);
  const targetIso = (options?.targetIso || session.startIso).trim();
  const computedEndIso =
    options?.endIso ||
    (targetIso === session.startIso
      ? session.endIso
      : new Date(Date.parse(targetIso) + 60 * 60 * 1000).toISOString());
  const calendarUrl = buildGoogleCalendarUrl({
    title: session.calendarTitle,
    startIso: targetIso,
    endIso: computedEndIso,
    meetingLink,
  });
  const safeCalendarUrl = escapeHtml(calendarUrl);
  const safeResumeUrl = escapeHtml(resumeUrl);

  const subject = isCompleted
    ? `${sessionTitle} (${session.shortDateLabel}, ${session.shortTimeLabel}) — join live Q&A`
    : `Got a question before finishing? Join our ${sessionTitle} (${session.shortDateLabel}, ${session.shortTimeLabel})`;

  let stageLeadHtml = '';
  let stageLeadText = '';

  if (isCompleted) {
    stageLeadHtml = `You already finished your FoodNerve Batch 3 application. If you still have questions before picking a start date, come join us live on ${safeMeetingTime}.`;
    stageLeadText = `You already finished your FoodNerve Batch 3 application. If you still have questions before picking a start date, come join us live on ${meetingTime}.`;
  } else if (stageInfo.stage === 'video_stuck' || stageInfo.stage === 'proof_stuck') {
    stageLeadHtml = `You already wrote your story on our form. Come ask any question on ${safeMeetingTime} &mdash; you can even do the short 60-second voice check live on the call.`;
    stageLeadText = `You already wrote your story on our form. Come ask any question on ${meetingTime} — you can even do the short 60-second voice check live on the call.`;
  } else if (stageInfo.stage === 'page3_writing') {
    stageLeadHtml =
      'We saw you reached Step 3 and paused. Come ask how the short story prompt works &mdash; once it clicks, it takes five minutes.';
    stageLeadText =
      'We saw you reached Step 3 and paused. Come ask how the short story prompt works — once it clicks, it takes five minutes.';
  } else {
    stageLeadHtml = `We saw you started applying and paused around the schedule or flat step. Come ask us anything live on ${safeMeetingTime} before you decide.`;
    stageLeadText = `We saw you started applying and paused around the schedule or flat step. Come ask us anything live on ${meetingTime} before you decide.`;
  }

  const countdownBanner = renderCountdownImgHtml(
    targetIso,
    options?.recipientKey,
    session.countdownHeader,
    session.countdownFooter,
  );

  const html = `<!DOCTYPE html>
<html>
  <body style="margin: 0; padding: 24px 12px; background-color: #F6F4EF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111827;">
    <div style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2DDD2; border-radius: 14px; overflow: hidden;">
      <div style="padding: 22px 26px; background: #0B221D; color: #FFFFFF;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #F5C451; font-weight: 700; margin-bottom: 6px;">
          ${safeSessionTitle} &bull; Open Q&amp;A Call
        </div>
        <h1 style="margin: 0; font-size: 20px; line-height: 1.3; font-weight: 700; color: #FFFFFF;">
          Join us live: ${safeMeetingTime}
        </h1>
      </div>
      <div style="padding: 24px 26px;">
        ${countdownBanner}
        <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.65; color: #374151;">
          Hi ${safeName},
        </p>
        <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.65; color: #374151;">
          ${stageLeadHtml}
        </p>
        <div style="margin: 16px 0; padding: 14px 16px; border-radius: 10px; background: #F0FDF4; border: 1px solid #BBF7D0; font-size: 14px; line-height: 1.6; color: #14532D;">
          <p style="margin: 0 0 8px;"><strong>1. Weekends count toward the 5 days:</strong> You work 5 days a week and get 2 days off. Your 5 days can include Saturday and Sunday around lectures.</p>
          <p style="margin: 0 0 8px;"><strong>2. Live updates from Ikorodu:</strong> Our Batch 3 Writers&rsquo; Flat is open in Liadi, Ikorodu (₦25,000/week, ₦0 rent, solar power, Starlink, laptops &amp; paid AI). We&rsquo;ll answer safety and parent questions live &mdash; parents are welcome to listen in.</p>
          <p style="margin: 0;"><strong>3. Rolling start dates:</strong> New seats open weekly on a rolling basis. (To lock a seat, you still finish your saved form after the Q&amp;A.)</p>
        </div>
        <div style="margin: 16px 0; padding: 12px 16px; border-radius: 10px; background: #F8FAFC; border: 1px solid #E2E8F0; font-size: 14px; line-height: 1.6; color: #0F172A;">
          <strong>When:</strong> ${safeMeetingTime}<br/>
          <strong>Google Meet link:</strong> <a href="${safeLink}" style="color: #0B221D; word-break: break-all;">${safeLink}</a>
        </div>
        <div style="margin: 20px 0 14px;">
          <a href="${safeLink}" style="display: inline-block; background: #0B221D; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 20px; border-radius: 8px; margin-right: 10px; margin-bottom: 8px;">
            Join Live Call (${escapeHtml(session.shortDateLabel)})
          </a>
          <a href="${safeCalendarUrl}" style="display: inline-block; background: #F0FDF4; color: #064E3B; border: 1.5px solid #BBF7D0; text-decoration: none; font-weight: 700; font-size: 14px; padding: 10px 18px; border-radius: 8px; margin-bottom: 8px;">
            Add to Google Calendar
          </a>
        </div>
        ${
          !isCompleted
            ? `<p style="margin: 0 0 14px; font-size: 13.5px; line-height: 1.55; color: #374151;">
                Ready now? <a href="${safeResumeUrl}" style="color: #064E3B; font-weight: 700;">Finish your saved form right here</a>.
              </p>`
            : ''
        }
        <hr style="border: 0; border-top: 1px solid #E5E7EB; margin: 18px 0;" />
        <p style="margin: 0; font-size: 13px; line-height: 1.55; color: #6B7280;">
          Want to ask early? Reply here or WhatsApp Raphael at <strong>+234 905 073 7183</strong>.<br/>
          &mdash; Raphael &amp; Dr. Adefolami, FoodNerve
        </p>
        ${renderOptOutHtmlFooter(options?.optOutUrl)}
      </div>
    </div>
  </body>
</html>`;

  const text = [
    `Hi ${firstName},`,
    '',
    stageLeadText,
    '',
    'Three quick things to know before you join:',
    '1. Weekends count toward the 5 days (e.g., Sat & Sun + 3 weekdays around lectures, plus 2 days off).',
    "2. Our Batch 3 Writers' Flat is open in Liadi, Ikorodu (₦25,000/week, ₦0 rent, 24/7 solar, Starlink, laptops & paid AI). Parents are welcome to listen in.",
    '3. New seats open weekly on a rolling basis. Anyone who wants a seat still completes the saved form after the Q&A.',
    '',
    `When: ${meetingTime}`,
    `Google Meet: ${meetingLink}`,
    `Add to Google Calendar: ${calendarUrl}`,
    ...(!isCompleted ? ['', `Or finish your saved form here: ${resumeUrl}`] : []),
    '',
    'Questions before the call? WhatsApp +234 905 073 7183.',
    '— Raphael & Dr. Adefolami, FoodNerve',
    ...(options?.optOutUrl?.trim() ? [renderOptOutTextFooter(options.optOutUrl)] : []),
  ].join('\n');

  return { subject, html, text };
}

/**
 * Generates a warm Grade 5 WhatsApp invite for the upcoming FoodNerve live call
 * using explicit calendar dates (no relative day words).
 */
export function buildOfficeHourWhatsApp(
  input: DraftStageInput & { isCompleted?: boolean },
  resumeUrl: string,
  options?: {
    meetingLink?: string;
    meetingTime?: string;
    now?: Date;
    sessionTitle?: string;
  },
): string {
  const session = getNextOfficeHourSession(options?.now);
  const firstName = getFirstName(input.fullName);
  const meetingLink = (options?.meetingLink || OFFICE_HOUR_MEET_LINK).trim();
  const meetingTime = (options?.meetingTime || session.timeLabel).trim();
  const sessionTitle = (options?.sessionTitle || session.title).trim();
  const isCompleted = Boolean(input.isCompleted);

  if (isCompleted) {
    return [
      `Hi ${firstName}, it's Raphael from FoodNerve.`,
      '',
      `Thanks for finishing your Batch 3 Writer form! Our next ${sessionTitle} is on ${meetingTime}. Come join us to ask questions and lock in your start date.`,
      '',
      'Join the call here:',
      meetingLink,
      '',
      'Reply "In" if you will join the call!',
    ].join('\n');
  }

  return [
    `Hi ${firstName}, it's Raphael from FoodNerve.`,
    '',
    `Our next ${sessionTitle} is on ${meetingTime}. Come ask any question about the flat, schedule, or form. Parents can listen in too.`,
    '',
    'Join the call here:',
    meetingLink,
    '',
    'Your saved form link to continue right where you stopped:',
    resumeUrl,
    '',
    'Quick note: weekends count toward your 5 work days. We provide laptops, Starlink, and 24/7 solar at our Ikorodu flat (₦25,000/week, ₦0 rent).',
    '',
    'Reply "In" if you will join the call!',
  ].join('\n');
}

/**
 * Returns the next live call banner for /innovations/writers:
 * rolling Sundays and Tuesdays 8:00 PM (WAT).
 */
export function getNextVirtualMeetingLabel(now: Date = new Date()): string {
  return getNextOfficeHourSession(now).shortBannerLabel;
}

function formatProspectSourceLabel(sourceCsv?: string | null): string {
  const key = (sourceCsv || '').trim().toLowerCase();
  if (key === 'creative_team') return 'FoodNerve Creative Team';
  if (key === 'research_team_1' || key === 'research_team') return 'FoodNerve Research Team';
  return 'FoodNerve team';
}

/**
 * Generates an invite email for past CSV leads: primary CTA to apply at
 * https://foodnerve.com/writers, plus a dynamic note for the next Sun/Tue 8–9 PM WAT
 * live Q&A call in case they have questions or run into any issue on the form.
 */
export function buildProspectApplyInviteEmail(params: {
  fullName?: string | null;
  sourceCsv?: string | null;
  optOutUrl?: string | null;
  applyUrl?: string;
  meetingLink?: string;
  meetingTime?: string;
  now?: Date;
}): { subject: string; html: string; text: string } {
  const session = getNextOfficeHourSession(params.now);
  const firstName = getFirstName(params.fullName);
  const safeName = escapeHtml(firstName);
  const sourceLabel = formatProspectSourceLabel(params.sourceCsv);
  const safeSourceLabel = escapeHtml(sourceLabel);
  const applyUrl = (params.applyUrl || PAST_LEAD_APPLY_URL).trim();
  const safeApplyUrl = escapeHtml(applyUrl);
  const meetingLink = (params.meetingLink || OFFICE_HOUR_MEET_LINK).trim();
  const safeMeetingLink = escapeHtml(meetingLink);
  const meetingTime = (params.meetingTime || session.timeLabel).trim();
  const safeMeetingTime = escapeHtml(meetingTime);
  const calendarUrl = buildGoogleCalendarUrl({
    title: session.calendarTitle,
    startIso: session.startIso,
    endIso: session.endIso,
    meetingLink,
  });
  const safeCalendarUrl = escapeHtml(calendarUrl);
  const optOutUrl = (params.optOutUrl || '').trim();

  const subject = 'You applied to FoodNerve before — Batch 3 Paid Writers seats are open';

  const html = `<!DOCTYPE html>
<html>
  <body style="margin: 0; padding: 24px 12px; background-color: #F6F4EF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #111827;">
    <div style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2DDD2; border-radius: 14px; overflow: hidden;">
      <div style="padding: 22px 26px; background: #0B221D; color: #FFFFFF;">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #F5C451; font-weight: 700; margin-bottom: 6px;">
          FoodNerve Batch 3 Writers Residency &bull; Invitation to Apply
        </div>
        <h1 style="margin: 0; font-size: 20px; line-height: 1.3; font-weight: 700; color: #FFFFFF;">
          Paid Writers Residency Seats Are Now Open
        </h1>
      </div>
      <div style="padding: 24px 26px;">
        <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.65; color: #374151;">
          Hi ${safeName},
        </p>
        <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.65; color: #374151;">
          You applied to the ${safeSourceLabel} earlier. We are now opening seats for our <strong>FoodNerve Batch 3 Paid Writers Residency</strong> and wanted to invite you to apply first.
        </p>
        <div style="margin: 16px 0; padding: 14px 16px; border-radius: 10px; background: #F0FDF4; border: 1px solid #BBF7D0; font-size: 14px; line-height: 1.65; color: #14532D;">
          <p style="margin: 0 0 8px;"><strong>Pay:</strong> &#8358;25,000 per week, paid weekly.</p>
          <p style="margin: 0 0 8px;"><strong>Housing &amp; setup:</strong> &#8358;0 rent at our Writers&rsquo; Flat in Liadi, Ikorodu (24/7 solar power, Starlink internet, laptops, and paid AI tools).</p>
          <p style="margin: 0 0 8px;"><strong>Flexible schedule:</strong> Work 5 days a week with 2 days off. Weekends can count toward your 5 days around school or lectures.</p>
          <p style="margin: 0;"><strong>Who can apply:</strong> Writers aged ${WRITER_MIN_AGE} to ${WRITER_MAX_AGE} who can stay on-site in Ikorodu.</p>
        </div>
        <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.65; color: #374151;">
          The form takes about 10 minutes. Apply below to put your name in for Batch 3.
        </p>
        <div style="margin: 20px 0 16px;">
          <a href="${safeApplyUrl}" style="display: inline-block; background: #0B221D; color: #FFFFFF; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 22px; border-radius: 8px;">
            Apply for Batch 3 Writers
          </a>
        </div>
        <p style="margin: 0 0 16px; font-size: 13px; line-height: 1.55; color: #6B7280;">
          Direct application link:<br/>
          <a href="${safeApplyUrl}" style="color: #0B221D; word-break: break-all;">${safeApplyUrl}</a>
        </p>
        <div style="margin: 18px 0 16px; padding: 14px 16px; border-radius: 10px; background: #F8FAFC; border: 1px solid #E2E8F0; font-size: 13.5px; line-height: 1.6; color: #0F172A;">
          <p style="margin: 0 0 6px;"><strong>Questions or any issue while filling the form?</strong></p>
          <p style="margin: 0 0 8px;">Join our next live Q&amp;A call on <strong>${safeMeetingTime}</strong> &mdash; we will answer questions live about the flat, schedule, or form (parents are welcome to listen in).</p>
          <p style="margin: 0;">
            <strong>Google Meet:</strong> <a href="${safeMeetingLink}" style="color: #0B221D; font-weight: 700; word-break: break-all;">${safeMeetingLink}</a>
            &nbsp;&bull;&nbsp;
            <a href="${safeCalendarUrl}" style="color: #064E3B; font-weight: 700;">Add to Calendar</a>
          </p>
        </div>
        <hr style="border: 0; border-top: 1px solid #E5E7EB; margin: 18px 0;" />
        <p style="margin: 0; font-size: 13px; line-height: 1.55; color: #6B7280;">
          Want to ask early? Reply to this email or WhatsApp Raphael at <strong>+234 905 073 7183</strong>.<br/>
          &mdash; Raphael, FoodNerve &bull; Darkpore Media Africa
        </p>
        ${renderOptOutHtmlFooter(optOutUrl)}
      </div>
    </div>
  </body>
</html>`;

  const text = [
    `Hi ${firstName},`,
    '',
    `You applied to the ${sourceLabel} earlier. We are now opening seats for our FoodNerve Batch 3 Paid Writers Residency and wanted to invite you to apply.`,
    '',
    'Here is what Batch 3 includes:',
    '- Pay: ₦25,000 per week, paid weekly',
    "- Housing & setup: ₦0 rent at our Writers' Flat in Liadi, Ikorodu (24/7 solar power, Starlink internet, laptops, and paid AI tools)",
    '- Flexible schedule: 5 work days a week with 2 days off (weekends can count around lectures)',
    `- Eligibility: Writers aged ${WRITER_MIN_AGE} to ${WRITER_MAX_AGE} who can stay on-site in Ikorodu`,
    '',
    'Apply here (takes about 10 minutes):',
    applyUrl,
    '',
    `Questions or any issue while filling the form? Join our next live Q&A call on ${meetingTime}:`,
    `Google Meet: ${meetingLink}`,
    `Add to Google Calendar: ${calendarUrl}`,
    '',
    'Or reply here / WhatsApp Raphael at +234 905 073 7183.',
    '— Raphael, FoodNerve',
    ...(optOutUrl ? [renderOptOutTextFooter(optOutUrl)] : []),
  ].join('\n');

  return { subject, html, text };
}

/**
 * Generates a short WhatsApp invite for past CSV leads: primary CTA to apply at
 * https://foodnerve.com/writers, plus dynamic next Sun/Tue 8–9 PM WAT office hour link.
 */
export function buildProspectApplyWhatsApp(params: {
  fullName?: string | null;
  sourceCsv?: string | null;
  applyUrl?: string;
  meetingLink?: string;
  meetingTime?: string;
  now?: Date;
}): string {
  const session = getNextOfficeHourSession(params.now);
  const firstName = getFirstName(params.fullName);
  const sourceLabel = formatProspectSourceLabel(params.sourceCsv);
  const applyUrl = (params.applyUrl || PAST_LEAD_APPLY_URL).trim();
  const meetingLink = (params.meetingLink || OFFICE_HOUR_MEET_LINK).trim();
  const meetingTime = (params.meetingTime || session.timeLabel).trim();

  return [
    `Hi ${firstName}, it's Raphael from FoodNerve.`,
    '',
    `You applied to the ${sourceLabel} earlier. We just opened seats for our Batch 3 Paid Writers Residency and wanted to invite you to apply.`,
    '',
    `Quick details: ₦25,000/week, ₦0 rent at our Liadi (Ikorodu) flat, 24/7 solar power, Starlink, laptops, and a 5-day flexible schedule (ages ${WRITER_MIN_AGE}–${WRITER_MAX_AGE}).`,
    '',
    'Apply here:',
    applyUrl,
    '',
    `Have questions or run into any issue on the form? Join our next live Q&A call on ${meetingTime}:`,
    meetingLink,
    '',
    'Let me know here if you have any questions!',
  ].join('\n');
}
