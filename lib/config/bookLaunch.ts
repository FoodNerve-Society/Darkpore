export interface BookTeaserClip {
  id: string;
  chapterTag: string;
  chapterNumber: string;
  title: string;
  hook: string;
  duration: string;
  durationSeconds: number;
  /** Drop a Cloudflare R2 vertical 9:16 MP4 URL here once rendered; falls back to interactive kinetic prose reel */
  videoUrl: string | null;
  posterGradient: string;
  accentColor: string;
  lines: string[];
  ctaLine: string;
  auditFocus: string;
}

export interface BookPartPreview {
  part: string;
  chapterRange: string;
  title: string;
  summary: string;
  highlights: string[];
}

export interface PreorderTier {
  id: 'single' | 'sponsor_5' | 'institutional';
  name: string;
  badge: string;
  unitPriceNgn: number;
  defaultQuantity: number;
  minQuantity: number;
  maxQuantity: number;
  description: string;
  perks: string[];
}

export interface ParentHeroScenario {
  id: string;
  tag: string;
  line: string;
  subline: string;
  focus: string;
}

export interface BookFaqItem {
  question: string;
  answer: string;
}

export const BOOK_LAUNCH_CONFIG = {
  slug: 'raising-better-sons',
  /** Update these lines as soon as Dr. Adefolami locks the final print title & launch date */
  workingTitle: 'The Boy-Child Handbook',
  subtitle:
    'A 40-Chapter Physician’s Field Guide to Raising Disciplined, Emotionally Grounded, Purpose-Driven Sons',
  authorName: 'Dr. Adefolami Agunbiade',
  authorCredentials: 'Public Health Physician · Founder, Darkpore Media Africa',
  authorBio:
    'Drawing from years of public health leadership, clinical observation, and mentorship across Lagos, Dr. Adefolami Agunbiade lays out practical, structured guidance for parents determined to raise sons who thrive—not drift.',
  launchDateLabel: 'January 8, 2027',
  launchTargetIso: '2027-01-08T10:00:00+01:00',
  preorderGoalCopies: 200,
  earlyBirdPriceNgn: 9999,
  oneOnOneCallFeeLabel: '₦15,000',
  oneOnOneCallDurationLabel: '45-Min Private Parent Clarity Call',

  /**
   * Flip to `true` ONLY after Dr. Adefolami confirms final print title, price, and Paystack keys.
   * While `false`, pre-orders cleanly capture Early-Bird Reservations in Prisma with zero premature charges.
   */
  paystackPreorderLive: false,

  whatsappCommunityUrl: 'https://wa.me/?text=',
  publicShareBaseUrl: 'https://darkpore.com/books',

  heroScenarios: [
    {
      id: 'drift',
      tag: 'QUIET DRIFT',
      line: '“He used to be sharp and eager. Lately he does the bare minimum and lives behind a screen.”',
      subline: 'Find out in 5 minutes whether it is a phase—or a habit pattern hardening.',
      focus: 'discipline',
    },
    {
      id: 'correction',
      tag: 'CORRECTION WALL',
      line: '“The moment I try to correct him, he either shuts down for two days or argues back.”',
      subline: 'Learn why lectures bounce off teenage boys—and the calm reset that works.',
      focus: 'coachability',
    },
    {
      id: 'peers',
      tag: 'PEER PRESSURE',
      line: '“Good home, good school—yet the friends and shortcuts he admires keep me awake at night.”',
      subline: 'Map his 5-pillar readiness score and build real internal spine before 18.',
      focus: 'mentorship',
    },
    {
      id: 'purpose',
      tag: 'ZERO DRIVE',
      line: '“He is brilliant when pushed, but if nobody stands over him, nothing gets finished.”',
      subline: 'Turn reminders and nagging into self-command—one 7-day habit at a time.',
      focus: 'drive',
    },
  ] satisfies ParentHeroScenario[],

  nextWeekendSession: {
    label: 'Weekend Parent Advisory — Every Saturday · 7:00 PM WAT',
    dayAndTime: 'Every Saturday · 7:00 PM WAT (45 Mins)',
    topic: 'When a Good Boy Starts Drifting: Early Warning Signs & Calm Correction',
    formatNote:
      'Private Online Meeting (Google Meet / Zoom) for registered parents—with your anonymous questions prioritized—simultaneously broadcast live on YouTube & Instagram.',
    channels: [
      { id: 'online_meeting', label: 'Private Online Meeting (Zoom / Google Meet — Recommended)' },
      { id: 'youtube_live', label: 'YouTube Live (No login needed, low data)' },
      { id: 'instagram_live', label: 'Instagram Live' },
      { id: 'tiktok_live', label: 'TikTok Live' },
    ] as const,
  },

  sonAgeGroups: [
    { id: 'under_10', label: 'Under 10 years' },
    { id: '10_13', label: '10 – 13 years (Pre-teen)' },
    { id: '14_17', label: '14 – 17 years (Teenager)' },
    { id: '18_24', label: '18 – 24 years (Young Adult)' },
    { id: 'self', label: 'I am a young man reading for myself' },
  ] as const,

  /**
   * Vertical 9:16 Book-Prose Reels.
   * Tapping any card opens the TikTok-style full-screen swipeable vertical feed.
   * Drop Cloudflare R2 MP4 URLs into `videoUrl` anytime — real video plays automatically.
   */
  proseTeasers: [
    {
      id: 'ch-23',
      chapterTag: 'CHAPTER 23 · MASTERY',
      chapterNumber: '23',
      title: 'The Man Who Never Stopped Improving',
      hook: 'Why gifted boys stall after their first small win.',
      duration: '0:45',
      durationSeconds: 45,
      videoUrl: null,
      posterGradient: 'linear-gradient(165deg, #0E2A20 0%, #071510 52%, #1E170A 100%)',
      accentColor: '#E0A82E',
      lines: [
        'Most boys do not fail because they lack talent.',
        'They stall because nobody taught them what to do after their first small win.',
        'Praise makes a boy comfortable. Structure, honest feedback, and steady habits turn comfort into mastery.',
        'Every chapter in this book pairs real stories with a 7-day parent–son action challenge.',
      ],
      ctaLine: 'Want to better your son’s future? Pre-order the book below.',
      auditFocus: 'drive',
    },
    {
      id: 'ch-07',
      chapterTag: 'CHAPTER 07 · SILENCE',
      chapterNumber: '07',
      title: 'Quiet Battles Behind Closed Doors',
      hook: 'A quiet boy is not always a fine boy.',
      duration: '0:48',
      durationSeconds: 48,
      videoUrl: null,
      posterGradient: 'linear-gradient(165deg, #13222E 0%, #091318 55%, #0D231B 100%)',
      accentColor: '#34D399',
      lines: [
        'A quiet boy is not always a fine boy.',
        'Peer pressure, screen addiction, and unspoken shame grow fastest when the only talk at home is about grades.',
        'Before a son listens to your rules, he has to know he can survive your disappointment.',
        'Learn the exact weekly check-in rhythm that keeps teenage sons talking.',
      ],
      ctaLine: 'Audit your son in 5 minutes or reserve your ₦9,999 Early-Bird copy.',
      auditFocus: 'emotional_control',
    },
    {
      id: 'ch-12',
      chapterTag: 'CHAPTER 12 · CORRECTION',
      chapterNumber: '12',
      title: 'Why Lectures Bounce Off Teenage Boys',
      hook: 'The louder the lecture, the thicker the wall.',
      duration: '0:40',
      durationSeconds: 40,
      videoUrl: null,
      posterGradient: 'linear-gradient(165deg, #271911 0%, #140D09 52%, #0B1D16 100%)',
      accentColor: '#F59E0B',
      lines: [
        'When a boy feels cornered, his brain stops learning and starts defending.',
        'Thirty minutes of lecturing produces silence—not transformation.',
        'Firm love needs fewer speeches, clearer standards, and predictable follow-through.',
        'Discover the 3-minute calm correction protocol parents are already using at home.',
      ],
      ctaLine: 'Test where your son stands with the free 5-Pillar Son Audit.',
      auditFocus: 'coachability',
    },
    {
      id: 'ch-19',
      chapterTag: 'CHAPTER 19 · SCREENS & ROUTINE',
      chapterNumber: '19',
      title: 'Winning Back His Evenings From the Phone',
      hook: 'You cannot nag a boy out of an algorithm.',
      duration: '0:44',
      durationSeconds: 44,
      videoUrl: null,
      posterGradient: 'linear-gradient(165deg, #0D2421 0%, #071210 55%, #1E2412 100%)',
      accentColor: '#2DD4BF',
      lines: [
        'You cannot out-lecture a billion-dollar phone algorithm.',
        'Taking the phone away without building a stronger daily rhythm only buys resentment.',
        'Boys respect clear boundaries paired with real responsibility and earned trust.',
        'Build a 7-day evening reset you can track together on one simple page.',
      ],
      ctaLine: 'Start your son’s free Audit and get his tailored 7-day habit reset.',
      auditFocus: 'discipline',
    },
    {
      id: 'ch-34',
      chapterTag: 'CHAPTER 34 · STEWARDSHIP',
      chapterNumber: '34',
      title: 'Building Financial Spine Before 18',
      hook: 'Money without responsibility trains appetite, not character.',
      duration: '0:42',
      durationSeconds: 42,
      videoUrl: null,
      posterGradient: 'linear-gradient(165deg, #221B0C 0%, #100E07 52%, #081A14 100%)',
      accentColor: '#FBBF24',
      lines: [
        'Shortcuts look attractive to a boy who has never seen how real value is built.',
        'Giving a son money without responsibility trains appetite, not stewardship.',
        'Teach him how value, discipline, and deferred reward work while he still lives under your roof.',
        'Equip him before campus and adulthood test his character.',
      ],
      ctaLine: 'Lock in your January 8 Launch Edition for ₦9,999.',
      auditFocus: 'mentorship',
    },
  ] satisfies BookTeaserClip[],

  bookParts: [
    {
      part: 'Part I',
      chapterRange: 'Chapters 1 – 10',
      title: 'Foundations of Identity & Emotional Control',
      summary:
        'Understanding how boys process pressure, correction, pride, and silence before habits harden.',
      highlights: [
        'Why lectures bounce off teenage boys—and what actually gets through',
        'Spotting early drift before peers or screens replace family voice',
        'Turning everyday conflict into calm accountability',
      ],
    },
    {
      part: 'Part II',
      chapterRange: 'Chapters 11 – 20',
      title: 'Discipline, Daily Rhythm & Peer Resistance',
      summary: 'Replacing nagging with clear household systems that build internal self-command.',
      highlights: [
        'Designing phone, study, and responsibility routines boys actually keep',
        'Protecting sons from shortcut culture and toxic peer dynamics',
        'The father, mother, and mentor alignment blueprint',
      ],
    },
    {
      part: 'Part III',
      chapterRange: 'Chapters 21 – 30',
      title: 'Coachability, Mastery & Breaking Plateaus',
      summary:
        'Featuring Chapter 23: "The Man Who Never Stopped Improving"—moving from gifted to reliable.',
      highlights: [
        'Ch. 23: What keeps a capable young man growing after early wins',
        'How to give feedback a proud son will actually accept',
        '7-day parent–son growth challenges tied directly to your My Son tracker',
      ],
    },
    {
      part: 'Part IV',
      chapterRange: 'Chapters 31 – 40',
      title: 'Stewardship, Purpose & Stepping Into Manhood',
      summary:
        'Preparing young men for work, financial discipline, relationships, and civic responsibility.',
      highlights: [
        'Financial spine: earning, saving, and resisting status traps',
        'Choosing mentors and communities that elevate standards',
        'The transition plan from secondary school to independent adulthood',
      ],
    },
  ] satisfies BookPartPreview[],

  preorderTiers: [
    {
      id: 'single',
      name: 'Founding Reader Copy',
      badge: 'EARLY-BIRD · ₦9,999',
      unitPriceNgn: 9999,
      defaultQuantity: 1,
      minQuantity: 1,
      maxQuantity: 4,
      description:
        'Lock in your January 8 Launch Edition plus digital access to the 40-chapter action companion & My Son tracker.',
      perks: [
        '1 Print Copy (January 8 Launch Edition)',
        'Full access to the 40-Chapter Action Companion & My Son tracker',
        'Priority invite to the January Live Parent Masterclass',
        'Direct WhatsApp reminders for weekly Weekend Parent Advisory sessions',
      ],
    },
    {
      id: 'sponsor_5',
      name: 'Sponsor 5 Boys Pack',
      badge: 'MOST IMPACT · ₦49,995',
      unitPriceNgn: 9999,
      defaultQuantity: 5,
      minQuantity: 5,
      maxQuantity: 19,
      description:
        'Equip your family, church youth group, or sponsor copies for secondary school boys across Nigeria.',
      perks: [
        '5 Print Copies (deliver to you or donate to sponsored boys)',
        'Full Companion & Son Audit access for all 5 households',
        'Founding Patron recognition on the Launch Appreciation page',
        'VIP Q&A priority during Weekend Parent Advisory calls',
      ],
    },
    {
      id: 'institutional',
      name: 'Schools & Churches Bulk',
      badge: 'BULK · ₦9,000 / COPY',
      unitPriceNgn: 9000,
      defaultQuantity: 20,
      minQuantity: 20,
      maxQuantity: 500,
      description:
        'For schools, PTA executives, men’s fellowships, and foundations equipping an entire cohort of boys.',
      perks: [
        '20+ Print Copies at institutional rate (₦9,000/copy)',
        'Facilitator Discussion Guide for school & youth assemblies',
        'Priority booking for an Author Virtual or In-Person Parent Talk',
        'Dedicated bulk delivery coordination across Nigeria & Diaspora',
      ],
    },
  ] satisfies PreorderTier[],

  faqs: [
    {
      question: 'What ages is this book and the Free Son Audit built for?',
      answer:
        'The 40-chapter handbook and the 5-minute Son Audit cover boys from age 7 right through to young men in their early 20s. The audit adapts its questions and 7-day micro-action plan automatically based on your son’s age bracket—and young men 18+ can also take it for themselves.',
    },
    {
      question: 'Is my son’s information private when I take the Audit or use the My Son page?',
      answer:
        'Yes. You only ever need a first name or nickname, and nothing is ever published publicly. Your Son’s page is locked behind your private Family Access Code, and any questions you submit for Saturday’s Weekend Parent Advisory are completely anonymous on the live call.',
    },
    {
      question: 'How does the ₦9,999 Early-Bird Pre-Order work right now?',
      answer:
        'We are currently building our Founding 200 Parents list ahead of the January 8 launch. Reserving your copy locks in the ₦9,999 early-bird price and secures your first-edition allocation without charging you prematurely—you receive a direct confirmation link on WhatsApp and email the moment print checkout opens.',
    },
    {
      question: 'How do the Weekend Parent Advisory sessions work for busy or diaspora parents?',
      answer:
        'Every Saturday at 7:00 PM WAT (6:00 PM UK / 1:00 PM EST), registered parents join a private Google Meet / Zoom room where Dr. Adefolami answers anonymous parent questions live for 45 minutes. If you prefer to listen quietly without joining the meeting room, it also streams live on YouTube and Instagram.',
    },
    {
      question: 'When should I book a 1-on-1 Parent Clarity Call?',
      answer:
        'If your son is already in a high-friction phase—constant defiance, severe screen withdrawal, sudden grade collapse, or toxic peer influence—a private 45-minute 1-on-1 Clarity Call lets you walk through your exact audit brief and leave with a calm, tailored 30-day household reset.',
    },
    {
      question: 'Can I order from the UK, US, Canada, or Europe?',
      answer:
        'Absolutely. Both Nigerian and diaspora households can take the Free Son Audit, join the Weekend Advisory, book 1-on-1 calls in their local timezone, and reserve print + digital companion copies.',
    },
  ] satisfies BookFaqItem[],
} as const;
