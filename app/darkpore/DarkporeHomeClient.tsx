'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Box, Button, Chip, Container, Grid, IconButton, Paper, Stack, Typography } from '@mui/material';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  Cpu,
  Globe2,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Sprout,
  Video,
} from 'lucide-react';
import DarkporePillNavbar from './components/DarkporePillNavbar';
import DarkporeLuxuryFooter from './components/DarkporeLuxuryFooter';
import {
  DP_BUTTON_FONT,
  DP_COLORS,
  DP_SERIF_FONT,
  primaryHaloButtonSx,
  secondaryGlassButtonSx,
} from './components/darkporeProTokens';

interface VentureDeal {
  id: string;
  title: string;
  sector: string;
  summary: string;
  minCapital: string;
  metricBadge: string;
  thesisNote: string;
}

const ACTIVE_VENTURES: VentureDeal[] = [
  {
    id: 'solar-cold-chain',
    title: 'Solar Cold-Chain Franchise',
    sector: 'Energy & Logistics',
    summary:
      'A distributed network of off-grid solar cold rooms engineered to eliminate 40% post-harvest loss across Nigeria’s rural tomato, pepper, and perishable belts.',
    minCapital: '₦50,000,000',
    metricBadge: '40% Post-Harvest Loss Cut',
    thesisNote: 'Physical cold infrastructure + real-time telemetry.',
  },
  {
    id: 'urban-efinrin',
    title: 'Urban Efinrin Microfarms',
    sector: 'Controlled Agriculture',
    summary:
      'High-yield hydroponic vertical farming pods retrofitted inside under-utilized Lagos warehouses, supplying year-round premium herbs and urban produce.',
    minCapital: '₦15,000,000',
    metricBadge: 'Year-Round Urban Yield',
    thesisNote: 'Zero land-tenure friction · Modular urban footprint.',
  },
  {
    id: 'agro-data-licensing',
    title: 'AgroLLM Data Licensing',
    sector: 'AI & Sovereign Data',
    summary:
      'Proprietary intelligence corpus capturing 500,000+ rural African agronomy workflows—structured for institutional B2B licensing across governments and development banks.',
    minCapital: '₦100,000,000',
    metricBadge: '500K+ Field Datapoints',
    thesisNote: 'Neural pipelines grounded in real African field data.',
  },
];

const STUDIO_THESIS_HIGHLIGHTS = [
  {
    tag: '1-TO-N VENTURE STUDIO',
    line: '“We do not chase vanity apps—we architect the physical rails and neural pipelines moving Africa’s real economy.”',
    subline: 'Rockefeller Foundation Vision Prize laureate building franchise-ready infrastructure.',
  },
  {
    tag: 'FOOD SYSTEMS & LOGISTICS',
    line: '“From solar cold rooms to urban hydroponics, every venture tackles one of Africa’s 7 structural bottlenecks.”',
    subline: 'Capital-efficient physical units paired with software oversight from day one.',
  },
  {
    tag: 'GENERATIONAL LEADERSHIP',
    line: '“Infrastructure outlives its builders only when the next generation of young men is equipped with discipline and spine.”',
    subline: 'Explore Dr. Adefolami’s 40-chapter Boy-Child Handbook & Parent Audit under Darkpore Books.',
  },
];

const SEVEN_WAHAALAS = [
  'Land Tenure Clarity',
  'Access to Patient Capital',
  'Off-Grid Energy & Cold-Chain',
  'Verified Farm Inputs',
  'Logistics & Corridor Safety',
  'Post-Harvest Spoilage',
  'Affordable High-Density Protein',
];

const INSTITUTIONAL_PARTNERS = [
  'Rockefeller Foundation',
  'World Bank IFC',
  'Bill & Melinda Gates Foundation',
  'Lagos State Government',
];

export default function DarkporeHomeClient() {
  const [activeDealIdx, setActiveDealIdx] = useState(0);
  const [thesisIdx, setThesisIdx] = useState(0);
  const [thesisPaused, setThesisPaused] = useState(false);

  // Auto-advance Active Ventures Split-Stage every 5.5s
  useEffect(() => {
    const t = window.setInterval(() => {
      setActiveDealIdx((i) => (i + 1) % ACTIVE_VENTURES.length);
    }, 5500);
    return () => window.clearInterval(t);
  }, []);

  // Auto-cycle Hero Thesis card
  useEffect(() => {
    if (thesisPaused) return;
    const t = window.setInterval(() => {
      setThesisIdx((i) => (i + 1) % STUDIO_THESIS_HIGHLIGHTS.length);
    }, 5200);
    return () => window.clearInterval(t);
  }, [thesisPaused]);

  const activeDeal = ACTIVE_VENTURES[activeDealIdx];
  const activeThesis = STUDIO_THESIS_HIGHLIGHTS[thesisIdx];

  return (
    <Box
      sx={{
        bgcolor: DP_COLORS.canvas,
        backgroundImage:
          'radial-gradient(circle, rgba(6, 95, 70, 0.055) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
        color: DP_COLORS.ink,
        position: 'relative',
        overflowX: 'clip',
        minHeight: '100svh',
      }}
    >
      {/* Luminous Zero-Blur Ambient Radial Blooms (InnHubs Pro Signature) */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: '-8%',
          left: '4%',
          width: { xs: '72vw', md: '50vw' },
          height: { xs: '72vw', md: '50vw' },
          background:
            'radial-gradient(circle, rgba(6, 95, 70, 0.11) 0%, rgba(6, 95, 70, 0.03) 44%, transparent 72%)',
          borderRadius: '50%',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: '12%',
          right: '2%',
          width: { xs: '64vw', md: '46vw' },
          height: { xs: '64vw', md: '46vw' },
          background:
            'radial-gradient(circle, rgba(224, 168, 46, 0.14) 0%, rgba(224, 168, 46, 0.04) 42%, transparent 70%)',
          borderRadius: '50%',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* 1. SHARED FLOATING FROSTED PILL NAVBAR */}
      <DarkporePillNavbar variant="studio" />

      {/* 2. EDITORIAL VENTURE STUDIO HERO */}
      <Container
        maxWidth="lg"
        sx={{
          position: 'relative',
          zIndex: 5,
          pt: { xs: 17.5, sm: 20.5, md: 22 },
          pb: { xs: 7, md: 10 },
          px: { xs: 2, sm: 3 },
        }}
      >
        <Box sx={{ textAlign: 'center', maxWidth: 900, mx: 'auto' }}>
          {/* Pulsing Credential Pill */}
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1.1,
              px: 2.1,
              py: 0.75,
              borderRadius: '999px',
              bgcolor: 'rgba(255, 255, 255, 0.88)',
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
                bgcolor: DP_COLORS.goldBright,
                boxShadow: '0 0 0 4px rgba(224, 168, 46, 0.24)',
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
              Rockefeller Vision Prize Laureate · Darkpore Media Africa
            </Typography>
          </Box>

          {/* Editorial Serif Display Headline */}
          <Typography
            component="h1"
            sx={{
              fontFamily: DP_SERIF_FONT,
              fontWeight: 700,
              fontSize: { xs: '2.45rem', sm: '3.65rem', md: '4.4rem' },
              lineHeight: 1.06,
              letterSpacing: '-0.035em',
              color: DP_COLORS.ink,
              mb: 2.25,
            }}
          >
            Engineering the Future of <br />
            <Box
              component="span"
              sx={{
                fontStyle: 'italic',
                background: 'linear-gradient(135deg, #065F46 0%, #0D8060 50%, #B8860B 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              African Infrastructure.
            </Box>
          </Typography>

          <Typography
            sx={{
              color: DP_COLORS.inkMuted,
              fontSize: { xs: '1rem', sm: '1.16rem' },
              lineHeight: 1.65,
              maxWidth: 700,
              mx: 'auto',
              mb: { xs: 3.5, sm: 4.2 },
            }}
          >
            Darkpore Media Africa operates a <strong>1-to-n Venture Studio</strong>. We don’t just ship software—we architect the physical pipelines, food systems, and leadership playbooks shaping the continent’s next decade.
          </Typography>

          {/* Interactive Thesis Spotlight Card (InnHubs Pro Hero Card Craft) */}
          <Paper
            elevation={0}
            sx={{
              maxWidth: 740,
              mx: 'auto',
              mb: { xs: 3.5, sm: 4.5 },
              p: { xs: 2.2, sm: 2.8 },
              borderRadius: '22px',
              bgcolor: 'rgba(255, 255, 255, 0.85)',
              backdropFilter: 'blur(16px)',
              border: '1.5px solid rgba(6, 95, 70, 0.14)',
              boxShadow: '0 14px 38px rgba(11, 26, 21, 0.06)',
              textAlign: 'left',
            }}
          >
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.1 }}>
              <Chip
                label={activeThesis.tag}
                size="small"
                sx={{
                  bgcolor: DP_COLORS.emeraldSoft,
                  color: DP_COLORS.emerald,
                  border: `1px solid ${DP_COLORS.emeraldBorder}`,
                  fontWeight: 800,
                  fontSize: '0.68rem',
                  letterSpacing: '0.08em',
                }}
              />
              <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center' }}>
                {STUDIO_THESIS_HIGHLIGHTS.map((item, i) => (
                  <Box
                    key={item.tag}
                    onClick={() => setThesisIdx(i)}
                    sx={{
                      width: i === thesisIdx ? 22 : 8,
                      height: 8,
                      borderRadius: 99,
                      bgcolor: i === thesisIdx ? DP_COLORS.emerald : 'rgba(22,33,29,0.18)',
                      cursor: 'pointer',
                      transition: 'all 0.25s ease',
                    }}
                  />
                ))}
                <IconButton
                  size="small"
                  aria-label={thesisPaused ? 'Resume thesis cycle' : 'Pause thesis cycle'}
                  onClick={() => setThesisPaused((p) => !p)}
                  sx={{ color: DP_COLORS.inkMuted, ml: 0.4 }}
                >
                  {thesisPaused ? <Play size={14} /> : <Pause size={14} />}
                </IconButton>
              </Stack>
            </Stack>
            <Typography
              sx={{
                fontFamily: DP_SERIF_FONT,
                fontSize: { xs: '1.12rem', sm: '1.28rem' },
                fontWeight: 700,
                color: DP_COLORS.ink,
                lineHeight: 1.4,
                mb: 0.65,
              }}
            >
              {activeThesis.line}
            </Typography>
            <Typography sx={{ fontSize: '0.86rem', color: DP_COLORS.inkMuted }}>
              {activeThesis.subline}
            </Typography>
          </Paper>

          {/* Dual Signature Action Buttons */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.6}
            sx={{ justifyContent: 'center', alignItems: 'center', mb: 2.8 }}
          >
            <Button
              component={Link}
              href="/ventures"
              variant="contained"
              endIcon={<ArrowRight size={18} />}
              sx={{ ...primaryHaloButtonSx, width: { xs: '100%', sm: 'auto' }, minWidth: { sm: 245 } }}
            >
              Explore Active Ventures
            </Button>
            <Button
              component={Link}
              href="/partners"
              variant="outlined"
              startIcon={<Video size={17} />}
              sx={{ ...secondaryGlassButtonSx, width: { xs: '100%', sm: 'auto' } }}
            >
              Book a 1-on-1 Meeting
            </Button>
            <Button
              component={Link}
              href="/books"
              variant="text"
              startIcon={<BookOpen size={16} />}
              sx={{
                color: '#8A5B06',
                fontFamily: DP_BUTTON_FONT,
                fontWeight: 800,
                fontSize: '0.9rem',
                px: 1.6,
                '&:hover': { bgcolor: DP_COLORS.goldSoft },
              }}
            >
              Darkpore Books →
            </Button>
          </Stack>

          {/* Credibility Assurances */}
          <Stack
            direction="row"
            spacing={{ xs: 1.5, sm: 3 }}
            useFlexGap
            sx={{ justifyContent: 'center', flexWrap: 'wrap', color: DP_COLORS.inkMuted, fontSize: '0.8rem', fontWeight: 600 }}
          >
            <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
              <ShieldCheck size={15} color={DP_COLORS.emerald} />
              <span>Private Institutional Deal Rooms</span>
            </Stack>
            <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
              <Globe2 size={15} color={DP_COLORS.emerald} />
              <span>Lagos &amp; Pan-African Execution</span>
            </Stack>
            <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
              <Building2 size={15} color={DP_COLORS.emerald} />
              <span>Physical Rails + AI Oversight</span>
            </Stack>
          </Stack>
        </Box>
      </Container>

      {/* 3. ACTIVE VENTURES SPLIT-STAGE DOSSIER (DEEP OBSIDIAN FOREST THEATER BAND) */}
      <Box
        sx={{
          py: { xs: 8, md: 11 },
          bgcolor: DP_COLORS.deepForest,
          background: 'linear-gradient(180deg, #0B1A15 0%, #07120E 100%)',
          color: '#FAF7F1',
          borderTop: `2px solid ${DP_COLORS.deepForestBorder}`,
          borderBottom: `2px solid ${DP_COLORS.deepForestBorder}`,
          position: 'relative',
          zIndex: 10,
        }}
      >
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'flex-end' }, mb: { xs: 4, md: 5.5 } }}
          >
            <Box>
              <Typography
                variant="overline"
                sx={{ color: DP_COLORS.goldBright, fontWeight: 800, letterSpacing: '0.18em', display: 'block', mb: 0.6 }}
              >
                LIVE PORTFOLIO · SPLIT-STAGE DOSSIER
              </Typography>
              <Typography
                component="h2"
                sx={{
                  fontFamily: DP_SERIF_FONT,
                  fontWeight: 700,
                  fontSize: { xs: '2rem', sm: '2.75rem' },
                  color: '#FFFFFF',
                  lineHeight: 1.12,
                }}
              >
                Active Ventures
              </Typography>
            </Box>
            <Button
              component={Link}
              href="/ventures"
              variant="outlined"
              endIcon={<ArrowRight size={16} />}
              sx={{
                borderRadius: '999px',
                borderColor: 'rgba(224,168,46,0.45)',
                color: DP_COLORS.goldBright,
                fontWeight: 800,
                px: 2.5,
                '&:hover': { bgcolor: 'rgba(224,168,46,0.1)', borderColor: DP_COLORS.goldBright },
              }}
            >
              See All Ventures
            </Button>
          </Stack>

          <Grid container spacing={3} sx={{ alignItems: 'stretch' }}>
            {/* Left Interactive Index */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Stack spacing={1.5} sx={{ height: '100%' }}>
                {ACTIVE_VENTURES.map((deal, idx) => {
                  const isActive = idx === activeDealIdx;
                  return (
                    <Paper
                      key={deal.id}
                      elevation={0}
                      onClick={() => setActiveDealIdx(idx)}
                      sx={{
                        p: 2.4,
                        borderRadius: '20px',
                        cursor: 'pointer',
                        bgcolor: isActive ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                        border: isActive
                          ? `1.5px solid ${DP_COLORS.goldBright}`
                          : '1px solid rgba(255, 255, 255, 0.1)',
                        transition: 'all 0.25s ease',
                        '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.08)' },
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          letterSpacing: '0.12em',
                          textTransform: 'uppercase',
                          color: isActive ? DP_COLORS.goldBright : 'rgba(250,247,241,0.55)',
                          mb: 0.4,
                        }}
                      >
                        {deal.sector}
                      </Typography>
                      <Typography
                        sx={{
                          fontFamily: DP_SERIF_FONT,
                          fontWeight: 700,
                          fontSize: '1.15rem',
                          color: isActive ? '#FFFFFF' : 'rgba(250,247,241,0.75)',
                          mb: 1.4,
                        }}
                      >
                        {deal.title}
                      </Typography>

                      {/* Animated 5.5s Progress Rail */}
                      <Box sx={{ height: 3, borderRadius: 99, bgcolor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                        {isActive && (
                          <motion.div
                            key={activeDealIdx}
                            initial={{ width: '0%' }}
                            animate={{ width: '100%' }}
                            transition={{ duration: 5.5, ease: 'linear' }}
                            style={{ height: '100%', background: '#E0A82E' }}
                          />
                        )}
                      </Box>
                    </Paper>
                  );
                })}
              </Stack>
            </Grid>

            {/* Right Elevated Dossier Stage */}
            <Grid size={{ xs: 12, md: 8 }}>
              <Paper
                elevation={0}
                sx={{
                  height: '100%',
                  p: { xs: 2.8, sm: 4 },
                  borderRadius: '26px',
                  background:
                    'linear-gradient(145deg, rgba(255,255,255,0.08) 0%, rgba(6,95,70,0.16) 100%)',
                  border: '1.5px solid rgba(255, 255, 255, 0.14)',
                  backdropFilter: 'blur(18px)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <Box>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2}
                    sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 2.5 }}
                  >
                    <Box>
                      <Chip
                        label={activeDeal.metricBadge}
                        size="small"
                        sx={{
                          bgcolor: 'rgba(224, 168, 46, 0.16)',
                          color: DP_COLORS.goldBright,
                          border: '1px solid rgba(224, 168, 46, 0.35)',
                          fontWeight: 800,
                          fontSize: '0.7rem',
                          mb: 1.2,
                        }}
                      />
                      <Typography
                        component="h3"
                        sx={{
                          fontFamily: DP_SERIF_FONT,
                          fontWeight: 700,
                          fontSize: { xs: '1.65rem', sm: '2.15rem' },
                          color: '#FFFFFF',
                          lineHeight: 1.15,
                        }}
                      >
                        {activeDeal.title}
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        px: 2.2,
                        py: 1.3,
                        borderRadius: '16px',
                        bgcolor: 'rgba(0, 0, 0, 0.32)',
                        border: '1px solid rgba(255,255,255,0.12)',
                        textAlign: { xs: 'left', sm: 'right' },
                      }}
                    >
                      <Typography sx={{ fontSize: '0.68rem', fontWeight: 800, color: 'rgba(250,247,241,0.6)', letterSpacing: '0.08em' }}>
                        MINIMUM CAPITAL
                      </Typography>
                      <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 800, fontSize: '1.35rem', color: DP_COLORS.goldBright }}>
                        {activeDeal.minCapital}
                      </Typography>
                    </Box>
                  </Stack>

                  <Typography sx={{ color: 'rgba(250, 247, 241, 0.86)', fontSize: '1.05rem', lineHeight: 1.7, mb: 2 }}>
                    {activeDeal.summary}
                  </Typography>
                  <Typography sx={{ color: '#34D399', fontSize: '0.86rem', fontWeight: 700, mb: 3.5 }}>
                    ✦ {activeDeal.thesisNote}
                  </Typography>
                </Box>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <Button
                    component={Link}
                    href={`/ventures/${activeDeal.id}`}
                    variant="contained"
                    endIcon={<ArrowRight size={17} />}
                    sx={{
                      flex: 1,
                      bgcolor: DP_COLORS.goldBright,
                      color: '#0B1A15',
                      fontFamily: DP_BUTTON_FONT,
                      fontWeight: 800,
                      borderRadius: '13px',
                      py: 1.25,
                      '&:hover': { bgcolor: '#F4C14F' },
                    }}
                  >
                    Enter Venture Deal Room
                  </Button>
                  <Button
                    component={Link}
                    href="/partners"
                    variant="outlined"
                    sx={{
                      borderRadius: '13px',
                      borderColor: 'rgba(255,255,255,0.28)',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      px: 2.8,
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', borderColor: '#FFFFFF' },
                    }}
                  >
                    Request Investor Deck
                  </Button>
                </Stack>
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 4. FEATURED FLAGSHIP INITIATIVE SPOTLIGHT — BRIDGING TO /BOOKS */}
      <Box sx={{ py: { xs: 8, md: 11 }, position: 'relative', zIndex: 10 }}>
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, sm: 4.5, md: 5.5 },
              borderRadius: '30px',
              background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF4E6 100%)',
              border: '1.5px solid #E5D9C3',
              boxShadow: '0 24px 64px -20px rgba(11, 26, 21, 0.12)',
            }}
          >
            <Grid container spacing={{ xs: 3, md: 5 }} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 12, md: 7 }}>
                <Chip
                  icon={<BookOpen size={14} />}
                  label="NEW FLAGSHIP PUBLICATION · JANUARY 2027 LAUNCH"
                  sx={{
                    bgcolor: DP_COLORS.emeraldSoft,
                    color: DP_COLORS.emerald,
                    border: `1px solid ${DP_COLORS.emeraldBorder}`,
                    fontWeight: 800,
                    fontSize: '0.7rem',
                    mb: 2,
                  }}
                />
                <Typography
                  component="h2"
                  sx={{
                    fontFamily: DP_SERIF_FONT,
                    fontWeight: 700,
                    fontSize: { xs: '1.9rem', sm: '2.55rem' },
                    lineHeight: 1.13,
                    color: DP_COLORS.ink,
                    mb: 1.6,
                  }}
                >
                  The Boy-Child Handbook &amp; Free Parent–Son Audit
                </Typography>
                <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.98rem', lineHeight: 1.7, mb: 3 }}>
                  Written by <strong>Dr. Adefolami Agunbiade</strong>, this 40-chapter handbook pairs vertical chapter reels, a free 5-minute Parent–Son Readiness Audit, live Saturday Q&amp;A sessions, and a single private tracker to help African and diaspora parents raise grounded sons.
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4}>
                  <Button
                    component={Link}
                    href="/books"
                    variant="contained"
                    endIcon={<ArrowRight size={17} />}
                    sx={{ ...primaryHaloButtonSx }}
                  >
                    Explore Books &amp; Reels
                  </Button>
                  <Button
                    component={Link}
                    href="/books/audit"
                    variant="outlined"
                    startIcon={<Sparkles size={16} />}
                    sx={{ ...secondaryGlassButtonSx }}
                  >
                    Take Free 5-Min Audit
                  </Button>
                </Stack>
              </Grid>

              <Grid size={{ xs: 12, md: 5 }}>
                <Box
                  sx={{
                    p: 3,
                    borderRadius: '24px',
                    bgcolor: DP_COLORS.deepForest,
                    color: '#FAF7F1',
                    border: `1.5px solid ${DP_COLORS.deepForestBorder}`,
                    boxShadow: '0 20px 50px rgba(11, 26, 21, 0.25)',
                  }}
                >
                  <Typography sx={{ fontSize: '0.7rem', fontWeight: 800, color: DP_COLORS.goldBright, letterSpacing: '0.14em', mb: 1.2 }}>
                    INSIDE DARKPORE BOOKS
                  </Typography>
                  <Stack spacing={1.5}>
                    {[
                      '45-second TikTok-style vertical chapter reels',
                      'AI 5-Pillar Parent–Son Readiness Diagnostic (₦0)',
                      'Early-Bird Founding 200 Edition (₦9,999)',
                      'Weekly Saturday Live Q&A + 1-on-1 Clarity Calls',
                    ].map((point) => (
                      <Stack key={point} direction="row" spacing={1.2} sx={{ alignItems: 'center' }}>
                        <Box
                          sx={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            bgcolor: 'rgba(52, 211, 153, 0.16)',
                            color: '#34D399',
                            display: 'grid',
                            placeItems: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Check size={14} />
                        </Box>
                        <Typography sx={{ fontSize: '0.88rem', color: '#FAF7F1', fontWeight: 600 }}>
                          {point}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Box>
              </Grid>
            </Grid>
          </Paper>
        </Container>
      </Box>

      {/* 5. MANIFESTO & THE 7 WAHAALAS (HIGH-CONTRAST INNHUBS PRO STEP BAND) */}
      <Box
        sx={{
          py: { xs: 8, md: 12 },
          bgcolor: '#0C1C16',
          background: 'linear-gradient(180deg, #0C1C16 0%, #07120E 100%)',
          color: '#FAF7F1',
          borderTop: `2px solid ${DP_COLORS.deepForestBorder}`,
        }}
      >
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
          <Grid container spacing={{ xs: 4, md: 6 }} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography
                variant="overline"
                sx={{ color: DP_COLORS.goldBright, fontWeight: 800, letterSpacing: '0.18em', display: 'block', mb: 1 }}
              >
                OUR 1-TO-N MANIFESTO
              </Typography>
              <Typography
                component="h2"
                sx={{
                  fontFamily: DP_SERIF_FONT,
                  fontWeight: 700,
                  fontSize: { xs: '2.1rem', sm: '3rem' },
                  lineHeight: 1.1,
                  color: '#FFFFFF',
                  mb: 2,
                }}
              >
                Software alone cannot feed Africa.
              </Typography>
              <Typography sx={{ color: 'rgba(250,247,241,0.78)', fontSize: '1.02rem', lineHeight: 1.7, mb: 3.5 }}>
                We won the 2020 Rockefeller Foundation Vision Prize because we understood that decentralized African food systems require <strong>physical rails</strong> bridged by <strong>neural networks</strong>—built systematically from first principles.
              </Typography>
              <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Button
                  component={Link}
                  href="/thesis"
                  variant="contained"
                  endIcon={<ArrowRight size={16} />}
                  sx={{
                    bgcolor: DP_COLORS.goldBright,
                    color: '#0B1A15',
                    fontFamily: DP_BUTTON_FONT,
                    fontWeight: 800,
                    borderRadius: '13px',
                    px: 3,
                    py: 1.2,
                    '&:hover': { bgcolor: '#F4C14F' },
                  }}
                >
                  Read the Manifesto
                </Button>
                <Button
                  component={Link}
                  href="/stress-test"
                  variant="outlined"
                  sx={{
                    borderRadius: '13px',
                    borderColor: 'rgba(255,255,255,0.28)',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    px: 2.5,
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' },
                  }}
                >
                  Run Model Stress Test
                </Button>
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 2.8, sm: 3.8 },
                  borderRadius: '26px',
                  bgcolor: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(224,168,46,0.28)',
                }}
              >
                <Typography
                  sx={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    color: DP_COLORS.goldBright,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    mb: 2,
                  }}
                >
                  The 7 Wahaalas We Engineer Around
                </Typography>
                <Grid container spacing={1.4} sx={{ mb: 3 }}>
                  {SEVEN_WAHAALAS.map((item) => (
                    <Grid key={item} size={{ xs: 12, sm: 6 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Check size={15} color="#34D399" />
                        <Typography sx={{ fontSize: '0.9rem', color: '#FAF7F1', fontWeight: 600 }}>
                          {item}
                        </Typography>
                      </Stack>
                    </Grid>
                  ))}
                </Grid>
                <Grid container spacing={1.5}>
                  {[
                    { Icon: Sprout, label: 'Physical Rails' },
                    { Icon: Cpu, label: 'Neural Telemetry' },
                    { Icon: Building2, label: 'Franchise Scale' },
                  ].map(({ Icon, label }) => (
                    <Grid key={label} size={{ xs: 4 }}>
                      <Box
                        sx={{
                          p: 1.4,
                          borderRadius: '14px',
                          bgcolor: 'rgba(0,0,0,0.3)',
                          border: '1px solid rgba(255,255,255,0.09)',
                          textAlign: 'center',
                        }}
                      >
                        <Icon size={18} color={DP_COLORS.goldBright} style={{ margin: '0 auto 4px' }} />
                        <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: '#FAF7F1' }}>
                          {label}
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 6. INSTITUTIONAL CREDIBILITY STRIP */}
      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#FFFDF8', borderTop: '1px solid #E6DDD0' }}>
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 }, textAlign: 'center' }}>
          <Typography
            sx={{
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.16em',
              color: DP_COLORS.inkSubtle,
              textTransform: 'uppercase',
              mb: 3,
            }}
          >
            Ecosystem Recognition &amp; Institutional Dialogues
          </Typography>
          <Grid container spacing={2} sx={{ justifyContent: 'center' }}>
            {INSTITUTIONAL_PARTNERS.map((partner) => (
              <Grid key={partner} size={{ xs: 12, sm: 6, md: 3 }}>
                <Box
                  sx={{
                    py: 2,
                    px: 2.5,
                    borderRadius: '16px',
                    bgcolor: '#FAF6EE',
                    border: '1px solid #EAE1D1',
                  }}
                >
                  <Typography
                    sx={{
                      fontFamily: DP_SERIF_FONT,
                      fontWeight: 700,
                      fontSize: '1.05rem',
                      color: DP_COLORS.ink,
                    }}
                  >
                    {partner}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* 7. COMPACT LUXURY FOOTER */}
      <DarkporeLuxuryFooter variant="studio" />
    </Box>
  );
}
