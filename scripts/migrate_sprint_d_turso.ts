import path from 'path';
import dotenv from 'dotenv';
import { createClient, type Client } from '@libsql/client';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// ---------------------------------------------------------------------------
// Sprint D: Crucible schema alignment (idempotent)
//  1. Ensure all Crucible tables exist (CREATE TABLE IF NOT EXISTS).
//  2. Add CommunityCard.likedByJson and InitiativePitch.proposedTier.
//  3. Rebuild SubgroupInitiative (inside one transaction) if sourceCardId is
//     still NOT NULL or title/summary/proposedTier/createdById are missing.
// ---------------------------------------------------------------------------

function subgroupInitiativeDdl(tableName: string, ifNotExists: boolean): string {
  return `CREATE TABLE ${ifNotExists ? 'IF NOT EXISTS ' : ''}"${tableName}" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceCardId" TEXT,
    "title" TEXT NOT NULL DEFAULT '',
    "summary" TEXT NOT NULL DEFAULT '',
    "proposedTier" TEXT NOT NULL DEFAULT 'initiative',
    "createdById" TEXT,
    "groupId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ideation',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SubgroupInitiative_sourceCardId_fkey" FOREIGN KEY ("sourceCardId") REFERENCES "CommunityCard" ("id") ON DELETE CASCADE ON UPDATE CASCADE
)`;
}

const TABLE_STATEMENTS: Array<{ table: string; sql: string }> = [
  {
    table: 'DailySparkQuestion',
    sql: `CREATE TABLE IF NOT EXISTS "DailySparkQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "questionText" TEXT NOT NULL,
    "sourceArticleId" TEXT,
    "category" TEXT NOT NULL,
    "subcategory" TEXT NOT NULL,
    "era" TEXT,
    "scheduledDate" DATETIME NOT NULL,
    "isProcessed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  },
  {
    table: 'CommunityCard',
    sql: `CREATE TABLE IF NOT EXISTS "CommunityCard" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "dailySparkId" TEXT NOT NULL,
    "likes" INTEGER NOT NULL DEFAULT 0,
    "dislikes" INTEGER NOT NULL DEFAULT 0,
    "views" INTEGER NOT NULL DEFAULT 0,
    "hasSpawnedSubgroup" BOOLEAN NOT NULL DEFAULT false,
    "likedByJson" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CommunityCard_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "CommunityGroup" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CommunityCard_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CommunityCard_dailySparkId_fkey" FOREIGN KEY ("dailySparkId") REFERENCES "DailySparkQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE
)`,
  },
  {
    table: 'CommunityCardBlock',
    sql: `CREATE TABLE IF NOT EXISTS "CommunityCardBlock" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cardId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "blockType" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    CONSTRAINT "CommunityCardBlock_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "CommunityCard" ("id") ON DELETE CASCADE ON UPDATE CASCADE
)`,
  },
  { table: 'SubgroupInitiative', sql: subgroupInitiativeDdl('SubgroupInitiative', true) },
  {
    table: 'SubgroupParticipant',
    sql: `CREATE TABLE IF NOT EXISTS "SubgroupParticipant" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "initiativeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "joinedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" DATETIME,
    CONSTRAINT "SubgroupParticipant_initiativeId_fkey" FOREIGN KEY ("initiativeId") REFERENCES "SubgroupInitiative" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SubgroupParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
)`,
  },
  {
    table: 'SubgroupFollower',
    sql: `CREATE TABLE IF NOT EXISTS "SubgroupFollower" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "initiativeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "followedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SubgroupFollower_initiativeId_fkey" FOREIGN KEY ("initiativeId") REFERENCES "SubgroupInitiative" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SubgroupFollower_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
)`,
  },
  {
    table: 'ConsensusQuestion',
    sql: `CREATE TABLE IF NOT EXISTS "ConsensusQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "initiativeId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "questionText" TEXT NOT NULL,
    "proposedAnswer" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "passedAt" DATETIME,
    CONSTRAINT "ConsensusQuestion_initiativeId_fkey" FOREIGN KEY ("initiativeId") REFERENCES "SubgroupInitiative" ("id") ON DELETE CASCADE ON UPDATE CASCADE
)`,
  },
  {
    table: 'ConsensusVote',
    sql: `CREATE TABLE IF NOT EXISTS "ConsensusVote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "questionId" TEXT NOT NULL,
    "participantId" TEXT NOT NULL,
    "voteStatus" TEXT NOT NULL,
    CONSTRAINT "ConsensusVote_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "ConsensusQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ConsensusVote_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "SubgroupParticipant" ("id") ON DELETE CASCADE ON UPDATE CASCADE
)`,
  },
  {
    table: 'InitiativePitch',
    sql: `CREATE TABLE IF NOT EXISTS "InitiativePitch" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "initiativeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "proposedTier" TEXT NOT NULL DEFAULT 'initiative',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "InitiativePitch_initiativeId_fkey" FOREIGN KEY ("initiativeId") REFERENCES "SubgroupInitiative" ("id") ON DELETE CASCADE ON UPDATE CASCADE
)`,
  },
  {
    table: 'PitchReview',
    sql: `CREATE TABLE IF NOT EXISTS "PitchReview" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "pitchId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "vote" TEXT NOT NULL,
    "feedback" TEXT NOT NULL,
    "isHelpful" BOOLEAN,
    "ratedAt" DATETIME,
    CONSTRAINT "PitchReview_pitchId_fkey" FOREIGN KEY ("pitchId") REFERENCES "InitiativePitch" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PitchReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
)`,
  },
];

const INDEX_STATEMENTS: string[] = [
  `CREATE UNIQUE INDEX IF NOT EXISTS "DailySparkQuestion_scheduledDate_key" ON "DailySparkQuestion"("scheduledDate")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "SubgroupInitiative_sourceCardId_key" ON "SubgroupInitiative"("sourceCardId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "SubgroupParticipant_initiativeId_userId_key" ON "SubgroupParticipant"("initiativeId", "userId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "SubgroupFollower_initiativeId_userId_key" ON "SubgroupFollower"("initiativeId", "userId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ConsensusVote_questionId_participantId_key" ON "ConsensusVote"("questionId", "participantId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "InitiativePitch_initiativeId_key" ON "InitiativePitch"("initiativeId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "PitchReview_pitchId_reviewerId_key" ON "PitchReview"("pitchId", "reviewerId")`,
];

const SUBGROUP_REQUIRED_COLUMNS = [
  'sourceCardId',
  'title',
  'summary',
  'proposedTier',
  'createdById',
];

// Children that could be wiped by ON DELETE CASCADE when the parent table is dropped.
const CHILD_BACKUPS: Array<{ table: string }> = [
  { table: 'SubgroupParticipant' },
  { table: 'SubgroupFollower' },
  { table: 'ConsensusQuestion' },
  { table: 'ConsensusVote' },
  { table: 'InitiativePitch' },
  { table: 'PitchReview' },
];

interface ColumnInfo {
  name: string;
  notnull: boolean;
}

async function getColumns(client: Client, table: string): Promise<ColumnInfo[]> {
  const info = await client.execute(`PRAGMA table_info("${table}")`);
  return info.rows.map((row) => ({
    name: String(row.name ?? ''),
    notnull: Number(row.notnull ?? 0) === 1,
  }));
}

async function tableExists(client: Client, table: string): Promise<boolean> {
  const res = await client.execute({
    sql: `SELECT name FROM sqlite_master WHERE type='table' AND name = ?`,
    args: [table],
  });
  return res.rows.length > 0;
}

async function rebuildSubgroupInitiative(client: Client, existingCols: string[]) {
  const newCols = [
    'id',
    'sourceCardId',
    'title',
    'summary',
    'proposedTier',
    'createdById',
    'groupId',
    'status',
    'createdAt',
  ];
  const common = newCols.filter((c) => existingCols.includes(c));
  const colList = common.map((c) => `"${c}"`).join(', ');

  const tx = await client.transaction('write');
  try {
    // Back up children and Campaign links first: dropping the parent can cascade
    // deletes (and SET NULL on Campaign.initiativeId) when foreign keys are enforced.
    for (const { table } of CHILD_BACKUPS) {
      await tx.execute(`DROP TABLE IF EXISTS "_bak_${table}"`);
      await tx.execute(`CREATE TABLE "_bak_${table}" AS SELECT * FROM "${table}"`);
    }
    await tx.execute(`DROP TABLE IF EXISTS "_bak_CampaignInitiative"`);
    await tx.execute(
      `CREATE TABLE "_bak_CampaignInitiative" AS SELECT "id", "initiativeId" FROM "Campaign" WHERE "initiativeId" IS NOT NULL`,
    );

    await tx.execute(`DROP TABLE IF EXISTS "SubgroupInitiative_new"`);
    await tx.execute(subgroupInitiativeDdl('SubgroupInitiative_new', false));
    await tx.execute(
      `INSERT INTO "SubgroupInitiative_new" (${colList}) SELECT ${colList} FROM "SubgroupInitiative"`,
    );
    await tx.execute(`DROP TABLE "SubgroupInitiative"`);
    await tx.execute(`ALTER TABLE "SubgroupInitiative_new" RENAME TO "SubgroupInitiative"`);
    await tx.execute(
      `CREATE UNIQUE INDEX IF NOT EXISTS "SubgroupInitiative_sourceCardId_key" ON "SubgroupInitiative"("sourceCardId")`,
    );

    // Restore anything the DROP cascaded away (INSERT OR IGNORE keeps this safe when it did not).
    for (const { table } of CHILD_BACKUPS) {
      await tx.execute(`INSERT OR IGNORE INTO "${table}" SELECT * FROM "_bak_${table}"`);
    }
    await tx.execute(
      `UPDATE "Campaign" SET "initiativeId" = (SELECT b."initiativeId" FROM "_bak_CampaignInitiative" b WHERE b."id" = "Campaign"."id") WHERE "initiativeId" IS NULL AND "id" IN (SELECT "id" FROM "_bak_CampaignInitiative")`,
    );

    for (const { table } of CHILD_BACKUPS) {
      await tx.execute(`DROP TABLE "_bak_${table}"`);
    }
    await tx.execute(`DROP TABLE "_bak_CampaignInitiative"`);

    await tx.commit();
  } catch (err) {
    await tx.rollback();
    throw err;
  } finally {
    tx.close();
  }
}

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
    // 1. Tables
    const createdTables: string[] = [];
    for (const { table, sql } of TABLE_STATEMENTS) {
      const existed = await tableExists(client, table);
      await client.execute(sql);
      if (!existed) createdTables.push(table);
    }

    // 2. Additive columns
    const addedColumns: string[] = [];
    const cardCols = (await getColumns(client, 'CommunityCard')).map((c) => c.name);
    if (!cardCols.includes('likedByJson')) {
      await client.execute(
        `ALTER TABLE "CommunityCard" ADD COLUMN "likedByJson" TEXT NOT NULL DEFAULT '[]'`,
      );
      addedColumns.push('CommunityCard.likedByJson');
    }
    const pitchCols = (await getColumns(client, 'InitiativePitch')).map((c) => c.name);
    if (!pitchCols.includes('proposedTier')) {
      await client.execute(
        `ALTER TABLE "InitiativePitch" ADD COLUMN "proposedTier" TEXT NOT NULL DEFAULT 'initiative'`,
      );
      addedColumns.push('InitiativePitch.proposedTier');
    }

    // 3. SubgroupInitiative rebuild when needed
    const subCols = await getColumns(client, 'SubgroupInitiative');
    const subNames = subCols.map((c) => c.name);
    const missingSub = SUBGROUP_REQUIRED_COLUMNS.filter((c) => !subNames.includes(c));
    const sourceNotNull = subCols.find((c) => c.name === 'sourceCardId')?.notnull ?? false;
    let rebuilt = false;
    if (missingSub.length > 0 || sourceNotNull) {
      console.log(
        `Rebuilding SubgroupInitiative (missing: ${missingSub.join(', ') || 'none'}; sourceCardId NOT NULL: ${sourceNotNull})`,
      );
      await rebuildSubgroupInitiative(client, subNames);
      rebuilt = true;
    }

    // 4. Indexes
    for (const indexSql of INDEX_STATEMENTS) {
      await client.execute(indexSql);
    }

    // Verification
    for (const { table } of TABLE_STATEMENTS) {
      if (!(await tableExists(client, table))) {
        throw new Error(`Table ${table} is missing after migration.`);
      }
    }
    const finalSub = await getColumns(client, 'SubgroupInitiative');
    const finalSubNames = finalSub.map((c) => c.name);
    for (const col of SUBGROUP_REQUIRED_COLUMNS) {
      if (!finalSubNames.includes(col)) throw new Error(`SubgroupInitiative.${col} missing.`);
    }
    if (finalSub.find((c) => c.name === 'sourceCardId')?.notnull) {
      throw new Error('SubgroupInitiative.sourceCardId is still NOT NULL.');
    }
    if (!(await getColumns(client, 'CommunityCard')).some((c) => c.name === 'likedByJson')) {
      throw new Error('CommunityCard.likedByJson missing.');
    }
    if (!(await getColumns(client, 'InitiativePitch')).some((c) => c.name === 'proposedTier')) {
      throw new Error('InitiativePitch.proposedTier missing.');
    }
    const leftovers = await client.execute(
      `SELECT name FROM sqlite_master WHERE type='table' AND (name LIKE '\\_bak\\_%' ESCAPE '\\' OR name = 'SubgroupInitiative_new')`,
    );
    if (leftovers.rows.length > 0) {
      throw new Error('Temporary migration tables were left behind.');
    }
    const uniqueIdx = await client.execute(
      `SELECT name FROM sqlite_master WHERE type='index' AND name='SubgroupInitiative_sourceCardId_key'`,
    );
    if (uniqueIdx.rows.length !== 1) {
      throw new Error('SubgroupInitiative_sourceCardId_key index missing.');
    }

    console.log('Created tables:', createdTables.length > 0 ? createdTables : 'none (already present)');
    console.log('Added columns:', addedColumns.length > 0 ? addedColumns : 'none (already present)');
    console.log('SubgroupInitiative rebuilt:', rebuilt ? 'yes' : 'no (already up to date)');
    console.log('Verified all', TABLE_STATEMENTS.length, 'Crucible tables, columns, and indexes.');
  } finally {
    client.close();
  }
}

main().catch((err) => {
  console.error('Sprint D Turso migration failed:', err);
  process.exit(1);
});
