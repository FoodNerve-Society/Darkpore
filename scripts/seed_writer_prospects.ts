import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';

// Load .env.local first (where TURSO_PROD_URL & TURSO_AUTH_TOKEN live), then fallback to .env
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

type SourceCsvKey = 'creative_team' | 'research_team_1' | 'research_team';

interface CsvSourceConfig {
  sourceCsv: SourceCsvKey;
  filePath: string;
}

interface ParsedProspectRow {
  sourceCsv: SourceCsvKey;
  fullName: string;
  email: string;
  whatsappPhone: string;
  gender: string;
  roleOrTrack: string;
  universityOrCity: string;
  relocateReady: string;
  flatmateReady: string;
  computerReady: string;
  submittedCsvAt: string;
  detailsJson: string;
  richnessScore: number;
  timestampMs: number;
}

const CSV_SOURCES: CsvSourceConfig[] = [
  {
    sourceCsv: 'creative_team',
    filePath: 'C:\\Users\\Darkpore\\Downloads\\Join our Creative Team.csv',
  },
  {
    sourceCsv: 'research_team_1',
    filePath: 'C:\\Users\\Darkpore\\Downloads\\Join our Research Team1.csv',
  },
  {
    sourceCsv: 'research_team',
    filePath: 'C:\\Users\\Darkpore\\Downloads\\Join our Research Team.csv',
  },
];

const PROTECTED_LIVE_STATUSES = new Set(['invited', 'applied', 'archived', 'opted_out']);

/**
 * RFC-4180 compliant CSV parser handling quoted newlines and escaped double-quotes.
 */
function parseCsvText(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function normalizeEmail(raw?: string | null): string {
  return (raw || '').trim().toLowerCase();
}

/**
 * Normalizes Nigerian WhatsApp/phone strings to `234...` digits when clearly Nigerian,
 * or cleaned international digits otherwise.
 */
function normalizePhone(raw?: string | null): string {
  const cleaned = (raw || '').trim();
  if (!cleaned) return '';
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (!digitsOnly) return '';
  if (digitsOnly.startsWith('234') && digitsOnly.length >= 13) {
    return digitsOnly.slice(0, 13);
  }
  if (digitsOnly.startsWith('0') && digitsOnly.length === 11) {
    return `234${digitsOnly.slice(1)}`;
  }
  if (/^[789]\d{9}$/.test(digitsOnly)) {
    return `234${digitsOnly}`;
  }
  return digitsOnly;
}

/**
 * Extracts a 10-digit suffix key for phone cross-matching between WriterProspect and WriterApplication.
 */
function phoneMatchKey(raw?: string | null): string {
  const normalized = normalizePhone(raw);
  if (normalized.length < 10) return '';
  return normalized.slice(-10);
}

function parseGoogleFormsTimestamp(raw: string): number {
  const cleaned = raw.trim().replace(/\s+GMT([+-]\d+)(?::?(\d{2}))?$/i, (_m, h, min) => {
    const sign = h.startsWith('-') ? '-' : '+';
    const absH = String(Math.abs(Number(h))).padStart(2, '0');
    const absM = min ? String(min).padStart(2, '0') : '00';
    return ` GMT${sign}${absH}${absM}`;
  });
  const parsed = Date.parse(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function pickField(record: Record<string, string>, exactOrPrefixKeys: string[]): string {
  for (const key of exactOrPrefixKeys) {
    if (record[key] !== undefined && record[key].trim() !== '') {
      return record[key].trim();
    }
  }
  const lowerEntries = Object.entries(record).map(([k, v]) => [k.toLowerCase(), v] as const);
  for (const key of exactOrPrefixKeys) {
    const needle = key.toLowerCase();
    const match = lowerEntries.find(([k]) => k === needle || k.startsWith(needle));
    if (match && match[1].trim() !== '') {
      return match[1].trim();
    }
  }
  return '';
}

function normalizeYesNoMaybe(raw: string): string {
  const val = raw.trim();
  if (!val) return '';
  const low = val.toLowerCase();
  if (low === 'yes' || low.startsWith('yes,') || low.startsWith('yes ')) return 'Yes';
  if (low === 'no' || low.startsWith('no,') || low.startsWith('no ')) return 'No';
  if (low.includes('maybe')) return 'Maybe';
  return val;
}

function parseProspectCsv(config: CsvSourceConfig): ParsedProspectRow[] {
  if (!fs.existsSync(config.filePath)) {
    throw new Error(`CSV file not found: ${config.filePath}`);
  }
  const content = fs.readFileSync(config.filePath, 'utf8');
  const rows = parseCsvText(content);
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim().replace(/\s+/g, ' '));
  const parsed: ParsedProspectRow[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cells = rows[i];
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = (cells[idx] ?? '').trim();
    });

    const email = normalizeEmail(pickField(record, ['Email Address', 'Username']));
    if (!email || !email.includes('@')) continue;

    const fullName =
      pickField(record, ['Full Name']) ||
      email.split('@')[0];

    const whatsappPhone = normalizePhone(
      pickField(record, [
        'Phone Number (WhatsApp preferred)',
        'WhatsApp Phone Number',
        'Phone Number',
      ]),
    );

    const gender = pickField(record, ['Gender']);

    const roleOrTrack =
      config.sourceCsv === 'creative_team'
        ? pickField(record, ['Which role are you applying for?']) || 'Creative Team'
        : pickField(record, ['Field of Study']) || 'Research Team';

    const university = pickField(record, ['University Name', 'Name of School or Institution']);
    const city = pickField(record, ['Location (Current city or town)']);
    const universityOrCity =
      university && city && !university.toLowerCase().includes(city.toLowerCase())
        ? `${university} (${city})`
        : university || city;

    const relocateReady = normalizeYesNoMaybe(
      pickField(record, [
        'Are you willing to stay on-site (residential) in Maya, Ikorodu during the program?',
        'Are you willing to relocate? (It is an in-residence role)',
        'Are you willing to relocate?',
      ]),
    );

    const flatmateReady = normalizeYesNoMaybe(
      pickField(record, [
        'Are you comfortable living with roomates who are your co-workers?',
        'Are you able to live with a flat mate?',
        'Are you able to live in shared accommodation?',
      ]),
    );

    const rawComputer = pickField(record, [
      'Are you computer literate?',
      'What creative or research tools are you familiar with?',
    ]);
    const computerReady =
      config.sourceCsv === 'creative_team'
        ? rawComputer
          ? 'Yes'
          : ''
        : normalizeYesNoMaybe(rawComputer);

    const submittedCsvAt = pickField(record, ['Timestamp']);
    const timestampMs = parseGoogleFormsTimestamp(submittedCsvAt);

    const cgpa = pickField(record, ['Last GPA or CGPA']);
    const dob = pickField(record, ['Date of Birth']);
    const rawAge = pickField(record, ['Age']);
    const ageBracket = pickField(record, ['Are you between 20 and 25?', 'Are you between 18 and 25?']);
    const ageOrDob = dob || rawAge || (ageBracket ? `Age bracket: ${ageBracket}` : '');
    const academicLevel = pickField(record, [
      'Education Level',
      'Current Year of Study',
      'Highest Level of Education Completed',
    ]);
    const fieldOfStudy = pickField(record, ['Field of Study', 'Course of Study or Major (if applicable)']);
    const collaboration = pickField(record, ['How well do you work with people?']);
    const availableStart = pickField(record, [
      'When are you available to start? (We employ on a rolling basis)',
      'When are you available to start?',
      'How soon can you start?',
    ]);
    const researchExperience = pickField(record, [
      'Any Previous Research Experience',
      'Have you worked on any similar projects before?',
    ]);
    const dataAnalysis = pickField(record, ['Have you ever analyzed data?']);
    const skillsOrTools = pickField(record, [
      'What skills do you have?',
      'What creative or research tools are you familiar with?',
      'Any additional certifications or training',
    ]);

    let writingPrompt = '';
    let writingSample = '';
    const writingCandidates: Array<[string, string]> = [
      ['Should AI be officially used in schools?', 'Should AI be officially used in schools?'],
      ['Should students earn from what they learn in school?', 'Should students earn from what they learn in school?'],
      ['What do you think are the biggest advantages and risks of using AI tools', 'Biggest advantages and risks of using AI tools'],
      ['Why are you interested in this role?', 'Why are you interested in this role?'],
    ];
    for (const [keyPrefix, label] of writingCandidates) {
      const val = pickField(record, [keyPrefix]);
      if (val) {
        writingPrompt = label;
        writingSample = val;
        break;
      }
    }

    const videoUrl = pickField(record, [
      'What would you do if food suddenly became very cheap?',
      'What would you do if you never had to eat anymore?',
    ]);
    const proofUrl = pickField(record, ['Prove your age']);
    const portfolioUrl = pickField(record, ['For Editors (Video and Audio) or Upload Managers only:']);
    const heardFrom = pickField(record, [
      'Where did you find this job posting?',
      'Where did you hear about this opportunity?',
    ]);
    const referralsText = pickField(record, [
      'Who else do you know would be interested in this research opportunity?',
    ]);

    const allResponses = headers
      .map((label) => ({ label, value: (record[label] ?? '').trim() }))
      .filter((item) => item.value.length > 0);

    const detailsJson = JSON.stringify({
      cgpa,
      ageOrDob,
      academicLevel,
      fieldOfStudy,
      collaboration,
      availableStart,
      researchExperience,
      dataAnalysis,
      skillsOrTools,
      writingPrompt,
      writingSample,
      videoUrl,
      proofUrl,
      portfolioUrl,
      heardFrom,
      referralsText,
      allResponses,
    });

    const richnessScore = [
      fullName,
      whatsappPhone,
      gender,
      roleOrTrack,
      universityOrCity,
      relocateReady,
      flatmateReady,
      computerReady,
      submittedCsvAt,
      cgpa,
      writingSample,
      videoUrl,
    ].filter((v) => v.trim().length > 0).length;

    parsed.push({
      sourceCsv: config.sourceCsv,
      fullName,
      email,
      whatsappPhone,
      gender,
      roleOrTrack,
      universityOrCity,
      relocateReady,
      flatmateReady,
      computerReady,
      submittedCsvAt,
      detailsJson,
      richnessScore,
      timestampMs,
    });
  }

  return parsed;
}

function createTursoPrismaClient(): { prisma: PrismaClient; targetLabel: string } {
  const rawUrl = (
    process.env.TURSO_PROD_URL ||
    process.env.TURSO_DATABASE_URL ||
    process.env.DATABASE_URL ||
    ''
  ).trim();

  if (!rawUrl) {
    throw new Error('Missing TURSO_PROD_URL / TURSO_DATABASE_URL / DATABASE_URL in environment.');
  }

  const dbUrl = rawUrl.startsWith('libsql://')
    ? rawUrl.replace(/^libsql:\/\//, 'https://')
    : rawUrl;

  const adapter = new PrismaLibSql({
    url: dbUrl,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });

  const prisma = new PrismaClient({ adapter });
  const targetLabel = dbUrl.startsWith('https://') ? 'Turso (prod)' : dbUrl;
  return { prisma, targetLabel };
}

async function main() {
  console.log('=== Seed Writer Prospects (Past Team CSV Leads) ===');

  // 1. Parse and deduplicate all 3 CSV files
  const deduped = new Map<string, ParsedProspectRow>();
  let totalRawRows = 0;

  for (const cfg of CSV_SOURCES) {
    const rows = parseProspectCsv(cfg);
    totalRawRows += rows.length;
    console.log(`  Parsed ${rows.length} rows from ${cfg.sourceCsv}`);

    for (const row of rows) {
      const existing = deduped.get(row.email);
      if (!existing) {
        deduped.set(row.email, row);
        continue;
      }
      // Keep higher recency, breaking ties with higher richness
      const preferIncoming =
        row.timestampMs > existing.timestampMs ||
        (row.timestampMs === existing.timestampMs && row.richnessScore > existing.richnessScore);
      if (preferIncoming) {
        deduped.set(row.email, row);
      }
    }
  }

  const uniqueRows = Array.from(deduped.values());
  console.log(`Deduplicated ${totalRawRows} raw rows -> ${uniqueRows.length} unique emails.`);

  const { prisma, targetLabel } = createTursoPrismaClient();
  console.log(`Connected via PrismaLibSql to: ${targetLabel}`);

  try {
    // 2. Load existing WriterApplication rows to reconcile matching emails/phones
    const applications = await prisma.writerApplication.findMany({
      select: {
        id: true,
        email: true,
        whatsappPhone: true,
        isCompleted: true,
        status: true,
        createdAt: true,
      },
      orderBy: [{ isCompleted: 'desc' }, { createdAt: 'desc' }],
    });

    const appByEmail = new Map<string, string>();
    const appByPhoneKey = new Map<string, string>();
    for (const app of applications) {
      const normEmail = normalizeEmail(app.email);
      if (normEmail && !appByEmail.has(normEmail)) {
        appByEmail.set(normEmail, app.id);
      }
      const pKey = phoneMatchKey(app.whatsappPhone);
      if (pKey && !appByPhoneKey.has(pKey)) {
        appByPhoneKey.set(pKey, app.id);
      }
    }

    // 3. Load existing WriterProspect rows so we never overwrite live statuses or optOutToken
    const existingProspects = await prisma.writerProspect.findMany({
      select: {
        id: true,
        email: true,
        status: true,
        linkedApplicationId: true,
        optOutToken: true,
      },
    });
    const existingByEmail = new Map(
      existingProspects.map((p) => [normalizeEmail(p.email), p]),
    );

    let createdCount = 0;
    let updatedCount = 0;
    let matchedAppliedCount = 0;

    for (const row of uniqueRows) {
      const matchedAppId =
        appByEmail.get(row.email) ??
        (row.whatsappPhone ? appByPhoneKey.get(phoneMatchKey(row.whatsappPhone)) : undefined) ??
        null;

      if (matchedAppId) matchedAppliedCount += 1;

      const existing = existingByEmail.get(row.email);

      if (!existing) {
        await prisma.writerProspect.create({
          data: {
            sourceCsv: row.sourceCsv,
            fullName: row.fullName,
            email: row.email,
            whatsappPhone: row.whatsappPhone,
            gender: row.gender,
            roleOrTrack: row.roleOrTrack,
            universityOrCity: row.universityOrCity,
            relocateReady: row.relocateReady,
            flatmateReady: row.flatmateReady,
            computerReady: row.computerReady,
            submittedCsvAt: row.submittedCsvAt,
            detailsJson: row.detailsJson,
            status: matchedAppId ? 'applied' : 'pending',
            linkedApplicationId: matchedAppId,
            optOutToken: crypto.randomBytes(24).toString('hex'),
          },
        });
        createdCount += 1;
      } else {
        // Preserve live statuses ('invited', 'applied', 'archived', 'opted_out').
        // Only promote 'pending' -> 'applied' if a WriterApplication match now exists.
        const currentStatus = (existing.status || 'pending').trim().toLowerCase();
        const nextStatus = PROTECTED_LIVE_STATUSES.has(currentStatus)
          ? existing.status
          : matchedAppId
            ? 'applied'
            : existing.status;

        await prisma.writerProspect.update({
          where: { email: row.email },
          data: {
            sourceCsv: row.sourceCsv,
            fullName: row.fullName,
            whatsappPhone: row.whatsappPhone,
            gender: row.gender,
            roleOrTrack: row.roleOrTrack,
            universityOrCity: row.universityOrCity,
            relocateReady: row.relocateReady,
            flatmateReady: row.flatmateReady,
            computerReady: row.computerReady,
            submittedCsvAt: row.submittedCsvAt,
            detailsJson: row.detailsJson,
            status: nextStatus,
            linkedApplicationId: existing.linkedApplicationId ?? matchedAppId,
          },
        });
        updatedCount += 1;
      }
    }

    const totalInDb = await prisma.writerProspect.count();
    const bySource = await prisma.writerProspect.groupBy({
      by: ['sourceCsv'],
      _count: { _all: true },
    });
    const byStatus = await prisma.writerProspect.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    console.log(
      `Done! Created: ${createdCount}, Updated: ${updatedCount}, Matched existing WriterApplication: ${matchedAppliedCount}`,
    );
    console.log(`Total WriterProspect rows in Turso: ${totalInDb}`);
    console.log('By sourceCsv:', bySource.map((s) => `${s.sourceCsv}=${s._count._all}`).join(', '));
    console.log('By status:', byStatus.map((s) => `${s.status}=${s._count._all}`).join(', '));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
