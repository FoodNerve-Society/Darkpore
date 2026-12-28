'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Box, Button, Container, Grid, Stack, Typography, keyframes } from '@mui/material';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { plusJakartaSans } from '@/theme/fonts';
import type {
  BookOrProjectRecord,
  BookOrProjectStatus,
  BookOrProjectTier,
} from '@/lib/actions/booksAndProjects';

// Minimal Daylight Editorial palette
const PAPER_GROUND = '#FAFBF9';
const SHEET_WHITE = '#FFFFFF';
const SLATE_INK = '#0F172A';
const SECONDARY_INK = '#475569';
const MUTED_INK = '#64748B';
const FOREST_DEEP = '#064E3B';
const FOREST_WASH = '#ECFDF5';
const HAIRLINE = '#E2E8F0';
const SOFT_HAIRLINE = '#EDF2F0';

// Twilight-and-sunrise accents sampled from the flagship cover artwork
const SUNRISE_GOLD = '#F5B971';
const SUNRISE_SOFT = '#F8D4A2';
const IVORY_INK = '#FAF7F2';

import {
  resolveBookPresentation,
  useBookTypewriter,
  type BookCardTheme,
  type BookTypewriterSlide,
} from './useBookTypewriter';
import { getBookReleaseStage } from './bookStageHelpers';

const SERIF_FONT = 'var(--font-source-serif), Georgia, serif';
const SANS_FONT = plusJakartaSans.style.fontFamily;

const cursorBlink = keyframes`
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
`;

type FilterTabKey = 'all' | BookOrProjectTier;

const TIER_TABS: Array<{ key: FilterTabKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'book', label: 'Books' },
  { key: 'initiative', label: 'Initiatives' },
  { key: 'innovation', label: 'Innovations' },
  { key: 'venture', label: 'Ventures' },
];

const HOW_WE_CREATE_STEPS = [
  {
    step: '01',
    title: 'Start with a real question',
    description: 'Members bring an urgent problem into FoodNerve Society and test it with others.',
  },
  {
    step: '02',
    title: 'Pass the 25-question check',
    description: 'Every idea faces hard questions and community review before a team forms.',
  },
  {
    step: '03',
    title: 'Gather proof in the open',
    description: 'Teams talk to real people, verify facts, and log progress anyone can inspect.',
  },
  {
    step: '04',
    title: 'Publish for everyone',
    description: 'Finished work grows into public books, classes, tools, and live projects.',
  },
];

const UNWRITTEN_ARTIFACTS = [
  {
    id: 'art-dossier',
    kind: 'dossier' as const,
    tag: 'OPEN SLOT',
    title: 'Your question could be Volume 02.',
    footer: 'FoodNerve Press · Pitch Desk',
  },
  {
    id: 'art-monograph',
    kind: 'monograph' as const,
    tag: 'VOL. 02',
    title: 'Untitled Edition',
    footer: 'Soft-Cover Proof',
  },
  {
    id: 'art-blueprint',
    kind: 'blueprint' as const,
    tag: 'PROJECT',
    title: 'Field Build Blueprint',
    footer: '25-Question Check',
  },
];

const TIER_LABEL: Record<BookOrProjectTier, string> = {
  book: 'Book',
  initiative: 'Initiative',
  innovation: 'Innovation',
  venture: 'Venture',
};

function getStatusLabel(status: BookOrProjectStatus, tier: BookOrProjectTier): string {
  if (String(status) === 'planning') return 'Still in planning';
  if (status === 'completed') return tier === 'book' ? 'Published edition' : 'Completed';
  if (status === 'funding') return 'Seeking support';
  return tier === 'book' ? 'In active research' : 'Active deployment';
}

function getDetailHref(item: BookOrProjectRecord): string {
  return item.tier === 'book' ? `/books/${item.slug}` : `/projects/${item.slug}`;
}

function BookMonographCover({
  item,
  compact = false,
  theme,
  coverArtUrl,
}: {
  item: BookOrProjectRecord;
  compact?: boolean;
  theme?: BookCardTheme;
  coverArtUrl?: string | null;
}) {
  const presentation = resolveBookPresentation(item.slug, item.title, item.imageUrl);
  const resolvedCover = coverArtUrl !== undefined ? coverArtUrl : presentation.coverUrl;
  const resolvedTheme = theme || presentation.theme;
  const stageInfo = getBookReleaseStage({ status: item.status, launchDate: item.launchDate });
  const isPlanning = stageInfo.stage === 'planning';
  const chapterCount = item.chapters.length;
  const activeCount = item.team.filter((m) => m.status === 'active').length;
  const leadName =
    item.team.find((m) => m.status === 'active')?.name ||
    item.organizerName ||
    'FoodNerve Research Desk';

  if (resolvedCover) {
    return (
      <Box
        className="book-cover-lift"
        aria-label={`${item.title} soft-cover edition`}
        sx={{
          position: 'relative',
          width: '100%',
          aspectRatio: compact ? '4 / 3' : '3 / 4',
          maxWidth: compact ? '100%' : { xs: 232, sm: 256, md: 276 },
          mx: 'auto',
          borderRadius: compact ? '4px 14px 14px 4px' : '4px 16px 16px 4px',
          overflow: 'hidden',
          bgcolor: resolvedTheme.coverBase,
          boxShadow: compact
            ? '0 14px 30px -14px rgba(15, 23, 42, 0.34)'
            : '0 34px 66px -18px rgba(10, 14, 22, 0.58), 0 14px 28px -10px rgba(10, 14, 22, 0.34)',
          border: '1px solid rgba(255, 245, 232, 0.18)',
          transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.45s ease',
        }}
      >
        <Box
          component="img"
          src={resolvedCover}
          alt={item.title}
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: presentation.coverObjectPosition,
            display: 'block',
          }}
        />

        {/* Subtle cover-matched gradient at top & bottom so cover lettering stays crisp */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            background: resolvedTheme.coverScrim,
          }}
        />

        {/* Soft-cover spine shadow + binding crease */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: compact ? 13 : 16,
            background:
              'linear-gradient(90deg, rgba(0,0,0,0.44) 0%, rgba(0,0,0,0.16) 72%, rgba(255,255,255,0.08) 100%)',
            zIndex: 2,
          }}
        />
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: compact ? 13 : 16,
            width: '1px',
            bgcolor: 'rgba(255, 255, 255, 0.24)',
            zIndex: 2,
          }}
        />

        <Box
          sx={{
            position: 'relative',
            zIndex: 3,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            textAlign: 'center',
            p: compact ? 2.25 : { xs: 2.5, sm: 3 },
            pl: compact ? 3 : { xs: 3.25, sm: 3.75 },
          }}
        >
          <Box sx={{ width: '100%' }}>
            <Typography
              sx={{
                fontFamily: SANS_FONT,
                fontSize: compact ? '0.58rem' : '0.62rem',
                fontWeight: 700,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: resolvedTheme.accentSoft,
                mb: 0.7,
              }}
            >
              FoodNerve Press
            </Typography>
            <Typography
              sx={{
                fontFamily: SERIF_FONT,
                fontSize: compact ? '1.35rem' : { xs: '1.78rem', sm: '2.05rem' },
                fontWeight: 600,
                lineHeight: 1.04,
                letterSpacing: '-0.02em',
                color: resolvedTheme.ink,
                mx: 'auto',
                maxWidth: '12ch',
              }}
            >
              {item.title}
            </Typography>
          </Box>

          <Typography
            sx={{
              fontFamily: SANS_FONT,
              fontSize: '0.62rem',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'rgba(253, 248, 244, 0.86)',
            }}
          >
            {item.tier === 'book'
              ? getBookReleaseStage({ status: item.status, launchDate: item.launchDate })
                  .coverFooter
              : TIER_LABEL[item.tier]}
          </Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box
      className="book-cover-lift"
      aria-label={`${item.title} soft-cover edition`}
      sx={{
        position: 'relative',
        width: '100%',
        aspectRatio: compact ? '4 / 3' : '3 / 4',
        maxWidth: compact ? '100%' : { xs: 232, sm: 256, md: 276 },
        mx: 'auto',
        borderRadius: compact ? '4px 14px 14px 4px' : '4px 16px 16px 4px',
        background: resolvedTheme.barGradient,
        color: resolvedTheme.ink,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        p: compact ? 3 : 3.25,
        pl: compact ? 4 : 4.25,
        boxShadow: compact
          ? '0 14px 30px -14px rgba(15, 23, 42, 0.36)'
          : '0 32px 60px -18px rgba(10, 14, 22, 0.54)',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.45s ease',
      }}
    >
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: 0,
          background: resolvedTheme.glowGradient,
          pointerEvents: 'none',
        }}
      />
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: compact ? 13 : 16,
          bgcolor: 'rgba(0, 0, 0, 0.22)',
        }}
      />
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: compact ? 13 : 16,
          width: '1px',
          bgcolor: 'rgba(255, 255, 255, 0.18)',
        }}
      />

      <Typography
        sx={{
          position: 'relative',
          zIndex: 1,
          fontFamily: SANS_FONT,
          fontSize: '0.66rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          color: resolvedTheme.accentSoft,
          letterSpacing: '0.14em',
        }}
      >
        {item.originTag || 'FoodNerve Press'}
      </Typography>

      <Box sx={{ position: 'relative', zIndex: 1, my: 2 }}>
        <Box
          aria-hidden="true"
          sx={{
            width: 30,
            height: 1.5,
            bgcolor: resolvedTheme.accentSoft,
            opacity: 0.65,
            mb: 1.75,
          }}
        />
        <Typography
          sx={{
            fontFamily: SERIF_FONT,
            fontSize: compact ? '1.4rem' : '1.85rem',
            fontWeight: 500,
            lineHeight: 1.12,
            letterSpacing: '-0.02em',
            color: resolvedTheme.ink,
          }}
        >
          {item.title}
        </Typography>
      </Box>

      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          pt: 1.5,
          borderTop: '1px solid rgba(255, 255, 255, 0.14)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 1.5,
        }}
      >
        <Typography
          sx={{
            fontFamily: SANS_FONT,
            fontSize: '0.68rem',
            fontWeight: 700,
            letterSpacing: isPlanning ? '0.08em' : '0.02em',
            textTransform: isPlanning ? 'uppercase' : 'none',
            color: isPlanning ? resolvedTheme.accentSoft : resolvedTheme.ink,
            opacity: isPlanning ? 0.95 : 0.82,
          }}
        >
          {isPlanning ? stageInfo.badgeLabel : item.tier === 'book' ? stageInfo.coverFooter : leadName}
        </Typography>
        {!isPlanning && (chapterCount > 0 || activeCount > 0) && (
          <Typography
            sx={{
              fontFamily: SANS_FONT,
              fontSize: '0.68rem',
              color: resolvedTheme.accentSoft,
              opacity: 0.85,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {chapterCount > 0 ? `${chapterCount} ch.` : `${activeCount} on desk`}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function cleanDashes(text: string): string {
  return text.replace(/\s+[—–]\s+/g, ', ').replace(/[—–]/g, ', ');
}

/**
 * Half-height rounded dark card with the full-height soft-cover book anchored
 * inside the bottom edge and rising proudly above the top edge, themed directly
 * from each book's cover art.
 */
function ProtrudingFlagshipBookCard({
  item,
  index = 0,
}: {
  item: BookOrProjectRecord;
  index?: number;
}) {
  const presentation = useMemo(
    () => resolveBookPresentation(item.slug, item.title, item.imageUrl, index),
    [item.slug, item.title, item.imageUrl, index]
  );
  const theme = presentation.theme;

  const slides = useMemo<BookTypewriterSlide[]>(() => {
    if (presentation.slides) return presentation.slides;
    const chapterSlides = item.chapters
      .filter((c) => Boolean(c.question?.trim()))
      .slice(0, 4)
      .map((c, idx) => ({
        main: cleanDashes(c.title),
        question: c.question,
        cta: ['Find out', 'See why', 'Look closer', 'Check now'][idx % 4],
      }));
    if (chapterSlides.length > 0) return chapterSlides;
    return [
      {
        main: cleanDashes(item.subtitle || item.description),
        question: 'What happens when we test what everyone assumes?',
        cta: 'Find out',
      },
    ];
  }, [item, presentation.slides]);

  const [isPaused, setIsPaused] = useState(false);
  const isPlanning = String(item.status) === 'planning';
  // Gently stagger typewriter start across stacked books so they breathe naturally instead of ticking in lockstep
  const { slideIndex, activeSlide, visibleMainText } = useBookTypewriter(
    slides,
    isPaused,
    index * 450
  );

  return (
    <Box
      component={Link}
      href={getDetailHref(item)}
      aria-label={`Open ${item.title}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      sx={{
        display: 'block',
        textDecoration: 'none',
        position: 'relative',
        mt: { xs: 11, md: index === 0 ? 19 : 21 },
        mb: { xs: 5, md: 6 },
        cursor: 'pointer',
        '&:hover .flagship-bar': {
          borderColor: theme.hoverBorder,
          boxShadow: theme.hoverShadow,
        },
        '&:hover .book-cover-lift': {
          transform: 'translateY(-7px)',
        },
        '&:hover .one-word-cta': {
          bgcolor: theme.accent,
          color: theme.ctaInk,
          transform: 'translateY(-1px)',
        },
        '&:focus-visible': {
          outline: 'none',
        },
        '&:focus-visible .flagship-bar': {
          outline: `2px solid ${theme.accent}`,
          outlineOffset: 4,
        },
      }}
    >
      {/* Half-height rounded themed bar; book rests cleanly inside the bottom edge */}
      <Box
        className="flagship-bar"
        sx={{
          position: 'relative',
          borderRadius: { xs: '30px', md: '36px' },
          background: theme.barGradient,
          border: `1px solid ${theme.border}`,
          boxShadow:
            '0 28px 60px -24px rgba(15, 23, 42, 0.46), 0 10px 24px -12px rgba(15, 23, 42, 0.24)',
          minHeight: { xs: 'auto', md: 204 },
          px: { xs: 3, sm: 4.5, md: 5.5 },
          py: { xs: 3.5, sm: 4, md: 3.5 },
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'center', md: 'flex-end' },
          gap: { xs: 3.25, md: 5.5 },
          overflow: 'visible',
          transition: 'border-color 0.3s ease, box-shadow 0.4s ease',
        }}
      >
        {/* Clipped cover-derived ambient glow inside the rounded card edges */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              background: theme.glowGradient,
            }}
          />
        </Box>

        {/* Full-height soft-cover book anchored INSIDE the bottom edge and rising out the top */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 2,
            flexShrink: 0,
            width: { xs: '100%', md: 276 },
            mt: { xs: -12, md: -22 },
            mb: 0,
          }}
        >
          <BookMonographCover
            item={item}
            theme={theme}
            coverArtUrl={presentation.coverUrl}
          />
        </Box>

        {/* Right half-height stage: Typewriter Main Text + Synced Sub-Question + Synced Verb Button */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minWidth: 0,
            width: '100%',
            alignSelf: { xs: 'stretch', md: 'center' },
            display: 'flex',
            flexDirection: { xs: 'column', lg: 'row' },
            alignItems: { xs: 'flex-start', lg: 'center' },
            justifyContent: 'space-between',
            gap: { xs: 2.5, lg: 4 },
          }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {isPlanning && (
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.8,
                  mb: 1.25,
                  px: 1.4,
                  py: 0.4,
                  borderRadius: '999px',
                  border: `1px solid ${theme.border}`,
                  bgcolor: 'rgba(255, 255, 255, 0.06)',
                }}
              >
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    bgcolor: theme.accent,
                  }}
                />
                <Typography
                  sx={{
                    fontFamily: SANS_FONT,
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: theme.accentSoft,
                    lineHeight: 1.2,
                  }}
                >
                  Still in planning
                </Typography>
              </Box>
            )}
            <Typography
              component="h2"
              aria-live="polite"
              sx={{
                fontFamily: SERIF_FONT,
                fontSize: { xs: '1.42rem', sm: '1.68rem', md: '1.82rem' },
                fontWeight: 500,
                lineHeight: 1.24,
                letterSpacing: '-0.02em',
                color: theme.ink,
                minHeight: { xs: '4.4rem', sm: '4.2rem', md: '4.6rem' },
                mb: 1.15,
              }}
            >
              {visibleMainText}
              <Box
                component="span"
                aria-hidden="true"
                sx={{
                  display: 'inline-block',
                  width: '2px',
                  height: '0.92em',
                  bgcolor: theme.accent,
                  ml: '3px',
                  verticalAlign: '-0.08em',
                  animation: `${cursorBlink} 1s step-end infinite`,
                }}
              />
            </Typography>

            <Box sx={{ minHeight: { xs: '2.8rem', sm: '1.75rem' } }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={`q-${item.id}-${slideIndex}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Typography
                    sx={{
                      fontFamily: SANS_FONT,
                      fontSize: { xs: '0.94rem', md: '0.98rem' },
                      fontWeight: 500,
                      lineHeight: 1.5,
                      color: theme.accentSoft,
                    }}
                  >
                    {activeSlide.question}
                  </Typography>
                </motion.div>
              </AnimatePresence>
            </Box>
          </Box>

          <Box
            component="span"
            className="one-word-cta"
            sx={{
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 124,
              whiteSpace: 'nowrap',
              px: 3.25,
              py: 1.35,
              borderRadius: '999px',
              bgcolor: theme.ctaBg,
              color: theme.ctaInk,
              fontFamily: SANS_FONT,
              fontSize: '0.94rem',
              fontWeight: 700,
              letterSpacing: '-0.01em',
              transition:
                'background-color 0.25s ease, color 0.25s ease, transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={`cta-${item.id}-${slideIndex}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                style={{ display: 'inline-block' }}
              >
                {activeSlide.cta}
              </motion.span>
            </AnimatePresence>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

function SocietyCreateFullWidthBand() {
  const [showHowWeCreate, setShowHowWeCreate] = useState(false);
  const [frontArtifact, setFrontArtifact] = useState(0);

  useEffect(() => {
    const artifactTimer = window.setInterval(() => {
      setFrontArtifact((prev) => (prev + 1) % UNWRITTEN_ARTIFACTS.length);
    }, 4400);
    return () => window.clearInterval(artifactTimer);
  }, []);

  return (
    <Box
      component="section"
      aria-label="Join FoodNerve Society to create books and projects"
      sx={{
        position: 'relative',
        width: '100%',
        bgcolor: '#F2F7F1',
        color: '#0F2414',
        borderTop: '3px dotted rgba(27, 94, 32, 0.24)',
        overflow: 'hidden',
        mt: { xs: 4, md: 6 },
      }}
    >
      {/* Society botanical mesh background (shared FoodNerve Society DNA) */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          backgroundImage: `
            radial-gradient(circle at 12% 24%, rgba(76, 175, 80, 0.14), transparent 56%),
            radial-gradient(circle at 88% 78%, rgba(217, 119, 6, 0.1), transparent 56%),
            radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.65), transparent 72%)
          `,
        }}
      />

      {/* Full-width 2-column Books & Projects studio layout */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          maxWidth: 1180,
          mx: 'auto',
          px: { xs: 2.5, sm: 4, md: 6 },
          py: { xs: 7, md: 9.5 },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: { xs: 5, md: 7 },
          }}
        >
          {/* LEFT: Clean Editorial Invite + Single-Line Button Pair */}
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: { xs: 'center', md: 'flex-start' },
              textAlign: { xs: 'center', md: 'left' },
            }}
          >
            <Typography
              component="h2"
              sx={{
                fontFamily: 'var(--font-playfair), var(--font-source-serif), Georgia, serif',
                fontWeight: 800,
                color: '#0F2414',
                letterSpacing: '-0.03em',
                fontSize: { xs: '2.1rem', sm: '2.65rem', md: '3rem' },
                lineHeight: 1.1,
                mb: 2,
                maxWidth: '18ch',
              }}
            >
              Build the Next Book or Project With Us.
            </Typography>

            <Typography
              sx={{
                fontFamily: SANS_FONT,
                color: 'rgba(15, 36, 20, 0.68)',
                lineHeight: 1.65,
                mb: 4,
                maxWidth: '46ch',
                fontSize: { xs: '0.98rem', md: '1.05rem' },
              }}
            >
              Every public book and project starts inside FoodNerve Society. Join the room to
              pitch, research, and build in the open.
            </Typography>

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{
                alignItems: 'center',
                justifyContent: { xs: 'center', md: 'flex-start' },
                flexWrap: 'nowrap',
                width: { xs: '100%', sm: 'auto' },
              }}
            >
              <Button
                component={Link}
                href="/join"
                variant="contained"
                size="large"
                endIcon={<ArrowRight size={17} />}
                sx={{
                  width: { xs: '100%', sm: 'auto' },
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                  borderRadius: '16px',
                  px: 4,
                  py: 1.6,
                  fontFamily: SANS_FONT,
                  fontSize: '0.96rem',
                  textTransform: 'none',
                  fontWeight: 700,
                  color: SHEET_WHITE,
                  background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                  boxShadow: '0 10px 24px rgba(217, 119, 6, 0.28)',
                  transition: 'transform 0.25s ease, box-shadow 0.25s ease',
                  '&:hover': {
                    boxShadow: '0 14px 30px rgba(217, 119, 6, 0.42)',
                    transform: 'translateY(-2px)',
                  },
                }}
              >
                Join now
              </Button>

              <Button
                type="button"
                variant="outlined"
                size="large"
                aria-expanded={showHowWeCreate}
                aria-controls="how-we-create-panel"
                onClick={() => setShowHowWeCreate((prev) => !prev)}
                endIcon={
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-flex',
                      transform: showHowWeCreate ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.25s ease',
                    }}
                  >
                    <ChevronDown size={17} />
                  </Box>
                }
                sx={{
                  width: { xs: '100%', sm: 'auto' },
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                  borderRadius: '16px',
                  px: 3.5,
                  py: 1.6,
                  fontFamily: SANS_FONT,
                  fontSize: '0.96rem',
                  textTransform: 'none',
                  fontWeight: 700,
                  color: '#0F2414',
                  bgcolor: showHowWeCreate ? 'rgba(255, 255, 255, 0.96)' : 'rgba(255, 255, 255, 0.72)',
                  borderColor: 'rgba(15, 36, 20, 0.16)',
                  backdropFilter: 'blur(8px)',
                  transition: 'all 0.25s ease',
                  '&:hover': {
                    bgcolor: SHEET_WHITE,
                    borderColor: FOREST_DEEP,
                    color: FOREST_DEEP,
                    transform: 'translateY(-2px)',
                  },
                }}
              >
                Learn more
              </Button>
            </Stack>
          </Box>

          {/* RIGHT: Tactile Cycling Fan of Unwritten Press & Project Artifacts */}
          <Box
            sx={{
              position: 'relative',
              width: { xs: 270, md: 310 },
              height: { xs: 245, md: 280 },
              flexShrink: 0,
            }}
          >
            {UNWRITTEN_ARTIFACTS.map((artifact, idx) => {
              const dist = (idx - frontArtifact + 3) % 3;
              const transformStyle =
                dist === 0
                  ? 'translate(-50%, -50%) rotate(-1.5deg) scale(1)'
                  : dist === 1
                    ? 'translate(-24%, -54%) rotate(10deg) scale(0.93)'
                    : 'translate(-76%, -47%) rotate(-11deg) scale(0.93)';
              const zIndex = dist === 0 ? 4 : dist === 2 ? 3 : 2;
              const isMonograph = artifact.kind === 'monograph';
              const isBlueprint = artifact.kind === 'blueprint';

              return (
                <Box
                  key={artifact.id}
                  onClick={() => setFrontArtifact(idx)}
                  sx={{
                    position: 'absolute',
                    left: '50%',
                    top: '52%',
                    transform: transformStyle,
                    zIndex,
                    width: { xs: 174, md: 198 },
                    height: { xs: 224, md: 254 },
                    borderRadius: isMonograph ? '4px 14px 14px 4px' : '14px',
                    cursor: 'pointer',
                    p: 2.25,
                    pl: isMonograph ? 3 : 2.25,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    overflow: 'hidden',
                    background: isMonograph
                      ? 'linear-gradient(160deg, #0B5D47 0%, #064E3B 54%, #04372A 100%)'
                      : isBlueprint
                        ? '#FFFBEB'
                        : '#FFFDF9',
                    color: isMonograph ? IVORY_INK : '#0F2414',
                    border: isMonograph
                      ? '1px solid rgba(209, 250, 229, 0.2)'
                      : isBlueprint
                        ? '1px solid #FDE68A'
                        : '1px solid rgba(15, 36, 20, 0.1)',
                    boxShadow:
                      '0 22px 44px -16px rgba(15, 36, 20, 0.3), 0 6px 16px -8px rgba(15, 36, 20, 0.14)',
                    transition: 'transform 0.85s cubic-bezier(0.22, 1, 0.36, 1)',
                    ...(isBlueprint
                      ? {
                          backgroundImage:
                            'linear-gradient(rgba(180, 83, 9, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(180, 83, 9, 0.06) 1px, transparent 1px)',
                          backgroundSize: '18px 18px',
                        }
                      : artifact.kind === 'dossier'
                        ? {
                            backgroundImage:
                              'repeating-linear-gradient(180deg, transparent 0px, transparent 23px, rgba(15, 36, 20, 0.055) 23px, rgba(15, 36, 20, 0.055) 24px)',
                          }
                        : {}),
                  }}
                >
                  {isMonograph && (
                    <>
                      <Box
                        aria-hidden="true"
                        sx={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          bottom: 0,
                          width: 12,
                          bgcolor: 'rgba(0, 0, 0, 0.22)',
                        }}
                      />
                      <Box
                        aria-hidden="true"
                        sx={{
                          position: 'absolute',
                          left: 12,
                          top: 0,
                          bottom: 0,
                          width: '1px',
                          bgcolor: 'rgba(255, 255, 255, 0.18)',
                        }}
                      />
                    </>
                  )}

                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography
                      sx={{
                        fontFamily: SANS_FONT,
                        fontSize: '0.62rem',
                        fontWeight: 800,
                        letterSpacing: '0.12em',
                        textTransform: 'uppercase',
                        color: isMonograph
                          ? SUNRISE_SOFT
                          : isBlueprint
                            ? '#B45309'
                            : FOREST_DEEP,
                      }}
                    >
                      {artifact.tag}
                    </Typography>
                    <Box
                      sx={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        bgcolor: isMonograph
                          ? SUNRISE_GOLD
                          : isBlueprint
                            ? '#D97706'
                            : '#10B981',
                      }}
                    />
                  </Box>

                  <Box>
                    <Box
                      aria-hidden="true"
                      sx={{
                        width: 24,
                        height: 1.5,
                        mb: 1.25,
                        bgcolor: isMonograph
                          ? 'rgba(248, 212, 162, 0.55)'
                          : isBlueprint
                            ? 'rgba(180, 83, 9, 0.35)'
                            : 'rgba(6, 78, 59, 0.3)',
                      }}
                    />
                    <Typography
                      sx={{
                        fontFamily: SERIF_FONT,
                        fontSize: { xs: '1.14rem', md: '1.28rem' },
                        fontWeight: 500,
                        lineHeight: 1.2,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {artifact.title}
                    </Typography>
                  </Box>

                  <Typography
                    sx={{
                      fontFamily: SANS_FONT,
                      fontSize: '0.66rem',
                      fontWeight: 600,
                      pt: 1.25,
                      borderTop: isMonograph
                        ? '1px solid rgba(255, 255, 255, 0.14)'
                        : '1px solid rgba(15, 36, 20, 0.1)',
                      color: isMonograph
                        ? 'rgba(250, 247, 242, 0.72)'
                        : 'rgba(15, 36, 20, 0.58)',
                    }}
                  >
                    {artifact.footer}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Smooth inline expandable guide when user taps "How we create projects & books" */}
        <AnimatePresence initial={false}>
          {showHowWeCreate && (
            <motion.div
              id="how-we-create-panel"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              style={{ overflow: 'hidden' }}
            >
              <Box
                sx={{
                  mt: 5,
                  p: { xs: 3, md: 4.5 },
                  borderRadius: '24px',
                  bgcolor: 'rgba(255, 255, 255, 0.88)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(15, 36, 20, 0.08)',
                  boxShadow: '0 14px 34px -22px rgba(15, 36, 20, 0.16)',
                }}
              >
                <Grid container spacing={{ xs: 3, md: 0 }}>
                  {HOW_WE_CREATE_STEPS.map((stage, idx) => (
                    <Grid
                      size={{ xs: 12, sm: 6, lg: 3 }}
                      key={stage.step}
                      sx={{
                        pl: { lg: idx === 0 ? 0 : 3.5 },
                        pr: { lg: idx === HOW_WE_CREATE_STEPS.length - 1 ? 0 : 3.5 },
                        borderLeft: { lg: idx === 0 ? 'none' : `1px solid ${SOFT_HAIRLINE}` },
                      }}
                    >
                      <Typography
                        sx={{
                          fontFamily: SANS_FONT,
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          color: '#B45309',
                          fontVariantNumeric: 'tabular-nums',
                          letterSpacing: '0.06em',
                          mb: 1,
                        }}
                      >
                        {stage.step}
                      </Typography>
                      <Typography
                        component="h3"
                        sx={{
                          fontFamily: SERIF_FONT,
                          fontSize: '1.15rem',
                          fontWeight: 500,
                          color: '#0F2414',
                          lineHeight: 1.25,
                          mb: 0.75,
                        }}
                      >
                        {stage.title}
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: '0.88rem',
                          lineHeight: 1.6,
                          color: 'rgba(15, 36, 20, 0.72)',
                        }}
                      >
                        {stage.description}
                      </Typography>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            </motion.div>
          )}
        </AnimatePresence>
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
    if (mode === 'books') return items;
    if (selectedTier === 'all') return items;
    return items.filter((item) => item.tier === selectedTier);
  }, [items, mode, selectedTier]);

  // Every book renders in the themed protruding-top silhouette list; non-book projects use compact cards
  const bookListItems = useMemo(
    () => filteredItems.filter((item) => item.tier === 'book'),
    [filteredItems]
  );

  const nonBookItems = useMemo(
    () => filteredItems.filter((item) => item.tier !== 'book'),
    [filteredItems]
  );

  return (
    <Box
      sx={{
        position: 'relative',
        bgcolor: PAPER_GROUND,
        color: SLATE_INK,
        minHeight: '100vh',
        fontFamily: SANS_FONT,
        pt: { xs: 14, md: 16.5 },
        pb: 0,
        overflow: 'hidden',
      }}
    >
      {/* Subtle daylight atmospheric wash */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 420,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse 70% 55% at 20% 0%, rgba(6, 78, 59, 0.055) 0%, transparent 72%)',
        }}
      />

      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        {/* 1. QUIET EDITORIAL HEADER */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', md: 'flex-end' },
            gap: 3,
            mb: { xs: 4, md: 5 },
          }}
        >
          <Box sx={{ maxWidth: '60ch' }}>
            <Typography
              component="h1"
              sx={{
                fontFamily: SERIF_FONT,
                fontSize: { xs: '2.25rem', sm: '2.9rem', md: '3.35rem' },
                fontWeight: 500,
                lineHeight: 1.1,
                letterSpacing: '-0.025em',
                color: SLATE_INK,
                mb: 1.5,
              }}
            >
              {mode === 'books' ? 'FoodNerve Books' : 'Books & Projects'}
            </Typography>

            <Typography
              sx={{
                fontFamily: SANS_FONT,
                fontSize: { xs: '0.98rem', md: '1.06rem' },
                lineHeight: 1.65,
                color: SECONDARY_INK,
                maxWidth: '54ch',
              }}
            >
              {mode === 'books'
                ? 'We do the hard primary-source research so you do not have to. Follow open chapter progress, meet the desk, and see what we are testing.'
                : 'Primary-source books and public projects built in the open. Tap any work to inspect the chapters, evidence, and people behind it.'}
            </Typography>
          </Box>

          <Link
            href={mode === 'all' ? '/books' : '/projects'}
            style={{ textDecoration: 'none', flexShrink: 0 }}
          >
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                fontFamily: SANS_FONT,
                fontSize: '0.88rem',
                fontWeight: 600,
                color: FOREST_DEEP,
                pb: 0.35,
                borderBottom: '1px solid rgba(6, 78, 59, 0.25)',
                transition: 'border-color 0.2s ease',
                '&:hover': {
                  borderColor: FOREST_DEEP,
                },
              }}
            >
              <span>{mode === 'all' ? 'Open Books shelf' : 'View all Books & Projects'}</span>
              <ArrowRight size={15} />
            </Box>
          </Link>
        </Box>

        {/* 2. FROSTED SPRING-PILL TIER FILTER BAR (mode = 'all') */}
        {mode === 'all' && (
          <Box
            role="tablist"
            aria-label="Filter Books and Projects by tier"
            sx={{
              display: 'inline-flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 0.5,
              p: 0.6,
              mb: { xs: 2, md: 3 },
              borderRadius: '999px',
              bgcolor: 'rgba(255, 255, 255, 0.85)',
              backdropFilter: 'blur(12px)',
              border: `1px solid ${HAIRLINE}`,
              boxShadow: '0 4px 20px -8px rgba(15, 23, 42, 0.06)',
              maxWidth: '100%',
            }}
          >
            {TIER_TABS.map((tab) => {
              const active = selectedTier === tab.key;
              const count = tierCounts[tab.key];
              return (
                <Box
                  key={tab.key}
                  component="button"
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedTier(tab.key)}
                  sx={{
                    position: 'relative',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.85,
                    px: { xs: 1.6, sm: 2.1 },
                    py: 0.85,
                    borderRadius: '999px',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    fontFamily: SANS_FONT,
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    color: active ? SHEET_WHITE : SECONDARY_INK,
                    transition: 'color 0.2s ease',
                    outline: 'none',
                    '&:hover': {
                      color: active ? SHEET_WHITE : SLATE_INK,
                    },
                    '&:focus-visible': {
                      boxShadow: `0 0 0 2px ${FOREST_DEEP}`,
                    },
                  }}
                >
                  {active && (
                    <Box
                      component={motion.span}
                      layoutId="projects-tier-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '999px',
                        bgcolor: FOREST_DEEP,
                        zIndex: 0,
                      }}
                    />
                  )}
                  <Box component="span" sx={{ position: 'relative', zIndex: 1 }}>
                    {tab.label}
                  </Box>
                  <Box
                    component="span"
                    sx={{
                      position: 'relative',
                      zIndex: 1,
                      fontSize: '0.74rem',
                      fontVariantNumeric: 'tabular-nums',
                      opacity: active ? 0.82 : 0.65,
                    }}
                  >
                    {count}
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}

        {/* 3. THEMED PROTRUDING BOOK LIST (each book takes its color world from its cover) */}
        {bookListItems.length > 0 && (
          <Box
            component="section"
            aria-label="FoodNerve Books"
            sx={{ mb: nonBookItems.length > 0 ? { xs: 6, md: 8 } : { xs: 4, md: 6 } }}
          >
            {bookListItems.map((book, idx) => (
              <ProtrudingFlagshipBookCard key={book.id} item={book} index={idx} />
            ))}
          </Box>
        )}

        {/* 4. NON-BOOK PROJECTS (Initiatives, Innovations, Ventures) */}
        {nonBookItems.length > 0 && (
          <Box
            component="section"
            aria-label="Initiatives, Innovations, and Ventures"
            sx={{ mb: { xs: 7, md: 9 } }}
          >
            {bookListItems.length > 0 && (
              <Typography
                component="h2"
                sx={{
                  fontFamily: SERIF_FONT,
                  fontSize: { xs: '1.5rem', md: '1.85rem' },
                  fontWeight: 500,
                  color: SLATE_INK,
                  letterSpacing: '-0.018em',
                  mb: 3,
                }}
              >
                Projects &amp; Builds
              </Typography>
            )}

            <Grid container spacing={3}>
              {nonBookItems.map((item) => (
                <Grid size={{ xs: 12, md: 6 }} key={item.id}>
                  <BookOrProjectCard item={item} />
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {/* EMPTY STATE (only when active tier has zero items) */}
        {filteredItems.length === 0 && (
          <Box
            component="section"
            sx={{
              bgcolor: SHEET_WHITE,
              border: `1px solid ${HAIRLINE}`,
              borderRadius: '24px',
              p: { xs: 3.5, sm: 5, md: 6 },
              mt: { xs: 3, md: 4 },
              mb: { xs: 6, md: 8 },
            }}
          >
            <Grid container spacing={4} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 12, md: 8 }}>
                <Typography
                  component="h2"
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: { xs: '1.6rem', md: '2rem' },
                    fontWeight: 500,
                    lineHeight: 1.2,
                    letterSpacing: '-0.02em',
                    color: SLATE_INK,
                    mb: 1.5,
                  }}
                >
                  {mode === 'all' && selectedTier !== 'all'
                    ? `No public ${TIER_TABS.find((t) => t.key === selectedTier)?.label.toLowerCase()} yet.`
                    : 'Our editorial shelf is being prepared.'}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.96rem',
                    lineHeight: 1.72,
                    color: SECONDARY_INK,
                    maxWidth: '58ch',
                  }}
                >
                  {mode === 'all' && selectedTier !== 'all'
                    ? 'We do not post placeholder projects. New initiatives, innovations, and ventures start inside FoodNerve Society, pass community review, and open here when ready for public backing.'
                    : 'FoodNerve publishes primary-source books and public projects straight from our research desk and Society working groups. Check back soon or explore our Writers Residency.'}
                </Typography>
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <Stack spacing={1.25}>
                  {mode === 'all' && selectedTier !== 'all' && (
                    <Button
                      onClick={() => setSelectedTier('all')}
                      variant="contained"
                      disableElevation
                      sx={{
                        bgcolor: FOREST_DEEP,
                        color: SHEET_WHITE,
                        fontFamily: SANS_FONT,
                        fontWeight: 600,
                        textTransform: 'none',
                        py: 1.25,
                        borderRadius: '999px',
                        '&:hover': { bgcolor: '#04372A' },
                      }}
                    >
                      View active Books &amp; Projects
                    </Button>
                  )}

                  <Button
                    component={Link}
                    href={mode === 'all' && selectedTier !== 'all' ? '/join' : '/writers'}
                    variant="outlined"
                    sx={{
                      borderColor: '#CBD5E1',
                      color: SLATE_INK,
                      fontFamily: SANS_FONT,
                      fontWeight: 600,
                      textTransform: 'none',
                      py: 1.25,
                      borderRadius: '999px',
                      '&:hover': {
                        borderColor: FOREST_DEEP,
                        bgcolor: FOREST_WASH,
                        color: FOREST_DEEP,
                      },
                    }}
                  >
                    {mode === 'all' && selectedTier !== 'all'
                      ? 'Join FoodNerve Society'
                      : 'Explore Writers Residency'}
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </Box>
        )}

      </Container>

      {/* 5. FULL-WIDTH PREMIUM SOCIETY CREATION BAND (mirrors foodnerve.com homepage gateway) */}
      <SocietyCreateFullWidthBand />
    </Box>
  );
}

function BookOrProjectCard({ item }: { item: BookOrProjectRecord }) {
  const activeTeamCount = item.team.filter((m) => m.status === 'active').length;
  const detailHref = getDetailHref(item);
  const firstQuestion = item.chapters.find((c) => c.question)?.question || null;

  return (
    <Box
      component={Link}
      href={detailHref}
      aria-label={`Open ${item.title}`}
      sx={{
        height: '100%',
        textDecoration: 'none',
        bgcolor: SHEET_WHITE,
        border: `1px solid ${HAIRLINE}`,
        borderRadius: '22px',
        p: { xs: 2.75, sm: 3.5 },
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 2.5,
        cursor: 'pointer',
        transition:
          'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s ease, border-color 0.25s ease',
        '&:hover': {
          transform: 'translateY(-3px)',
          borderColor: '#CBD5E1',
          boxShadow: '0 18px 38px -20px rgba(15, 23, 42, 0.16)',
        },
        '&:hover .card-arrow': {
          transform: 'translateX(4px)',
        },
        '&:focus-visible': {
          outline: `2px solid ${FOREST_DEEP}`,
          outlineOffset: 3,
        },
      }}
    >
      <Box>
        <Box sx={{ mb: 2.75 }}>
          <BookMonographCover item={item} compact />
        </Box>

        <Typography
          sx={{
            fontFamily: SANS_FONT,
            fontSize: '0.78rem',
            fontWeight: 600,
            color: FOREST_DEEP,
            mb: 1,
          }}
        >
          {TIER_LABEL[item.tier]} · {getStatusLabel(item.status, item.tier)}
        </Typography>

        <Typography
          sx={{
            fontFamily: firstQuestion ? SERIF_FONT : SANS_FONT,
            fontStyle: firstQuestion ? 'italic' : 'normal',
            fontSize: firstQuestion ? '1.08rem' : '0.94rem',
            lineHeight: 1.55,
            color: SLATE_INK,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {firstQuestion ? `"${firstQuestion}"` : cleanDashes(item.subtitle || item.description)}
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
          pt: 2,
          borderTop: `1px solid ${SOFT_HAIRLINE}`,
        }}
      >
        <Stack
          direction="row"
          spacing={2}
          sx={{
            color: MUTED_INK,
            fontSize: '0.8rem',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span>
            {item.chapters.length} {item.tier === 'book' ? 'chapters' : 'milestones'}
          </span>
          {activeTeamCount > 0 && <span>{activeTeamCount} on desk</span>}
        </Stack>

        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            color: FOREST_DEEP,
            fontFamily: SANS_FONT,
            fontSize: '0.84rem',
            fontWeight: 600,
          }}
        >
          <span>{item.tier === 'book' ? 'Inside' : 'Open'}</span>
          <Box
            component="span"
            className="card-arrow"
            sx={{ display: 'inline-flex', transition: 'transform 0.25s ease' }}
          >
            <ArrowRight size={15} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
