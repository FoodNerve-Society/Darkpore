import { GoogleGenAI } from '@google/genai';

export type OutcomePath =
  | 'strong_foundation'
  | 'habit_reset'
  | 'deep_dive'
  | 'guided_intervention';

export interface AuditScores {
  coachability: number;
  discipline: number;
  drive: number;
  emotionalControl: number;
  mentorship: number;
  overall: number;
}

export interface PrescribedChapter {
  chapter: string;
  title: string;
  why: string;
}

export interface SonActionItem {
  id: string;
  dayLabel: string;
  title: string;
  detail: string;
  status: 'pending' | 'done' | 'trying' | 'blocked';
  updatedAt?: string;
}

export interface SonObservationNote {
  id: string;
  text: string;
  tag: 'win' | 'friction' | 'conversation' | 'reminder';
  createdAt: string;
}

export interface AuditTurn {
  role: 'guide' | 'parent';
  text: string;
  stage: number;
}

export interface AuditContextInput {
  parentRole: string;
  sonNickname: string;
  sonAgeGroup: string;
  location: string;
  initialFocus?: string;
  dailyHabitsAnswer: string;
  correctionAnswer: string;
  peerAndDriveAnswer: string;
  biggestWishAnswer: string;
}

export interface AuditSynthesisResult {
  outcomePath: OutcomePath;
  outcomeLabel: string;
  outcomeHeadline: string;
  mirrorSummary: string;
  scores: AuditScores;
  weakestPillar: string;
  strongestPillar: string;
  prescribedChapters: PrescribedChapter[];
  actionPlan: SonActionItem[];
  recommendsOneOnOne: boolean;
  engineUsed: 'gemini' | 'heuristic';
}

export const PILLAR_LABELS: Record<keyof Omit<AuditScores, 'overall'>, string> = {
  coachability: 'Coachability',
  discipline: 'Daily Discipline',
  drive: 'Inner Drive',
  emotionalControl: 'Emotional Control',
  mentorship: 'Mentorship & Circle',
};

export const OUTCOME_META: Record<
  OutcomePath,
  { label: string; headline: string; badgeBg: string; badgeColor: string }
> = {
  strong_foundation: {
    label: 'Outcome A · Strong Foundation',
    headline: 'Your son has solid roots—now give him stretch responsibility.',
    badgeBg: '#ECFDF5',
    badgeColor: '#065F46',
  },
  habit_reset: {
    label: 'Outcome B · 7-Day Habit Reset',
    headline: 'He does not need louder lectures—he needs a calm, predictable 7-day system.',
    badgeBg: '#FEF9C3',
    badgeColor: '#854D0E',
  },
  deep_dive: {
    label: 'Outcome C · Focused Blind-Spot Check',
    headline: 'One specific friction point is draining his momentum—address it directly first.',
    badgeBg: '#FFEDD5',
    badgeColor: '#9A3412',
  },
  guided_intervention: {
    label: 'Outcome D · Guided 1-on-1 Intervention',
    headline: 'Patterns are hardening—pair the book with a calm 1-on-1 family reset call.',
    badgeBg: '#FEE2E2',
    badgeColor: '#991B1B',
  },
};

function clampScore(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(18, Math.min(96, Math.round(n)));
}

function buildHeuristicAudit(ctx: AuditContextInput): AuditSynthesisResult {
  const combined = `${ctx.dailyHabitsAnswer} ${ctx.correctionAnswer} ${ctx.peerAndDriveAnswer} ${ctx.biggestWishAnswer}`.toLowerCase();
  const son = ctx.sonNickname.trim() || 'your son';

  const hasScreenFriction = /phone|screen|game|gaming|tiktok|youtube|ps5|xbox|late night|sleep|scroll/.test(combined);
  const hasCorrectionWall = /shut down|argue|angry|anger|defens|silent|ignore|shout|lecture|wall|attitude|respect/.test(combined);
  const hasDriveDrop = /lazy|bare minimum|push|remind|nag|procrastinat|unfinished|coast|grade|school|focus/.test(combined);
  const hasPeerRisk = /friend|peer|gang|bad company|influence|shortcut|money|street|mentor|alone|isolated/.test(combined);
  const hasSevereSignals = /depress|fight|suspend|steal|lie|lying|drug|smoke|run away|hopeless|give up/.test(combined);
  const hasPositiveSignals = /smart|bright|kind|respectful|talented|creative|helpful|disciplined|tries|good heart/.test(combined);

  const bonus = hasPositiveSignals ? 8 : 0;
  const severityPenalty = hasSevereSignals ? 14 : 0;

  const discipline = clampScore(68 - (hasScreenFriction ? 22 : 6) - (hasDriveDrop ? 10 : 0) + bonus - severityPenalty, 58);
  const coachability = clampScore(70 - (hasCorrectionWall ? 24 : 7) + bonus - severityPenalty, 60);
  const drive = clampScore(69 - (hasDriveDrop ? 21 : 6) + bonus - severityPenalty, 60);
  const emotionalControl = clampScore(68 - (hasCorrectionWall ? 16 : 5) - (hasSevereSignals ? 14 : 0) + bonus, 62);
  const mentorship = clampScore(64 - (hasPeerRisk ? 22 : 8) + bonus - Math.round(severityPenalty * 0.7), 56);

  const overall = Math.round((coachability + discipline + drive + emotionalControl + mentorship) / 5);

  const pillarEntries: Array<[keyof Omit<AuditScores, 'overall'>, number]> = [
    ['coachability', coachability],
    ['discipline', discipline],
    ['drive', drive],
    ['emotionalControl', emotionalControl],
    ['mentorship', mentorship],
  ];
  pillarEntries.sort((a, b) => a[1] - b[1]);
  const weakestKey = pillarEntries[0][0];
  const strongestKey = pillarEntries[pillarEntries.length - 1][0];

  let outcomePath: OutcomePath = 'habit_reset';
  if (hasSevereSignals || overall < 46) {
    outcomePath = 'guided_intervention';
  } else if (overall >= 74 && pillarEntries[0][1] >= 62) {
    outcomePath = 'strong_foundation';
  } else if (pillarEntries[0][1] <= 48 && pillarEntries[4][1] - pillarEntries[0][1] >= 18) {
    outcomePath = 'deep_dive';
  } else {
    outcomePath = 'habit_reset';
  }

  const chapters: PrescribedChapter[] = [];
  if (hasCorrectionWall || weakestKey === 'coachability') {
    chapters.push({
      chapter: 'Chapter 12',
      title: 'Why Lectures Bounce Off Teenage Boys',
      why: `Replaces repeated speeches with a calm 3-minute correction framework ${son} can actually absorb without shutting down.`,
    });
  }
  if (hasScreenFriction || weakestKey === 'discipline') {
    chapters.push({
      chapter: 'Chapter 19',
      title: 'Winning Back His Evenings From the Phone',
      why: `Turns evening screen battles into a clear written household rhythm with earned privileges.`,
    });
  }
  if (hasDriveDrop || weakestKey === 'drive') {
    chapters.push({
      chapter: 'Chapter 23',
      title: 'The Man Who Never Stopped Improving',
      why: `Directly addresses plateauing after early wins and builds daily self-command without constant hovering.`,
    });
  }
  if (hasPeerRisk || weakestKey === 'mentorship') {
    chapters.push({
      chapter: 'Chapter 34',
      title: 'Building Financial Spine & Choosing Strong Mentors',
      why: `Protects ${son} against shortcut culture by anchoring him to real responsibility and grounded older role models.`,
    });
  }
  if (chapters.length < 3) {
    chapters.push({
      chapter: 'Chapter 07',
      title: 'Quiet Battles Behind Closed Doors',
      why: `Gives you a low-pressure weekly check-in script so ${son} opens up before small frustrations harden.`,
    });
  }

  const actionPlan: SonActionItem[] = [
    {
      id: 'act-1',
      dayLabel: 'Day 1',
      title: 'One 15-minute connection with zero correction',
      detail: `Spend 15 minutes doing something ${son} enjoys (a walk, football highlights, a snack run). Zero mention of grades, chores, or phones.`,
      status: 'pending',
    },
    {
      id: 'act-2',
      dayLabel: 'Day 2',
      title: 'Replace one lecture with a 2-sentence standard',
      detail: `Pick the #1 evening friction point. State the rule calmly in two sentences and ask ${son}: "What is one fair way we make sure this happens tonight?"`,
      status: 'pending',
    },
    {
      id: 'act-3',
      dayLabel: 'Day 3–4',
      title: 'Assign one real adult-grade responsibility',
      detail: `Hand ${son} full ownership of one visible household task (budgeting an errand, evening lock-up, or managing a small checklist) and praise follow-through, not perfection.`,
      status: 'pending',
    },
    {
      id: 'act-4',
      dayLabel: 'Day 5',
      title: 'Establish the phone docking rule together',
      detail: `Set a shared household device charging spot 45 minutes before sleep—lead by docking yours first so it feels like house culture, not punishment.`,
      status: 'pending',
    },
    {
      id: 'act-5',
      dayLabel: 'Day 6–7',
      title: 'Run the 10-minute Sunday Mirror Check-In',
      detail: `Ask two questions: "What was your best win this week?" and "Where did you feel stuck?" Log his exact words on your My Son page.`,
      status: 'pending',
    },
  ];

  const meta = OUTCOME_META[outcomePath];
  const mirrorSummary =
    `Based on what you shared, ${son} is not a lost cause—his strongest pillar right now is ${PILLAR_LABELS[strongestKey]} (${pillarEntries[4][1]}/100), while the biggest pressure point is ${PILLAR_LABELS[weakestKey]} (${pillarEntries[0][1]}/100). ` +
    `Right now, friction around daily routines and how correction lands is costing more emotional energy than it should. ` +
    (outcomePath === 'guided_intervention'
      ? `Because several stress signals are stacking at once, pairing the 7-day calm reset with a private 1-on-1 clarity call will help you reset household trust faster.`
      : `A calm, repeatable 7-day rhythm—paired with fewer speeches and clearer ownership—will create noticeable momentum within two weeks.`);

  return {
    outcomePath,
    outcomeLabel: meta.label,
    outcomeHeadline: meta.headline,
    mirrorSummary,
    scores: {
      coachability,
      discipline,
      drive,
      emotionalControl,
      mentorship,
      overall,
    },
    weakestPillar: PILLAR_LABELS[weakestKey],
    strongestPillar: PILLAR_LABELS[strongestKey],
    prescribedChapters: chapters.slice(0, 3),
    actionPlan,
    recommendsOneOnOne: outcomePath === 'guided_intervention' || outcomePath === 'deep_dive',
    engineUsed: 'heuristic',
  };
}

/**
 * Generates an interactive empathetic follow-up reflection during stages 1–3 of the audit
 * so the conversation feels responsive and human—powered by Gemini when available, with instant fallback.
 */
export async function generateAuditStageReflection(params: {
  stage: number;
  sonNickname: string;
  sonAgeGroup: string;
  parentAnswer: string;
}): Promise<string> {
  const son = params.sonNickname.trim() || 'your son';
  const fallbackByStage: Record<number, string> = {
    1: `Thank you for being honest about ${son}’s daily rhythm. Parents carry a lot of invisible weight here—now let’s look at what happens in the moment you try to correct him.`,
    2: `That makes complete sense. How a boy responds to correction tells us far more than his grades ever could. Next, let’s look closely at his peers, drive, and mentors.`,
    3: `Got it—you’ve given a very clear picture of ${son}’s world. One last question before I score his 5 readiness pillars and build your 7-day plan.`,
  };

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) {
    return fallbackByStage[params.stage] || fallbackByStage[1];
  }

  try {
    const client = new GoogleGenAI({ apiKey });
    const prompt = `You are Dr. Adefolami Agunbiade's calm, wise Nigerian public-health & boy-child parenting diagnostic guide for "The Boy-Child Handbook".
A parent raising a son (${son}, age group: ${params.sonAgeGroup}) just answered Stage ${params.stage} of a 5-stage Parent-Son Audit:
"${params.parentAnswer.slice(0, 500)}"

Write a warm, grounded, non-judgmental 2-sentence reflection acknowledging ONE specific detail they mentioned, and smoothly bridging to the next question. Do NOT give advice yet, do NOT use bullet points, keep under 42 words.`;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text?.trim();
    if (text && text.length > 15 && text.length < 360) {
      return text;
    }
    return fallbackByStage[params.stage] || fallbackByStage[1];
  } catch {
    return fallbackByStage[params.stage] || fallbackByStage[1];
  }
}

/**
 * Synthesizes the complete 5-Pillar Readiness Audit, honest 4-path diagnosis,
 * prescribed chapters, and 7-day micro-action plan using Gemini (with calibrated fallback).
 */
export async function synthesizeParentSonAudit(
  ctx: AuditContextInput
): Promise<AuditSynthesisResult> {
  const heuristic = buildHeuristicAudit(ctx);
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) {
    return heuristic;
  }

  try {
    const client = new GoogleGenAI({ apiKey });
    const prompt = `You are the Parent-Son Diagnostic Engine for Dr. Adefolami Agunbiade's 40-chapter book "The Boy-Child Handbook" (for African and diaspora families).
Analyze this parent's 5-stage audit and return STRICT JSON ONLY (no markdown fences).

PARENT AUDIT INPUT:
- Parent Role: ${ctx.parentRole}
- Son Name/Nickname: ${ctx.sonNickname}
- Son Age Group: ${ctx.sonAgeGroup}
- Location: ${ctx.location}
- Daily Habits & Screens: ${ctx.dailyHabitsAnswer}
- How He Reacts to Correction & Past Attempts: ${ctx.correctionAnswer}
- Peer Circle, Drive & Mentors: ${ctx.peerAndDriveAnswer}
- Parent's #1 Wish in 90 Days: ${ctx.biggestWishAnswer}

Return JSON with this exact shape:
{
  "outcomePath": "strong_foundation" | "habit_reset" | "deep_dive" | "guided_intervention",
  "mirrorSummary": "3 clear, deeply empathetic, culturally grounded sentences mirroring their exact situation without clichés.",
  "scores": {
    "coachability": 0-100,
    "discipline": 0-100,
    "drive": 0-100,
    "emotionalControl": 0-100,
    "mentorship": 0-100
  },
  "prescribedChapters": [
    { "chapter": "Chapter XX", "title": "Short title from the 40-chapter book themes", "why": "1 sentence tied directly to what they shared" }
  ],
  "actionPlan": [
    { "dayLabel": "Day 1", "title": "Short imperative action", "detail": "1-2 practical sentences tailored to this son's age & exact situation" }
  ]
}
Include exactly 3 prescribedChapters and exactly 5 actionPlan items spanning Day 1 to Day 7. Be honest—never exaggerate crisis if the boy is doing okay.`;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const raw = response.text?.trim() || '';
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);

    const validPaths: OutcomePath[] = [
      'strong_foundation',
      'habit_reset',
      'deep_dive',
      'guided_intervention',
    ];
    const outcomePath: OutcomePath = validPaths.includes(parsed.outcomePath)
      ? parsed.outcomePath
      : heuristic.outcomePath;

    const scores: AuditScores = {
      coachability: clampScore(parsed?.scores?.coachability, heuristic.scores.coachability),
      discipline: clampScore(parsed?.scores?.discipline, heuristic.scores.discipline),
      drive: clampScore(parsed?.scores?.drive, heuristic.scores.drive),
      emotionalControl: clampScore(parsed?.scores?.emotionalControl, heuristic.scores.emotionalControl),
      mentorship: clampScore(parsed?.scores?.mentorship, heuristic.scores.mentorship),
      overall: 0,
    };
    scores.overall = Math.round(
      (scores.coachability +
        scores.discipline +
        scores.drive +
        scores.emotionalControl +
        scores.mentorship) /
        5
    );

    const pillarEntries: Array<[keyof Omit<AuditScores, 'overall'>, number]> = [
      ['coachability', scores.coachability],
      ['discipline', scores.discipline],
      ['drive', scores.drive],
      ['emotionalControl', scores.emotionalControl],
      ['mentorship', scores.mentorship],
    ];
    pillarEntries.sort((a, b) => a[1] - b[1]);

    const prescribedChapters: PrescribedChapter[] =
      Array.isArray(parsed.prescribedChapters) && parsed.prescribedChapters.length >= 2
        ? parsed.prescribedChapters.slice(0, 3).map((c: { chapter?: string; title?: string; why?: string }, i: number) => ({
            chapter: String(c.chapter || heuristic.prescribedChapters[i]?.chapter || `Chapter ${i + 7}`).slice(0, 32),
            title: String(c.title || heuristic.prescribedChapters[i]?.title || 'Core Playbook Principle').slice(0, 90),
            why: String(c.why || '').slice(0, 260),
          }))
        : heuristic.prescribedChapters;

    const actionPlan: SonActionItem[] =
      Array.isArray(parsed.actionPlan) && parsed.actionPlan.length >= 3
        ? parsed.actionPlan.slice(0, 5).map((a: { dayLabel?: string; title?: string; detail?: string }, i: number) => ({
            id: `act-${i + 1}`,
            dayLabel: String(a.dayLabel || `Day ${i + 1}`).slice(0, 20),
            title: String(a.title || 'Parent-son daily rhythm').slice(0, 100),
            detail: String(a.detail || '').slice(0, 320),
            status: 'pending' as const,
          }))
        : heuristic.actionPlan;

    const meta = OUTCOME_META[outcomePath];
    return {
      outcomePath,
      outcomeLabel: meta.label,
      outcomeHeadline: meta.headline,
      mirrorSummary:
        typeof parsed.mirrorSummary === 'string' && parsed.mirrorSummary.trim().length > 30
          ? parsed.mirrorSummary.trim().slice(0, 750)
          : heuristic.mirrorSummary,
      scores,
      weakestPillar: PILLAR_LABELS[pillarEntries[0][0]],
      strongestPillar: PILLAR_LABELS[pillarEntries[pillarEntries.length - 1][0]],
      prescribedChapters,
      actionPlan,
      recommendsOneOnOne: outcomePath === 'guided_intervention' || outcomePath === 'deep_dive',
      engineUsed: 'gemini',
    };
  } catch (error) {
    console.warn('Gemini Parent-Son audit fallback engaged:', error);
    return heuristic;
  }
}
