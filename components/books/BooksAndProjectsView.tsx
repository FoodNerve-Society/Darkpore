'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Box, Button, Container, Grid, Stack, Typography } from '@mui/material';
import {
  BookOpen,
  Compass,
  FileSearch,
  Film,
  Layers,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { plusJakartaSans } from '@/theme/fonts';
import type {
  BookOrProjectRecord,
  BookOrProjectStatus,
  BookOrProjectTier,
  SupportContributionType,
} from '@/lib/actions/booksAndProjects';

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

type FilterTabKey = 'all' | BookOrProjectTier;

const TIER_TABS: Array<{ key: FilterTabKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'book', label: 'Books' },
  { key: 'initiative', label: 'Initiatives' },
  { key: 'innovation', label: 'Innovations' },
  { key: 'venture', label: 'Ventures' },
];

const LIFECYCLE_STAGES = [
  {
    step: '01',
    title: 'Source together',
    description:
      'Researchers, families, and field contacts gather primary interviews, archives, and regional evidence.',
    icon: FileSearch,
  },
  {
    step: '02',
    title: 'Distill the book',
    description:
      'Every chapter tests a common belief across 10 disciplined research components before editorial sign-off.',
    icon: BookOpen,
  },
  {
    step: '03',
    title: 'Share & sponsor copies',
    description:
      'Readers reserve personal copies and sponsor print runs for schools, university halls, and youth libraries.',
    icon: Share2,
  },
  {
    step: '04',
    title: 'Masterclasses, clips & documentaries',
    description:
      'Proven book findings expand into public masterclasses, short clips, and documentary storytelling.',
    icon: Film,
  },
];

const TIER_LABEL: Record<BookOrProjectTier, string> = {
  book: 'Book',
  initiative: 'Initiative',
  innovation: 'Innovation',
  venture: 'Venture',
};

const CONTRIBUTION_LABELS: Record<SupportContributionType, string> = {
  copies: 'Copy reservations',
  time: 'Research time',
  data: 'Primary archives',
  intro: 'Story leads',
  land: 'Land access',
  equipment: 'Equipment',
};

function getStatusLabel(status: BookOrProjectStatus, tier: BookOrProjectTier): string {
  if (status === 'completed') return tier === 'book' ? 'Published edition' : 'Completed';
  if (status === 'funding') return 'Seeking support';
  return tier === 'book' ? 'In active research' : 'Active deployment';
}

function getDetailHref(item: BookOrProjectRecord): string {
  return item.tier === 'book' ? `/books/${item.slug}` : `/projects/${item.slug}`;
}

function getSupportHref(item: BookOrProjectRecord): string {
  return `${getDetailHref(item)}#support`;
}

function extractMappedStoriesCount(item: BookOrProjectRecord): number | null {
  const match = item.tractionMetric?.match(/(\d+)\s+real\s+(?:lives|stories)/i);
  if (match) return Number(match[1]);
  return null;
}

function BookMonographCover({
  item,
  compact = false,
}: {
  item: BookOrProjectRecord;
  compact?: boolean;
}) {
  if (item.imageUrl) {
    return (
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          aspectRatio: compact ? '16 / 10' : '4 / 5',
          maxWidth: compact ? '100%' : 360,
          mx: 'auto',
          borderRadius: compact ? '14px' : '12px 18px 18px 12px',
          overflow: 'hidden',
          border: `1px solid ${HAIRLINE}`,
          bgcolor: FOREST_DEEP,
          boxShadow: compact
            ? '0 8px 24px rgba(15, 23, 42, 0.06)'
            : '0 24px 48px -18px rgba(6, 78, 59, 0.28)',
        }}
      >
        <Box
          component="img"
          src={item.imageUrl}
          alt={item.title}
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </Box>
    );
  }

  const chapterCount = item.chapters.length;
  const activeCount = item.team.filter((m) => m.status === 'active').length;

  return (
    <Box
      aria-label={`${item.title} edition cover`}
      sx={{
        position: 'relative',
        width: '100%',
        aspectRatio: compact ? '16 / 10' : '4 / 5',
        maxWidth: compact ? '100%' : 360,
        mx: 'auto',
        borderRadius: compact ? '14px' : '6px 18px 18px 6px',
        bgcolor: FOREST_DEEP,
        color: SHEET_WHITE,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        p: compact ? 3 : { xs: 3.5, sm: 4.5 },
        pl: compact ? 3.5 : { xs: 4.5, sm: 5.5 },
        boxShadow: compact
          ? '0 10px 26px -12px rgba(6, 78, 59, 0.35)'
          : '0 26px 52px -18px rgba(6, 78, 59, 0.38), inset 0 1px 0 rgba(255,255,255,0.12)',
        border: '1px solid rgba(167, 243, 208, 0.22)',
      }}
    >
      {/* Subtle book spine binding crease */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: compact ? 12 : 18,
          width: '1px',
          bgcolor: 'rgba(255, 255, 255, 0.16)',
        }}
      />
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: compact ? 12 : 18,
          bgcolor: 'rgba(0, 0, 0, 0.18)',
        }}
      />

      {/* Top edition seal */}
      <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
        <Typography
          sx={{
            fontFamily: SANS_FONT,
            fontSize: '0.78rem',
            fontWeight: 600,
            color: '#D1FAE5',
            letterSpacing: '0.01em',
          }}
        >
          {item.originTag || 'FoodNerve Edition'}
        </Typography>
        <Box
          sx={{
            px: 1.25,
            py: 0.35,
            borderRadius: '999px',
            bgcolor: 'rgba(254, 243, 199, 0.14)',
            border: '1px solid rgba(253, 230, 138, 0.35)',
          }}
        >
          <Typography
            sx={{
              fontFamily: SANS_FONT,
              fontSize: '0.72rem',
              fontWeight: 600,
              color: '#FDE68A',
            }}
          >
            {TIER_LABEL[item.tier]}
          </Typography>
        </Box>
      </Box>

      {/* Center literary title */}
      <Box sx={{ position: 'relative', zIndex: 1, my: compact ? 1.5 : 3 }}>
        <Box
          aria-hidden="true"
          sx={{
            width: 44,
            height: 2,
            bgcolor: '#A7F3D0',
            mb: compact ? 1.5 : 2.5,
          }}
        />
        <Typography
          sx={{
            fontFamily: SERIF_FONT,
            fontSize: compact ? '1.5rem' : { xs: '2rem', sm: '2.35rem' },
            fontWeight: 600,
            lineHeight: 1.12,
            letterSpacing: '-0.02em',
            color: SHEET_WHITE,
            mb: 1.5,
          }}
        >
          {item.title}
        </Typography>
        {!compact && item.subtitle && (
          <Typography
            sx={{
              fontFamily: SANS_FONT,
              fontSize: '0.88rem',
              lineHeight: 1.55,
              color: 'rgba(236, 253, 245, 0.82)',
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {item.subtitle}
          </Typography>
        )}
      </Box>

      {/* Bottom colophon */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          pt: 2,
          borderTop: '1px solid rgba(255, 255, 255, 0.14)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 2,
        }}
      >
        <Box>
          <Typography
            sx={{
              fontFamily: SANS_FONT,
              fontSize: '0.75rem',
              color: 'rgba(209, 250, 229, 0.78)',
            }}
          >
            {item.team.find((m) => m.status === 'active')?.name ||
              item.organizerName ||
              'FoodNerve Research Desk'}
          </Typography>
          <Typography
            sx={{
              fontFamily: SANS_FONT,
              fontSize: '0.72rem',
              color: 'rgba(255, 255, 255, 0.65)',
              mt: 0.25,
            }}
          >
            {chapterCount > 0
              ? `${chapterCount} ${item.tier === 'book' ? 'chapters' : 'milestones'} in progress`
              : 'Primary-source research'}
          </Typography>
        </Box>
        {activeCount > 0 && (
          <Typography
            sx={{
              fontFamily: SANS_FONT,
              fontSize: '0.72rem',
              fontWeight: 600,
              color: '#D1FAE5',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {activeCount} on desk
          </Typography>
        )}
      </Box>
    </Box>
  );
}

export interface BooksAndProjectsViewProps {
  mode: 'books' | 'all';
  items: BookOrProjectRecord[];
}

export default function BooksAndProjectsView({ mode, items }: BooksAndProjectsViewProps) {
  const [selectedTier, setSelectedTier] = useState<FilterTabKey>('all');

  const featuredItem = useMemo(() => {
    if (items.length === 0) return null;
    return items.find((item) => item.isFeatured) || items[0];
  }, [items]);

  const otherBooks = useMemo(() => {
    if (!featuredItem) return [];
    return items.filter((item) => item.id !== featuredItem.id);
  }, [items, featuredItem]);

  const tierCounts = useMemo(() => {
    const counts: Record<FilterTabKey, number> = {
      all: items.length,
      book: 0,
      initiative: 0,
      innovation: 0,
      venture: 0,
    };
    for (const item of items) {
      counts[item.tier] = (counts[item.tier] || 0) + 1;
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedTier === 'all') return items;
    return items.filter((item) => item.tier === selectedTier);
  }, [items, selectedTier]);

  const featuredActiveTeam = featuredItem
    ? featuredItem.team.filter((m) => m.status === 'active').length
    : 0;
  const featuredMappedStories = featuredItem ? extractMappedStoriesCount(featuredItem) : null;
  const featuredTotalSources = featuredItem
    ? featuredItem.chapters.reduce((sum, ch) => sum + (ch.sourcesCount || 0), 0)
    : 0;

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
      {/* 1. EDITORIAL HERO & FEATURED WORK */}
      <Container maxWidth="lg">
        <Box sx={{ mb: { xs: 5, md: 7 }, maxWidth: '68ch' }}>
          <Stack direction="row" spacing={1.25} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 2 }}>
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1.5,
                py: 0.5,
                borderRadius: '999px',
                bgcolor: FOREST_WASH,
                border: `1px solid ${FOREST_BORDER}`,
                color: FOREST_DEEP,
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
            >
              <BookOpen size={14} />
              <span>{mode === 'books' ? 'FoodNerve Books' : 'FoodNerve Books & Projects'}</span>
            </Box>
            {mode === 'all' && (
              <Link href="/books" style={{ textDecoration: 'none' }}>
                <Typography
                  component="span"
                  sx={{
                    fontFamily: SANS_FONT,
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: FOREST,
                    '&:hover': { textDecoration: 'underline' },
                  }}
                >
                  Open the dedicated Books shelf
                </Typography>
              </Link>
            )}
          </Stack>

          <Typography
            component="h1"
            sx={{
              fontFamily: SERIF_FONT,
              fontSize: { xs: '2.15rem', sm: '2.85rem', md: '3.35rem' },
              fontWeight: 600,
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              color: SLATE_INK,
              mb: 2,
            }}
          >
            {mode === 'books'
              ? 'We do the hard primary-source research so you don’t have to.'
              : 'Books and projects built in the open.'}
          </Typography>

          <Typography
            sx={{
              fontFamily: SANS_FONT,
              fontSize: { xs: '1.02rem', md: '1.12rem' },
              lineHeight: 1.7,
              color: SECONDARY_INK,
              maxWidth: '64ch',
            }}
          >
            {mode === 'books'
              ? 'Every FoodNerve book investigates one urgent human question through primary interviews, regional evidence, and open progress tracking before copies reach families, schools, and campuses.'
              : 'Explore our primary-source books alongside the initiatives, innovations, and ventures growing out of FoodNerve Society. No login wall and no hidden ledger.'}
          </Typography>
        </Box>

        {/* FEATURED EDITION / FLAGSHIP SPOTLIGHT */}
        {featuredItem ? (
          <Box
            component="section"
            aria-label={`Featured ${TIER_LABEL[featuredItem.tier].toLowerCase()}: ${featuredItem.title}`}
            sx={{
              bgcolor: SHEET_WHITE,
              border: `1px solid ${HAIRLINE}`,
              borderRadius: '20px',
              p: { xs: 3, sm: 4.5, md: 5.5 },
              mb: { xs: 6, md: 8 },
              boxShadow: '0 12px 32px -20px rgba(15, 23, 42, 0.12)',
            }}
          >
            <Grid container spacing={{ xs: 4, md: 6 }} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 12, md: 5 }}>
                <BookMonographCover item={featuredItem} />
              </Grid>

              <Grid size={{ xs: 12, md: 7 }}>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 2.25 }}>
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
                    {featuredItem.originTag || `Flagship ${TIER_LABEL[featuredItem.tier]}`}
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
                    {getStatusLabel(featuredItem.status, featuredItem.tier)}
                  </Box>
                </Stack>

                <Typography
                  component="h2"
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: { xs: '1.95rem', sm: '2.5rem', md: '2.85rem' },
                    fontWeight: 600,
                    lineHeight: 1.12,
                    letterSpacing: '-0.02em',
                    color: SLATE_INK,
                    mb: 1.5,
                  }}
                >
                  {featuredItem.title}
                </Typography>

                {featuredItem.subtitle && (
                  <Typography
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontSize: { xs: '1.08rem', md: '1.2rem' },
                      lineHeight: 1.55,
                      color: SLATE_INK,
                      opacity: 0.88,
                      mb: 2,
                      maxWidth: '62ch',
                    }}
                  >
                    {featuredItem.subtitle}
                  </Typography>
                )}

                <Typography
                  sx={{
                    fontFamily: SANS_FONT,
                    fontSize: '0.98rem',
                    lineHeight: 1.72,
                    color: SECONDARY_INK,
                    mb: 3.5,
                    maxWidth: '66ch',
                  }}
                >
                  {featuredItem.description}
                </Typography>

                {/* Live non-monetary trust ledger strip */}
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' },
                    gap: 2,
                    py: 2.25,
                    px: 2.5,
                    mb: 3.5,
                    borderRadius: '14px',
                    bgcolor: PAPER_GROUND,
                    border: `1px solid ${HAIRLINE}`,
                  }}
                >
                  <Box>
                    <Typography
                      sx={{
                        fontFamily: SERIF_FONT,
                        fontSize: '1.55rem',
                        fontWeight: 600,
                        color: SLATE_INK,
                        lineHeight: 1.1,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {featuredItem.chapters.length}
                    </Typography>
                    <Typography sx={{ fontSize: '0.8rem', color: SECONDARY_INK, mt: 0.4 }}>
                      {featuredItem.tier === 'book' ? 'Chapters mapped' : 'Open milestones'}
                    </Typography>
                  </Box>

                  <Box>
                    <Typography
                      sx={{
                        fontFamily: SERIF_FONT,
                        fontSize: '1.55rem',
                        fontWeight: 600,
                        color: SLATE_INK,
                        lineHeight: 1.1,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {featuredMappedStories ?? (featuredTotalSources || Math.max(featuredItem.totalPledges, featuredItem.backerCount))}
                    </Typography>
                    <Typography sx={{ fontSize: '0.8rem', color: SECONDARY_INK, mt: 0.4 }}>
                      {featuredMappedStories
                        ? 'Real stories being mapped'
                        : featuredTotalSources > 0
                          ? 'Primary sources verified'
                          : 'Community pledges'}
                    </Typography>
                  </Box>

                  <Box sx={{ gridColumn: { xs: 'span 2', sm: 'auto' } }}>
                    <Typography
                      sx={{
                        fontFamily: SERIF_FONT,
                        fontSize: '1.55rem',
                        fontWeight: 600,
                        color: SLATE_INK,
                        lineHeight: 1.1,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {featuredActiveTeam}
                    </Typography>
                    <Typography sx={{ fontSize: '0.8rem', color: SECONDARY_INK, mt: 0.4 }}>
                      {featuredItem.tier === 'book' ? 'Active researchers on desk' : 'Active builders on team'}
                    </Typography>
                  </Box>
                </Box>

                {/* Direct Action Buttons (zero decorative arrows) */}
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <Button
                    component={Link}
                    href={getDetailHref(featuredItem)}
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
                      py: 1.35,
                      borderRadius: '10px',
                      '&:hover': { bgcolor: FOREST_DEEP },
                    }}
                  >
                    {featuredItem.tier === 'book' ? 'Explore Chapters & Team' : 'Explore Milestones & Team'}
                  </Button>

                  <Button
                    component={Link}
                    href={getSupportHref(featuredItem)}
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
                      py: 1.35,
                      borderRadius: '10px',
                      '&:hover': {
                        borderColor: FOREST,
                        bgcolor: FOREST_WASH,
                        color: FOREST_DEEP,
                      },
                    }}
                  >
                    {featuredItem.tier === 'book' ? 'Reserve or Sponsor Copies' : 'Support This Project'}
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </Box>
        ) : (
          <Box
            sx={{
              bgcolor: SHEET_WHITE,
              border: `1px solid ${HAIRLINE}`,
              borderRadius: '18px',
              p: { xs: 3.5, md: 5 },
              mb: 7,
              maxWidth: '68ch',
            }}
          >
            <Typography
              component="h2"
              sx={{
                fontFamily: SERIF_FONT,
                fontSize: '1.65rem',
                fontWeight: 600,
                color: SLATE_INK,
                mb: 1.25,
              }}
            >
              Our editorial shelf is being prepared
            </Typography>
            <Typography sx={{ color: SECONDARY_INK, lineHeight: 1.7, mb: 2.5 }}>
              FoodNerve publishes primary-source books and community-led projects directly from our
              research desk and Society working groups. Check back shortly or explore our ongoing
              Writers Residency.
            </Typography>
            <Button
              component={Link}
              href="/writers"
              variant="outlined"
              sx={{
                borderColor: FOREST,
                color: FOREST_DEEP,
                fontWeight: 600,
                textTransform: 'none',
                borderRadius: '10px',
              }}
            >
              Explore the Writers Residency
            </Button>
          </Box>
        )}

        {/* 2. FOUR-STAGE KNOWLEDGE LIFECYCLE STRIP */}
        <Box
          component="section"
          aria-label="How FoodNerve books move from research to public impact"
          sx={{ mb: { xs: 7, md: 9 } }}
        >
          <Box sx={{ mb: 3, maxWidth: '64ch' }}>
            <Typography
              component="h2"
              sx={{
                fontFamily: SERIF_FONT,
                fontSize: { xs: '1.55rem', md: '1.9rem' },
                fontWeight: 600,
                color: SLATE_INK,
                letterSpacing: '-0.015em',
                mb: 0.75,
              }}
            >
              How every book moves from field research to lasting public tools
            </Typography>
            <Typography sx={{ fontSize: '0.96rem', color: SECONDARY_INK, lineHeight: 1.65 }}>
              A book is not the finish line. It is the verified bedrock for copies in schools,
              public masterclasses, and documentary work.
            </Typography>
          </Box>

          <Grid container spacing={2.25}>
            {LIFECYCLE_STAGES.map((stage) => {
              const IconComp = stage.icon;
              return (
                <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={stage.step}>
                  <Box
                    sx={{
                      height: '100%',
                      bgcolor: SHEET_WHITE,
                      border: `1px solid ${HAIRLINE}`,
                      borderRadius: '16px',
                      p: 2.75,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 1.25,
                    }}
                  >
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography
                        sx={{
                          fontFamily: SANS_FONT,
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          color: FOREST,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        Stage {stage.step}
                      </Typography>
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: '9px',
                          bgcolor: FOREST_WASH,
                          color: FOREST_DEEP,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <IconComp size={16} />
                      </Box>
                    </Stack>

                    <Typography
                      component="h3"
                      sx={{
                        fontFamily: SERIF_FONT,
                        fontSize: '1.15rem',
                        fontWeight: 600,
                        color: SLATE_INK,
                        lineHeight: 1.25,
                      }}
                    >
                      {stage.title}
                    </Typography>

                    <Typography
                      sx={{
                        fontSize: '0.88rem',
                        lineHeight: 1.62,
                        color: SECONDARY_INK,
                      }}
                    >
                      {stage.description}
                    </Typography>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        </Box>

        {/* 3A. MODE = 'books': MORE FOODNERVE BOOKS CATALOG */}
        {mode === 'books' && (
          <Box component="section" aria-label="More FoodNerve Books">
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'flex-end' },
                gap: 2,
                mb: 3,
                pb: 2,
                borderBottom: `1px solid ${HAIRLINE}`,
              }}
            >
              <Box>
                <Typography
                  component="h2"
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: { xs: '1.55rem', md: '1.9rem' },
                    fontWeight: 600,
                    color: SLATE_INK,
                    letterSpacing: '-0.015em',
                  }}
                >
                  More FoodNerve Books
                </Typography>
                <Typography sx={{ fontSize: '0.94rem', color: SECONDARY_INK, mt: 0.5 }}>
                  Additional books and bridge editions as they enter active research.
                </Typography>
              </Box>
              <Link href="/projects" style={{ textDecoration: 'none' }}>
                <Typography
                  component="span"
                  sx={{
                    fontFamily: SANS_FONT,
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    color: FOREST,
                    '&:hover': { textDecoration: 'underline' },
                  }}
                >
                  Browse all Books &amp; Projects
                </Typography>
              </Link>
            </Box>

            {otherBooks.length > 0 ? (
              <Grid container spacing={3}>
                {otherBooks.map((book) => (
                  <Grid size={{ xs: 12, md: 6 }} key={book.id}>
                    <BookOrProjectCard item={book} />
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Box
                sx={{
                  bgcolor: SHEET_WHITE,
                  border: `1px solid ${HAIRLINE}`,
                  borderRadius: '18px',
                  p: { xs: 3, sm: 4 },
                  display: 'flex',
                  flexDirection: { xs: 'column', md: 'row' },
                  justifyContent: 'space-between',
                  alignItems: { xs: 'flex-start', md: 'center' },
                  gap: 3,
                }}
              >
                <Box sx={{ maxWidth: '62ch' }}>
                  <Box
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.75,
                      px: 1.4,
                      py: 0.4,
                      borderRadius: '999px',
                      bgcolor: OCHRE_WASH,
                      border: `1px solid ${OCHRE_BORDER}`,
                      color: OCHRE_INK,
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      mb: 1.5,
                    }}
                  >
                    <Sparkles size={13} />
                    <span>Next in the FoodNerve pipeline</span>
                  </Box>
                  <Typography
                    component="h3"
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontSize: '1.35rem',
                      fontWeight: 600,
                      color: SLATE_INK,
                      mb: 1,
                    }}
                  >
                    Our desk is focused on one flagship edition at a time
                  </Typography>
                  <Typography sx={{ fontSize: '0.94rem', color: SECONDARY_INK, lineHeight: 1.68 }}>
                    We finish primary sourcing thoroughly before opening the next shelf slot. Our
                    upcoming bridge edition — exploring how young talent builds undeniable proof of
                    work in an AI world — will appear here once its research dossier opens.
                  </Typography>
                </Box>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ flexShrink: 0 }}>
                  <Button
                    component={Link}
                    href="/writers"
                    variant="contained"
                    disableElevation
                    sx={{
                      bgcolor: FOREST,
                      color: SHEET_WHITE,
                      fontFamily: SANS_FONT,
                      fontWeight: 600,
                      textTransform: 'none',
                      px: 2.5,
                      py: 1.15,
                      borderRadius: '10px',
                      '&:hover': { bgcolor: FOREST_DEEP },
                    }}
                  >
                    Apply to the Writers Residency
                  </Button>
                </Stack>
              </Box>
            )}
          </Box>
        )}

        {/* 3B. MODE = 'all': UNIFIED BOOKS & PROJECTS CATALOG WITH TIER TABS */}
        {mode === 'all' && (
          <Box component="section" aria-label="All Books and Projects">
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', md: 'flex-end' },
                gap: 2.5,
                mb: 3.5,
                pb: 2.5,
                borderBottom: `1px solid ${HAIRLINE}`,
              }}
            >
              <Box>
                <Typography
                  component="h2"
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: { xs: '1.6rem', md: '2rem' },
                    fontWeight: 600,
                    color: SLATE_INK,
                    letterSpacing: '-0.015em',
                  }}
                >
                  Explore by tier
                </Typography>
                <Typography sx={{ fontSize: '0.95rem', color: SECONDARY_INK, mt: 0.5 }}>
                  Filter across primary-source books, community initiatives, technical innovations,
                  and operating ventures.
                </Typography>
              </Box>

              {/* Interactive Tier Filter Tabs */}
              <Box
                role="tablist"
                aria-label="Filter Books and Projects by tier"
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 1,
                }}
              >
                {TIER_TABS.map((tab) => {
                  const active = selectedTier === tab.key;
                  const count = tierCounts[tab.key];
                  return (
                    <Button
                      key={tab.key}
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedTier(tab.key)}
                      sx={{
                        fontFamily: SANS_FONT,
                        fontSize: '0.86rem',
                        fontWeight: 600,
                        textTransform: 'none',
                        px: 2,
                        py: 0.85,
                        borderRadius: '999px',
                        border: `1px solid ${active ? FOREST : HAIRLINE}`,
                        bgcolor: active ? FOREST : SHEET_WHITE,
                        color: active ? SHEET_WHITE : SLATE_INK,
                        transition: 'background-color 0.2s, border-color 0.2s, color 0.2s',
                        '&:hover': {
                          bgcolor: active ? FOREST_DEEP : FOREST_WASH,
                          borderColor: FOREST,
                          color: active ? SHEET_WHITE : FOREST_DEEP,
                        },
                      }}
                    >
                      <span>{tab.label}</span>
                      <Box
                        component="span"
                        sx={{
                          ml: 1,
                          px: 0.85,
                          py: 0.1,
                          borderRadius: '999px',
                          fontSize: '0.74rem',
                          fontVariantNumeric: 'tabular-nums',
                          bgcolor: active ? 'rgba(255, 255, 255, 0.2)' : '#F1F5F9',
                          color: active ? SHEET_WHITE : SECONDARY_INK,
                        }}
                      >
                        {count}
                      </Box>
                    </Button>
                  );
                })}
              </Box>
            </Box>

            {filteredItems.length > 0 ? (
              <Grid container spacing={3}>
                {filteredItems.map((item) => (
                  <Grid size={{ xs: 12, md: 6 }} key={item.id}>
                    <BookOrProjectCard item={item} />
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Box
                sx={{
                  bgcolor: SHEET_WHITE,
                  border: `1px solid ${HAIRLINE}`,
                  borderRadius: '18px',
                  p: { xs: 3.5, md: 5 },
                }}
              >
                <Grid container spacing={3} sx={{ alignItems: 'center' }}>
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Box
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.75,
                        px: 1.4,
                        py: 0.4,
                        borderRadius: '999px',
                        bgcolor: FOREST_WASH,
                        border: `1px solid ${FOREST_BORDER}`,
                        color: FOREST_DEEP,
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        mb: 1.75,
                      }}
                    >
                      <Compass size={14} />
                      <span>
                        No public {TIER_TABS.find((t) => t.key === selectedTier)?.label.toLowerCase()} published yet
                      </span>
                    </Box>

                    <Typography
                      component="h3"
                      sx={{
                        fontFamily: SERIF_FONT,
                        fontSize: { xs: '1.4rem', md: '1.65rem' },
                        fontWeight: 600,
                        color: SLATE_INK,
                        mb: 1.25,
                      }}
                    >
                      How new Initiatives, Innovations, and Ventures launch at FoodNerve
                    </Typography>

                    <Typography
                      sx={{
                        fontSize: '0.96rem',
                        lineHeight: 1.72,
                        color: SECONDARY_INK,
                        maxWidth: '64ch',
                      }}
                    >
                      We do not post placeholder projects. Every public Initiative, Innovation, and
                      Venture originates inside FoodNerve Society — beginning in the Meet Daily
                      Spark, tested through the 25-Question Crucible, and cleared by community
                      gatekeepers before opening here for public collaboration and non-money
                      support.
                    </Typography>
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <Stack spacing={1.5}>
                      <Button
                        onClick={() => setSelectedTier('all')}
                        variant="contained"
                        disableElevation
                        sx={{
                          bgcolor: FOREST,
                          color: SHEET_WHITE,
                          fontFamily: SANS_FONT,
                          fontWeight: 600,
                          textTransform: 'none',
                          py: 1.2,
                          borderRadius: '10px',
                          '&:hover': { bgcolor: FOREST_DEEP },
                        }}
                      >
                        View all active Books &amp; Projects
                      </Button>

                      <Button
                        component={Link}
                        href="/join"
                        variant="outlined"
                        sx={{
                          borderColor: '#CBD5E1',
                          color: SLATE_INK,
                          fontFamily: SANS_FONT,
                          fontWeight: 600,
                          textTransform: 'none',
                          py: 1.2,
                          borderRadius: '10px',
                          '&:hover': {
                            borderColor: FOREST,
                            bgcolor: FOREST_WASH,
                            color: FOREST_DEEP,
                          },
                        }}
                      >
                        Join FoodNerve Society
                      </Button>
                    </Stack>
                  </Grid>
                </Grid>
              </Box>
            )}
          </Box>
        )}
      </Container>
    </Box>
  );
}

function BookOrProjectCard({ item }: { item: BookOrProjectRecord }) {
  const activeTeamCount = item.team.filter((m) => m.status === 'active').length;
  const detailHref = getDetailHref(item);
  const supportHref = getSupportHref(item);

  return (
    <Box
      component="article"
      sx={{
        height: '100%',
        bgcolor: SHEET_WHITE,
        border: `1px solid ${HAIRLINE}`,
        borderRadius: '18px',
        p: { xs: 2.75, sm: 3.5 },
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 2.5,
      }}
    >
      <Box>
        <Box sx={{ mb: 2.5 }}>
          <BookMonographCover item={item} compact />
        </Box>

        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mb: 1.5 }}>
          <Box
            sx={{
              px: 1.35,
              py: 0.35,
              borderRadius: '999px',
              bgcolor: item.tier === 'book' ? OCHRE_WASH : FOREST_WASH,
              border: `1px solid ${item.tier === 'book' ? OCHRE_BORDER : FOREST_BORDER}`,
              color: item.tier === 'book' ? OCHRE_INK : FOREST_DEEP,
              fontSize: '0.76rem',
              fontWeight: 600,
            }}
          >
            {TIER_LABEL[item.tier]}
          </Box>
          <Box
            sx={{
              px: 1.35,
              py: 0.35,
              borderRadius: '999px',
              bgcolor: '#F8FAFC',
              border: `1px solid ${HAIRLINE}`,
              color: SECONDARY_INK,
              fontSize: '0.76rem',
              fontWeight: 600,
            }}
          >
            {getStatusLabel(item.status, item.tier)}
          </Box>
        </Stack>

        <Typography
          component="h3"
          sx={{
            fontFamily: SERIF_FONT,
            fontSize: '1.5rem',
            fontWeight: 600,
            lineHeight: 1.2,
            color: SLATE_INK,
            mb: 1,
          }}
        >
          {item.title}
        </Typography>

        <Typography
          sx={{
            fontSize: '0.93rem',
            lineHeight: 1.65,
            color: SECONDARY_INK,
            mb: 2.25,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {item.subtitle || item.description}
        </Typography>

        {/* Accepted non-money support chips */}
        {item.contributionTypes.length > 0 && (
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', mb: 2 }}>
            {item.contributionTypes.slice(0, 4).map((ctype) => (
              <Box
                key={ctype}
                sx={{
                  px: 1.2,
                  py: 0.3,
                  borderRadius: '8px',
                  bgcolor: PAPER_GROUND,
                  border: `1px solid ${HAIRLINE}`,
                  fontSize: '0.74rem',
                  fontWeight: 500,
                  color: MUTED_INK,
                }}
              >
                {CONTRIBUTION_LABELS[ctype]}
              </Box>
            ))}
          </Stack>
        )}
      </Box>

      <Box>
        {/* Discrete counts row (zero middle dots) */}
        <Stack
          direction="row"
          spacing={2.5}
          useFlexGap
          sx={{
            alignItems: 'center',
            flexWrap: 'wrap',
            pt: 2,
            pb: 2.25,
            borderTop: `1px solid ${HAIRLINE}`,
            color: SECONDARY_INK,
            fontSize: '0.82rem',
          }}
        >
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <Layers size={14} color={FOREST} />
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              {item.chapters.length} {item.tier === 'book' ? 'chapters' : 'milestones'}
            </span>
          </Stack>
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <Users size={14} color={FOREST} />
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              {activeTeamCount} active on desk
            </span>
          </Stack>
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
          <Button
            component={Link}
            href={detailHref}
            variant="contained"
            disableElevation
            fullWidth
            sx={{
              bgcolor: FOREST,
              color: SHEET_WHITE,
              fontFamily: SANS_FONT,
              fontWeight: 600,
              fontSize: '0.88rem',
              textTransform: 'none',
              py: 1.1,
              borderRadius: '10px',
              '&:hover': { bgcolor: FOREST_DEEP },
            }}
          >
            {item.tier === 'book' ? 'Open Book Dossier' : 'Open Project Dossier'}
          </Button>
          <Button
            component={Link}
            href={supportHref}
            variant="outlined"
            fullWidth
            sx={{
              borderColor: '#CBD5E1',
              color: SLATE_INK,
              fontFamily: SANS_FONT,
              fontWeight: 600,
              fontSize: '0.88rem',
              textTransform: 'none',
              py: 1.1,
              borderRadius: '10px',
              '&:hover': {
                borderColor: FOREST,
                bgcolor: FOREST_WASH,
                color: FOREST_DEEP,
              },
            }}
          >
            {item.tier === 'book' ? 'Reserve Copies' : 'Pledge Support'}
          </Button>
        </Stack>
      </Box>
    </Box>
  );
}
