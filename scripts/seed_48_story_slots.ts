import path from 'path';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const BOOK_SLUG = 'these-sons-shall-rise';
const SLOT_KINDS: Array<'human_story' | 'countercase'> = [
  'human_story',
  'countercase',
];
const SLOT_INDICES: Array<1 | 2> = [1, 2];

interface DbTarget {
  label: string;
  url: string;
  authToken?: string;
}

function resolveTargets(): DbTarget[] {
  const targets: DbTarget[] = [];

  const localDbPath = path.resolve(process.cwd(), 'prisma/dev.db');
  targets.push({
    label: `Local SQLite (${localDbPath})`,
    url: `file:${localDbPath}`,
  });

  const rawRemote = (
    process.env.TURSO_PROD_URL ||
    process.env.TURSO_DATABASE_URL ||
    ''
  ).trim();

  if (rawRemote && !rawRemote.startsWith('file:')) {
    const remoteUrl = rawRemote.startsWith('libsql://')
      ? rawRemote.replace(/^libsql:\/\//, 'https://')
      : rawRemote;
    const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
    if (!authToken) {
      throw new Error('Missing TURSO_AUTH_TOKEN for remote Turso seeding.');
    }
    targets.push({
      label: 'Turso (prod)',
      url: remoteUrl,
      authToken,
    });
  }

  return targets;
}

async function seedTarget(target: DbTarget) {
  console.log(`\n--- Seeding 48 story slots on ${target.label} ---`);
  const adapter = new PrismaLibSql({
    url: target.url,
    authToken: target.authToken,
  });
  const prisma = new PrismaClient({ adapter });

  try {
    const campaign = await prisma.campaign.findUnique({
      where: { slug: BOOK_SLUG },
      select: { id: true, slug: true, title: true },
    });

    if (!campaign) {
      throw new Error(
        `Campaign "${BOOK_SLUG}" not found in ${target.label}. Run scripts/seed_books_and_projects.ts first.`
      );
    }

    const beforeCount = await prisma.bookStorySlot.count({
      where: { campaignId: campaign.id },
    });

    for (let chapterNumber = 1; chapterNumber <= 12; chapterNumber++) {
      for (const slotKind of SLOT_KINDS) {
        for (const slotIndex of SLOT_INDICES) {
          await prisma.bookStorySlot.upsert({
            where: {
              campaignId_chapterNumber_slotKind_slotIndex: {
                campaignId: campaign.id,
                chapterNumber,
                slotKind,
                slotIndex,
              },
            },
            update: {},
            create: {
              campaignId: campaign.id,
              chapterNumber,
              slotKind,
              slotIndex,
            },
          });
        }
      }
    }

    const afterCount = await prisma.bookStorySlot.count({
      where: { campaignId: campaign.id },
    });

    console.log(
      `Campaign: ${campaign.title} (${campaign.id}) | Before: ${beforeCount} | After: ${afterCount} | Added: ${afterCount - beforeCount}`
    );

    if (afterCount !== 48) {
      throw new Error(
        `Expected 48 canonical slots for "${BOOK_SLUG}" on ${target.label}, found ${afterCount}.`
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  console.log('=== Seed 48 Story Slots (These Sons Shall Rise) ===');
  const targets = resolveTargets();
  for (const target of targets) {
    await seedTarget(target);
  }
  console.log('\nAll targets verified with 48 canonical story slots.');
}

main().catch((err) => {
  console.error('Seed 48 story slots failed:', err);
  process.exit(1);
});
