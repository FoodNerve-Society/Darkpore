import path from 'path';
import dotenv from 'dotenv';
import { createClient } from '@libsql/client';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS "ContributorOnboarding" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "inviteToken" TEXT NOT NULL,
    "userId" TEXT,
    "writerApplicationId" TEXT,
    "fullName" TEXT NOT NULL DEFAULT '',
    "whatsappPhone" TEXT NOT NULL DEFAULT '',
    "workMode" TEXT NOT NULL DEFAULT 'remote',
    "payoutMode" TEXT NOT NULL DEFAULT 'per_deliverable',
    "payoutRateNote" TEXT,
    "invitedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "inviteEmailSentAt" DATETIME,
    "inviteWaSentAt" DATETIME,
    "acceptedAt" DATETIME,
    "agreementVersion" TEXT NOT NULL DEFAULT '2026-12-v1',
    "acceptedWorkForHire" BOOLEAN NOT NULL DEFAULT false,
    "acceptedNda" BOOLEAN NOT NULL DEFAULT false,
    "acceptedSourceHonesty" BOOLEAN NOT NULL DEFAULT false,
    "acceptedOnsiteRules" BOOLEAN NOT NULL DEFAULT false,
    "signedLegalName" TEXT NOT NULL DEFAULT '',
    "signedAt" DATETIME,
    "signedIp" TEXT,
    "signedPdfUrl" TEXT,
    "schoolAgeProofUrl" TEXT NOT NULL DEFAULT '',
    "govIdType" TEXT NOT NULL DEFAULT '',
    "govIdNumber" TEXT NOT NULL DEFAULT '',
    "govIdDocumentUrl" TEXT NOT NULL DEFAULT '',
    "residentialAddress" TEXT NOT NULL DEFAULT '',
    "nokName" TEXT NOT NULL DEFAULT '',
    "nokRelationship" TEXT NOT NULL DEFAULT '',
    "nokPhone" TEXT NOT NULL DEFAULT '',
    "bankName" TEXT NOT NULL DEFAULT '',
    "accountNumber" TEXT NOT NULL DEFAULT '',
    "accountHolderName" TEXT NOT NULL DEFAULT '',
    "accountMismatchNote" TEXT,
    "status" TEXT NOT NULL DEFAULT 'invited',
    "submittedAt" DATETIME,
    "verifiedAt" DATETIME,
    "verifiedById" TEXT,
    "adminReviewNote" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ContributorOnboarding_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ContributorOnboarding_writerApplicationId_fkey" FOREIGN KEY ("writerApplicationId") REFERENCES "WriterApplication" ("id") ON DELETE SET NULL ON UPDATE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ContributorOnboarding_email_key" ON "ContributorOnboarding"("email")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ContributorOnboarding_inviteToken_key" ON "ContributorOnboarding"("inviteToken")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ContributorOnboarding_userId_key" ON "ContributorOnboarding"("userId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ContributorOnboarding_writerApplicationId_key" ON "ContributorOnboarding"("writerApplicationId")`,
  `CREATE INDEX IF NOT EXISTS "ContributorOnboarding_status_workMode_idx" ON "ContributorOnboarding"("status", "workMode")`,
  `CREATE INDEX IF NOT EXISTS "ContributorOnboarding_payoutMode_status_idx" ON "ContributorOnboarding"("payoutMode", "status")`,
];

async function main() {
  const url =
    process.env.TURSO_PROD_URL?.trim() ||
    process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (!url) {
    throw new Error('Missing TURSO_PROD_URL or TURSO_DATABASE_URL in .env.local.');
  }
  if (url.startsWith('https://') && !authToken) {
    throw new Error('Missing TURSO_AUTH_TOKEN for remote Turso URL.');
  }

  console.log(`Connecting to Turso: ${url.startsWith('https://') ? 'Turso (prod)' : url}`);
  const client = createClient({ url, authToken });

  for (const sql of STATEMENTS) {
    await client.execute(sql);
  }

  const tables = await client.execute(
    `SELECT name FROM sqlite_master WHERE type='table' AND name='ContributorOnboarding'`
  );
  const indexes = await client.execute(
    `SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='ContributorOnboarding'`
  );

  console.log('Verified table:', tables.rows.map((r) => r.name));
  console.log('Verified indexes:', indexes.rows.map((r) => r.name));
  client.close();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
