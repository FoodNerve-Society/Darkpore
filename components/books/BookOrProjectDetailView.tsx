'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Collapse,
  Container,
  FormControlLabel,
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Database,
  FileSearch,
  Film,
  Globe,
  HeartHandshake,
  LandPlot,
  Library,
  Lock,
  MessageSquareHeart,
  Share2,
  Users,
  Wrench,
} from 'lucide-react';
import { plusJakartaSans } from '@/theme/fonts';
import {
  submitCampaignContribution,
  type BookOrProjectDetailRecord,
  type BookOrProjectStatus,
  type BookOrProjectTier,
  type ChapterOrMilestoneEntry,
  type SupportContributionType,
} from '@/lib/actions/booksAndProjects';
import type { PublicChapterStoryStats } from '@/lib/books/storyDeskConstants';
import BookSpinoffsShelf from './BookSpinoffsShelf';

// Daylight Editorial Prestige palette tokens
const PAPER_GROUND = '#FAFBF9';
const SHEET_WHITE = '#FFFFFF';
const SLATE_INK = '#0F172A';
const SECONDARY_INK = '#475569';
const MUTED_INK = '#64748B';
const FOREST = '#1B5E20';
const FOREST_DEEP = '#064E3B';
const FOREST_WASH = '#ECFDF5';
const FOREST_BORDER = '#A7F3D0';
const OCHRE_INK = '#92400E';
const OCHRE_WASH = '#FEF3C7';
const OCHRE_BORDER = '#FDE68A';
const HAIRLINE = '#E2E8F0';

const SERIF_FONT = 'var(--font-source-serif), Georgia, serif';
const SANS_FONT = plusJakartaSans.style.fontFamily;

const TIER_LABEL: Record<BookOrProjectTier, string> = {
  book: 'Book',
  initiative: 'Initiative',
  innovation: 'Innovation',
  venture: 'Venture',
};

const BOOK_LIFECYCLE = [
  {
    step: '01',
    title: 'Source together',
    detail: 'Primary interviews, archives, and field checks across regions.',
    icon: FileSearch,
  },
  {
    step: '02',
    title: 'Distill the book',
    detail: 'Each chapter tested across 10 research components before locking.',
    icon: BookOpen,
  },
  {
    step: '03',
    title: 'Share & sponsor copies',
    detail: 'Personal copy reservations and school or campus sponsorships.',
    icon: Share2,
  },
  {
    step: '04',
    title: 'Masterclasses, clips & documentaries',
    detail: 'Turning verified chapters into classes, clips, and documentaries.',
    icon: Film,
  },
];

const PROJECT_LIFECYCLE = [
  {
    step: '01',
    title: 'Crucible & field scoping',
    detail: 'Tested through FoodNerve Society review and grounded in local reality.',
    icon: FileSearch,
  },
  {
    step: '02',
    title: 'Assemble team & assets',
    detail: 'Gather skills, archives, warm introductions, land, and equipment.',
    icon: Users,
  },
  {
    step: '03',
    title: 'Execute open milestones',
    detail: 'Track verified field progress transparently without hype.',
    icon: BookOpen,
  },
  {
    step: '04',
    title: 'Publish lessons & scale',
    detail: 'Document what worked so other communities can replicate it.',
    icon: Share2,
  },
];

interface ContributionTypeMeta {
  shortLabel: string;
  title: string;
  helper: string;
  placeholder: string;
  submitLabel: string;
  icon: React.ComponentType<{ size?: number }>;
}

const CONTRIBUTION_META: Record<SupportContributionType, ContributionTypeMeta> = {
  copies: {
    shortLabel: 'Copies & Sponsorship',
    title: 'Reserve copies or sponsor a school or campus',
    helper:
      'No payment is collected today. Tell us how many print or digital copies you want to reserve or sponsor so our desk can coordinate fulfillment when printing opens.',
    placeholder:
      'Share delivery city, preferred school or university hall if sponsoring, or any note for the publishing desk.',
    submitLabel: 'Reserve copies',
    icon: BookOpen,
  },
  time: {
    shortLabel: 'Research Time & Skills',
    title: 'Offer research time, fact-checking, or production skills',
    helper:
      'Tell us your domain, weekly availability, and which chapters or milestones you can strengthen.',
    placeholder:
      'Example: Education researcher available 4 hours/week to help verify quantitative sources for Chapters 4 and 11.',
    submitLabel: 'Offer research time',
    icon: Clock,
  },
  data: {
    shortLabel: 'Primary Data & Archives',
    title: 'Share primary datasets, reports, or historical archives',
    helper:
      'Point our editorial desk to verified studies, institutional datasets, or historical records worth examining.',
    placeholder:
      'Describe the dataset, report, or archive you have access to and which question it helps answer.',
    submitLabel: 'Share archive lead',
    icon: Database,
  },
  intro: {
    shortLabel: 'Story Leads & Intros',
    title: 'Suggest a story lead or warm introduction',
    helper:
      'Know a parent, teacher, mentor, coach, or young man whose lived experience illuminates one of these chapters? Share how to reach you privately first.',
    placeholder:
      'Briefly describe the context or perspective (no need to share private personal details of another person yet).',
    submitLabel: 'Send story introduction',
    icon: MessageSquareHeart,
  },
  land: {
    shortLabel: 'Land & Field Sites',
    title: 'Offer land, workspace, or field-testing access',
    helper:
      'Share location, approximate size or facility type, and timing for community deployment or testing.',
    placeholder:
      'Describe the site location, access terms, and how it could support this project.',
    submitLabel: 'Offer site access',
    icon: LandPlot,
  },
  equipment: {
    shortLabel: 'Tools & Equipment',
    title: 'Lend or contribute equipment and technical tools',
    helper:
      'Share what hardware, recording gear, or field tools you can make available and where they are located.',
    placeholder:
      'List the equipment, condition, location, and availability window.',
    submitLabel: 'Offer equipment',
    icon: Wrench,
  },
};

const COPY_PRESETS = [1, 5, 25, 100];

const RECIPIENT_PRESETS = [
  'Personal copy',
  'Family & friends bundle',
  'Secondary school sponsorship',
  'University hall / campus sponsorship',
];

function getStatusLabel(status: BookOrProjectStatus, tier: BookOrProjectTier): string {
  if (status === 'completed') return tier === 'book' ? 'Published edition' : 'Completed';
  if (status === 'funding') return 'Seeking support';
  return tier === 'book' ? 'In active research' : 'Active deployment';
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^Dr\.?\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'FN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function extractMappedStoriesCount(item: BookOrProjectDetailRecord): number | null {
  const match = item.tractionMetric?.match(/(\d+)\s+real\s+(?:lives|stories)/i);
  if (match) return Number(match[1]);
  return null;
}

export interface BookOrProjectDetailViewProps {
  item: BookOrProjectDetailRecord;
}

export default function BookOrProjectDetailView({ item }: BookOrProjectDetailViewProps) {
  const isBook = item.tier === 'book';
  const availableTypes = useMemo<SupportContributionType[]>(() => {
    if (item.contributionTypes && item.contributionTypes.length > 0) {
      return item.contributionTypes;
    }
    return isBook
      ? ['copies', 'time', 'data', 'intro']
      : ['time', 'data', 'intro', 'land', 'equipment'];
  }, [item.contributionTypes, isBook]);

  const [expandedChapterNum, setExpandedChapterNum] = useState<number | null>(
    item.chapters[0]?.number ?? null,
  );
  const [spinoffChapterFilter, setSpinoffChapterFilter] = useState<number | 'all' | 'general'>(
    'all',
  );
  const [activeTab, setActiveTab] = useState<SupportContributionType>(availableTypes[0] || 'copies');

  // Form state
  const [contributorName, setContributorName] = useState('');
  const [contributorEmail, setContributorEmail] = useState('');
  const [contributorPhone, setContributorPhone] = useState('');
  const [copiesCount, setCopiesCount] = useState<string>('1');
  const [recipientGroup, setRecipientGroup] = useState<string>('Personal copy');
  const [details, setDetails] = useState('');
  const [isPublicCreditOk, setIsPublicCreditOk] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    contributionId: string;
    type: SupportContributionType;
    name: string;
    copiesCount: number | null;
  } | null>(null);
  const [localPledgeDelta, setLocalPledgeDelta] = useState(0);

  const activeTeam = useMemo(
    () => item.team.filter((member) => member.status === 'active'),
    [item.team],
  );
  const alumniTeam = useMemo(
    () => item.team.filter((member) => member.status === 'alumni'),
    [item.team],
  );

  const totalSources = useMemo(
    () => item.chapters.reduce((sum, ch) => sum + (ch.sourcesCount || 0), 0),
    [item.chapters],
  );
  const spinoffCountByChapter = useMemo(() => {
    const counts = new Map<number, number>();
    for (const mat of item.spinoffMaterials || []) {
      if (mat.chapterNumber !== null && mat.chapterNumber !== undefined) {
        counts.set(mat.chapterNumber, (counts.get(mat.chapterNumber) || 0) + 1);
      }
    }
    return counts;
  }, [item.spinoffMaterials]);
  const shelfChapters = useMemo(
    () => item.chapters.map((ch) => ({ number: ch.number, title: ch.title })),
    [item.chapters],
  );
  const mappedStoriesCount = extractMappedStoriesCount(item);
  const liveRollup =
    isBook && item.storyRollup && item.storyRollup.totalSlots > 0 ? item.storyRollup : null;
  const rollupCaption = liveRollup
    ? [
        liveRollup.interviewsCount > 0
          ? `${liveRollup.interviewsCount} ${liveRollup.interviewsCount === 1 ? 'interview' : 'interviews'} recorded`
          : '',
        liveRollup.continentsCount > 0
          ? `${liveRollup.continentsCount} ${liveRollup.continentsCount === 1 ? 'continent' : 'continents'}`
          : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : '';
  const totalPledgesDisplay = Math.max(item.totalPledges, item.backerCount) + localPledgeDelta;

  const lifecycleStages = isBook ? BOOK_LIFECYCLE : PROJECT_LIFECYCLE;
  const activeMeta = CONTRIBUTION_META[activeTab];

  const scrollToSupport = (preferredType?: SupportContributionType) => {
    if (preferredType && availableTypes.includes(preferredType)) {
      setActiveTab(preferredType);
      setConfirmation(null);
      setSubmitError(null);
    }
    const target = document.getElementById('support');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const parsedCopies = activeTab === 'copies' ? Math.max(1, Math.floor(Number(copiesCount) || 1)) : null;

    setSubmitting(true);
    try {
      const result = await submitCampaignContribution({
        campaignId: item.id,
        contributionType: activeTab,
        contributorName: contributorName.trim(),
        contributorEmail: contributorEmail.trim(),
        contributorPhone: contributorPhone.trim(),
        copiesCount: parsedCopies,
        recipientGroup: activeTab === 'copies' ? recipientGroup.trim() || 'Personal copy' : null,
        details: details.trim(),
        isPublicCreditOk,
      });

      if (!result.success) {
        setSubmitError(result.error || 'Could not save your pledge. Check the fields and try again.');
        return;
      }

      setConfirmation({
        contributionId: result.contributionId || 'recorded',
        type: activeTab,
        name: contributorName.trim(),
        copiesCount: parsedCopies,
      });
      setLocalPledgeDelta((prev) => prev + 1);
      setDetails('');
    } catch {
      setSubmitError('A network error interrupted your submission. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleChapter = (chapterNum: number) => {
    setExpandedChapterNum((prev) => (prev === chapterNum ? null : chapterNum));
  };

  return (
    <Box
      sx={{
        bgcolor: PAPER_GROUND,
        color: SLATE_INK,
        minHeight: '100vh',
        fontFamily: SANS_FONT,
        pt: { xs: 15, md: 17 },
        pb: { xs: 10, md: 14 },
      }}
    >
      <Container maxWidth="lg">
        {/* BREADCRUMB NAVIGATION */}
        <Box
          component="nav"
          aria-label="Breadcrumb"
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
            mb: 3.5,
            fontSize: '0.85rem',
            color: MUTED_INK,
          }}
        >
          <Link href="/projects" style={{ color: FOREST, textDecoration: 'none', fontWeight: 600 }}>
            Books &amp; Projects
          </Link>
          <span aria-hidden="true">/</span>
          {isBook && (
            <>
              <Link href="/books" style={{ color: FOREST, textDecoration: 'none', fontWeight: 600 }}>
                Books
              </Link>
              <span aria-hidden="true">/</span>
            </>
          )}
          <Typography component="span" sx={{ fontSize: '0.85rem', color: SECONDARY_INK, fontWeight: 500 }}>
            {item.title}
          </Typography>
        </Box>

        {/* 1. EDITORIAL MASTHEAD */}
        <Box
          component="header"
          sx={{
            bgcolor: SHEET_WHITE,
            border: `1px solid ${HAIRLINE}`,
            borderRadius: '20px',
            p: { xs: 3, sm: 4.5, md: 5.5 },
            mb: 4,
            boxShadow: '0 12px 32px -20px rgba(15, 23, 42, 0.1)',
          }}
        >
          <Grid container spacing={{ xs: 4, md: 5 }} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, md: 8 }}>
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 2 }}>
                <Box
                  sx={{
                    px: 1.5,
                    py: 0.45,
                    borderRadius: '999px',
                    bgcolor: OCHRE_WASH,
                    border: `1px solid ${OCHRE_BORDER}`,
                    color: OCHRE_INK,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                  }}
                >
                  {item.originTag || `FoodNerve ${TIER_LABEL[item.tier]}`}
                </Box>
                <Box
                  sx={{
                    px: 1.5,
                    py: 0.45,
                    borderRadius: '999px',
                    bgcolor: FOREST_WASH,
                    border: `1px solid ${FOREST_BORDER}`,
                    color: FOREST_DEEP,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                  }}
                >
                  {getStatusLabel(item.status, item.tier)}
                </Box>
              </Stack>

              <Typography
                component="h1"
                sx={{
                  fontFamily: SERIF_FONT,
                  fontSize: { xs: '2.1rem', sm: '2.75rem', md: '3.2rem' },
                  fontWeight: 600,
                  lineHeight: 1.1,
                  letterSpacing: '-0.025em',
                  color: SLATE_INK,
                  mb: 1.75,
                }}
              >
                {item.title}
              </Typography>

              {item.subtitle && (
                <Typography
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: { xs: '1.1rem', md: '1.26rem' },
                    lineHeight: 1.55,
                    color: SLATE_INK,
                    opacity: 0.9,
                    mb: 2,
                    maxWidth: '64ch',
                  }}
                >
                  {item.subtitle}
                </Typography>
              )}

              <Typography
                sx={{
                  fontFamily: SANS_FONT,
                  fontSize: '0.98rem',
                  lineHeight: 1.72,
                  color: SECONDARY_INK,
                  maxWidth: '66ch',
                  mb: 3.5,
                }}
              >
                {item.description}
              </Typography>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                {availableTypes.includes('copies') ? (
                  <Button
                    onClick={() => scrollToSupport('copies')}
                    variant="contained"
                    disableElevation
                    sx={{
                      bgcolor: FOREST,
                      color: SHEET_WHITE,
                      fontFamily: SANS_FONT,
                      fontWeight: 600,
                      fontSize: '0.94rem',
                      textTransform: 'none',
                      px: 3,
                      py: 1.3,
                      borderRadius: '10px',
                      '&:hover': { bgcolor: FOREST_DEEP },
                    }}
                  >
                    Reserve or Sponsor Copies
                  </Button>
                ) : (
                  <Button
                    onClick={() => scrollToSupport(availableTypes[0])}
                    variant="contained"
                    disableElevation
                    sx={{
                      bgcolor: FOREST,
                      color: SHEET_WHITE,
                      fontFamily: SANS_FONT,
                      fontWeight: 600,
                      fontSize: '0.94rem',
                      textTransform: 'none',
                      px: 3,
                      py: 1.3,
                      borderRadius: '10px',
                      '&:hover': { bgcolor: FOREST_DEEP },
                    }}
                  >
                    Pledge Non-Money Support
                  </Button>
                )}

                <Button
                  onClick={() =>
                    scrollToSupport(
                      availableTypes.includes('intro')
                        ? 'intro'
                        : availableTypes.includes('time')
                          ? 'time'
                          : availableTypes[0],
                    )
                  }
                  variant="outlined"
                  sx={{
                    borderColor: '#CBD5E1',
                    color: SLATE_INK,
                    bgcolor: SHEET_WHITE,
                    fontFamily: SANS_FONT,
                    fontWeight: 600,
                    fontSize: '0.94rem',
                    textTransform: 'none',
                    px: 3,
                    py: 1.3,
                    borderRadius: '10px',
                    '&:hover': {
                      borderColor: FOREST,
                      bgcolor: FOREST_WASH,
                      color: FOREST_DEEP,
                    },
                  }}
                >
                  {isBook ? 'Contribute Research or Story Intro' : 'Offer Time, Data, or Assets'}
                </Button>
              </Stack>
            </Grid>

            {/* Right-side compact edition jacket or cover */}
            <Grid size={{ xs: 12, md: 4 }}>
              {item.imageUrl ? (
                <Box
                  sx={{
                    width: '100%',
                    aspectRatio: '4 / 5',
                    maxWidth: 300,
                    mx: 'auto',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    border: `1px solid ${HAIRLINE}`,
                  }}
                >
                  <Box
                    component="img"
                    src={item.imageUrl}
                    alt={item.title}
                    sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </Box>
              ) : (
                <Box
                  sx={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '4 / 5',
                    maxWidth: 290,
                    mx: 'auto',
                    borderRadius: '6px 16px 16px 6px',
                    bgcolor: FOREST_DEEP,
                    color: SHEET_WHITE,
                    p: 3.5,
                    pl: 4.5,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 22px 44px -18px rgba(6, 78, 59, 0.36)',
                    border: '1px solid rgba(167, 243, 208, 0.22)',
                  }}
                >
                  <Box
                    aria-hidden="true"
                    sx={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: 16,
                      width: '1px',
                      bgcolor: 'rgba(255, 255, 255, 0.16)',
                    }}
                  />
                  <Typography sx={{ fontSize: '0.76rem', fontWeight: 600, color: '#D1FAE5' }}>
                    {item.organizationName || 'FoodNerve'}
                  </Typography>
                  <Box>
                    <Box sx={{ width: 36, height: 2, bgcolor: '#A7F3D0', mb: 2 }} />
                    <Typography
                      sx={{
                        fontFamily: SERIF_FONT,
                        fontSize: '1.75rem',
                        fontWeight: 600,
                        lineHeight: 1.14,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {item.title}
                    </Typography>
                  </Box>
                  <Typography
                    sx={{
                      fontSize: '0.76rem',
                      color: 'rgba(209, 250, 229, 0.85)',
                      pt: 1.5,
                      borderTop: '1px solid rgba(255, 255, 255, 0.14)',
                    }}
                  >
                    {activeTeam[0]?.name || item.organizerName || 'FoodNerve Research Desk'}
                  </Typography>
                </Box>
              )}
            </Grid>
          </Grid>

          {/* LIVE NON-MONETARY TRUST METRICS STRIP (ZERO NAIRA BARS) */}
          <Box
            sx={{
              mt: 4,
              pt: 3,
              borderTop: `1px solid ${HAIRLINE}`,
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(2, minmax(0, 1fr))',
                md: 'repeat(4, minmax(0, 1fr))',
              },
              gap: 2.5,
            }}
          >
            <MetricCell
              value={String(item.chapters.length)}
              label={isBook ? 'Chapters in ledger' : 'Tracked milestones'}
            />
            {liveRollup ? (
              <MetricCell
                value={`${liveRollup.mappedCount} / ${liveRollup.totalSlots}`}
                label="Stories mapped"
                caption={rollupCaption}
              />
            ) : (
              <MetricCell
                value={
                  mappedStoriesCount !== null
                    ? String(mappedStoriesCount)
                    : totalSources > 0
                      ? String(totalSources)
                      : String(item.chapters.length)
                }
                label={
                  mappedStoriesCount !== null
                    ? 'Real stories being mapped'
                    : totalSources > 0
                      ? 'Primary sources verified'
                      : 'Core workstreams'
                }
              />
            )}
            <MetricCell
              value={String(activeTeam.length)}
              label={isBook ? 'Active researchers' : 'Active contributors'}
            />
            <MetricCell
              value={String(totalPledgesDisplay)}
              label="Supporter pledges logged"
            />
          </Box>
        </Box>

        {/* 2. FOUR-STAGE LIFECYCLE STRIP */}
        <Box
          component="section"
          aria-label="Project lifecycle stages"
          sx={{
            bgcolor: SHEET_WHITE,
            border: `1px solid ${HAIRLINE}`,
            borderRadius: '18px',
            p: { xs: 2.5, sm: 3.5 },
            mb: 5,
          }}
        >
          <Typography
            component="h2"
            sx={{
              fontFamily: SERIF_FONT,
              fontSize: '1.25rem',
              fontWeight: 600,
              color: SLATE_INK,
              mb: 2.25,
            }}
          >
            {isBook
              ? 'From primary research to public impact'
              : 'How this project moves from open review to field impact'}
          </Typography>

          <Grid container spacing={2}>
            {lifecycleStages.map((stage) => {
              const IconComp = stage.icon;
              return (
                <Grid size={{ xs: 12, sm: 6, md: 3 }} key={stage.step}>
                  <Box
                    sx={{
                      height: '100%',
                      p: 2,
                      borderRadius: '12px',
                      bgcolor: PAPER_GROUND,
                      border: `1px solid ${HAIRLINE}`,
                    }}
                  >
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography
                        sx={{
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: FOREST,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        Stage {stage.step}
                      </Typography>
                      <IconComp size={15} color={FOREST_DEEP} />
                    </Stack>
                    <Typography
                      sx={{
                        fontFamily: SERIF_FONT,
                        fontSize: '1rem',
                        fontWeight: 600,
                        color: SLATE_INK,
                        mb: 0.5,
                      }}
                    >
                      {stage.title}
                    </Typography>
                    <Typography sx={{ fontSize: '0.82rem', color: SECONDARY_INK, lineHeight: 1.55 }}>
                      {stage.detail}
                    </Typography>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        </Box>

        {/* 3. TWO-COLUMN WORKSPACE: CHAPTER LEDGER (LEFT 7) + TEAM & SUPPORT (RIGHT 5) */}
        <Grid container spacing={4} sx={{ alignItems: 'flex-start' }}>
          {/* LEFT COLUMN (7 cols): Interactive Chapter / Milestone Ledger + Public Supporters Roll */}
          <Grid size={{ xs: 12, lg: 7 }}>
            <Box
              component="section"
              aria-label={isBook ? 'Chapter progress ledger' : 'Milestone progress ledger'}
              sx={{
                bgcolor: SHEET_WHITE,
                border: `1px solid ${HAIRLINE}`,
                borderRadius: '18px',
                p: { xs: 2.5, sm: 3.5 },
                mb: 4,
              }}
            >
              <Box sx={{ mb: 2.75 }}>
                <Typography
                  component="h2"
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: { xs: '1.45rem', md: '1.7rem' },
                    fontWeight: 600,
                    color: SLATE_INK,
                    letterSpacing: '-0.015em',
                    mb: 0.75,
                  }}
                >
                  {isBook
                    ? `${item.chapters.length}-chapter research ledger`
                    : 'Open milestone ledger'}
                </Typography>
                <Typography sx={{ fontSize: '0.92rem', color: SECONDARY_INK, lineHeight: 1.65, maxWidth: '62ch' }}>
                  {isBook
                    ? 'Tap any chapter row to inspect its approved central question, readiness stage, and spoiler-free component progress.'
                    : 'Tap any milestone row to review its guiding question, current stage, and verified progress.'}
                </Typography>
              </Box>

              {item.chapters.length > 0 ? (
                <Stack spacing={1.25}>
                  {item.chapters.map((chapter) => (
                    <ChapterLedgerRow
                      key={`${chapter.number}-${chapter.title}`}
                      chapter={chapter}
                      isBook={isBook}
                      chapterStoryStats={
                        isBook
                          ? (item.storyRollup?.byChapter?.find(
                              (stats) => stats.chapterNumber === chapter.number,
                            ) ?? null)
                          : null
                      }
                      chapterSpinoffsCount={spinoffCountByChapter.get(chapter.number) || 0}
                      onViewChapterMaterials={() => {
                        setSpinoffChapterFilter(chapter.number);
                        document
                          .getElementById('learning-library')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      expanded={expandedChapterNum === chapter.number}
                      onToggle={() => toggleChapter(chapter.number)}
                    />
                  ))}
                </Stack>
              ) : (
                <Box
                  sx={{
                    p: 3,
                    borderRadius: '12px',
                    bgcolor: PAPER_GROUND,
                    border: `1px solid ${HAIRLINE}`,
                  }}
                >
                  <Typography sx={{ fontSize: '0.92rem', color: SECONDARY_INK }}>
                    Detailed chapter and milestone entries are currently being formatted by the
                    editorial desk.
                  </Typography>
                </Box>
              )}
            </Box>

            {/* LEARNING LIBRARY & SPIN-OFFS SHELF */}
            <Box sx={{ mb: 4 }}>
              <BookSpinoffsShelf
                bookId={item.id}
                bookSlug={item.slug}
                bookTitle={item.title}
                isBook={isBook}
                chapters={shelfChapters}
                materials={item.spinoffMaterials || []}
                mode="public"
                selectedChapterFilter={spinoffChapterFilter}
                onSelectedChapterFilterChange={setSpinoffChapterFilter}
              />
            </Box>

            {/* PUBLIC VERIFIED SUPPORTERS ROLL */}
            <Box
              component="section"
              aria-label="Verified public supporters"
              sx={{
                bgcolor: SHEET_WHITE,
                border: `1px solid ${HAIRLINE}`,
                borderRadius: '18px',
                p: { xs: 2.5, sm: 3.5 },
              }}
            >
              <Stack
                direction="row"
                spacing={2}
                sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}
              >
                <Box>
                  <Typography
                    component="h2"
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontSize: '1.35rem',
                      fontWeight: 600,
                      color: SLATE_INK,
                    }}
                  >
                    Verified public supporters
                  </Typography>
                  <Typography sx={{ fontSize: '0.86rem', color: SECONDARY_INK, mt: 0.25 }}>
                    Readers, researchers, and partners who opted in to public credit after desk
                    verification.
                  </Typography>
                </Box>
                <Box
                  sx={{
                    px: 1.4,
                    py: 0.4,
                    borderRadius: '999px',
                    bgcolor: FOREST_WASH,
                    border: `1px solid ${FOREST_BORDER}`,
                    color: FOREST_DEEP,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                    flexShrink: 0,
                  }}
                >
                  {item.publicSupporters.length} verified
                </Box>
              </Stack>

              {item.publicSupporters.length > 0 ? (
                <Stack spacing={1.25}>
                  {item.publicSupporters.map((supporter) => (
                    <Box
                      key={supporter.id}
                      sx={{
                        p: 2,
                        borderRadius: '12px',
                        bgcolor: PAPER_GROUND,
                        border: `1px solid ${HAIRLINE}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 1.5,
                      }}
                    >
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                        <Avatar
                          sx={{
                            width: 34,
                            height: 34,
                            bgcolor: FOREST_WASH,
                            color: FOREST_DEEP,
                            border: `1px solid ${FOREST_BORDER}`,
                            fontSize: '0.78rem',
                            fontWeight: 700,
                          }}
                        >
                          {getInitials(supporter.name)}
                        </Avatar>
                        <Box>
                          <Typography sx={{ fontSize: '0.92rem', fontWeight: 600, color: SLATE_INK }}>
                            {supporter.name}
                          </Typography>
                          <Typography sx={{ fontSize: '0.8rem', color: SECONDARY_INK }}>
                            {CONTRIBUTION_META[supporter.contributionType]?.shortLabel || 'Support pledge'}
                            {supporter.copiesCount ? ` (${supporter.copiesCount} ${supporter.copiesCount === 1 ? 'copy' : 'copies'})` : ''}
                            {supporter.recipientGroup ? ` — ${supporter.recipientGroup}` : ''}
                          </Typography>
                        </Box>
                      </Stack>
                      <Typography sx={{ fontSize: '0.78rem', color: MUTED_INK }}>
                        {formatDateShort(supporter.createdAt)}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              ) : (
                <Box
                  sx={{
                    p: 2.5,
                    borderRadius: '12px',
                    bgcolor: PAPER_GROUND,
                    border: `1px solid ${HAIRLINE}`,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 1.5,
                  }}
                >
                  <HeartHandshake size={18} color={FOREST} style={{ marginTop: 2, flexShrink: 0 }} />
                  <Typography sx={{ fontSize: '0.88rem', color: SECONDARY_INK, lineHeight: 1.62 }}>
                    Public acknowledgments appear here once our editorial desk verifies incoming
                    copy reservations, research offers, archive leads, or warm introductions.
                  </Typography>
                </Box>
              )}
            </Box>
          </Grid>

          {/* RIGHT COLUMN (5 cols): Working On This Book Roster + Zero-Login Support Panel */}
          <Grid size={{ xs: 12, lg: 5 }}>
            <Stack spacing={4}>
              {/* WORKING ON THIS BOOK / PROJECT ROSTER */}
              <Box
                component="section"
                aria-label={isBook ? 'Working on this book' : 'Working on this project'}
                sx={{
                  bgcolor: SHEET_WHITE,
                  border: `1px solid ${HAIRLINE}`,
                  borderRadius: '18px',
                  p: { xs: 2.5, sm: 3.5 },
                }}
              >
                <Typography
                  component="h2"
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: '1.4rem',
                    fontWeight: 600,
                    color: SLATE_INK,
                    mb: 0.75,
                  }}
                >
                  {isBook ? 'Working on this book' : 'Working on this project'}
                </Typography>
                <Typography sx={{ fontSize: '0.88rem', color: SECONDARY_INK, lineHeight: 1.6, mb: 2.5 }}>
                  Active editorial and research desk responsible for primary sourcing, synthesis,
                  and verification.
                </Typography>

                <Typography
                  sx={{
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: FOREST_DEEP,
                    mb: 1.25,
                  }}
                >
                  Active editorial &amp; research desk
                </Typography>

                <Stack spacing={1.25} sx={{ mb: 3 }}>
                  {activeTeam.map((member) => (
                    <Box
                      key={`${member.name}-${member.role}`}
                      sx={{
                        p: 1.75,
                        borderRadius: '12px',
                        bgcolor: PAPER_GROUND,
                        border: `1px solid ${HAIRLINE}`,
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 1.5,
                      }}
                    >
                      <Avatar
                        src={member.avatarUrl}
                        sx={{
                          width: 38,
                          height: 38,
                          bgcolor: FOREST_DEEP,
                          color: SHEET_WHITE,
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(member.name)}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                          <Typography sx={{ fontSize: '0.94rem', fontWeight: 700, color: SLATE_INK }}>
                            {member.name}
                          </Typography>
                          {member.handle && (
                            <Typography sx={{ fontSize: '0.78rem', color: MUTED_INK }}>
                              @{member.handle.replace(/^@/, '')}
                            </Typography>
                          )}
                        </Stack>
                        <Typography sx={{ fontSize: '0.82rem', fontWeight: 600, color: FOREST, mt: 0.15 }}>
                          {member.role}
                        </Typography>
                        {member.scope && (
                          <Typography sx={{ fontSize: '0.8rem', color: SECONDARY_INK, mt: 0.45, lineHeight: 1.5 }}>
                            {member.scope}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  ))}
                </Stack>

                {/* Sprint Alumni / Contributors */}
                <Box sx={{ pt: 2.25, borderTop: `1px solid ${HAIRLINE}`, mb: 2.5 }}>
                  <Typography
                    sx={{
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: SLATE_INK,
                      mb: 1,
                    }}
                  >
                    Sprint alumni &amp; contributors
                  </Typography>

                  {alumniTeam.length > 0 ? (
                    <Stack spacing={1}>
                      {alumniTeam.map((alum) => (
                        <Box
                          key={`${alum.name}-${alum.role}`}
                          sx={{
                            px: 1.75,
                            py: 1.25,
                            borderRadius: '10px',
                            bgcolor: PAPER_GROUND,
                            border: `1px solid ${HAIRLINE}`,
                          }}
                        >
                          <Typography sx={{ fontSize: '0.88rem', fontWeight: 600, color: SLATE_INK }}>
                            {alum.name}
                          </Typography>
                          <Typography sx={{ fontSize: '0.78rem', color: SECONDARY_INK }}>
                            {alum.role}
                            {alum.scope ? ` — ${alum.scope}` : ''}
                          </Typography>
                        </Box>
                      ))}
                    </Stack>
                  ) : (
                    <Typography sx={{ fontSize: '0.84rem', color: SECONDARY_INK, lineHeight: 1.6 }}>
                      Residency fellows and sprint contributors who complete research cycles are
                      credited permanently in this section and in the print edition.
                    </Typography>
                  )}
                </Box>

                {/* Writers Residency Link */}
                <Box
                  sx={{
                    p: 2,
                    borderRadius: '12px',
                    bgcolor: FOREST_WASH,
                    border: `1px solid ${FOREST_BORDER}`,
                  }}
                >
                  <Typography sx={{ fontSize: '0.88rem', fontWeight: 600, color: FOREST_DEEP, mb: 0.5 }}>
                    Want to research and write with the desk?
                  </Typography>
                  <Typography sx={{ fontSize: '0.82rem', color: SECONDARY_INK, lineHeight: 1.55, mb: 1.5 }}>
                    Our on-site residency brings young researchers and writers together to build
                    primary-source chapters.
                  </Typography>
                  <Button
                    component={Link}
                    href="/writers"
                    variant="contained"
                    disableElevation
                    fullWidth
                    sx={{
                      bgcolor: FOREST,
                      color: SHEET_WHITE,
                      fontFamily: SANS_FONT,
                      fontWeight: 600,
                      fontSize: '0.86rem',
                      textTransform: 'none',
                      py: 1,
                      borderRadius: '9px',
                      '&:hover': { bgcolor: FOREST_DEEP },
                    }}
                  >
                    Apply to Join the Writers Residency
                  </Button>
                </Box>
              </Box>

              {/* ZERO-LOGIN SUPPORT & COPY RESERVATION PANEL */}
              <Box
                id="support"
                component="section"
                aria-label="Support and copy reservations"
                sx={{
                  scrollMarginTop: '110px',
                  bgcolor: SHEET_WHITE,
                  border: `1px solid ${HAIRLINE}`,
                  borderRadius: '18px',
                  p: { xs: 2.5, sm: 3.5 },
                  boxShadow: '0 12px 28px -20px rgba(6, 78, 59, 0.22)',
                }}
              >
                <Typography
                  component="h2"
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: '1.45rem',
                    fontWeight: 600,
                    color: SLATE_INK,
                    mb: 0.65,
                  }}
                >
                  {isBook ? 'Reserve copies or support this book' : 'Support this project'}
                </Typography>
                <Typography sx={{ fontSize: '0.88rem', color: SECONDARY_INK, lineHeight: 1.6, mb: 2.25 }}>
                  No account or login required. Choose how you want to help and our editorial desk
                  will follow up directly.
                </Typography>

                {/* Contribution type tabs */}
                <Box
                  role="tablist"
                  aria-label="Ways to support"
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: 1,
                    mb: 2.5,
                  }}
                >
                  {availableTypes.map((typeKey) => {
                    const meta = CONTRIBUTION_META[typeKey];
                    const IconComp = meta.icon;
                    const selected = activeTab === typeKey;
                    return (
                      <Button
                        key={typeKey}
                        role="tab"
                        aria-selected={selected}
                        onClick={() => {
                          setActiveTab(typeKey);
                          setConfirmation(null);
                          setSubmitError(null);
                        }}
                        sx={{
                          justifyContent: 'flex-start',
                          gap: 1,
                          px: 1.4,
                          py: 1.05,
                          borderRadius: '10px',
                          textAlign: 'left',
                          textTransform: 'none',
                          fontFamily: SANS_FONT,
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          lineHeight: 1.25,
                          border: `1px solid ${selected ? FOREST : HAIRLINE}`,
                          bgcolor: selected ? FOREST_WASH : PAPER_GROUND,
                          color: selected ? FOREST_DEEP : SLATE_INK,
                          '&:hover': {
                            borderColor: FOREST,
                            bgcolor: FOREST_WASH,
                          },
                        }}
                      >
                        <IconComp size={15} />
                        <span>{meta.shortLabel}</span>
                      </Button>
                    );
                  })}
                </Box>

                {confirmation ? (
                  <Box
                    role="status"
                    sx={{
                      p: 2.75,
                      borderRadius: '14px',
                      bgcolor: FOREST_WASH,
                      border: `1px solid ${FOREST_BORDER}`,
                    }}
                  >
                    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 1.25 }}>
                      <CheckCircle2 size={20} color={FOREST} />
                      <Typography sx={{ fontFamily: SERIF_FONT, fontSize: '1.2rem', fontWeight: 600, color: FOREST_DEEP }}>
                        Your pledge is recorded
                      </Typography>
                    </Stack>
                    <Typography sx={{ fontSize: '0.88rem', color: SLATE_INK, lineHeight: 1.65, mb: 1.5 }}>
                      Thank you, {confirmation.name}. We saved your{' '}
                      <strong>
                        {confirmation.type === 'copies' && confirmation.copiesCount
                          ? `${confirmation.copiesCount} ${confirmation.copiesCount === 1 ? 'copy' : 'copies'} reservation`
                          : CONTRIBUTION_META[confirmation.type].shortLabel.toLowerCase()}
                      </strong>{' '}
                      for <em>{item.title}</em>. Our desk will reach out by email or WhatsApp once
                      reviewed.
                    </Typography>
                    <Typography sx={{ fontSize: '0.76rem', color: MUTED_INK, mb: 2 }}>
                      Reference ID: {confirmation.contributionId}
                    </Typography>
                    <Button
                      onClick={() => setConfirmation(null)}
                      variant="outlined"
                      size="small"
                      sx={{
                        borderColor: FOREST,
                        color: FOREST_DEEP,
                        fontWeight: 600,
                        textTransform: 'none',
                        borderRadius: '8px',
                      }}
                    >
                      Submit another pledge
                    </Button>
                  </Box>
                ) : (
                  <Box component="form" onSubmit={handleSubmit} noValidate>
                    <Box
                      sx={{
                        p: 1.75,
                        mb: 2.25,
                        borderRadius: '10px',
                        bgcolor: PAPER_GROUND,
                        border: `1px solid ${HAIRLINE}`,
                      }}
                    >
                      <Typography sx={{ fontSize: '0.88rem', fontWeight: 700, color: SLATE_INK, mb: 0.4 }}>
                        {activeMeta.title}
                      </Typography>
                      <Typography sx={{ fontSize: '0.81rem', color: SECONDARY_INK, lineHeight: 1.55 }}>
                        {activeMeta.helper}
                      </Typography>
                    </Box>

                    {submitError && (
                      <Alert severity="error" sx={{ mb: 2, borderRadius: '10px', fontSize: '0.84rem' }}>
                        {submitError}
                      </Alert>
                    )}

                    <Stack spacing={2}>
                      {activeTab === 'copies' && (
                        <>
                          <Box>
                            <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: SLATE_INK, mb: 0.85 }}>
                              How many copies?
                            </Typography>
                            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 1.25 }}>
                              {COPY_PRESETS.map((preset) => {
                                const isChosen = Number(copiesCount) === preset;
                                return (
                                  <Button
                                    key={preset}
                                    type="button"
                                    size="small"
                                    onClick={() => setCopiesCount(String(preset))}
                                    sx={{
                                      minWidth: 54,
                                      fontFamily: SANS_FONT,
                                      fontWeight: 600,
                                      fontSize: '0.82rem',
                                      fontVariantNumeric: 'tabular-nums',
                                      borderRadius: '8px',
                                      border: `1px solid ${isChosen ? FOREST : HAIRLINE}`,
                                      bgcolor: isChosen ? FOREST : SHEET_WHITE,
                                      color: isChosen ? SHEET_WHITE : SLATE_INK,
                                      '&:hover': {
                                        bgcolor: isChosen ? FOREST_DEEP : FOREST_WASH,
                                      },
                                    }}
                                  >
                                    {preset}
                                  </Button>
                                );
                              })}
                            </Stack>
                            <TextField
                              label="Exact number of copies"
                              type="number"
                              size="small"
                              fullWidth
                              value={copiesCount}
                              onChange={(e) => setCopiesCount(e.target.value)}
                              slotProps={{ htmlInput: { min: 1, max: 10000 } }}
                            />
                          </Box>

                          <Box>
                            <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: SLATE_INK, mb: 0.85 }}>
                              Who are these copies for?
                            </Typography>
                            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', mb: 1.25 }}>
                              {RECIPIENT_PRESETS.map((group) => {
                                const selected = recipientGroup === group;
                                return (
                                  <Button
                                    key={group}
                                    type="button"
                                    size="small"
                                    onClick={() => setRecipientGroup(group)}
                                    sx={{
                                      textTransform: 'none',
                                      fontSize: '0.76rem',
                                      fontWeight: 600,
                                      borderRadius: '999px',
                                      px: 1.35,
                                      py: 0.4,
                                      border: `1px solid ${selected ? FOREST : HAIRLINE}`,
                                      bgcolor: selected ? FOREST_WASH : SHEET_WHITE,
                                      color: selected ? FOREST_DEEP : SECONDARY_INK,
                                    }}
                                  >
                                    {group}
                                  </Button>
                                );
                              })}
                            </Stack>
                            <TextField
                              label="Recipient group or school name"
                              size="small"
                              fullWidth
                              value={recipientGroup}
                              onChange={(e) => setRecipientGroup(e.target.value)}
                              placeholder="e.g. Personal copy or UNILAG Hall library"
                            />
                          </Box>
                        </>
                      )}

                      <TextField
                        label="Your full name"
                        size="small"
                        required
                        fullWidth
                        value={contributorName}
                        onChange={(e) => setContributorName(e.target.value)}
                        placeholder="e.g. Tunde Adeyemi"
                      />

                      <TextField
                        label="Email address"
                        type="email"
                        size="small"
                        required
                        fullWidth
                        value={contributorEmail}
                        onChange={(e) => setContributorEmail(e.target.value)}
                        placeholder="you@example.com"
                      />

                      <TextField
                        label="WhatsApp or phone number (optional)"
                        type="tel"
                        size="small"
                        fullWidth
                        value={contributorPhone}
                        onChange={(e) => setContributorPhone(e.target.value)}
                        placeholder="+234 800 000 0000"
                      />

                      <TextField
                        label={
                          activeTab === 'copies'
                            ? 'Delivery city or sponsorship note'
                            : 'How would you like to help?'
                        }
                        multiline
                        minRows={3}
                        required
                        fullWidth
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        placeholder={activeMeta.placeholder}
                      />

                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={isPublicCreditOk}
                            onChange={(e) => setIsPublicCreditOk(e.target.checked)}
                            size="small"
                            sx={{
                              color: MUTED_INK,
                              '&.Mui-checked': { color: FOREST },
                            }}
                          />
                        }
                        label={
                          <Typography sx={{ fontSize: '0.81rem', color: SECONDARY_INK }}>
                            List my name on the public supporters roll once verified (email and
                            phone always stay private).
                          </Typography>
                        }
                      />

                      <Button
                        type="submit"
                        disabled={submitting}
                        variant="contained"
                        disableElevation
                        fullWidth
                        sx={{
                          bgcolor: FOREST,
                          color: SHEET_WHITE,
                          fontFamily: SANS_FONT,
                          fontWeight: 600,
                          fontSize: '0.94rem',
                          textTransform: 'none',
                          py: 1.3,
                          borderRadius: '10px',
                          '&:hover': { bgcolor: FOREST_DEEP },
                          '&.Mui-disabled': { bgcolor: '#94A3B8', color: SHEET_WHITE },
                        }}
                      >
                        {submitting ? (
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                            <CircularProgress size={16} color="inherit" />
                            <span>Saving pledge...</span>
                          </Stack>
                        ) : (
                          activeMeta.submitLabel
                        )}
                      </Button>
                    </Stack>
                  </Box>
                )}
              </Box>
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

function MetricCell({
  value,
  label,
  caption,
}: {
  value: string;
  label: string;
  caption?: string;
}) {
  return (
    <Box>
      <Typography
        sx={{
          fontFamily: SERIF_FONT,
          fontSize: { xs: '1.65rem', md: '1.95rem' },
          fontWeight: 600,
          color: SLATE_INK,
          lineHeight: 1.1,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </Typography>
      <Typography sx={{ fontSize: '0.82rem', color: SECONDARY_INK, mt: 0.45 }}>
        {label}
      </Typography>
      {caption ? (
        <Typography
          sx={{
            fontSize: '0.74rem',
            color: FOREST_DEEP,
            mt: 0.25,
            lineHeight: 1.4,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}

function ChapterLedgerRow({
  chapter,
  isBook,
  chapterStoryStats,
  chapterSpinoffsCount,
  onViewChapterMaterials,
  expanded,
  onToggle,
}: {
  chapter: ChapterOrMilestoneEntry;
  isBook: boolean;
  chapterStoryStats: PublicChapterStoryStats | null;
  chapterSpinoffsCount: number;
  onViewChapterMaterials: () => void;
  expanded: boolean;
  onToggle: () => void;
}) {
  const totalComponents = chapter.totalComponents || 10;
  const completedComponents = Math.min(
    totalComponents,
    Math.max(0, chapter.completedComponents ?? 0),
  );
  const isAdvanced = completedComponents >= Math.ceil(totalComponents * 0.7);
  const formattedNumber = String(chapter.number).padStart(2, '0');
  const storyStats =
    isBook && chapterStoryStats && chapterStoryStats.totalSlots > 0 ? chapterStoryStats : null;

  return (
    <Box
      sx={{
        borderRadius: '14px',
        border: `1px solid ${expanded ? FOREST_BORDER : HAIRLINE}`,
        bgcolor: expanded ? '#FBFDFB' : SHEET_WHITE,
        transition: 'border-color 0.2s, background-color 0.2s',
        overflow: 'hidden',
      }}
    >
      <Box
        component="button"
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        sx={{
          width: '100%',
          textAlign: 'left',
          border: 0,
          background: 'transparent',
          cursor: 'pointer',
          p: { xs: 2, sm: 2.25 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          fontFamily: SANS_FONT,
          '&:hover': { bgcolor: PAPER_GROUND },
          '&:focus-visible': {
            outline: `2px solid ${FOREST}`,
            outlineOffset: '-2px',
          },
        }}
      >
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start', minWidth: 0, flex: 1 }}>
          <Typography
            component="span"
            sx={{
              fontFamily: SANS_FONT,
              fontSize: '0.84rem',
              fontWeight: 700,
              color: FOREST,
              fontVariantNumeric: 'tabular-nums',
              pt: 0.35,
              flexShrink: 0,
            }}
          >
            {formattedNumber}
          </Typography>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              component="span"
              sx={{
                display: 'block',
                fontFamily: SERIF_FONT,
                fontSize: { xs: '1.08rem', sm: '1.16rem' },
                fontWeight: 600,
                color: SLATE_INK,
                lineHeight: 1.25,
                mb: 0.65,
              }}
            >
              {chapter.title}
            </Typography>

            <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Box
                component="span"
                sx={{
                  px: 1.15,
                  py: 0.25,
                  borderRadius: '999px',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  bgcolor: isAdvanced ? FOREST_WASH : OCHRE_WASH,
                  border: `1px solid ${isAdvanced ? FOREST_BORDER : OCHRE_BORDER}`,
                  color: isAdvanced ? FOREST_DEEP : OCHRE_INK,
                }}
              >
                {chapter.stageLabel}
              </Box>
              {chapter.completedComponents !== undefined && (
                <Typography
                  component="span"
                  sx={{
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    color: MUTED_INK,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {completedComponents}/{totalComponents} components ready
                </Typography>
              )}
              {storyStats && storyStats.mappedCount > 0 && (
                <Typography
                  component="span"
                  sx={{
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    color: FOREST_DEEP,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {storyStats.mappedCount}/{storyStats.totalSlots} stories
                </Typography>
              )}
            </Stack>
          </Box>
        </Stack>

        <Box
          sx={{
            color: expanded ? FOREST : MUTED_INK,
            display: 'flex',
            alignItems: 'center',
            transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease',
            flexShrink: 0,
          }}
        >
          <ChevronDown size={18} />
        </Box>
      </Box>

      <Collapse in={expanded}>
        <Box
          sx={{
            px: { xs: 2, sm: 2.5 },
            pb: 2.5,
            pt: 1,
            borderTop: `1px solid ${HAIRLINE}`,
          }}
        >
          {/* Approved Central Question */}
          {chapter.question && (
            <Box
              sx={{
                pl: 2,
                py: 0.5,
                mb: 2,
                borderLeft: `3px solid ${FOREST}`,
              }}
            >
              <Typography sx={{ fontSize: '0.76rem', fontWeight: 700, color: FOREST_DEEP, mb: 0.35 }}>
                Approved central question
              </Typography>
              <Typography
                sx={{
                  fontFamily: SERIF_FONT,
                  fontSize: '1.05rem',
                  lineHeight: 1.55,
                  color: SLATE_INK,
                }}
              >
                {chapter.question}
              </Typography>
            </Box>
          )}

          {/* 10-Component Readiness Meter (non-monetary research tracker) */}
          {chapter.completedComponents !== undefined && (
            <Box sx={{ mb: 2 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: SECONDARY_INK }}>
                  {isBook ? '10-component chapter architecture' : 'Milestone readiness'}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: FOREST_DEEP,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {completedComponents} of {totalComponents} ready
                </Typography>
              </Stack>
              <Box
                aria-label={`${completedComponents} of ${totalComponents} components completed`}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${totalComponents}, minmax(0, 1fr))`,
                  gap: 0.6,
                }}
              >
                {Array.from({ length: totalComponents }).map((_, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      height: 7,
                      borderRadius: '999px',
                      bgcolor: idx < completedComponents ? FOREST : '#E2E8F0',
                    }}
                  />
                ))}
              </Box>
            </Box>
          )}

          {/* Spoiler-free summary */}
          {chapter.componentsSummary && (
            <Typography sx={{ fontSize: '0.9rem', lineHeight: 1.66, color: SECONDARY_INK, mb: 2 }}>
              {chapter.componentsSummary}
            </Typography>
          )}

          {/* Evidence footprint */}
          {(chapter.sourcesCount !== undefined || chapter.regionsCount !== undefined) && (
            <Stack direction="row" spacing={2.5} useFlexGap sx={{ flexWrap: 'wrap', mb: 2 }}>
              {chapter.sourcesCount !== undefined && (
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: SLATE_INK, fontSize: '0.82rem', fontWeight: 600 }}>
                  <Library size={14} color={FOREST} />
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {chapter.sourcesCount} primary sources checked
                  </span>
                </Stack>
              )}
              {chapter.regionsCount !== undefined && (
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: SLATE_INK, fontSize: '0.82rem', fontWeight: 600 }}>
                  <Globe size={14} color={FOREST} />
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {chapter.regionsCount} regions represented
                  </span>
                </Stack>
              )}
            </Stack>
          )}

          {/* Spoiler-free story progress (counts only, no names or titles) */}
          {storyStats && (
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 2 }}>
              {[
                `${storyStats.mappedCount}/${storyStats.totalSlots} stories mapped`,
                `${storyStats.interviewsCount} ${storyStats.interviewsCount === 1 ? 'interview' : 'interviews'} recorded`,
                ...(storyStats.continentsCount > 0
                  ? [
                      `${storyStats.continentsCount} ${storyStats.continentsCount === 1 ? 'continent' : 'continents'} covered`,
                    ]
                  : []),
              ].map((text) => (
                <Box
                  key={text}
                  component="span"
                  sx={{
                    px: 1.15,
                    py: 0.3,
                    borderRadius: '999px',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    bgcolor: FOREST_WASH,
                    border: `1px solid ${FOREST_BORDER}`,
                    color: FOREST_DEEP,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {text}
                </Box>
              ))}
            </Stack>
          )}

          {/* Linked chapter learning materials jump pill */}
          {chapterSpinoffsCount > 0 && (
            <Box sx={{ mb: 2 }}>
              <Button
                type="button"
                size="small"
                onClick={onViewChapterMaterials}
                startIcon={<BookOpen size={14} />}
                sx={{
                  px: 1.5,
                  py: 0.45,
                  borderRadius: '999px',
                  bgcolor: FOREST_WASH,
                  border: `1px solid ${FOREST_BORDER}`,
                  color: FOREST_DEEP,
                  fontFamily: SANS_FONT,
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontVariantNumeric: 'tabular-nums',
                  '&:hover': {
                    bgcolor: '#D1FAE5',
                    borderColor: FOREST,
                  },
                }}
              >
                {chapterSpinoffsCount}{' '}
                {chapterSpinoffsCount === 1 ? 'learning material' : 'learning materials'}
              </Button>
            </Box>
          )}

          {/* Safeguarding notice */}
          <Box
            sx={{
              p: 1.5,
              borderRadius: '10px',
              bgcolor: '#F8FAFC',
              border: `1px solid ${HAIRLINE}`,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 1.15,
            }}
          >
            <Lock size={14} color={MUTED_INK} style={{ marginTop: 2, flexShrink: 0 }} />
            <Typography sx={{ fontSize: '0.78rem', color: MUTED_INK, lineHeight: 1.55 }}>
              Editorial safeguarding: unpublished living names, private interview transcripts, and
              draft prose are kept confidential until final verification and release.
            </Typography>
          </Box>
        </Box>
      </Collapse>
    </Box>
  );
}
