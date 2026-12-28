import path from 'path';
import dotenv from 'dotenv';
import { createClient } from '@libsql/client';
import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';

// Capture explicit shell target BEFORE loading .env.local so local seeds NEVER accidentally hit TURSO_PROD_URL from .env.local
const EXPLICIT_SHELL_TURSO_PROD_URL = process.env.TURSO_PROD_URL;

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

interface SeedTeamMember {
  name: string;
  role: string;
  status: 'active' | 'alumni';
  scope: string;
}

interface SeedCampaignMemberSpec {
  fallbackName: string;
  group: 'co_author' | 'technical' | 'writer';
  role: string;
  scope: string;
  startedAt: string;
  invitedEmail?: string;
  fallbackAvatarUrl?: string;
  fallbackBio?: string;
  writerApplicationId?: string;
  displayOrder: number;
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

const OLD_SAMPLE_BOOK_SLUGS = [
  'the-roof-over-us',
  'proof-over-paper',
  'before-the-harvest-spoils',
  'the-silence-at-the-table',
];

const FLAGSHIP_MEMBERS: SeedCampaignMemberSpec[] = [
  {
    fallbackName: 'Dr. Joke Sanwo-Olu',
    group: 'co_author',
    role: 'Co-Author',
    scope: 'Co-Author & Lagos State boy-child advocacy guidance',
    startedAt: '2026-10-30T00:00:00.000Z',
    fallbackAvatarUrl: '/images/books/illustrations/coauthor-ibijoke-answering.png',
    displayOrder: 0,
  },
  {
    fallbackName: 'Dr. Adefolami Agunbiade',
    group: 'co_author',
    role: 'Author & Lead Investigator',
    scope: 'Book architecture, investigative interviews & synthesis',
    startedAt: '2026-02-28T00:00:00.000Z',
    invitedEmail: 'adefolami@darkpore.com',
    fallbackAvatarUrl: '/images/books/illustrations/ch1-dr-adefolami-answering.png?v=2',
    displayOrder: 1,
  },
  {
    fallbackName: 'Raphael Inyang',
    group: 'technical',
    role: 'Editorial Systems & Production',
    scope: 'Editorial systems, research operations & publishing infrastructure',
    startedAt: '2026-11-16T00:00:00.000Z',
    invitedEmail: 'inyangraphael@gmail.com',
    displayOrder: 2,
  },
  {
    fallbackName: 'Karisai Eunice Best',
    group: 'writer',
    role: 'Residency Researcher & Writer',
    scope: 'Primary interviews, 10-component dossiers & chapter drafts',
    startedAt: '2026-12-09T00:00:00.000Z',
    invitedEmail: 'karisaieunice@gmail.com',
    writerApplicationId: 'cmx99ulc3000307jwpf9jtpiz',
    displayOrder: 3,
  },
  {
    fallbackName: 'George Mabel Chimuanya',
    group: 'writer',
    role: 'Residency Researcher & Writer',
    scope: 'Quantitative evidence, literature checks & chapter drafts',
    startedAt: '2026-12-09T00:00:00.000Z',
    invitedEmail: 'georgemabel36@gmail.com',
    writerApplicationId: 'cmx9gfq56000008jy24fl1kce',
    displayOrder: 4,
  },
  {
    fallbackName: 'Paddy-Aroh Chima Dominic',
    group: 'writer',
    role: 'Residency Researcher & Writer',
    scope: 'Historical investigations, countercases & chapter drafts',
    startedAt: '2026-12-16T00:00:00.000Z',
    invitedEmail: 'paddyarohc@gmail.com',
    writerApplicationId: 'cmxa3ksmc000008io3f94i8qb',
    displayOrder: 5,
  },
  {
    fallbackName: 'Ruth Oritsetserundede Temituoyo',
    group: 'writer',
    role: 'Residency Researcher & Writer',
    scope: 'Field verification, research dossiers & chapter drafts',
    startedAt: '2026-12-23T00:00:00.000Z',
    invitedEmail: 'ruthoritse002@gmail.com',
    writerApplicationId: 'cmxivjvzl000008ldrofdth2q',
    displayOrder: 6,
  },
];

const ACTIVE_TEAM: SeedTeamMember[] = FLAGSHIP_MEMBERS.map((member) => ({
  name: member.fallbackName,
  role: member.role,
  status: 'active',
  scope: member.scope,
}));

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
      'Why can parents give their sons major advantages and still not guarantee the future they hope for?',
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
      "Who shapes a boy's idea of what he should become, and why do some people's expectations carry more weight than others?",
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
      'Why do some boys struggle to learn in ways adults mistake for being lazy, acting out, or lacking skill?',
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
      'Why do some boys join harmful groups that promise money, safety, belonging, thrills, or respect? Why do other boys under the same pressure stay out?',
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
      'Why are some boys in serious danger found and helped while others stay unseen too long? And what does real recovery take?',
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
      'Why does one boy get a chance that changes his life while another boy with the same talent never does?',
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
      'Why do some people build rare skill while others who work just as hard achieve far less?',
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
      'How can a boy make better choices when the future is unclear, duties clash, options are unfair, and every path has trade-offs?',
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
      'How do people spot problems worth solving and turn what they know and have into fixes that make a real difference?',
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
      'How can a boy spot and prepare for a good future when paths differ in their demands, rewards, risks, and fit for his life?',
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
      'Seeing why boys thrive or struggle, what can parents, sons, and society really do to raise their odds of a good life?',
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
      'How can homes, mentors, and young men turn these twelve chapters into daily habits and real proof of work in an AI world?',
    stageLabel: 'Bridge & Field Guide Blueprint',
    componentsSummary:
      'Unites the book into an actionable home field guide and bridges directly into Book 2 on work in an AI world.',
    regionsCount: 5,
    sourcesCount: 12,
    completedComponents: 3,
    totalComponents: 10,
  },
];

function createPrismaClient(): {
  prisma: PrismaClient;
  targetLabel: string;
  isLocalFile: boolean;
} {
  const rawUrl = (
    EXPLICIT_SHELL_TURSO_PROD_URL ||
    process.env.TURSO_DATABASE_URL ||
    process.env.DATABASE_URL ||
    'file:./prisma/dev.db'
  ).trim();

  let dbUrl = rawUrl;
  let authToken: string | undefined = process.env.TURSO_AUTH_TOKEN;
  const isLocalFile = dbUrl.startsWith('file:');

  if (isLocalFile) {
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
  return { prisma, targetLabel, isLocalFile };
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

function parseDateSafe(value: unknown): Date {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === 'number' && Number.isFinite(value)) {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (typeof value === 'string' && value.trim()) {
    const asNum = Number(value);
    if (Number.isFinite(asNum) && /^\d+$/.test(value.trim())) {
      const d = new Date(asNum);
      if (!Number.isNaN(d.getTime())) return d;
    }
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

/**
 * Local-only READ-ONLY sync: mirrors ONLY the 4 selected writers' public-safe
 * WriterApplication columns from TURSO_PROD_URL into local prisma/dev.db.
 * NEVER writes to live Turso and NEVER fetches phone/email/DOB/ID columns.
 */
async function syncPublicWriterAppsToLocalDevDb(
  localPrisma: PrismaClient,
  isLocalFile: boolean,
): Promise<number> {
  if (!isLocalFile) return 0;

  const rawProdUrl = (process.env.TURSO_PROD_URL || '').trim();
  const prodAuthToken = (process.env.TURSO_AUTH_TOKEN || '').trim();
  if (!rawProdUrl || rawProdUrl.startsWith('file:') || !prodAuthToken) {
    console.log('Local writer-application mirror skipped (no remote TURSO_PROD_URL/TOKEN in .env.local).');
    return 0;
  }

  const writerAppIds = FLAGSHIP_MEMBERS.map((m) => m.writerApplicationId).filter(
    (id): id is string => Boolean(id),
  );
  if (writerAppIds.length === 0) return 0;

  const prodUrl = rawProdUrl.startsWith('libsql://')
    ? rawProdUrl.replace(/^libsql:\/\//, 'https://')
    : rawProdUrl;

  const readOnlyClient = createClient({
    url: prodUrl,
    authToken: prodAuthToken,
  });

  try {
    const placeholders = writerAppIds.map(() => '?').join(', ');
    // STRICTLY READ-ONLY SELECT of public-safe columns only (NO email/phone/DOB/ID/CGPA/notes)
    const result = await readOnlyClient.execute({
      sql: `SELECT id, fullName, roleTrack, university, academicLevel, fieldOfStudy, videoMethod, videoUrl, personalAntiAiText, boyStoryText, status, isCompleted, createdAt
            FROM "WriterApplication"
            WHERE id IN (${placeholders})`,
      args: writerAppIds,
    });

    let syncedCount = 0;
    for (const row of result.rows) {
      const id = asString(row.id).trim();
      if (!id) continue;

      const publicData = {
        fullName: asString(row.fullName),
        roleTrack: asString(row.roleTrack),
        university: asString(row.university),
        academicLevel: asString(row.academicLevel),
        fieldOfStudy: asString(row.fieldOfStudy),
        videoMethod: asString(row.videoMethod),
        videoUrl: asString(row.videoUrl),
        personalAntiAiText: asString(row.personalAntiAiText),
        boyStoryText: asString(row.boyStoryText),
        status: asString(row.status) || 'on_site',
        isCompleted: Boolean(row.isCompleted),
        createdAt: parseDateSafe(row.createdAt),
      };

      await localPrisma.writerApplication.upsert({
        where: { id },
        update: publicData,
        create: {
          id,
          ...publicData,
          // Keep private fields blank on local dev mirror
          email: '',
          whatsappPhone: '',
          dateOfBirth: '',
          schoolAgeProofUrl: '',
        },
      });
      syncedCount += 1;
    }

    console.log(
      `Mirrored ${syncedCount}/${writerAppIds.length} public-safe WriterApplication rows into local dev.db (read-only from Turso).`,
    );
    return syncedCount;
  } catch (error) {
    console.warn('Could not mirror public WriterApplication rows from Turso (continuing local seed):', error);
    return 0;
  } finally {
    readOnlyClient.close();
  }
}

function namesLikelyMatch(expectedName: string, userName: string): boolean {
  const cleanTokens = (raw: string) =>
    raw
      .replace(/^Dr\.?\s+/i, '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3);

  const expectedTokens = cleanTokens(expectedName);
  const actualSet = new Set(cleanTokens(userName));
  return expectedTokens.some((token) => actualSet.has(token));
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
  console.log('=== Seed Books & Projects (First Lady Launch 3-Book Catalog) ===');
  const { prisma, targetLabel, isLocalFile } = createPrismaClient();
  console.log(`Target database: ${targetLabel}`);

  try {
    await syncPublicWriterAppsToLocalDevDb(prisma, isLocalFile);

    const organizerId = await resolveOrganizerId(prisma);
    const organizationId = await resolveFoodNerveOrgId(prisma);

    // 1. Delete the 4 old placeholder sample books
    const deleted = await prisma.campaign.deleteMany({
      where: { slug: { in: OLD_SAMPLE_BOOK_SLUGS } },
    });
    console.log(`Removed ${deleted.count} legacy sample book(s).`);

    // 2. Upsert strictly the 3 real FoodNerve books
    const booksToUpsert = [
      {
        slug: 'these-sons-shall-rise',
        tier: 'book',
        title: 'These Sons Shall Rise',
        subtitle:
          'Why some boys thrive while others stall — and what parents, schools, and communities can realistically do.',
        description:
          'An evidence-based, 13-chapter FoodNerve flagship book investigating how boys and young men grow, stumble, recover, and build strong lives across Nigeria and the world. Every chapter puts a common belief on trial through 10 disciplined research components before turning into copies, campus sponsorships, masterclasses, and field guides.',
        imageUrl: '/images/books/these-sons-shall-rise-fl1c.png',
        goalAmount: 0,
        raisedAmount: 0,
        deadline: new Date('2026-12-31T23:59:59.000Z'),
        status: 'active_deployment',
        isFeatured: true,
        originTag: 'FoodNerve Flagship',
        tractionMetric: '13 Chapters · 48 Real Lives in Research · 7 Team Members',
        category: 'people',
        subcategory: 'love-and-family',
        contributionTypesJson: JSON.stringify(['copies', 'time', 'data', 'intro']),
        teamJson: JSON.stringify(ACTIVE_TEAM),
        chaptersJson: JSON.stringify(CHAPTERS),
        lifecycleNote:
          '1. Source Together -> 2. Distill the Book -> 3. Share Copies -> 4. Masterclasses, Clips & Documentaries',
        organizerId,
        organizationId,
      },
      {
        slug: 'how-to-make-money-in-an-ai-world',
        tier: 'book',
        title: 'How to Make Money in an AI World',
        subtitle:
          'Practical ways young people and families can earn, build real proof of work, and stay useful as AI reshapes jobs.',
        description:
          'A FoodNerve follow-up book in early planning, mapping real skills, local markets, and everyday paths to earning well in an AI-shaped economy. Built from field evidence rather than hype.',
        imageUrl: null,
        goalAmount: 0,
        raisedAmount: 0,
        deadline: new Date('2027-06-30T23:59:59.000Z'),
        status: 'planning',
        isFeatured: false,
        originTag: 'FoodNerve Books · Planning',
        tractionMetric: 'Still in planning',
        category: 'people',
        subcategory: 'jobs-and-income',
        contributionTypesJson: JSON.stringify(['copies', 'time', 'data', 'intro']),
        teamJson: JSON.stringify([]),
        chaptersJson: JSON.stringify([]),
        lifecycleNote:
          'Currently in early editorial planning. Leave your email to be notified when research opens.',
        organizerId,
        organizationId,
      },
      {
        slug: 'girl-run-hurry',
        tier: 'book',
        title: 'Girl, Run! Hurry',
        subtitle:
          'Why daughters face silent traps early — and how homes, schools, and mentors help them move with clarity and strength.',
        description:
          'A FoodNerve book in early planning, examining the hidden pressures, choices, and turning points that shape young women across homes, campuses, and early careers.',
        imageUrl: null,
        goalAmount: 0,
        raisedAmount: 0,
        deadline: new Date('2027-09-30T23:59:59.000Z'),
        status: 'planning',
        isFeatured: false,
        originTag: 'FoodNerve Books · Planning',
        tractionMetric: 'Still in planning',
        category: 'people',
        subcategory: 'love-and-family',
        contributionTypesJson: JSON.stringify(['copies', 'time', 'data', 'intro']),
        teamJson: JSON.stringify([]),
        chaptersJson: JSON.stringify([]),
        lifecycleNote:
          'Currently in early editorial planning. Leave your email to be notified when research opens.',
        organizerId,
        organizationId,
      },
    ];

    let flagshipCampaignId = '';
    for (const payload of booksToUpsert) {
      const upserted = await prisma.campaign.upsert({
        where: { slug: payload.slug },
        update: {
          tier: payload.tier,
          title: payload.title,
          subtitle: payload.subtitle,
          description: payload.description,
          imageUrl: payload.imageUrl,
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
      if (upserted.slug === 'these-sons-shall-rise') {
        flagshipCampaignId = upserted.id;
      }
      console.log(
        `Upserted: ${upserted.title} (id=${upserted.id}, slug=${upserted.slug}, status=${upserted.status}, featured=${upserted.isFeatured})`,
      );
    }

    // 3. Upsert the exact 7 CampaignMember rows on `these-sons-shall-rise`
    const allUsers = await prisma.user.findMany({
      select: { id: true, email: true, name: true },
    });
    const userByEmail = new Map<string, { id: string; email: string; name: string }>();
    for (const u of allUsers) {
      if (u.email) {
        userByEmail.set(u.email.trim().toLowerCase(), u);
      }
    }

    const requestedAppIds = FLAGSHIP_MEMBERS.map((m) => m.writerApplicationId).filter(
      (id): id is string => Boolean(id),
    );
    const existingApps = await prisma.writerApplication.findMany({
      where: { id: { in: requestedAppIds } },
      select: { id: true },
    });
    const existingAppIdSet = new Set(existingApps.map((a) => a.id));

    const usedUserIds = new Set<string>();
    const memberRows = FLAGSHIP_MEMBERS.map((spec) => {
      const normalizedEmail = spec.invitedEmail?.trim().toLowerCase() || null;
      const matchedUser = normalizedEmail ? userByEmail.get(normalizedEmail) : undefined;

      let resolvedUserId: string | null = null;
      if (matchedUser && !usedUserIds.has(matchedUser.id)) {
        // On local dev.db, adefolami@darkpore.com belongs to Raphael's test user — guard co_author by name
        const allowLink =
          spec.group !== 'co_author' || namesLikelyMatch(spec.fallbackName, matchedUser.name);
        if (allowLink) {
          resolvedUserId = matchedUser.id;
          usedUserIds.add(matchedUser.id);
        }
      }

      const resolvedAppId =
        spec.writerApplicationId && existingAppIdSet.has(spec.writerApplicationId)
          ? spec.writerApplicationId
          : null;

      return {
        campaignId: flagshipCampaignId,
        userId: resolvedUserId,
        group: spec.group,
        fallbackName: spec.fallbackName,
        fallbackAvatarUrl: spec.fallbackAvatarUrl ?? null,
        fallbackBio: spec.fallbackBio ?? null,
        invitedEmail: normalizedEmail,
        writerApplicationId: resolvedAppId,
        role: spec.role,
        scope: spec.scope,
        status: 'active',
        startedAt: new Date(spec.startedAt),
        displayOrder: spec.displayOrder,
      };
    });

    await prisma.$transaction(async (tx) => {
      await tx.campaignMember.deleteMany({
        where: { campaignId: flagshipCampaignId },
      });
      await tx.campaignMember.createMany({
        data: memberRows,
      });
    });

    const totalCampaigns = await prisma.campaign.count({ where: { tier: 'book' } });
    const totalMembers = await prisma.campaignMember.count({
      where: { campaignId: flagshipCampaignId },
    });
    const linkedUsersCount = memberRows.filter((m) => m.userId !== null).length;
    const linkedDossiersCount = memberRows.filter((m) => m.writerApplicationId !== null).length;

    console.log(
      `Seeded ${totalMembers} CampaignMember rows on these-sons-shall-rise (${linkedUsersCount} linked user(s), ${linkedDossiersCount} linked writer dossier(s)).`,
    );
    console.log(
      `Chapters seeded: ${CHAPTERS.length}, Total Book Campaign rows in DB: ${totalCampaigns}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
