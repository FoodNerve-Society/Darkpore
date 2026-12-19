import path from 'path';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';

// Load .env.local first (without overriding explicit env vars like TURSO_PROD_URL='file:./prisma/dev.db')
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

interface SeedTeamMember {
  name: string;
  role: string;
  status: 'active' | 'alumni';
  scope: string;
}

interface SeedChapter {
  number: number;
  title: string;
  question: string;
  stageLabel: string;
  componentsSummary: string;
  regionsCount: number;
  sourcesCount: number;
  completedComponents: number;
  totalComponents: number;
}

const ACTIVE_TEAM: SeedTeamMember[] = [
  {
    name: 'Dr. Adefolami Agunbiade',
    role: 'Author & Lead Investigator',
    status: 'active',
    scope: 'Book architecture, investigative interviews & synthesis',
  },
  {
    name: 'Raphael Inyang',
    role: 'Editorial Systems & Production',
    status: 'active',
    scope: 'Editorial systems, research operations & publishing infrastructure',
  },
  {
    name: 'Eunice',
    role: 'Residency Researcher & Writer',
    status: 'active',
    scope: 'Primary interviews, 10-component dossiers & chapter drafts',
  },
  {
    name: 'Mabel',
    role: 'Residency Researcher & Writer',
    status: 'active',
    scope: 'Quantitative evidence, literature checks & chapter drafts',
  },
  {
    name: 'Paddy-Aroh Chima',
    role: 'Residency Researcher & Writer',
    status: 'active',
    scope: 'Historical investigations, countercases & chapter drafts',
  },
];

// All 13 chapters with approved titles & Central Questions and spoiler-free readiness progress.
// Zero living character names are included here.
const CHAPTERS: SeedChapter[] = [
  {
    number: 1,
    title: 'The Son We Call Successful',
    question: 'How do we know when our sons are truly doing well?',
    stageLabel: 'Narrative Lock & Editorial Review',
    componentsSummary:
      'Tests the gap between visible trophies and real human flourishing across 10 research components.',
    regionsCount: 4,
    sourcesCount: 18,
    completedComponents: 9,
    totalComponents: 10,
  },
  {
    number: 2,
    title: 'Competitive Realities',
    question:
      'Why can parents give their sons substantial advantages and still be unable to guarantee the outcomes they hope for?',
    stageLabel: 'Narrative Assembly',
    componentsSummary:
      'Maps positional competition, shifting credentials, AI, and global labour shifts across primary evidence.',
    regionsCount: 5,
    sourcesCount: 22,
    completedComponents: 8,
    totalComponents: 10,
  },
  {
    number: 3,
    title: 'Who Is He Answering To?',
    question:
      "Who shapes a boy's understanding of what he should become, and why do some people's expectations carry greater influence than others?",
    stageLabel: 'Components Synthesis',
    componentsSummary:
      'Examines family, peer, faith, school, and community voices competing for a boy’s loyalty and status.',
    regionsCount: 4,
    sourcesCount: 16,
    completedComponents: 7,
    totalComponents: 10,
  },
  {
    number: 4,
    title: "The Boy They Thought Wasn't Trying",
    question:
      'Why do some boys struggle to learn, perform, or progress in ways adults mistake for laziness, disobedience, or lack of ability?',
    stageLabel: 'Components Synthesis',
    componentsSummary:
      'Separates true effort from hidden learning barriers, sleep loss, screen habits, nutrition, and school loops.',
    regionsCount: 4,
    sourcesCount: 19,
    completedComponents: 7,
    totalComponents: 10,
  },
  {
    number: 5,
    title: 'The Promise and the Price',
    question:
      'Why do some boys become involved in harmful activities or groups that promise money, protection, belonging, excitement, or respect, while others under similar pressures do not?',
    stageLabel: 'Field Verification',
    componentsSummary:
      'Compares boys under identical neighbourhood pressures to uncover what pulls some in and keeps others out.',
    regionsCount: 4,
    sourcesCount: 15,
    completedComponents: 6,
    totalComponents: 10,
  },
  {
    number: 6,
    title: 'Boys Without Systems',
    question:
      'Why are some boys in serious danger found and helped while others stay invisible until it is too late, and what does recovery actually require?',
    stageLabel: 'Field Verification',
    componentsSummary:
      'Traces institutional blind spots, informal family safety nets, and what lasting vocational recovery takes.',
    regionsCount: 3,
    sourcesCount: 14,
    completedComponents: 6,
    totalComponents: 10,
  },
  {
    number: 7,
    title: 'The Person Who Opened the Door',
    question:
      'Why does one boy encounter an opportunity that transforms his life while another with comparable potential never receives it?',
    stageLabel: 'Active Research',
    componentsSummary:
      'Studies how teachers, mothers, siblings, coaches, and timing turn unseen potential into compounding breaks.',
    regionsCount: 4,
    sourcesCount: 13,
    completedComponents: 5,
    totalComponents: 10,
  },
  {
    number: 8,
    title: 'Practice That Changes Everything',
    question:
      'Why do some people develop extraordinary abilities while others who work just as hard achieve less remarkable results?',
    stageLabel: 'Active Research',
    componentsSummary:
      'Weighs raw hours against deliberate practice, coaching feedback, home structure, and skill building under scarcity.',
    regionsCount: 4,
    sourcesCount: 15,
    completedComponents: 5,
    totalComponents: 10,
  },
  {
    number: 9,
    title: 'Thinking Several Moves Ahead',
    question:
      'How can a boy make better consequential decisions when choices involve uncertainty, competing responsibilities, unequal opportunities, and unavoidable trade-offs?',
    stageLabel: 'Active Research',
    componentsSummary:
      'Breaks down decision quality versus luck, outcome bias, and practical habits under real family constraints.',
    regionsCount: 3,
    sourcesCount: 12,
    completedComponents: 5,
    totalComponents: 10,
  },
  {
    number: 10,
    title: 'The Problems Worth Solving',
    question:
      'How do people recognise worthwhile problems and turn their knowledge, abilities, and resources into solutions that make a meaningful difference?',
    stageLabel: 'Component Sourcing',
    componentsSummary:
      'Explores everyday problem-spotting, pairing local need with domain skill, and why adoption beats hype.',
    regionsCount: 3,
    sourcesCount: 11,
    completedComponents: 4,
    totalComponents: 10,
  },
  {
    number: 11,
    title: 'Before He Chooses',
    question:
      'How can a boy identify and prepare for a worthwhile future when he must choose among opportunities that differ in requirements, rewards, risks, and suitability for his circumstances?',
    stageLabel: 'Component Sourcing',
    componentsSummary:
      'Reads real labour-market signals across trades, tech, health, finance, and biology before costly degree bets.',
    regionsCount: 4,
    sourcesCount: 14,
    completedComponents: 4,
    totalComponents: 10,
  },
  {
    number: 12,
    title: 'The Road He Builds',
    question:
      'After everything we have discovered about why boys thrive or struggle, what can parents, sons, and society realistically do to improve their chances of living good lives?',
    stageLabel: 'Framework Drafting',
    componentsSummary:
      'Separates what parents control, what belongs to the young man, and what schools and communities must carry.',
    regionsCount: 5,
    sourcesCount: 16,
    completedComponents: 4,
    totalComponents: 10,
  },
  {
    number: 13,
    title: 'Bringing It Home: Synthesis & Field Guide',
    question:
      'How can families, mentors, and young men turn these twelve investigations into clear daily habits, undeniable proof of work in an AI world, and lasting community action?',
    stageLabel: 'Bridge & Field Guide Blueprint',
    componentsSummary:
      'Unites the book into an actionable home field guide and bridges directly into Book 2 on work in an AI world.',
    regionsCount: 5,
    sourcesCount: 12,
    completedComponents: 3,
    totalComponents: 10,
  },
];

function createPrismaClient(): { prisma: PrismaClient; targetLabel: string } {
  const rawUrl = (
    process.env.TURSO_PROD_URL ||
    process.env.TURSO_DATABASE_URL ||
    process.env.DATABASE_URL ||
    'file:./prisma/dev.db'
  ).trim();

  let dbUrl = rawUrl;
  let authToken: string | undefined = process.env.TURSO_AUTH_TOKEN;

  if (dbUrl.startsWith('file:')) {
    const filePart = dbUrl.replace(/^file:/, '');
    const resolved = path.isAbsolute(filePart)
      ? filePart
      : path.resolve(process.cwd(), filePart);
    dbUrl = `file:${resolved}`;
    authToken = undefined;
  } else if (dbUrl.startsWith('libsql://')) {
    dbUrl = dbUrl.replace(/^libsql:\/\//, 'https://');
  }

  const adapter = new PrismaLibSql({
    url: dbUrl,
    authToken,
  });

  const prisma = new PrismaClient({ adapter });
  const targetLabel = dbUrl.startsWith('https://') ? 'Turso (prod)' : dbUrl;
  return { prisma, targetLabel };
}

async function resolveOrganizerId(prisma: PrismaClient): Promise<string> {
  const adefolami = await prisma.user.findUnique({
    where: { email: 'adefolami@darkpore.com' },
    select: { id: true },
  });
  if (adefolami) return adefolami.id;

  const firstAdmin = await prisma.user.findFirst({
    where: { role: { in: ['admin', 'super_admin'] } },
    orderBy: { joinedAt: 'asc' },
    select: { id: true },
  });
  if (firstAdmin) return firstAdmin.id;

  const firstUser = await prisma.user.findFirst({
    orderBy: { joinedAt: 'asc' },
    select: { id: true },
  });
  if (firstUser) return firstUser.id;

  // Empty local dev.db fallback so local seeding works out of the box
  const created = await prisma.user.create({
    data: {
      firebaseUid: 'seed-adefolami-darkpore',
      email: 'adefolami@darkpore.com',
      name: 'Dr. Adefolami Agunbiade',
      firstName: 'Adefolami',
      lastName: 'Agunbiade',
      role: 'admin',
      rank: 5,
      verified: true,
      hasCompletedProfile: true,
    },
    select: { id: true },
  });
  return created.id;
}

async function resolveFoodNerveOrgId(prisma: PrismaClient): Promise<string> {
  const existing = await prisma.organization.findFirst({
    where: {
      OR: [{ slug: 'foodnerve' }, { name: 'FoodNerve' }],
    },
    select: { id: true },
  });
  if (existing) return existing.id;

  const created = await prisma.organization.create({
    data: {
      name: 'FoodNerve',
      slug: 'foodnerve',
      legalName: 'FoodNerve',
      verified: true,
      rank: 5,
      isPlatformOwner: true,
      isExternal: false,
    },
    select: { id: true },
  });
  return created.id;
}

async function main() {
  console.log('=== Seed Books & Projects (These Sons Shall Rise) ===');
  const { prisma, targetLabel } = createPrismaClient();
  console.log(`Target database: ${targetLabel}`);

  try {
    const organizerId = await resolveOrganizerId(prisma);
    const organizationId = await resolveFoodNerveOrgId(prisma);

    const payload = {
      slug: 'these-sons-shall-rise',
      tier: 'book',
      title: 'These Sons Shall Rise',
      subtitle:
        'Why some boys thrive while others stall — and what parents, schools, and communities can realistically do.',
      description:
        'An evidence-based, 13-chapter FoodNerve flagship book investigating how boys and young men grow, stumble, recover, and build strong lives across Nigeria and the world. Every chapter puts a common belief on trial through 10 disciplined research components before turning into copies, campus sponsorships, masterclasses, and field guides.',
      imageUrl: null,
      goalAmount: 0,
      raisedAmount: 0,
      deadline: new Date('2026-12-31T23:59:59.000Z'),
      status: 'active_deployment',
      isFeatured: true,
      originTag: 'FoodNerve Flagship',
      tractionMetric: '13 Chapters · 48 Real Lives in Research · 5 Active Researchers',
      category: 'people',
      subcategory: 'love-and-family',
      contributionTypesJson: JSON.stringify(['copies', 'time', 'data', 'intro']),
      teamJson: JSON.stringify(ACTIVE_TEAM),
      chaptersJson: JSON.stringify(CHAPTERS),
      lifecycleNote:
        '1. Source Together -> 2. Distill the Book -> 3. Share Copies -> 4. Masterclasses, Clips & Documentaries',
      organizerId,
      organizationId,
    };

    const upserted = await prisma.campaign.upsert({
      where: { slug: 'these-sons-shall-rise' },
      update: {
        tier: payload.tier,
        title: payload.title,
        subtitle: payload.subtitle,
        description: payload.description,
        goalAmount: payload.goalAmount,
        deadline: payload.deadline,
        status: payload.status,
        isFeatured: payload.isFeatured,
        originTag: payload.originTag,
        tractionMetric: payload.tractionMetric,
        category: payload.category,
        subcategory: payload.subcategory,
        contributionTypesJson: payload.contributionTypesJson,
        teamJson: payload.teamJson,
        chaptersJson: payload.chaptersJson,
        lifecycleNote: payload.lifecycleNote,
        organizerId: payload.organizerId,
        organizationId: payload.organizationId,
      },
      create: payload,
      select: {
        id: true,
        slug: true,
        tier: true,
        status: true,
        isFeatured: true,
        title: true,
      },
    });

    const totalCampaigns = await prisma.campaign.count();
    console.log(
      `Upserted: ${upserted.title} (id=${upserted.id}, slug=${upserted.slug}, tier=${upserted.tier}, status=${upserted.status}, featured=${upserted.isFeatured})`,
    );
    console.log(
      `Chapters seeded: ${CHAPTERS.length}, Active team members: ${ACTIVE_TEAM.length}, Total Campaign rows in DB: ${totalCampaigns}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
