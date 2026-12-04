export type DraftDropOffStage =
  | 'proof_stuck'
  | 'video_stuck'
  | 'page3_writing'
  | 'page2_prompt'
  | 'page1_profile';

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
 * Generates stage-specific reminder email subject, HTML, and plain text.
 * Page 3 / video drop-off stages explicitly explain the in-page video fix.
 */
export function buildStageEmailContent(
  input: DraftStageInput,
  resumeUrl: string,
): StageEmailContent {
  const stageInfo = classifyDraftDropOff(input);
  const firstName = getFirstName(input.fullName);
  const safeName = escapeHtml(firstName);

  switch (stageInfo.stage) {
    case 'video_stuck': {
      const subject = 'Fixed: Your 60-sec video upload now works — finish your FoodNerve application';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Upload Fix',
        heading: 'The 60-second video upload is now fixed',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `We noticed you made it to the final page (Step 3) of the FoodNerve Paid Writer &amp; Research Cohort application, with your writing prompt and answers already saved — and stopped right at the 60-second video step.`,
          `A storage upload issue on our end was blocking some applicants from uploading or submitting the in-page video. <strong>We have fixed that issue</strong>: both the direct in-page camera recorder and video file upload now work cleanly.`,
          `Everything you already typed on Steps 1, 2, and 3 is still waiting for you. Simply open your saved link, attach your 60-second video (or paste a Google Drive / YouTube Unlisted link) plus your Proof of School &amp; Age document, and hit submit.`,
        ],
        calloutHtml:
          '<strong>What changed:</strong> Direct video uploads now go straight through our fast media pipeline (and recordings are lighter for faster mobile uploads).',
        ctaLabel: 'Resume & Submit Step 3',
        resumeUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        'We noticed you reached Step 3 of the FoodNerve Batch 3 Paid Writer application (with your earlier answers saved) and stopped right at the 60-second video step.',
        '',
        'Good news: we fixed the upload issue that blocked some in-page video uploads and recordings. Both recording directly on the page and uploading a video file now work cleanly (and Google Drive / YouTube Unlisted links still work too).',
        '',
        'Resume right where you stopped:',
        resumeUrl,
        '',
        'Questions? Message +234 905 073 7183 on WhatsApp.',
        '- FoodNerve Writers Cohort',
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'proof_stuck': {
      const subject = 'One upload left: attach your Student ID / proof to finish FoodNerve';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Almost Done',
        heading: 'Only your Proof of School & Age is left',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `Great work — you already completed your writing sample and your 60-second video on the FoodNerve Batch 3 Writer application!`,
          `The only piece missing before your application enters shortlist review is your <strong>Proof of School &amp; Age</strong> upload (a Student ID, course form, admission letter, or valid ID — PDF or image, up to 10 MB).`,
          `Your entire draft is saved. Click below to jump straight back to Step 3, upload that file, and submit.`,
        ],
        ctaLabel: 'Upload Proof & Submit',
        resumeUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        'You already completed your writing sample and 60-second video on the FoodNerve Batch 3 Writer application!',
        '',
        'Only your Proof of School & Age upload (Student ID, course form, admission letter, or ID, max 10 MB PDF/image) is left before your application enters shortlist review.',
        '',
        'Finish your last upload here:',
        resumeUrl,
        '',
        'Questions? Message +234 905 073 7183 on WhatsApp.',
        '- FoodNerve Writers Cohort',
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'page3_writing': {
      const subject = 'Video upload fixed + finish Step 3 of your FoodNerve application';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Final Step',
        heading: 'Your Step 1 & 2 answers are saved — finish Step 3',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `You already reached the final page (Step 3 of 3) of the FoodNerve Batch 3 Paid Writer application (<strong>&#8358;25,000/week paid weekly</strong>, 5 flexible work days/week, solar-powered apartment + Starlink in Ikorodu).`,
          `Quick heads-up: if you tried recording or uploading the 60-second video earlier and hit a snag, <strong>we fixed the in-page video upload &amp; camera recorder</strong> so it works smoothly now.`,
          `All your Step 1 &amp; Step 2 answers are still saved. Open your link below to wrap up availability, the quick story + AI check, your 60-second video, and Proof of School &amp; Age.`,
        ],
        calloutHtml:
          '<strong>Reminder:</strong> The 60-second video uploader and direct in-page camera recorder on Step 3 are now fixed and working.',
        ctaLabel: 'Resume Step 3',
        resumeUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        'You reached the final page (Step 3 of 3) of your FoodNerve Batch 3 Paid Writer application — your Step 1 and Step 2 answers are saved.',
        '',
        'Quick update: if you ran into trouble trying to upload or record the 60-second video earlier, we have fixed the in-page video upload and camera recorder so it works cleanly now.',
        '',
        'Continue right where you left off:',
        resumeUrl,
        '',
        'Questions? Message +234 905 073 7183 on WhatsApp.',
        '- FoodNerve Writers Cohort',
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'page2_prompt': {
      const subject = 'Pick up Step 2: finish your FoodNerve writing sample';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Saved Draft',
        heading: 'Your profile is saved — complete your writing sample',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `You already saved your Step 1 profile details for FoodNerve Batch 3 (<strong>&#8358;25,000/week paid weekly</strong>, 5 flexible work days/week, 1 week rolling minimum, &#8358;0 rent in a solar-powered apartment with Starlink internet in Ikorodu).`,
          `Next up on Step 2 is simple: pick <strong>1 chapter prompt</strong> and write a sharp ~250-word draft (plus your optional writing/research experience), followed by one short final page.`,
          `Shortlist review for Batch 3 is active now — pick up right where you paused using the link below.`,
        ],
        ctaLabel: 'Continue Step 2',
        resumeUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        'Your Step 1 profile is saved for the FoodNerve Batch 3 Paid Writer cohort (₦25,000/week paid weekly, 5 flexible work days/week, ₦0 rent in Ikorodu).',
        '',
        'All that is next on Step 2 is choosing 1 prompt and writing a crisp ~250-word sample, followed by the final step.',
        '',
        'Continue your saved draft here:',
        resumeUrl,
        '',
        'Questions? Message +234 905 073 7183 on WhatsApp.',
        '- FoodNerve Writers Cohort',
      ].join('\n');

      return { subject, html, text, stageInfo };
    }

    case 'page1_profile': {
      const subject = 'Complete your FoodNerve Batch 3 Writer application (₦25k/week)';
      const html = wrapEmailHtml({
        eyebrow: 'FoodNerve Batch 3 Writers • Saved Draft',
        heading: 'Pick up your FoodNerve writer application',
        paragraphsHtml: [
          `Hi ${safeName},`,
          `You started an application for <strong>FoodNerve Batch 3</strong> — our on-site paid writing &amp; research cohort in Ikorodu for sharp students and recent graduates (<strong>&#8358;25,000/week paid weekly</strong>, 1 week rolling minimum, 5 flexible work days including weekends, &#8358;0 rent with 24/7 solar power + Starlink, and no personal laptop required).`,
          `We saved your early progress so you do not have to start from scratch. Whenever you have about 10&ndash;15 minutes, use your personal resume link below to complete Steps 1&ndash;3.`,
        ],
        ctaLabel: 'Resume Application',
        resumeUrl,
      });
      const text = [
        `Hi ${firstName},`,
        '',
        'You started applying for FoodNerve Batch 3 (₦25,000/week paid weekly, 5 flexible work days/week, ₦0 rent with solar power + Starlink in Ikorodu).',
        '',
        'Your early draft is saved — continue right where you stopped:',
        resumeUrl,
        '',
        'Questions? Message +234 905 073 7183 on WhatsApp.',
        '- FoodNerve Writers Cohort',
      ].join('\n');

      return { subject, html, text, stageInfo };
    }
  }
}

/**
 * Generates a tailored WhatsApp message matching where the applicant stopped,
 * always embedding their direct personal resume link.
 */
export function buildStageWhatsAppMessage(
  input: DraftStageInput,
  resumeUrl: string,
): string {
  const stageInfo = classifyDraftDropOff(input);
  const firstName = getFirstName(input.fullName);

  switch (stageInfo.stage) {
    case 'video_stuck':
      return `Hi ${firstName}, it's Raphael from FoodNerve! I noticed your Batch 3 writer application stopped right at the 60s video on Step 3. Quick heads-up: we fixed the in-page video upload & camera recorder — it works smoothly now. Your earlier writing is saved here so you can finish & submit: ${resumeUrl}`;

    case 'proof_stuck':
      return `Hi ${firstName}, it's Raphael from FoodNerve! Saw you already finished your writing sample and 60s video on the Batch 3 application — only your Proof of School & Age upload on Step 3 is left before you can submit. Here's your saved link to wrap that up in a minute: ${resumeUrl}`;

    case 'page3_writing':
      return `Hi ${firstName}, it's Raphael from FoodNerve! Saw you reached the final page (Step 3) of the Batch 3 writer application. Note: if you hit any snag trying to record/upload the 60s video earlier, it's fixed now! All your Page 1 & 2 answers are saved here so you can finish & submit: ${resumeUrl}`;

    case 'page2_prompt':
      return `Hi ${firstName}, it's Raphael from FoodNerve! Saw you finished Step 1 of our Batch 3 paid writer application and stopped at the Step 2 writing prompt. Everything you entered is saved — whenever you have 10 mins to write the ~250-word sample, continue right here: ${resumeUrl}`;

    case 'page1_profile':
      return `Hi ${firstName}, it's Raphael from FoodNerve! Saw you started applying for our Batch 3 paid writer cohort (₦25k/week paid weekly, solar-powered apartment + Starlink in Ikorodu). Your draft is still saved if you'd like to continue here: ${resumeUrl}`;
  }
}
