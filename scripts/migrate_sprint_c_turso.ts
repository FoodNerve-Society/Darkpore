import path from 'path';
import dotenv from 'dotenv';
import { createClient } from '@libsql/client';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

interface ColumnMigration {
  name: string;
  sql: string;
}

const COLUMNS_TO_ADD: ColumnMigration[] = [
  {
    name: 'contentScope',
    sql: `ALTER TABLE "LearnContent" ADD COLUMN "contentScope" TEXT NOT NULL DEFAULT 'foodnerve_core'`,
  },
  {
    name: 'campaignId',
    sql: `ALTER TABLE "LearnContent" ADD COLUMN "campaignId" TEXT`,
  },
  {
    name: 'chapterNumber',
    sql: `ALTER TABLE "LearnContent" ADD COLUMN "chapterNumber" INTEGER`,
  },
  {
    name: 'spinoffFormat',
    sql: `ALTER TABLE "LearnContent" ADD COLUMN "spinoffFormat" TEXT`,
  },
  {
    name: 'crossPostToCore',
    sql: `ALTER TABLE "LearnContent" ADD COLUMN "crossPostToCore" INTEGER NOT NULL DEFAULT 0`,
  },
];

const INDEX_STATEMENTS: string[] = [
  `CREATE INDEX IF NOT EXISTS "LearnContent_contentScope_status_idx" ON "LearnContent"("contentScope", "status")`,
  `CREATE INDEX IF NOT EXISTS "LearnContent_campaignId_status_chapterNumber_idx" ON "LearnContent"("campaignId", "status", "chapterNumber")`,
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
    const info = await client.execute(`PRAGMA table_info("LearnContent")`);
    const existingColumns = new Set(
      info.rows.map((row) => String(row.name ?? '')),
    );

    const addedColumns: string[] = [];
    for (const col of COLUMNS_TO_ADD) {
      if (!existingColumns.has(col.name)) {
        await client.execute(col.sql);
        addedColumns.push(col.name);
      }
    }

    for (const indexSql of INDEX_STATEMENTS) {
      await client.execute(indexSql);
    }

    const updatedInfo = await client.execute(`PRAGMA table_info("LearnContent")`);
    const verifiedColumns = updatedInfo.rows
      .map((row) => String(row.name ?? ''))
      .filter((name) => COLUMNS_TO_ADD.some((c) => c.name === name));

    const indexes = await client.execute(
      `SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='LearnContent'`,
    );
    const verifiedIndexes = indexes.rows
      .map((row) => String(row.name ?? ''))
      .filter(
        (name) =>
          name === 'LearnContent_contentScope_status_idx' ||
          name === 'LearnContent_campaignId_status_chapterNumber_idx',
      );

    console.log('Added columns:', addedColumns.length > 0 ? addedColumns : 'none (already present)');
    console.log('Verified Sprint C columns:', verifiedColumns);
    console.log('Verified Sprint C indexes:', verifiedIndexes);

    if (verifiedColumns.length !== COLUMNS_TO_ADD.length) {
      throw new Error(`Expected ${COLUMNS_TO_ADD.length} columns, verified ${verifiedColumns.length}.`);
    }
    if (verifiedIndexes.length !== INDEX_STATEMENTS.length) {
      throw new Error(`Expected ${INDEX_STATEMENTS.length} indexes, verified ${verifiedIndexes.length}.`);
    }
  } finally {
    client.close();
  }
}

main().catch((err) => {
  console.error('Sprint C Turso migration failed:', err);
  process.exit(1);
});
