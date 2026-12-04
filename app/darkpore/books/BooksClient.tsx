'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Chip,
  Container,
  Grid,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Mic,
  Pause,
  Play,
  ShieldCheck,
  UserCheck,
  Video,
} from 'lucide-react';
import { BOOK_LAUNCH_CONFIG } from '@/lib/config/bookLaunch';
import { getPublicBookStats, type PublicBookStats } from '@/lib/actions/books';
import DarkporePillNavbar from '@/app/darkpore/components/DarkporePillNavbar';
import DarkporeLuxuryFooter from '@/app/darkpore/components/DarkporeLuxuryFooter';
import {
  DP_BUTTON_FONT,
  DP_COLORS,
  DP_SERIF_FONT,
  primaryHaloButtonSx,
  secondaryGlassButtonSx,
} from '@/app/darkpore/components/darkporeProTokens';
import VerticalReelFeedModal from './components/VerticalReelFeedModal';
import OneOnOneCallModal from './components/OneOnOneCallModal';
import PreorderAndRsvpModal from './components/PreorderAndRsvpModal';

interface BooksClientProps {
  initialStats: PublicBookStats;
}

function AnimatedDownChevron({ id, stops }: { id: string; stops: [string, string, string] }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', my: { xs: 2.2, md: 3 }, position: 'relative', zIndex: 5 }}>
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
      >
        <Box
          component="svg"
          viewBox="0 0 54 28"
          sx={{
            width: { xs: 42, sm: 52 },
            height: { xs: 20, sm: 26 },
            filter: 'drop-shadow(0 4px 14px rgba(224, 168, 46, 0.45))',
            display: 'block',
          }}
        >
          <path
            d="M6 6 L27 22 L48 6"
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={stops[0]} />
              <stop offset="50%" stopColor={stops[1]} />
              <stop offset="100%" stopColor={stops[2]} />
            </linearGradient>
          </defs>
        </Box>
      </motion.div>
    </Box>
  );
}

export default function BooksClient({ initialStats }: BooksClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [stats, setStats] = useState<PublicBookStats>(initialStats);
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [scenarioPaused, setScenarioPaused] = useState(false);

  // TikTok Vertical Reel Feed Modal
  const [reelModalOpen, setReelModalOpen] = useState(false);
  const [activeReelIndex, setActiveReelIndex] = useState(0);

  // 1-on-1 Call Modal & Pre-Order/RSVP Modal
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderModalTab, setOrderModalTab] = useState<'preorder' | 'rsvp'>('preorder');
  const [orderReferral, setOrderReferral] = useState('direct');

  // Auto-cycle hero scenarios just like InnHubs Pro's typewriter scenarios
  useEffect(() => {
    if (scenarioPaused) return;
    const t = window.setInterval(() => {
      setScenarioIdx((i) => (i + 1) % BOOK_LAUNCH_CONFIG.heroScenarios.length);
    }, 5200);
    return () => window.clearInterval(t);
  }, [scenarioPaused]);

  // Support deep link `/books?reel=ch-23`
  useEffect(() => {
    const reelParam = searchParams.get('reel');
    if (!reelParam) return;
    const found = BOOK_LAUNCH_CONFIG.proseTeasers.findIndex((r) => r.id === reelParam);
    if (found >= 0) {
      setActiveReelIndex(found);
      setReelModalOpen(true);
    }
  }, [searchParams]);

  const refreshStats = async () => {
    const next = await getPublicBookStats();
    setStats(next);
  };

  const openPreorder = (source = 'direct') => {
    setOrderReferral(source);
    setOrderModalTab('preorder');
    setOrderModalOpen(true);
  };

  const openWeekendRsvp = () => {
    setOrderModalTab('rsvp');
    setOrderModalOpen(true);
  };

  const activeScenario = BOOK_LAUNCH_CONFIG.heroScenarios[scenarioIdx];
  const progressPct = Math.min(
    100,
    Math.round((stats.totalCommittedCopies / Math.max(1, stats.goalCopies)) * 100)
  );

  const offers = [
    {
      badge: '100% FREE',
      featured: false,
      title: 'Free Son Audit + My Son Page',
      price: '₦0',
      caption: '5-min diagnostic · Private tracker',
      text: 'Answer 4 honest questions by voice or text. Get your son’s 5-pillar readiness score, prescribed book chapters, and a 7-day habit tracker on one clean page.',
      footnote: 'Zero sign-up friction · Private Family Access Code',
      action: 'Start Free Audit',
      onClick: () => router.push('/books/audit'),
    },
    {
      badge: 'MOST POPULAR',
      featured: true,
      title: 'Early-Bird Book Pre-Order',
      price: '₦9,999',
      caption: 'one-time · Jan 8 Launch Edition',
      text: 'Reserve your print copy of the 40-chapter handbook plus full companion access, Weekend Q&A reminders, and Sponsor-5 or School Bulk options.',
      footnote: `${stats.totalCommittedCopies} of ${stats.goalCopies} Founding Copies reserved · No charge today`,
      action: 'Reserve Early-Bird Copy',
      onClick: () => openPreorder('pricing_card'),
    },
    {
      badge: 'PRIVATE GUIDANCE',
      featured: false,
      title: '1-on-1 Parent Clarity Call',
      price: BOOK_LAUNCH_CONFIG.oneOnOneCallFeeLabel,
      caption: '45-min private Google Meet',
      text: 'Already facing constant defiance, screen withdrawal, or peer drift? Bring your son’s audit brief and walk away with a calm 30-day household reset.',
      footnote: 'Nigeria & Diaspora timezones · Priority slot request',
      action: 'Book 1-on-1 Call',
      onClick: () => setCallModalOpen(true),
    },
  ];

  return (
    <Box
      sx={{
        bgcolor: DP_COLORS.canvas,
        backgroundImage:
          'radial-gradient(circle, rgba(6, 95, 70, 0.06) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
        color: DP_COLORS.ink,
        position: 'relative',
        overflowX: 'clip',
        minHeight: '100svh',
      }}
    >
      {/* Luminous Zero-Blur Ambient Radial Glows (InnHubs Pro signature) */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: '-8%',
          left: '4%',
          width: { xs: '72vw', md: '52vw' },
          height: { xs: '72vw', md: '52vw' },
          background:
            'radial-gradient(circle, rgba(6, 95, 70, 0.11) 0%, rgba(6, 95, 70, 0.03) 42%, transparent 70%)',
          borderRadius: '50%',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: '10%',
          right: '2%',
          width: { xs: '65vw', md: '48vw' },
          height: { xs: '65vw', md: '48vw' },
          background:
            'radial-gradient(circle, rgba(224, 168, 46, 0.14) 0%, rgba(224, 168, 46, 0.04) 42%, transparent 70%)',
          borderRadius: '50%',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* 1. FLOATING FROSTED PILL NAVBAR */}
      <DarkporePillNavbar
        variant="books"
        hidden={reelModalOpen}
        noticeText={`Early-Bird Launch · ₦9,999 · ${stats.totalCommittedCopies}/${stats.goalCopies} Founding Copies Reserved · Free Saturday Parent Q&A`}
        noticeHref="/books#offer"
        noticeCta="Reserve yours"
      />

      {/* 2. EDITORIAL HERO SECTION */}
      <Container
        maxWidth="lg"
        sx={{
          position: 'relative',
          zIndex: 5,
          pt: { xs: 17.5, sm: 20, md: 22 },
          pb: { xs: 7, md: 10 },
          px: { xs: 2, sm: 3 },
        }}
      >
        <Box sx={{ textAlign: 'center', maxWidth: 880, mx: 'auto' }}>
          {/* Pulsing Trust Pill */}
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1.1,
              px: 2,
              py: 0.75,
              borderRadius: '999px',
              bgcolor: 'rgba(255, 255, 255, 0.86)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(6, 95, 70, 0.18)',
              boxShadow: '0 6px 20px rgba(11, 26, 21, 0.06)',
              mb: { xs: 3, sm: 3.5 },
            }}
          >
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: '#10B981',
                boxShadow: '0 0 0 4px rgba(16, 185, 129, 0.2)',
              }}
            />
            <Typography
              sx={{
                fontSize: { xs: '0.72rem', sm: '0.78rem' },
                fontWeight: 800,
                color: DP_COLORS.ink,
                letterSpacing: '0.02em',
              }}
            >
              {BOOK_LAUNCH_CONFIG.workingTitle} · 40 Chapters by {BOOK_LAUNCH_CONFIG.authorName}
            </Typography>
          </Box>

          {/* Main Display Serif Headline */}
          <Typography
            component="h1"
            sx={{
              fontFamily: DP_SERIF_FONT,
              fontWeight: 700,
              fontSize: { xs: '2.35rem', sm: '3.45rem', md: '4.15rem' },
              lineHeight: 1.08,
              letterSpacing: '-0.035em',
              color: DP_COLORS.ink,
              mb: 2.25,
            }}
          >
            Is your son quietly drifting—or{' '}
            <Box
              component="span"
              sx={{
                fontStyle: 'italic',
                background: 'linear-gradient(135deg, #065F46 0%, #0D8060 48%, #B8860B 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              ready for manhood?
            </Box>
          </Typography>

          {/* Subheadline */}
          <Typography
            sx={{
              color: DP_COLORS.inkMuted,
              fontSize: { xs: '1rem', sm: '1.15rem' },
              lineHeight: 1.65,
              maxWidth: 680,
              mx: 'auto',
              mb: { xs: 3.5, sm: 4 },
            }}
          >
            Take the honest 5-minute <strong>Parent–Son Audit</strong> to uncover his exact strengths and blind spots, watch 45-second chapter reels, and track his growth on one calm page.
          </Typography>

          {/* Interactive Typewriter Scenario Card (InnHubs Pro Signature) */}
          <Paper
            elevation={0}
            sx={{
              maxWidth: 740,
              mx: 'auto',
              mb: { xs: 3.5, sm: 4.5 },
              p: { xs: 2.2, sm: 2.8 },
              borderRadius: '22px',
              bgcolor: 'rgba(255, 255, 255, 0.84)',
              backdropFilter: 'blur(16px)',
              border: '1.5px solid rgba(6, 95, 70, 0.14)',
              boxShadow: '0 14px 38px rgba(11, 26, 21, 0.06)',
              textAlign: 'left',
            }}
          >
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.2 }}>
              <Chip
                label={activeScenario.tag}
                size="small"
                sx={{
                  bgcolor: DP_COLORS.goldSoft,
                  color: '#8A5B06',
                  border: `1px solid ${DP_COLORS.goldBorder}`,
                  fontWeight: 800,
                  fontSize: '0.68rem',
                  letterSpacing: '0.08em',
                }}
              />
              <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center' }}>
                {BOOK_LAUNCH_CONFIG.heroScenarios.map((sc, i) => (
                  <Box
                    key={sc.id}
                    onClick={() => setScenarioIdx(i)}
                    aria-label={`Show scenario ${i + 1}`}
                    sx={{
                      width: i === scenarioIdx ? 22 : 8,
                      height: 8,
                      borderRadius: 99,
                      bgcolor: i === scenarioIdx ? DP_COLORS.emerald : 'rgba(22,33,29,0.18)',
                      cursor: 'pointer',
                      transition: 'all 0.25s ease',
                    }}
                  />
                ))}
                <IconButton
                  size="small"
                  aria-label={scenarioPaused ? 'Resume scenarios' : 'Pause scenarios'}
                  onClick={() => setScenarioPaused((p) => !p)}
                  sx={{ color: DP_COLORS.inkMuted, ml: 0.5 }}
                >
                  {scenarioPaused ? <Play size={14} /> : <Pause size={14} />}
                </IconButton>
              </Stack>
            </Stack>

            <Typography
              sx={{
                fontFamily: DP_SERIF_FONT,
                fontSize: { xs: '1.14rem', sm: '1.3rem' },
                fontWeight: 700,
                color: DP_COLORS.ink,
                lineHeight: 1.4,
                mb: 0.7,
              }}
            >
              {activeScenario.line}
            </Typography>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}
            >
              <Typography sx={{ fontSize: '0.86rem', color: DP_COLORS.inkMuted }}>
                {activeScenario.subline}
              </Typography>
              <Box
                component={Link}
                href={`/books/audit?focus=${activeScenario.focus}`}
                sx={{
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  color: DP_COLORS.emerald,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  '&:hover': { textDecoration: 'underline' },
                }}
              >
                Audit this pattern →
              </Box>
            </Stack>
          </Paper>

          {/* Dual Signature Action Buttons */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.6}
            sx={{ justifyContent: 'center', alignItems: 'center', mb: 2.5 }}
          >
            <Button
              component={Link}
              href="/books/audit"
              variant="contained"
              startIcon={<Mic size={19} />}
              sx={{ ...primaryHaloButtonSx, width: { xs: '100%', sm: 'auto' }, minWidth: { sm: 240 } }}
            >
              Start free son audit
            </Button>
            <Button
              variant="outlined"
              startIcon={<Video size={18} />}
              onClick={() => setCallModalOpen(true)}
              sx={{ ...secondaryGlassButtonSx, width: { xs: '100%', sm: 'auto' } }}
            >
              Book 1-on-1 call
            </Button>
            <Button
              variant="text"
              onClick={() => openPreorder('hero_link')}
              endIcon={<ArrowRight size={15} />}
              sx={{
                color: DP_COLORS.emerald,
                fontFamily: DP_BUTTON_FONT,
                fontWeight: 800,
                fontSize: '0.9rem',
                px: 1.5,
                '&:hover': { bgcolor: DP_COLORS.emeraldSoft },
              }}
            >
              Pre-order (₦9,999)
            </Button>
          </Stack>

          {/* Assurance Row (InnHubs Pro ProHeroAssurances style) */}
          <Stack
            direction="row"
            spacing={{ xs: 1.5, sm: 3 }}
            useFlexGap
            sx={{ justifyContent: 'center', flexWrap: 'wrap', color: DP_COLORS.inkMuted, fontSize: '0.8rem', fontWeight: 600 }}
          >
            <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
              <ShieldCheck size={15} color={DP_COLORS.emerald} />
              <span>100% private · Voice or text</span>
            </Stack>
            <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
              <CheckCircle2 size={15} color={DP_COLORS.emerald} />
              <span>5-Pillar Readiness Score</span>
            </Stack>
            <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
              <UserCheck size={15} color={DP_COLORS.emerald} />
              <Box
                component={Link}
                href="/books/my-son"
                sx={{ color: DP_COLORS.ink, fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: '3px' }}
              >
                Already audited? Open My Son page
              </Box>
            </Stack>
          </Stack>
        </Box>
      </Container>

      {/* 3. VERTICAL PROSE VIDEOS SECTION (REPLACES MASTERCLASS · TAPPING OPENS TIKTOK SNAP FEED) */}
      <Box
        id="reels-section"
        sx={{
          scrollMarginTop: { xs: '100px', md: '120px' },
          pt: { xs: 7, md: 10 },
          pb: { xs: 8, md: 11 },
          position: 'relative',
          zIndex: 10,
          bgcolor: DP_COLORS.deepForest,
          background: 'linear-gradient(180deg, #0B1A15 0%, #07120E 100%)',
          color: '#FAF7F1',
          borderTop: `2px solid ${DP_COLORS.deepForestBorder}`,
        }}
      >
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
          <Box sx={{ textAlign: 'center', maxWidth: 740, mx: 'auto', mb: { xs: 4, md: 5.5 } }}>
            <Typography
              variant="overline"
              sx={{
                color: DP_COLORS.goldBright,
                fontWeight: 800,
                letterSpacing: '0.18em',
                fontSize: '0.76rem',
                display: 'block',
                mb: 0.75,
              }}
            >
              BOOK PROSE BROUGHT TO LIFE · VERTICAL REELS
            </Typography>
            <Typography
              component="h2"
              sx={{
                fontFamily: DP_SERIF_FONT,
                fontWeight: 700,
                color: '#FFFFFF',
                fontSize: { xs: '1.85rem', sm: '2.5rem', md: '2.9rem' },
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                mb: 1.4,
              }}
            >
              Tap any reel to watch—swipe up for the next chapter
            </Typography>
            <Typography
              sx={{
                color: 'rgba(250, 247, 241, 0.72)',
                fontSize: { xs: '0.92rem', sm: '1.02rem' },
                lineHeight: 1.6,
              }}
            >
              Short 45-second vertical stories adapted from the 40-chapter handbook. Tap any video below to open the full-screen vertical feed.
            </Typography>
          </Box>

          {/* 9:16 Vertical Reel Strip (Horizontal snap-scroll on mobile, clean 5-column showcase on desktop) */}
          <Box
            sx={{
              display: 'grid',
              gridAutoFlow: { xs: 'column', md: 'row' },
              gridAutoColumns: { xs: '74%', sm: '44%' },
              gridTemplateColumns: { md: 'repeat(5, minmax(0, 1fr))' },
              gap: { xs: 2, md: 2.2 },
              overflowX: { xs: 'auto', md: 'visible' },
              scrollSnapType: { xs: 'x mandatory', md: 'none' },
              pb: { xs: 1.5, md: 0 },
              scrollbarWidth: 'none',
              '&::-webkit-scrollbar': { display: 'none' },
            }}
          >
            {BOOK_LAUNCH_CONFIG.proseTeasers.map((reel, idx) => (
              <Paper
                key={reel.id}
                elevation={0}
                onClick={() => {
                  setActiveReelIndex(idx);
                  setReelModalOpen(true);
                }}
                sx={{
                  scrollSnapAlign: 'start',
                  position: 'relative',
                  aspectRatio: '9 / 16',
                  borderRadius: '22px',
                  overflow: 'hidden',
                  background: reel.posterGradient,
                  border: '1.5px solid rgba(255, 255, 255, 0.14)',
                  boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  p: 2,
                  transition: 'transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease',
                  '&:hover': {
                    transform: 'translateY(-6px)',
                    borderColor: reel.accentColor,
                    boxShadow: `0 26px 60px rgba(0,0,0,0.6), 0 0 28px ${reel.accentColor}30`,
                  },
                }}
              >
                {/* Ambient top glow */}
                <Box
                  aria-hidden="true"
                  sx={{
                    position: 'absolute',
                    top: '-15%',
                    left: '-15%',
                    width: '130%',
                    height: '55%',
                    background: `radial-gradient(circle, ${reel.accentColor}2D 0%, transparent 72%)`,
                    pointerEvents: 'none',
                  }}
                />

                {/* Decorative chapter number */}
                <Typography
                  aria-hidden="true"
                  sx={{
                    position: 'absolute',
                    top: 16,
                    right: 14,
                    fontFamily: DP_SERIF_FONT,
                    fontSize: '4.4rem',
                    fontWeight: 800,
                    lineHeight: 0.85,
                    color: 'rgba(255,255,255,0.06)',
                    pointerEvents: 'none',
                  }}
                >
                  {reel.chapterNumber}
                </Typography>

                {/* Top pill + duration */}
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2 }}>
                  <Box
                    sx={{
                      px: 1.1,
                      py: 0.35,
                      borderRadius: '999px',
                      bgcolor: 'rgba(0,0,0,0.45)',
                      backdropFilter: 'blur(8px)',
                      border: '1px solid rgba(255,255,255,0.16)',
                    }}
                  >
                    <Typography sx={{ fontSize: '0.62rem', fontWeight: 800, color: reel.accentColor, letterSpacing: '0.08em' }}>
                      CH. {reel.chapterNumber}
                    </Typography>
                  </Box>
                  <Typography
                    sx={{
                      px: 0.9,
                      py: 0.25,
                      borderRadius: '6px',
                      bgcolor: 'rgba(0,0,0,0.48)',
                      color: '#FFFFFF',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                    }}
                  >
                    {reel.duration}
                  </Typography>
                </Stack>

                {/* Center Frosted Glass Play Button */}
                <Box sx={{ position: 'relative', zIndex: 2, display: 'grid', placeItems: 'center', my: 'auto' }}>
                  <Box
                    sx={{
                      width: 58,
                      height: 58,
                      borderRadius: '50%',
                      bgcolor: 'rgba(255, 255, 255, 0.16)',
                      backdropFilter: 'blur(14px)',
                      border: '1.5px solid rgba(255, 255, 255, 0.42)',
                      display: 'grid',
                      placeItems: 'center',
                      color: '#FFFFFF',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
                    }}
                  >
                    <Play size={24} fill="#FFFFFF" style={{ marginLeft: 3 }} />
                  </Box>
                </Box>

                {/* Bottom Card Story Copy */}
                <Box sx={{ position: 'relative', zIndex: 2 }}>
                  <Typography
                    sx={{
                      fontFamily: DP_SERIF_FONT,
                      fontWeight: 700,
                      fontSize: '1.02rem',
                      lineHeight: 1.24,
                      color: '#FFFFFF',
                      mb: 0.65,
                    }}
                  >
                    {reel.title}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: '0.76rem',
                      lineHeight: 1.45,
                      color: 'rgba(250, 247, 241, 0.74)',
                    }}
                  >
                    {reel.hook}
                  </Typography>
                </Box>
              </Paper>
            ))}
          </Box>

          <Stack direction="row" sx={{ justifyContent: 'center', mt: 4 }}>
            <Button
              variant="outlined"
              startIcon={<Play size={16} />}
              onClick={() => {
                setActiveReelIndex(0);
                setReelModalOpen(true);
              }}
              sx={{
                borderRadius: '999px',
                px: 3,
                py: 1,
                borderColor: 'rgba(224, 168, 46, 0.45)',
                color: DP_COLORS.goldBright,
                fontFamily: DP_BUTTON_FONT,
                fontWeight: 800,
                fontSize: '0.86rem',
                '&:hover': {
                  bgcolor: 'rgba(224, 168, 46, 0.12)',
                  borderColor: DP_COLORS.goldBright,
                },
              }}
            >
              Open Full-Screen Vertical Feed ({BOOK_LAUNCH_CONFIG.proseTeasers.length} Reels)
            </Button>
          </Stack>
        </Container>
      </Box>

      {/* 4. HOW IT WORKS — 4 PROGRESSIVE STEP CARDS (EXACT INNHUBS PRO PROGRESSION) */}
      <Box
        id="how-it-works"
        sx={{
          scrollMarginTop: { xs: '110px', md: '130px' },
          borderTop: '2px solid rgba(224, 168, 46, 0.25)',
          borderBottom: '2px solid rgba(224, 168, 46, 0.25)',
          pt: { xs: 8, md: 13 },
          pb: { xs: 9, md: 14 },
          position: 'relative',
          zIndex: 10,
          bgcolor: '#0D1E18',
          background: 'linear-gradient(180deg, #0D1E18 0%, #091611 55%, #060E0B 100%)',
          color: '#FAF7F1',
          overflow: 'clip',
        }}
      >
        {/* Soft Radial Ambient Blooms */}
        <Box
          sx={{
            position: 'absolute',
            top: '-8%',
            left: '4%',
            width: { xs: 300, md: 540 },
            height: { xs: 300, md: 540 },
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(6, 95, 70, 0.28) 0%, rgba(6, 95, 70, 0.06) 45%, transparent 72%)',
            pointerEvents: 'none',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            bottom: '-8%',
            right: '4%',
            width: { xs: 300, md: 540 },
            height: { xs: 300, md: 540 },
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(224, 168, 46, 0.2) 0%, rgba(224, 168, 46, 0.05) 45%, transparent 72%)',
            pointerEvents: 'none',
          }}
        />

        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 }, position: 'relative', zIndex: 2 }}>
          {/* Section Header */}
          <Box sx={{ textAlign: 'center', maxWidth: 760, mx: 'auto', mb: { xs: 5, md: 7.5 } }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'center', mb: 1.8 }}>
              <Box sx={{ width: 24, height: '1.5px', bgcolor: 'rgba(224,168,46,0.55)' }} />
              <Typography
                sx={{
                  color: DP_COLORS.goldBright,
                  fontWeight: 800,
                  fontSize: '0.76rem',
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                }}
              >
                4 Calm Steps · No Complicated Portals
              </Typography>
              <Box sx={{ width: 24, height: '1.5px', bgcolor: 'rgba(224,168,46,0.55)' }} />
            </Stack>

            <Typography
              component="h2"
              sx={{
                fontFamily: DP_SERIF_FONT,
                fontWeight: 700,
                color: '#FFFFFF',
                fontSize: { xs: '2rem', sm: '2.8rem', md: '3.25rem' },
                lineHeight: 1.14,
                letterSpacing: '-0.03em',
                mb: 1.8,
              }}
            >
              How the handbook &amp; audit <br />
              <Box
                component="span"
                sx={{
                  fontStyle: 'italic',
                  background: 'linear-gradient(135deg, #34D399 0%, #E0A82E 60%, #FDE68A 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                work for your son
              </Box>
            </Typography>
            <Typography sx={{ color: 'rgba(250,247,241,0.78)', fontSize: { xs: '0.94rem', sm: '1.1rem' }, lineHeight: 1.65 }}>
              Talk or type at your own pace. Get an honest mirror, clear chapters, and one simple page to keep him on track.
            </Typography>
          </Box>

          <Box sx={{ maxWidth: 940, mx: 'auto' }}>
            {/* STEP 01: PURE WHITE CARD */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2.8, sm: 3.8, md: 4.5 },
                borderRadius: { xs: '24px', sm: '30px' },
                bgcolor: '#FFFFFF',
                border: '2px solid rgba(255,255,255,0.95)',
                boxShadow: '0 18px 44px rgba(0, 0, 0, 0.28)',
              }}
            >
              <Grid container spacing={{ xs: 2.5, md: 4 }} sx={{ alignItems: 'center' }}>
                <Grid size={{ xs: 12, md: 7 }}>
                  <Box
                    sx={{
                      display: 'inline-flex',
                      px: 2,
                      py: 0.55,
                      borderRadius: '10px',
                      bgcolor: DP_COLORS.emeraldSoft,
                      border: `1.5px solid ${DP_COLORS.emeraldBorder}`,
                      mb: 1.6,
                    }}
                  >
                    <Typography sx={{ color: DP_COLORS.emerald, fontWeight: 900, fontSize: '0.82rem', letterSpacing: '0.08em' }}>
                      STEP 01
                    </Typography>
                  </Box>
                  <Typography component="h3" sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, color: DP_COLORS.ink, fontSize: { xs: '1.35rem', sm: '1.6rem' }, mb: 1 }}>
                    Tell us what you are seeing at home.
                  </Typography>
                  <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.95rem', lineHeight: 1.65 }}>
                    Tap the mic or type naturally—just like speaking with a trusted family physician. Four focused questions covering habits, correction, peers, and drive.
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, md: 5 }}>
                  <Box sx={{ bgcolor: '#F8F7F4', border: '1px solid #E5DFD3', borderRadius: '20px', p: 2.4, textAlign: 'center' }}>
                    <Stack direction="row" spacing={2} sx={{ justifyContent: 'center', alignItems: 'center', mb: 1.6 }}>
                      <Box
                        sx={{
                          width: 46,
                          height: 46,
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #065F46 0%, #C68B17 100%)',
                          display: 'grid',
                          placeItems: 'center',
                          color: '#FFFFFF',
                          boxShadow: '0 6px 18px rgba(6, 95, 70, 0.32)',
                        }}
                      >
                        <Mic size={22} />
                      </Box>
                      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', height: 28 }}>
                        {[18, 26, 14, 24, 12].map((h, i) => (
                          <motion.div
                            key={i}
                            animate={{ height: [8, h, 8] }}
                            transition={{ repeat: Infinity, duration: 1.1 + i * 0.14, ease: 'easeInOut' }}
                            style={{ width: 4, backgroundColor: '#065F46', borderRadius: 4 }}
                          />
                        ))}
                      </Stack>
                    </Stack>
                    <Typography sx={{ color: DP_COLORS.ink, fontWeight: 700, fontStyle: 'italic', fontSize: '0.84rem', lineHeight: 1.45, mb: 0.6 }}>
                      “He is 15, very bright, but spends four hours on his phone every evening and shuts down when I talk…”
                    </Typography>
                    <Typography sx={{ color: DP_COLORS.emerald, fontWeight: 800, fontSize: '0.74rem' }}>
                      Speak or type · 100% confidential
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </Paper>

            <AnimatedDownChevron id="dpChev1" stops={['#FFFFFF', '#FDE68A', '#E0A82E']} />

            {/* STEP 02: WARM CHAMPAGNE GOLD CARD */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2.8, sm: 3.8, md: 4.5 },
                borderRadius: { xs: '24px', sm: '30px' },
                background: 'linear-gradient(145deg, #FFFDF2 0%, #FEF0B8 100%)',
                border: '2px solid #D99A1E',
                boxShadow: '0 18px 44px rgba(217, 154, 30, 0.25)',
              }}
            >
              <Grid container spacing={{ xs: 2.5, md: 4 }} sx={{ alignItems: 'center' }}>
                <Grid size={{ xs: 12, md: 7 }}>
                  <Box
                    sx={{
                      display: 'inline-flex',
                      px: 2,
                      py: 0.55,
                      borderRadius: '10px',
                      bgcolor: '#C68B17',
                      mb: 1.6,
                    }}
                  >
                    <Typography sx={{ color: '#FFFFFF', fontWeight: 900, fontSize: '0.82rem', letterSpacing: '0.08em' }}>
                      STEP 02
                    </Typography>
                  </Box>
                  <Typography component="h3" sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, color: '#271A06', fontSize: { xs: '1.35rem', sm: '1.6rem' }, mb: 1 }}>
                    Receive his 5-Pillar Readiness Score &amp; exact chapters.
                  </Typography>
                  <Typography sx={{ color: '#4E3712', fontSize: '0.95rem', lineHeight: 1.65 }}>
                    No vague parenting advice. See his honest score across Coachability, Discipline, Drive, Emotional Control, and Mentorship—plus the exact chapters of the book built for his bottleneck.
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, md: 5 }}>
                  <Box sx={{ bgcolor: '#FFFFFF', border: '1.5px solid #EBD087', borderRadius: '20px', p: 2.2 }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 1.4 }}>
                      <Typography sx={{ fontSize: '0.74rem', fontWeight: 800, color: '#8A5B06', textTransform: 'uppercase' }}>
                        Sample Readiness Mirror
                      </Typography>
                      <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 800, fontSize: '1.35rem', color: DP_COLORS.ink }}>
                        64 / 100
                      </Typography>
                    </Stack>
                    {[
                      { label: 'Emotional Control', val: 72, color: '#065F46' },
                      { label: 'Daily Discipline', val: 48, color: '#C68B17' },
                      { label: 'Coachability', val: 56, color: '#D97706' },
                    ].map((row) => (
                      <Box key={row.label} sx={{ mb: 1 }}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.35 }}>
                          <Typography sx={{ fontSize: '0.74rem', fontWeight: 700, color: DP_COLORS.ink }}>{row.label}</Typography>
                          <Typography sx={{ fontSize: '0.74rem', fontWeight: 800, color: row.color }}>{row.val}%</Typography>
                        </Stack>
                        <Box sx={{ height: 6, borderRadius: 99, bgcolor: '#F3ECE0', overflow: 'hidden' }}>
                          <Box sx={{ width: `${row.val}%`, height: '100%', bgcolor: row.color, borderRadius: 99 }} />
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Grid>
              </Grid>
            </Paper>

            <AnimatedDownChevron id="dpChev2" stops={['#E0A82E', '#D97706', '#0D8060']} />

            {/* STEP 03: WARM SAND / HUMAN GUIDANCE CARD */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2.8, sm: 3.8, md: 4.5 },
                borderRadius: { xs: '24px', sm: '30px' },
                background: 'linear-gradient(145deg, #FFF8EE 0%, #FDE2BD 100%)',
                border: '2px solid #C97A2B',
                boxShadow: '0 18px 44px rgba(201, 122, 43, 0.25)',
              }}
            >
              <Grid container spacing={{ xs: 2.5, md: 4 }} sx={{ alignItems: 'center' }}>
                <Grid size={{ xs: 12, md: 7 }}>
                  <Box
                    sx={{
                      display: 'inline-flex',
                      px: 2,
                      py: 0.55,
                      borderRadius: '10px',
                      bgcolor: '#B45309',
                      mb: 1.6,
                    }}
                  >
                    <Typography sx={{ color: '#FFFFFF', fontWeight: 900, fontSize: '0.82rem', letterSpacing: '0.08em' }}>
                      STEP 03
                    </Typography>
                  </Box>
                  <Typography component="h3" sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, color: '#241409', fontSize: { xs: '1.35rem', sm: '1.6rem' }, mb: 1 }}>
                    Reserve the handbook—or jump on a 1-on-1 call.
                  </Typography>
                  <Typography sx={{ color: '#4A2C16', fontSize: '0.95rem', lineHeight: 1.65 }}>
                    Join Saturday’s free live Parent Advisory with anonymous questions, lock in your ₦9,999 print edition, or book a private 45-minute clarity call with your audit already attached.
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, md: 5 }}>
                  <Box sx={{ bgcolor: '#FFFCF6', border: '1px solid #DECAB4', borderRadius: '20px', p: 2.4 }}>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Box
                        sx={{
                          width: 46,
                          height: 46,
                          borderRadius: '50%',
                          bgcolor: DP_COLORS.deepForest,
                          color: DP_COLORS.goldBright,
                          display: 'grid',
                          placeItems: 'center',
                          fontFamily: DP_SERIF_FONT,
                          fontWeight: 800,
                          fontSize: '1.1rem',
                          flexShrink: 0,
                        }}
                      >
                        DA
                      </Box>
                      <Box>
                        <Typography sx={{ fontSize: '0.92rem', fontWeight: 800, color: DP_COLORS.ink }}>
                          {BOOK_LAUNCH_CONFIG.authorName}
                        </Typography>
                        <Typography sx={{ fontSize: '0.72rem', color: DP_COLORS.inkMuted }}>
                          Public Health Physician · Author
                        </Typography>
                      </Box>
                    </Stack>
                    <Box
                      sx={{
                        borderTop: '1px solid #E7D9C9',
                        mt: 2,
                        pt: 1.8,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                      }}
                    >
                      <Typography sx={{ fontSize: '1.25rem', fontWeight: 900, color: DP_COLORS.ink }}>
                        {BOOK_LAUNCH_CONFIG.oneOnOneCallFeeLabel} call
                      </Typography>
                      <Typography sx={{ fontSize: '0.74rem', fontWeight: 700, color: '#8A5B06' }}>
                        45-min Google Meet
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              </Grid>
            </Paper>

            {/* Human Guidance Highlight Aside (InnHubs Pro signature) */}
            <Box
              component="aside"
              sx={{
                width: { xs: '100%', md: '82%' },
                mx: 'auto',
                mt: 2.8,
                p: { xs: 2, sm: 2.5 },
                borderRadius: '18px',
                bgcolor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(224, 168, 46, 0.28)',
              }}
            >
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { xs: 'stretch', sm: 'center' } }}>
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontSize: '1.05rem', fontWeight: 800, color: '#FFFFFF' }}>
                    Prefer to listen live first? Join Saturday’s Free Parent Q&amp;A.
                  </Typography>
                  <Typography sx={{ mt: 0.4, fontSize: '0.82rem', color: 'rgba(250,247,241,0.75)' }}>
                    Every Saturday · 7:00 PM WAT · Private Google Meet + YouTube &amp; Instagram broadcast · Ask anonymously.
                  </Typography>
                </Box>
                <Button
                  onClick={openWeekendRsvp}
                  endIcon={<ArrowRight size={15} />}
                  sx={{
                    minHeight: 44,
                    px: 2.4,
                    borderRadius: '12px',
                    bgcolor: DP_COLORS.goldSoft,
                    color: '#5F3C04',
                    fontWeight: 800,
                    whiteSpace: 'nowrap',
                    '&:hover': { bgcolor: '#FDE8B0' },
                  }}
                >
                  RSVP Free
                </Button>
              </Stack>
            </Box>

            <AnimatedDownChevron id="dpChev3" stops={['#C97A2B', '#E0A82E', '#34D399']} />

            {/* STEP 04: SOFT BOTANICAL EMERALD FINISH CARD */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2.8, sm: 3.8, md: 4.5 },
                borderRadius: { xs: '24px', sm: '30px' },
                background: 'linear-gradient(145deg, #F2FCF6 0%, #D3F4DF 100%)',
                border: '2px solid #229963',
                boxShadow: '0 18px 44px rgba(6, 95, 70, 0.24)',
              }}
            >
              <Grid container spacing={{ xs: 2.5, md: 4 }} sx={{ alignItems: 'center' }}>
                <Grid size={{ xs: 12, md: 7 }}>
                  <Box
                    sx={{
                      display: 'inline-flex',
                      px: 2,
                      py: 0.55,
                      borderRadius: '10px',
                      bgcolor: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      mb: 1.6,
                    }}
                  >
                    <Typography sx={{ color: DP_COLORS.emerald, fontWeight: 900, fontSize: '0.82rem', letterSpacing: '0.08em' }}>
                      STEP 04
                    </Typography>
                  </Box>
                  <Typography component="h3" sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, color: '#0F3D29', fontSize: { xs: '1.35rem', sm: '1.6rem' }, mb: 1 }}>
                    Manage his progress on one calm page.
                  </Typography>
                  <Typography sx={{ color: '#17543A', fontSize: '0.95rem', lineHeight: 1.65 }}>
                    No messy dashboards or complicated logins. Your single <strong>My Son</strong> page holds his readiness score, 7-day habit check-ins, prescribed chapters, and private parent notes behind one Family Access Code.
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, md: 5 }}>
                  <Box sx={{ bgcolor: '#FFFFFF', border: '1.5px solid #9EE3BC', borderRadius: '20px', p: 2.2 }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.1 }}>
                      <Typography sx={{ color: DP_COLORS.emerald, fontWeight: 800, fontSize: '0.72rem' }}>
                        MY SON · DAY 2 CHECK-IN
                      </Typography>
                      <Typography sx={{ color: '#17543A', fontSize: '0.68rem', fontWeight: 700 }}>
                        Code: SON-4829
                      </Typography>
                    </Stack>
                    <Typography sx={{ color: '#0F3D29', fontWeight: 800, fontSize: '0.86rem', mb: 0.45 }}>
                      Replace one lecture with a 2-sentence standard
                    </Typography>
                    <Typography sx={{ color: '#17543A', fontSize: '0.74rem', mb: 1.4 }}>
                      “We docked phones together at 9:30 PM without an argument for the first time.”
                    </Typography>
                    <Box
                      sx={{
                        bgcolor: DP_COLORS.emerald,
                        color: '#FFFFFF',
                        borderRadius: '10px',
                        py: 0.85,
                        textAlign: 'center',
                        fontWeight: 800,
                        fontSize: '0.76rem',
                      }}
                    >
                      ✓ Marked Done · 3 of 5 habits completed
                    </Box>
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          </Box>

          {/* Bottom Step CTA */}
          <Box sx={{ mt: { xs: 6, md: 8 }, textAlign: 'center' }}>
            <Button
              component={Link}
              href="/books/audit"
              variant="contained"
              endIcon={<ArrowRight size={17} />}
              sx={{
                borderRadius: '999px',
                py: { xs: 1.4, sm: 1.75 },
                px: { xs: 3.5, sm: 5 },
                background: 'linear-gradient(135deg, #0D8060 0%, #065F46 52%, #C68B17 100%)',
                color: '#FFFFFF',
                fontFamily: DP_BUTTON_FONT,
                fontWeight: 900,
                fontSize: { xs: '0.94rem', sm: '1.05rem' },
                boxShadow: '0 12px 32px rgba(6, 95, 70, 0.45)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #096C50 0%, #044735 55%, #B8860B 100%)',
                  transform: 'translateY(-1px)',
                },
              }}
            >
              Start my free son audit
            </Button>
            <Typography sx={{ color: 'rgba(250,247,241,0.68)', fontSize: '0.8rem', mt: 1.5, fontWeight: 600 }}>
              Takes 5 minutes · Instant 5-pillar score + tailored 7-day plan (₦0)
            </Typography>
          </Box>
        </Container>
      </Box>

      {/* 5. 3-COLUMN OFFER & PRE-ORDER SECTION (EXACT INNHUBS PRO PRICING LAYOUT) */}
      <Box
        component="section"
        id="offer"
        sx={{
          scrollMarginTop: 120,
          py: { xs: 8, md: 11 },
          bgcolor: '#FFFDF8',
          borderTop: '1px solid #E6DDD0',
          position: 'relative',
          zIndex: 10,
        }}
      >
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2.5}
            sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'flex-end' }, mb: { xs: 4, md: 5.5 } }}
          >
            <Box sx={{ maxWidth: 580 }}>
              <Typography
                sx={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  letterSpacing: '0.16em',
                  color: DP_COLORS.emerald,
                  textTransform: 'uppercase',
                  mb: 1,
                }}
              >
                Start Where You Are
              </Typography>
              <Typography
                component="h2"
                sx={{
                  fontFamily: DP_SERIF_FONT,
                  fontWeight: 700,
                  fontSize: { xs: '2rem', sm: '2.65rem' },
                  lineHeight: 1.12,
                  letterSpacing: '-0.03em',
                  color: DP_COLORS.ink,
                }}
              >
                Begin free—or lock in the Founding 200 Edition.
              </Typography>
              <Typography sx={{ mt: 1.2, color: DP_COLORS.inkMuted, fontSize: '0.96rem', lineHeight: 1.65 }}>
                Every household gets the 5-minute Audit and My Son tracker free. Pre-order the 40-chapter handbook or book a 1-on-1 call whenever you want deeper structure.
              </Typography>
            </Box>

            {/* Founding 200 Progress Pill */}
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: '18px',
                bgcolor: '#FAF6EC',
                border: '1px solid #E6DAC4',
                minWidth: { xs: '100%', md: 280 },
              }}
            >
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 0.8 }}>
                <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: '#8A5B06', letterSpacing: '0.08em' }}>
                  FOUNDING 200 GOAL
                </Typography>
                <Typography sx={{ fontWeight: 900, fontSize: '0.88rem', color: DP_COLORS.ink }}>
                  {stats.totalCommittedCopies} / {stats.goalCopies} copies
                </Typography>
              </Stack>
              <Box sx={{ height: 7, borderRadius: 99, bgcolor: '#EAE1CF', overflow: 'hidden', mb: 0.7 }}>
                <Box
                  sx={{
                    width: `${Math.max(progressPct, 4)}%`,
                    height: '100%',
                    borderRadius: 99,
                    background: 'linear-gradient(90deg, #065F46 0%, #E0A82E 100%)',
                  }}
                />
              </Box>
              <Typography sx={{ fontSize: '0.74rem', color: DP_COLORS.inkMuted }}>
                Launch: {BOOK_LAUNCH_CONFIG.launchDateLabel} · {stats.rsvpCount} parents registered for Saturday Q&amp;A
              </Typography>
            </Paper>
          </Stack>

          {/* 3-Column Grid */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
              gap: 2.5,
            }}
          >
            {offers.map((offer) => (
              <Box
                component="article"
                key={offer.title}
                sx={{
                  p: { xs: 2.8, sm: 3.4 },
                  borderRadius: '24px',
                  bgcolor: offer.featured ? '#F4FBF7' : '#FFFFFF',
                  border: offer.featured ? `2px solid ${DP_COLORS.emerald}` : '1px solid #E5DDD0',
                  boxShadow: offer.featured
                    ? '0 18px 40px -18px rgba(6, 95, 70, 0.28)'
                    : '0 8px 24px -16px rgba(11, 26, 21, 0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  minWidth: 0,
                }}
              >
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography component="h3" sx={{ color: DP_COLORS.ink, fontSize: '1rem', fontWeight: 800 }}>
                    {offer.title}
                  </Typography>
                  <Box
                    component="span"
                    sx={{
                      px: 1.15,
                      py: 0.35,
                      borderRadius: '999px',
                      fontSize: '0.62rem',
                      fontWeight: 800,
                      letterSpacing: '0.07em',
                      whiteSpace: 'nowrap',
                      bgcolor: offer.featured ? DP_COLORS.emeraldSoft : DP_COLORS.goldSoft,
                      color: offer.featured ? DP_COLORS.emerald : '#8A5B06',
                    }}
                  >
                    {offer.badge}
                  </Box>
                </Stack>

                <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', mt: 2 }}>
                  <Typography
                    sx={{
                      fontFamily: DP_SERIF_FONT,
                      fontWeight: 700,
                      fontSize: { xs: '2.3rem', sm: '2.65rem' },
                      lineHeight: 1,
                      color: DP_COLORS.ink,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {offer.price}
                  </Typography>
                  <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.78rem' }}>
                    {offer.caption}
                  </Typography>
                </Stack>

                <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.9rem', lineHeight: 1.65, mt: 2, mb: 3, flex: 1 }}>
                  {offer.text}
                </Typography>

                <Typography sx={{ fontSize: '0.76rem', fontWeight: 700, color: '#7D5A18', mb: 2 }}>
                  {offer.footnote}
                </Typography>

                <Button
                  onClick={offer.onClick}
                  endIcon={<ArrowRight size={16} />}
                  sx={{
                    minHeight: 48,
                    borderRadius: '13px',
                    fontFamily: DP_BUTTON_FONT,
                    fontWeight: 800,
                    fontSize: '0.88rem',
                    bgcolor: offer.featured ? DP_COLORS.emerald : 'transparent',
                    color: offer.featured ? '#FFFFFF' : DP_COLORS.ink,
                    border: offer.featured ? '1px solid transparent' : '1.5px solid #D8CEBD',
                    '&:hover': {
                      bgcolor: offer.featured ? '#044735' : '#F6F0E5',
                    },
                  }}
                >
                  {offer.action}
                </Button>
              </Box>
            ))}
          </Box>

          {/* Compact 4-Part / 40-Chapter Roadmap Peek */}
          <Paper
            elevation={0}
            sx={{
              mt: 4,
              p: { xs: 2.5, sm: 3.5 },
              borderRadius: '24px',
              bgcolor: '#FAF6EC',
              border: '1px solid #E6DAC4',
            }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 2.5 }}
            >
              <Box>
                <Typography sx={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.14em', color: DP_COLORS.emerald, textTransform: 'uppercase' }}>
                  Inside the 40-Chapter Manuscript
                </Typography>
                <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: '1.45rem', color: DP_COLORS.ink }}>
                  Four practical stages from boyhood to grounded manhood
                </Typography>
              </Box>
              <Button
                variant="outlined"
                startIcon={<Calendar size={16} />}
                onClick={openWeekendRsvp}
                sx={{
                  borderRadius: '12px',
                  borderColor: DP_COLORS.emerald,
                  color: DP_COLORS.emerald,
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                }}
              >
                Join Saturday Live Q&amp;A
              </Button>
            </Stack>

            <Grid container spacing={2}>
              {BOOK_LAUNCH_CONFIG.bookParts.map((part) => (
                <Grid key={part.part} size={{ xs: 12, sm: 6 }}>
                  <Box
                    sx={{
                      height: '100%',
                      p: 2.2,
                      borderRadius: '18px',
                      bgcolor: '#FFFFFF',
                      border: '1px solid #EAE1D3',
                    }}
                  >
                    <Typography sx={{ fontSize: '0.7rem', fontWeight: 800, color: '#8A5B06', letterSpacing: '0.08em', mb: 0.4 }}>
                      {part.part.toUpperCase()} · {part.chapterRange.toUpperCase()}
                    </Typography>
                    <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: '1.08rem', color: DP_COLORS.ink, mb: 0.6 }}>
                      {part.title}
                    </Typography>
                    <Typography sx={{ fontSize: '0.84rem', color: DP_COLORS.inkMuted, lineHeight: 1.55, mb: 1.2 }}>
                      {part.summary}
                    </Typography>
                    <Stack spacing={0.5}>
                      {part.highlights.map((h) => (
                        <Stack key={h} direction="row" spacing={0.8} sx={{ alignItems: 'flex-start' }}>
                          <Check size={14} color={DP_COLORS.emerald} style={{ marginTop: 3, flexShrink: 0 }} />
                          <Typography sx={{ fontSize: '0.78rem', color: DP_COLORS.ink }}>{h}</Typography>
                        </Stack>
                      ))}
                    </Stack>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Container>
      </Box>

      {/* 6. 2-COLUMN NUMBERED FAQ SECTION (EXACT INNHUBS PRO LAYOUT) */}
      <Box
        id="faq"
        sx={{
          py: { xs: 8, md: 11 },
          position: 'relative',
          zIndex: 10,
          background: 'linear-gradient(135deg, #FAF7F1 0%, #F3ECE0 100%)',
          borderTop: '1px solid rgba(22, 33, 29, 0.07)',
        }}
      >
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
          <Grid container spacing={{ xs: 3, md: 7 }} sx={{ alignItems: 'flex-start' }}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Typography
                variant="overline"
                sx={{ color: '#8A5B06', fontWeight: 800, letterSpacing: '0.18em', mb: 1.2, display: 'block' }}
              >
                GOOD TO KNOW
              </Typography>
              <Typography
                component="h2"
                sx={{
                  fontFamily: DP_SERIF_FONT,
                  color: DP_COLORS.ink,
                  fontWeight: 700,
                  fontSize: { xs: '2rem', sm: '2.6rem' },
                  letterSpacing: '-0.03em',
                  lineHeight: 1.14,
                  maxWidth: 340,
                }}
              >
                A few questions before you start
              </Typography>
              <Box
                sx={{
                  width: 54,
                  height: 3,
                  borderRadius: 2,
                  background: 'linear-gradient(90deg, #065F46, #E0A82E)',
                  mt: 3,
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 8 }}>
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 0.5, sm: 1.5 },
                  borderRadius: '24px',
                  bgcolor: 'rgba(255, 255, 255, 0.88)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.95)',
                  boxShadow: '0 20px 60px -20px rgba(11, 26, 21, 0.14)',
                }}
              >
                {BOOK_LAUNCH_CONFIG.faqs.map((faq, index) => (
                  <Accordion
                    key={faq.question}
                    disableGutters
                    elevation={0}
                    sx={{
                      bgcolor: 'transparent',
                      borderRadius: '12px !important',
                      borderBottom:
                        index === BOOK_LAUNCH_CONFIG.faqs.length - 1
                          ? 0
                          : '1px solid rgba(22, 33, 29, 0.08)',
                      '&:before': { display: 'none' },
                      '&.Mui-expanded': { bgcolor: '#FAF8F3' },
                    }}
                  >
                    <AccordionSummary
                      expandIcon={
                        <Box
                          sx={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            bgcolor: DP_COLORS.emeraldSoft,
                            display: 'grid',
                            placeItems: 'center',
                            color: DP_COLORS.emerald,
                          }}
                        >
                          <ChevronDown size={17} />
                        </Box>
                      }
                      sx={{ px: { xs: 1.5, sm: 2 }, minHeight: 74 }}
                    >
                      <Stack direction="row" spacing={{ xs: 1.5, sm: 2.2 }} sx={{ alignItems: 'center', pr: 1.5 }}>
                        <Typography
                          component="span"
                          aria-hidden="true"
                          sx={{
                            color: '#8A5B06',
                            opacity: 0.72,
                            fontSize: '0.74rem',
                            fontWeight: 800,
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {String(index + 1).padStart(2, '0')}
                        </Typography>
                        <Typography
                          sx={{
                            color: DP_COLORS.ink,
                            fontWeight: 750,
                            fontSize: { xs: '0.94rem', sm: '1.03rem' },
                            lineHeight: 1.45,
                          }}
                        >
                          {faq.question}
                        </Typography>
                      </Stack>
                    </AccordionSummary>
                    <AccordionDetails sx={{ pl: { xs: 4.5, sm: 6.8 }, pr: { xs: 2, sm: 4 }, pb: 2.8 }}>
                      <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.94rem', lineHeight: 1.78 }}>
                        {faq.answer}
                      </Typography>
                    </AccordionDetails>
                  </Accordion>
                ))}
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 7. COMPACT LUXURY FOOTER */}
      <DarkporeLuxuryFooter variant="books" />

      {/* FULL-SCREEN TIKTOK VERTICAL REEL FEED MODAL */}
      <VerticalReelFeedModal
        open={reelModalOpen}
        reels={BOOK_LAUNCH_CONFIG.proseTeasers}
        initialIndex={activeReelIndex}
        onClose={() => setReelModalOpen(false)}
        onReserveFromReel={(reelId) => openPreorder(`reel_${reelId}`)}
      />

      {/* 1-ON-1 PARENT CLARITY CALL MODAL */}
      <OneOnOneCallModal
        open={callModalOpen}
        onClose={() => setCallModalOpen(false)}
      />

      {/* PRE-ORDER & SATURDAY RSVP MODAL */}
      <PreorderAndRsvpModal
        open={orderModalOpen}
        initialTab={orderModalTab}
        referralSource={orderReferral}
        onClose={() => setOrderModalOpen(false)}
        onSuccessStatsRefresh={refreshStats}
      />
    </Box>
  );
}
