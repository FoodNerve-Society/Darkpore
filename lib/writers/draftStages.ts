export type DraftDropOffStage =
  | 'proof_stuck'
  | 'video_stuck'
  | 'page3_writing'
  | 'page2_prompt'
  | 'page1_profile';

export const DEFAULT_MEETING_LINK = 'https://meet.google.com/gyb-fhhu-atx';
export const DEFAULT_MEETING_TIME_LABEL = 'Sunday, December 6 at 6:00 PM (WAT)';

export type CompletedInviteMode = 'standard' | 'ai_personal';

export interface StageMessagingOptions {
  meetingTime?: string;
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

function wrapEmailHtml(params: {
  eyebrow: string;
  heading: string;
  paragraphsHtml: string[];
  calloutHtml?: string;
  ctaLabel: string;
  resumeUrl: string;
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
  const firstName = getFirstName(input.fullName);
  const meetingTime = (input.meetingTime || DEFAULT_MEETING_TIME_LABEL).trim();
  const meetingLink = (input.meetingLink || DEFAULT_MEETING_LINK).trim();

  if (input.mode === 'ai_personal') {
    const note =
      input.customNote?.trim() ||
      "I noticed parts of your writing sample read a bit AI-assisted, so I'd really like to hear your natural voice and thought process directly.";
    return {
      subject: 'I read your FoodNerve application — join us tomorrow at 6:00 PM',
      bodyText: [
        `Hi ${firstName},`,
        '',
        `I just finished reading through your FoodNerve Batch 3 application — ${note}`,
        '',
        `You are invited to join our selection meeting scheduled for ${meetingTime} so we can talk live and see how you fit into the cohort.`,
        '',
        `Meeting link: ${meetingLink}`,
        '',
        'Let me know on WhatsApp (+234 905 073 7183) once you see this so I know to expect you.',
        '',
        '— Raphael, FoodNerve',
      ].join('\n'),
    };
  }

  return {
    subject: "You're invited: FoodNerve Batch 3 Writers meeting — tomorrow at 6:00 PM",
    bodyText: [
      `Hi ${firstName},`,
      '',
      `Thanks for completing your FoodNerve Batch 3 Writer application. I have reviewed your submission and would like to invite you to our selection and onboarding meeting scheduled for ${meetingTime}.`,
      '',
      `Meeting link: ${meetingLink}`,
      '',
      'Please reply or message me on WhatsApp at +234 905 073 7183 to confirm you will make it.',
      '',
      '— Raphael, FoodNerve',
    ].join('\n'),
  };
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
      </div>
    </div>
  </body>
</html>`;
}

/**
 * Generates stage-specific reminder email subject, HTML, and plain text.
 * Reminds incomplete applicants about tomorrow's 6 PM meeting and offers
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

  switch (stageInfo.stage) {
    case 'video_stuck': {
      const subject = 'Meeting is tomorrow at 6 PM — finish your FoodNerve form (or do a quick live video call)';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Tomorrow 6 PM Meeting',
        heading: 'Wrap up Step 3 before tomorrow’s 6 PM meeting',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `We are holding our Batch 3 Writers selection meeting tomorrow (${safeMeetingTime}), and I noticed you stopped right at the 60-second video step on Step 3 with your earlier writing already saved.`,
          `<strong>Two easy ways to finish today:</strong> first, we fixed the in-page video upload &amp; camera recorder so submitting directly on the page now works cleanly. Second, if uploading still gives you any trouble, ${videoCallHtmlNote}`,
          `Open your saved link below to finish before tomorrow at 6:00 PM.`,
        ],
        calloutHtml:
          `<strong>Meeting time:</strong> ${safeMeetingTime}.<br/><strong>Stuck on the video?</strong> Message <strong>+234 905 073 7183</strong> on WhatsApp and we can do a quick live video call answering the prompt.`,
        ctaLabel: 'Resume & Submit Step 3',
        resumeUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        `Quick update: our FoodNerve Batch 3 Writers meeting is tomorrow (${meetingTime}), and your application stopped right at the 60-second video on Step 3 with your earlier writing saved.`,
        '',
        'We fixed the in-page video upload and camera recorder, so you can submit right here:',
        resumeUrl,
        '',
        videoCallPlainNote,
        '- Raphael, FoodNerve',
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'proof_stuck': {
      const subject = 'One upload left before tomorrow’s 6 PM FoodNerve meeting';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Almost Done',
        heading: 'Upload your ID proof before tomorrow’s 6 PM meeting',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `Our Batch 3 Writers selection meeting is tomorrow (${safeMeetingTime}), and you already finished both your writing sample and 60-second video!`,
          `Literally only your <strong>Proof of School &amp; Age</strong> upload (Student ID, course form, admission letter, or ID — max 10 MB PDF/image) is left before you can submit.`,
          `${videoCallHtmlNote}`,
        ],
        calloutHtml:
          `<strong>Meeting time:</strong> ${safeMeetingTime}. Open your saved link below to attach your document and submit today.`,
        ctaLabel: 'Upload Proof & Submit',
        resumeUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        `Our FoodNerve Batch 3 Writers meeting is tomorrow (${meetingTime}), and you already completed your writing sample and 60-second video!`,
        '',
        'Only your Proof of School & Age upload (Student ID, course form, admission letter, or ID, max 10 MB PDF/image) is left before you can submit:',
        resumeUrl,
        '',
        videoCallPlainNote,
        '- Raphael, FoodNerve',
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'page3_writing': {
      const subject = 'FoodNerve meeting is tomorrow at 6 PM — complete Step 3 (video fixed or live call)';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Final Step',
        heading: 'Complete Step 3 before tomorrow’s 6 PM meeting',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `Quick reminder that our FoodNerve Batch 3 Writers meeting is tomorrow (${safeMeetingTime}). You already made it to the final page (Step 3 of 3) and your Step 1 &amp; 2 answers are saved.`,
          `Note that we also fixed the in-page video upload &amp; camera recorder if you hit a snag earlier. ${videoCallHtmlNote}`,
          `Use your saved link below to finish Step 3 before 6:00 PM tomorrow.`,
        ],
        calloutHtml:
          `<strong>Meeting time:</strong> ${safeMeetingTime}. Need a quick live video call instead of uploading? Message <strong>+234 905 073 7183</strong> on WhatsApp.`,
        ctaLabel: 'Resume Step 3',
        resumeUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        `Our FoodNerve Batch 3 Writers meeting is tomorrow (${meetingTime}), and you already reached the final page (Step 3 of 3) with your Page 1 & 2 answers saved.`,
        '',
        'We fixed the in-page video uploader & camera recorder, so you can continue right here:',
        resumeUrl,
        '',
        videoCallPlainNote,
        '- Raphael, FoodNerve',
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'page2_prompt': {
      const subject = 'Our FoodNerve meeting is tomorrow at 6 PM — finish your writing draft';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Saved Draft',
        heading: 'Finish Step 2 before tomorrow’s 6 PM meeting',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `Our FoodNerve Batch 3 Writers meeting is tomorrow (${safeMeetingTime}). Your Step 1 profile is saved — only the short Step 2 writing sample and final Step 3 are left.`,
          `${videoCallHtmlNote}`,
          `Continue right from where you stopped using your personal link below.`,
        ],
        calloutHtml:
          `<strong>Meeting time:</strong> ${safeMeetingTime}. Open your link below to complete Steps 2 &amp; 3 today.`,
        ctaLabel: 'Continue Step 2',
        resumeUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        `Our FoodNerve Batch 3 Writers meeting is tomorrow (${meetingTime}). Your Step 1 profile is saved — all that is left is your Step 2 writing sample and Step 3.`,
        '',
        'Continue your saved draft here:',
        resumeUrl,
        '',
        videoCallPlainNote,
        '- Raphael, FoodNerve',
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'page1_profile': {
      const subject = 'Our FoodNerve Writers meeting is tomorrow at 6 PM — finish your form';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Saved Draft',
        heading: 'Complete your application before tomorrow at 6 PM',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `Our FoodNerve Batch 3 Writers meeting is tomorrow (${safeMeetingTime}), and we saved the application you started earlier (<strong>&#8358;25,000/week paid weekly</strong>, 5 flexible work days/week, &#8358;0 rent with 24/7 solar power + Starlink in Ikorodu, no personal laptop needed).`,
          `${videoCallHtmlNote}`,
          `Pick up your saved draft below whenever you are ready.`,
        ],
        calloutHtml:
          `<strong>Meeting time:</strong> ${safeMeetingTime}. Finish your form before 6 PM tomorrow, or WhatsApp <strong>+234 905 073 7183</strong> if anything blocks you.`,
        ctaLabel: 'Resume Application',
        resumeUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        `Our FoodNerve Batch 3 Writers meeting is tomorrow (${meetingTime}), and your saved draft is ready to finish:`,
        resumeUrl,
        '',
        videoCallPlainNote,
        '- Raphael, FoodNerve',
      ].join('\n');

      return { subject, html, text, stageInfo };
    }
  }
}

/**
 * Generates a tailored WhatsApp message matching where the applicant stopped,
 * telling them the meeting is tomorrow at 6 PM and offering a quick live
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
  const callOffer =
    `If you have any issue at all, reply here — and if you can't send in your 60s video, I'm open to having a quick live video call with you answering the question (just to be sure you're a real person and articulate English clearly).`;

  switch (stageInfo.stage) {
    case 'video_stuck':
      return `Hi ${firstName}, it's Raphael from FoodNerve! Our Batch 3 Writers meeting is tomorrow (${meetingTime}). Saw your form stopped at the 60s video on Step 3 (we fixed the uploader too!). Finish here: ${resumeUrl} — ${callOffer}`;

    case 'proof_stuck':
      return `Hi ${firstName}, it's Raphael from FoodNerve! Our Batch 3 Writers meeting is tomorrow (${meetingTime}). Saw you finished the writing & 60s video — only your Proof of School & Age upload is left here: ${resumeUrl} — if anything holds you up, message me here!`;

    case 'page3_writing':
      return `Hi ${firstName}, it's Raphael from FoodNerve! Our Batch 3 Writers meeting is tomorrow (${meetingTime}). You already reached Step 3 with Pages 1 & 2 saved — please wrap up here: ${resumeUrl} — ${callOffer}`;

    case 'page2_prompt':
      return `Hi ${firstName}, it's Raphael from FoodNerve! Our Batch 3 Writers meeting is tomorrow (${meetingTime}). Your Step 1 draft is saved — please complete your form before tomorrow here: ${resumeUrl} — ${callOffer}`;

    case 'page1_profile':
      return `Hi ${firstName}, it's Raphael from FoodNerve! Our Batch 3 Writers meeting is tomorrow (${meetingTime}). Please complete your saved application here before tomorrow's meeting: ${resumeUrl} — ${callOffer}`;
  }
}
