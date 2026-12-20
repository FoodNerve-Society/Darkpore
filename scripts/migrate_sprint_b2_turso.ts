import path from 'path';
import dotenv from 'dotenv';
import { createClient } from '@libsql/client';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS "BookStorySlot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "campaignId" TEXT NOT NULL,
    "chapterNumber" INTEGER NOT NULL,
    "slotKind" TEXT NOT NULL,
    "slotIndex" INTEGER NOT NULL,
    "assignedUserId" TEXT,
    "claimedByUserId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'empty',
    "adminReviewNote" TEXT,
    "subjectFullName" TEXT NOT NULL DEFAULT '',
    "subjectRoleOrHeadline" TEXT NOT NULL DEFAULT '',
    "isCurrentMinor" BOOLEAN NOT NULL DEFAULT false,
    "turningPointAge" INTEGER,
    "continent" TEXT NOT NULL DEFAULT '',
    "country" TEXT NOT NULL DEFAULT '',
    "killSwitchPassed" BOOLEAN NOT NULL DEFAULT false,
    "vettingNotes" TEXT,
    "contactEmail" TEXT NOT NULL DEFAULT '',
    "contactWhatsapp" TEXT NOT NULL DEFAULT '',
    "contactSocialUrl" TEXT NOT NULL DEFAULT '',
    "warmIntroNotes" TEXT,
    "publicFactsJson" TEXT NOT NULL DEFAULT '[]',
    "missingQuestionsJson" TEXT NOT NULL DEFAULT '[]',
    "guestToken" TEXT,
    "editorialWelcomeNote" TEXT,
    "guestLinkUnlockedAt" DATETIME,
    "guestInviteEmailSentAt" DATETIME,
    "guestInviteWaSentAt" DATETIME,
    "guestFirstOpenedAt" DATETIME,
    "guestSavedAt" DATETIME,
    "guestSubmittedAt" DATETIME,
    "factChecksJson" TEXT NOT NULL DEFAULT '{}',
    "writtenAnswersJson" TEXT NOT NULL DEFAULT '{}',
    "mediaResponsesJson" TEXT NOT NULL DEFAULT '[]',
    "callPreferenceChannel" TEXT NOT NULL DEFAULT '',
    "callPreferredWindow" TEXT NOT NULL DEFAULT '',
    "callTimezone" TEXT NOT NULL DEFAULT 'Africa/Lagos',
    "callBookedAt" DATETIME,
    "consentVersion" TEXT NOT NULL DEFAULT '2026-12-guest-v1',
    "consentTier" TEXT NOT NULL DEFAULT '',
    "consentSignedName" TEXT NOT NULL DEFAULT '',
    "consentSignedAt" DATETIME,
    "consentSignedIp" TEXT,
    "complimentaryCopyRequested" BOOLEAN NOT NULL DEFAULT false,
    "complimentaryCopyAddress" TEXT NOT NULL DEFAULT '',
    "peerReferralsJson" TEXT NOT NULL DEFAULT '[]',
    "guestSponsoredContributionId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BookStorySlot_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BookStorySlot_assignedUserId_fkey" FOREIGN KEY ("assignedUserId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "BookStorySlot_guestToken_key" ON "BookStorySlot"("guestToken")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "BookStorySlot_campaignId_chapterNumber_slotKind_slotIndex_key" ON "BookStorySlot"("campaignId", "chapterNumber", "slotKind", "slotIndex")`,
  `CREATE INDEX IF NOT EXISTS "BookStorySlot_campaignId_status_idx" ON "BookStorySlot"("campaignId", "status")`,
  `CREATE INDEX IF NOT EXISTS "BookStorySlot_assignedUserId_status_idx" ON "BookStorySlot"("assignedUserId", "status")`,
];

async function main() {
  const rawUrl =
    process.env.TURSO_PROD_URL?.trim() ||
    process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (!rawUrl) {
    throw new Error('Missing TURSO_PROD_URL or TURSO_DATABASE_URL in .env.local.');
  }

  const url = rawUrl.startsWith('libsql://')
    ? rawUrl.replace(/^libsql:\/\//, 'https://')
    : rawUrl;

  if (url.startsWith('https://') && !authToken) {
    throw new Error('Missing TURSO_AUTH_TOKEN for remote Turso URL.');
  }

  console.log(`Connecting to Turso: ${url.startsWith('https://') ? 'Turso (prod)' : url}`);
  const client = createClient({ url, authToken });

  try {
    for (const sql of STATEMENTS) {
      await client.execute(sql);
    }

    const tables = await client.execute(
      `SELECT name FROM sqlite_master WHERE type='table' AND name='BookStorySlot'`
    );
    const indexes = await client.execute(
      `SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='BookStorySlot'`
    );

    console.log('Verified table:', tables.rows.map((r) => r.name));
    console.log('Verified indexes:', indexes.rows.map((r) => r.name));
  } finally {
    client.close();
  }
}

main().catch((err) => {
  console.error('Sprint B2 Turso migration failed:', err);
  process.exit(1);
});
