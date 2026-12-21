export type CrucibleTier = 'book' | 'initiative' | 'innovation' | 'venture';

export interface CrucibleStage {
  stageNumber: 1 | 2 | 3 | 4 | 5;
  key: string;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  bgColor: string;
  startOrder: number;
  endOrder: number;
}

export interface CrucibleQuestionTemplate {
  orderIndex: number;
  stageNumber: 1 | 2 | 3 | 4 | 5;
  questionText: string;
}

export interface CrucibleTierOption {
  value: CrucibleTier;
  label: string;
  singular: string;
  color: string;
  bgColor: string;
  description: string;
}

export const CRUCIBLE_LIKE_THRESHOLD = 3;

export const CRUCIBLE_STAGES: readonly CrucibleStage[] = [
  {
    stageNumber: 1,
    key: 'real_problem',
    label: '1. The Real Problem',
    shortLabel: 'Problem',
    description: 'Name who hurts, why past fixes failed, and why now matters.',
    color: '#1B5E20',
    bgColor: '#ECFDF5',
    startOrder: 1,
    endOrder: 5,
  },
  {
    stageNumber: 2,
    key: 'primary_evidence',
    label: '2. Primary Evidence',
    shortLabel: 'Evidence',
    description: 'Ground the idea in real people, field numbers, and honest checks.',
    color: '#047857',
    bgColor: '#D1FAE5',
    startOrder: 6,
    endOrder: 10,
  },
  {
    stageNumber: 3,
    key: 'team_execution',
    label: '3. Team & Execution',
    shortLabel: 'Execution',
    description: 'Set the weekly lead, 30-day goal, and non-money help needed.',
    color: '#B45309',
    bgColor: '#FEF3C7',
    startOrder: 11,
    endOrder: 15,
  },
  {
    stageNumber: 4,
    key: 'risks_safeguards',
    label: '4. Risks & Safeguards',
    shortLabel: 'Safeguards',
    description: 'Spot failure risks, protect people, and agree on a stop rule.',
    color: '#B91C1C',
    bgColor: '#FEE2E2',
    startOrder: 16,
    endOrder: 20,
  },
  {
    stageNumber: 5,
    key: 'impact_stewardship',
    label: '5. Impact & Stewardship',
    shortLabel: 'Stewardship',
    description: 'Define the 6-month win, open learning access, and long-term care.',
    color: '#4F46E5',
    bgColor: '#E0E7FF',
    startOrder: 21,
    endOrder: 25,
  },
] as const;

export const CRUCIBLE_QUESTIONS: readonly CrucibleQuestionTemplate[] = [
  // Stage 1: The Real Problem (Q1-Q5)
  {
    orderIndex: 1,
    stageNumber: 1,
    questionText: 'Who feels this problem in their daily life?',
  },
  {
    orderIndex: 2,
    stageNumber: 1,
    questionText: 'What happens to them if nothing changes this year?',
  },
  {
    orderIndex: 3,
    stageNumber: 1,
    questionText: 'Why did past fixes fail to solve it?',
  },
  {
    orderIndex: 4,
    stageNumber: 1,
    questionText: 'What exact gap is still open right now?',
  },
  {
    orderIndex: 5,
    stageNumber: 1,
    questionText: 'Why does this work matter right now instead of later?',
  },

  // Stage 2: Primary Evidence (Q6-Q10)
  {
    orderIndex: 6,
    stageNumber: 2,
    questionText: 'Which real people or field numbers prove this problem is real?',
  },
  {
    orderIndex: 7,
    stageNumber: 2,
    questionText: 'What is the strongest argument against our idea?',
  },
  {
    orderIndex: 8,
    stageNumber: 2,
    questionText: 'Which facts are we still guessing and need to check in the field?',
  },
  {
    orderIndex: 9,
    stageNumber: 2,
    questionText: 'What firsthand stories, notes, or records will our team collect?',
  },
  {
    orderIndex: 10,
    stageNumber: 2,
    questionText: 'How will we check every fact before we share it?',
  },

  // Stage 3: Team & Execution (Q11-Q15)
  {
    orderIndex: 11,
    stageNumber: 3,
    questionText: 'Who will lead this work every week and keep it moving?',
  },
  {
    orderIndex: 12,
    stageNumber: 3,
    questionText: 'Which skills or roles are still missing from our team?',
  },
  {
    orderIndex: 13,
    stageNumber: 3,
    questionText: 'What clear result will we finish in the first 30 days?',
  },
  {
    orderIndex: 14,
    stageNumber: 3,
    questionText: 'What non-money help do we need, such as time, data, intros, copies, or tools?',
  },
  {
    orderIndex: 15,
    stageNumber: 3,
    questionText: 'How will we track weekly progress so everyone can see it?',
  },

  // Stage 4: Risks & Safeguards (Q16-Q20)
  {
    orderIndex: 16,
    stageNumber: 4,
    questionText: 'What is most likely to make this project stall in month one?',
  },
  {
    orderIndex: 17,
    stageNumber: 4,
    questionText: 'Could this work put any person\'s privacy, safety, or income at risk?',
  },
  {
    orderIndex: 18,
    stageNumber: 4,
    questionText: 'What consent, credit, or legal rules must we follow before publishing?',
  },
  {
    orderIndex: 19,
    stageNumber: 4,
    questionText: 'How will the team settle tough disagreements when people clash?',
  },
  {
    orderIndex: 20,
    stageNumber: 4,
    questionText: 'What clear warning sign tells us to pause or change direction?',
  },

  // Stage 5: Impact & Stewardship (Q21-Q25)
  {
    orderIndex: 21,
    stageNumber: 5,
    questionText: 'What clear win will prove this worked after 6 months?',
  },
  {
    orderIndex: 22,
    stageNumber: 5,
    questionText: 'Who benefits first once this book or project goes live?',
  },
  {
    orderIndex: 23,
    stageNumber: 5,
    questionText: 'How will we share the finished lessons so members can learn for free?',
  },
  {
    orderIndex: 24,
    stageNumber: 5,
    questionText: 'Who will care for and update this work after launch day?',
  },
  {
    orderIndex: 25,
    stageNumber: 5,
    questionText: 'Why should FoodNerve Society stand behind this work with its name?',
  },
] as const;

export const CRUCIBLE_TIER_OPTIONS: readonly CrucibleTierOption[] = [
  {
    value: 'book',
    label: 'Books',
    singular: 'Book',
    color: '#1B5E20',
    bgColor: '#ECFDF5',
    description: 'Primary-source research books built with the community',
  },
  {
    value: 'initiative',
    label: 'Initiatives',
    singular: 'Initiative',
    color: '#047857',
    bgColor: '#D1FAE5',
    description: 'Community field programs, briefs, and shared local action',
  },
  {
    value: 'innovation',
    label: 'Innovations',
    singular: 'Innovation',
    color: '#D97706',
    bgColor: '#FEF3C7',
    description: 'Practical tools, prototypes, and tested field methods',
  },
  {
    value: 'venture',
    label: 'Ventures',
    singular: 'Venture',
    color: '#4F46E5',
    bgColor: '#E0E7FF',
    description: 'Long-term food and energy infrastructure ventures',
  },
] as const;

export function getStageForQuestion(orderIndex: number): CrucibleStage {
  const clamped = Math.max(1, Math.min(25, Math.floor(orderIndex)));
  const stageIndex = Math.floor((clamped - 1) / 5);
  return CRUCIBLE_STAGES[stageIndex] ?? CRUCIBLE_STAGES[0];
}

export function isMajorityPassed(
  agreeCount: number,
  activeParticipantCount: number,
): boolean {
  if (activeParticipantCount <= 0 || agreeCount <= 0) {
    return false;
  }
  return agreeCount * 2 > activeParticipantCount;
}
