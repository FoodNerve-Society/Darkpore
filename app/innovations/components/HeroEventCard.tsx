'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Box, Typography, Button, keyframes } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FLAGSHIP_BOOK_SLIDES,
  resolveBookPresentation,
  useBookTypewriter,
} from '@/components/books/useBookTypewriter';
import { getBookReleaseStage } from '@/components/books/bookStageHelpers';

export interface HeroTimeStatus {
  label: string;
  color: string;
  pulse: boolean;
}

interface HeroEventCardProps {
  alertItem: any;
  itemStatus: HeroTimeStatus | null;
  isFetchingDay: boolean;
}

const livePulse = keyframes`
  0% { transform: scale(0.92); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.72); }
  70% { transform: scale(1); box-shadow: 0 0 0 7px rgba(239, 68, 68, 0); }
  100% { transform: scale(0.92); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
`;

const shimmerBar = keyframes`
  0% { transform: translateX(-100%); }
  100% { transform: translateX(300%); }
`;

function HeroProtrudingBookCard({
  href,
  slug,
  title,
  coverArtUrl,
  shortCoverTitle,
  isBook,
  status,
  launchDate,
  baseCardSx,
  isFetchingDay,
}: {
  href: string;
  slug: string;
  title: string;
  coverArtUrl: string | null;
  shortCoverTitle: string;
  isBook: boolean;
  status?: string;
  launchDate?: string | null;
  baseCardSx: Record<string, unknown>;
  isFetchingDay: boolean;
}) {
  const [isPaused, setIsPaused] = useState(false);
  const presentation = resolveBookPresentation(slug, title, coverArtUrl);
  const theme = presentation.theme;
  const resolvedCoverUrl = presentation.coverUrl;
  const slides = presentation.slides || FLAGSHIP_BOOK_SLIDES;
  const stageInfo = getBookReleaseStage({
    status: status || 'active_deployment',
    launchDate: launchDate ?? null,
  });
  const { slideIndex, activeSlide } = useBookTypewriter(
    slides,
    isPaused
  );

  return (
    <Box
      component={Link}
      href={href}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      sx={{
        ...baseCardSx,
        textDecoration: 'none',
        bgcolor: '#FAFBF9',
        border: '1px solid #E2E8F0',
        px: { xs: 5.5, sm: 7, md: 7.5 },
        py: { xs: 3, md: 3.5 },
        display: 'flex',
        alignItems: 'flex-end',
        cursor: 'pointer',
        '&:hover .hero-book-cover': { transform: 'translateY(-5px)' },
        '&:hover .hero-one-word-cta': { bgcolor: theme.accent, color: theme.ctaInk },
      }}
    >
      <TopShimmer color={theme.accent} visible={isFetchingDay} />

      {/* Half-height rounded dark bar inside the hero daylight frame, with book bottom anchored inside */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          minHeight: { xs: 196, md: 198 },
          borderRadius: { xs: '26px', md: '30px' },
          background: theme.barGradient,
          border: `1px solid ${theme.border}`,
          boxShadow: '0 22px 46px -18px rgba(15, 23, 42, 0.42)',
          px: { xs: 2.75, sm: 3.5, md: 4 },
          py: { xs: 2.5, md: 3 },
          display: 'flex',
          alignItems: 'flex-end',
          gap: { xs: 2.5, sm: 3.5, md: 4 },
          overflow: 'visible',
        }}
      >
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

        {/* Full-height book resting INSIDE the bottom edge and rising proudly above the dark bar */}
        <Box
          className="hero-book-cover"
          sx={{
            position: 'relative',
            zIndex: 2,
            flexShrink: 0,
            display: { xs: 'none', sm: 'flex' },
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: { sm: 174, md: 204 },
            height: { sm: 232, md: 272 },
            mt: { sm: '-92px', md: '-128px' },
            mb: 0,
            borderRadius: '4px 14px 14px 4px',
            background: resolvedCoverUrl ? theme.coverBase : theme.barGradient,
            border: '1px solid rgba(255, 245, 232, 0.2)',
            boxShadow:
              '0 26px 48px -16px rgba(0, 0, 0, 0.58), 0 8px 18px -8px rgba(0, 0, 0, 0.36)',
            p: 2,
            pl: 2.85,
            overflow: 'hidden',
            transition: 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {resolvedCoverUrl ? (
            <>
              <Box
                component="img"
                src={resolvedCoverUrl}
                alt={shortCoverTitle}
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
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  inset: 0,
                  background: theme.coverScrim,
                }}
              />
            </>
          ) : (
            <Box
              aria-hidden="true"
              sx={{
                position: 'absolute',
                inset: 0,
                background: theme.glowGradient,
              }}
            />
          )}

          <Box
            aria-hidden="true"
            sx={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: 12,
              background:
                'linear-gradient(90deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.16) 75%, rgba(255,255,255,0.08) 100%)',
              zIndex: 2,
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
              bgcolor: 'rgba(255, 255, 255, 0.22)',
              zIndex: 2,
            }}
          />

          <Box sx={{ position: 'relative', zIndex: 3 }}>
            {!resolvedCoverUrl && (
              <Typography
                sx={{
                  fontFamily: 'var(--font-ysabeau-infant)',
                  fontSize: '0.6rem',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: theme.accentSoft,
                  mb: 0.5,
                }}
              >
                FoodNerve Press
              </Typography>
            )}
            <Typography
              sx={{
                fontFamily: 'var(--font-source-serif), Georgia, serif',
                fontWeight: 500,
                fontSize: { sm: '1.1rem', md: '1.25rem' },
                lineHeight: 1.12,
                letterSpacing: '-0.02em',
                color: theme.ink,
                textShadow: '0 2px 12px rgba(0, 0, 0, 0.45)',
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {shortCoverTitle}
            </Typography>
          </Box>

          <Typography
            sx={{
              position: 'relative',
              zIndex: 3,
              fontFamily: 'var(--font-ysabeau-infant)',
              fontSize: '0.62rem',
              fontWeight: 700,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: 'rgba(250, 247, 242, 0.85)',
            }}
          >
            {isBook ? stageInfo.coverFooter : 'Open Dossier'}
          </Typography>
        </Box>

        {/* Right synced typewriter + sub-question + one-word button */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 2,
            flex: 1,
            minWidth: 0,
            alignSelf: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
          }}
        >
          <Box>
            <Box sx={{ minHeight: { xs: '4rem', md: '3.6rem' }, mb: 0.85 }}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`hero-m-${slideIndex}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Typography
                    component="h3"
                    sx={{
                      fontFamily: 'var(--font-source-serif), Georgia, serif',
                      fontWeight: 500,
                      fontSize: { xs: '1.22rem', md: '1.42rem' },
                      lineHeight: 1.24,
                      letterSpacing: '-0.02em',
                      color: theme.ink,
                    }}
                  >
                    {activeSlide.main}
                  </Typography>
                </motion.div>
              </AnimatePresence>
            </Box>

            <Box sx={{ minHeight: '1.6rem' }}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`hero-q-${slideIndex}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Typography
                    sx={{
                      fontFamily: 'var(--font-ysabeau-infant)',
                      fontWeight: 600,
                      fontSize: { xs: '0.88rem', md: '0.94rem' },
                      lineHeight: 1.45,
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
            className="hero-one-word-cta"
            sx={{
              alignSelf: 'flex-start',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 112,
              whiteSpace: 'nowrap',
              px: 2.75,
              py: 0.9,
              borderRadius: '999px',
              bgcolor: theme.ctaBg,
              color: theme.ctaInk,
              fontFamily: 'var(--font-quicksand)',
              fontWeight: 800,
              fontSize: '0.88rem',
              transition: 'background-color 0.22s ease, color 0.22s ease',
            }}
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={`hero-cta-${slideIndex}`}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.2 }}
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

function formatDateParts(rawDate?: string | null) {
  if (!rawDate) return { month: '', day: '', time: '', fullDate: '' };
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return { month: '', day: '', time: '', fullDate: '' };
  return {
    month: d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    day: String(d.getDate()),
    time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
    fullDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  };
}

function getDeadlineDaysLeft(endDate?: string | null): number | null {
  if (!endDate) return null;
  const end = new Date(endDate).getTime();
  if (Number.isNaN(end)) return null;
  const diff = end - Date.now();
  if (diff <= 0) return 0;
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function TopShimmer({ color, visible }: { color: string; visible: boolean }) {
  if (!visible) return null;
  return (
    <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2.5, zIndex: 25, overflow: 'hidden', bgcolor: 'rgba(15,23,42,0.06)' }}>
      <Box sx={{ width: '35%', height: '100%', bgcolor: color, animation: `${shimmerBar} 1.1s infinite linear` }} />
    </Box>
  );
}

export default function HeroEventCard({ alertItem, itemStatus, isFetchingDay }: HeroEventCardProps) {
  const src = String(alertItem?.sourceType || '').toLowerCase();
  const isLiveNow = itemStatus?.label === 'HAPPENING NOW';
  const startParts = formatDateParts(alertItem?.startDate || alertItem?.date);
  const orgName = alertItem?.organizationName || alertItem?.category || 'FoodNerve';
  const rawLink: string | null = alertItem?.link || null;

  const baseCardSx = {
    flex: '0 0 100%',
    width: '100%',
    minWidth: '100%',
    maxWidth: '100%',
    height: '100%',
    position: 'relative' as const,
    borderRadius: '28px',
    overflow: 'hidden',
    boxSizing: 'border-box' as const,
    boxShadow: '0 18px 34px -14px rgba(15, 23, 42, 0.16), 0 4px 12px -4px rgba(15, 23, 42, 0.08)',
  };

  // =========================================================================
  // 1. LIVESTREAM -> Minimal Dark Cinema Frame + Whisper-Thin Play Ring
  // =========================================================================
  if (src === 'livestream') {
    const dotColor = isLiveNow ? '#EF4444' : '#F59E0B';
    return (
      <Box
        sx={{
          ...baseCardSx,
          bgcolor: '#090D16',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <TopShimmer color={dotColor} visible={isFetchingDay} />

        {alertItem?.imageUrl ? (
          <Box sx={{ position: 'absolute', inset: 0, zIndex: 0 }}>
            <Box component="img" src={alertItem.imageUrl} alt={alertItem?.title || 'Livestream'} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(9,13,22,0.62) 0%, rgba(9,13,22,0.22) 44%, rgba(9,13,22,0.94) 100%)' }} />
          </Box>
        ) : (
          <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(155deg, #161B2E 0%, #090D16 100%)', zIndex: 0 }} />
        )}

        {/* Quiet Broadcast Indicator (no bulky pills) */}
        <Box sx={{ position: 'relative', zIndex: 2, px: { xs: 6.5, md: 8 }, pt: { xs: 3, md: 3.5 }, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: dotColor, ...(isLiveNow ? { animation: `${livePulse} 1.8s infinite` } : {}) }} />
            <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.78rem', letterSpacing: '0.1em', color: '#FFFFFF', textTransform: 'uppercase' }}>
              {isLiveNow ? 'Live Now' : 'Livestream'}
            </Typography>
          </Box>
          {startParts.time && (
            <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 600, fontSize: '0.82rem', color: 'rgba(255,255,255,0.78)', fontVariantNumeric: 'tabular-nums' }}>
              {startParts.time}
            </Typography>
          )}
        </Box>

        {/* Centered Thin Play Ring */}
        <Box sx={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <Box
            component={rawLink ? Link : 'div'}
            href={rawLink || undefined}
            aria-label={isLiveNow ? 'Watch live broadcast' : 'Open livestream'}
            sx={{
              width: { xs: 56, md: 64 },
              height: { xs: 56, md: 64 },
              borderRadius: '50%',
              bgcolor: 'rgba(255, 255, 255, 0.1)',
              border: '1.5px solid rgba(255, 255, 255, 0.58)',
              backdropFilter: 'blur(6px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              textDecoration: 'none',
              transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.25s ease',
              '&:hover': { transform: 'scale(1.08)', bgcolor: 'rgba(255, 255, 255, 0.22)' },
            }}
          >
            <PlayArrowRoundedIcon sx={{ fontSize: { xs: 32, md: 36 }, ml: 0.3 }} />
          </Box>
        </Box>

        {/* Minimal Lower-Third Copy + Single Clean Button */}
        <Box sx={{ position: 'relative', zIndex: 2, px: { xs: 6.5, md: 8 }, pb: { xs: 3, md: 4 } }}>
          <Typography
            variant="h3"
            sx={{
              fontFamily: 'var(--font-dosis)',
              fontWeight: 700,
              mb: 1,
              fontSize: { xs: '1.55rem', md: '2.1rem' },
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
              color: '#FFFFFF',
              maxWidth: '24ch',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {alertItem?.title}
          </Typography>
          <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 600, fontSize: '0.88rem', color: 'rgba(248,250,252,0.74)', mb: 2.25 }}>
            {orgName}
          </Typography>
          {rawLink && (
            <Button
              variant="contained"
              component={Link}
              href={rawLink}
              endIcon={<ArrowForwardIcon sx={{ fontSize: '1rem !important' }} />}
              sx={{
                fontFamily: 'var(--font-quicksand)',
                bgcolor: '#FFFFFF',
                color: '#090D16',
                fontWeight: 700,
                borderRadius: '999px',
                px: 3,
                py: 1,
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': { bgcolor: '#F1F5F9', boxShadow: 'none' },
              }}
            >
              {isLiveNow ? 'Watch Live' : 'View Broadcast'}
            </Button>
          )}
        </Box>
      </Box>
    );
  }

  // =========================================================================
  // 2. MASTERCLASS -> Warm Ivory Atelier Split (no top bar, no nested boxes)
  // =========================================================================
  if (src === 'class' || src === 'masterclass') {
    return (
      <Box
        sx={{
          ...baseCardSx,
          bgcolor: '#FBF8F1',
          border: '1px solid #EAE2D0',
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1.38fr 0.85fr' },
        }}
      >
        <TopShimmer color="#B45309" visible={isFetchingDay} />

        {/* Left Ivory Editorial Column */}
        <Box sx={{ pl: { xs: 6.5, sm: 8 }, pr: { xs: 6.5, sm: 4 }, py: { xs: 3.5, md: 4.5 }, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.82rem', letterSpacing: '0.06em', textTransform: 'uppercase', color: '#9A6324', fontVariantNumeric: 'tabular-nums' }}>
            Masterclass{startParts.time ? ` · ${startParts.time}` : ''}
          </Typography>

          <Box sx={{ my: 2 }}>
            <Typography
              variant="h3"
              sx={{
                fontFamily: 'var(--font-dosis)',
                fontWeight: 700,
                fontSize: { xs: '1.55rem', md: '2.05rem' },
                lineHeight: 1.15,
                letterSpacing: '-0.02em',
                color: '#16271C',
                mb: 1.25,
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {alertItem?.title}
            </Typography>
            <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 600, fontSize: '0.9rem', color: '#5A675D' }}>
              {orgName}{startParts.fullDate ? ` · ${startParts.fullDate}` : ''}
            </Typography>
          </Box>

          <Box>
            {rawLink && (
              <Button
                variant="contained"
                component={Link}
                href={rawLink}
                endIcon={<ArrowForwardIcon sx={{ fontSize: '1rem !important' }} />}
                sx={{
                  fontFamily: 'var(--font-quicksand)',
                  bgcolor: '#16271C',
                  color: '#FBF8F1',
                  fontWeight: 700,
                  borderRadius: '999px',
                  px: 3,
                  py: 1,
                  textTransform: 'none',
                  boxShadow: 'none',
                  '&:hover': { bgcolor: '#223C2B', boxShadow: 'none' },
                }}
              >
                Join Class
              </Button>
            )}
          </Box>
        </Box>

        {/* Right Clean Framed Photo (hairline divider only) */}
        <Box sx={{ display: { xs: 'none', sm: 'block' }, position: 'relative', borderLeft: '1px solid #EAE2D0', overflow: 'hidden', bgcolor: '#EFE8D8' }}>
          {alertItem?.imageUrl && (
            <Box component="img" src={alertItem.imageUrl} alt={alertItem?.title || 'Masterclass'} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          )}
        </Box>
      </Box>
    );
  }

  // =========================================================================
  // 3. JOBS & LISTINGS -> Pure Daylight Swiss Dossier + Typographic Numeral
  // =========================================================================
  if (src === 'job' || src === 'listing') {
    const isJob = src === 'job';
    const daysLeft = getDeadlineDaysLeft(alertItem?.endDate);
    return (
      <Box
        sx={{
          ...baseCardSx,
          bgcolor: '#FFFFFF',
          border: '1px solid #E2ECE6',
          background: 'linear-gradient(165deg, #F4FAF6 0%, #FFFFFF 52%)',
          px: { xs: 6.5, md: 8 },
          py: { xs: 3.5, md: 4.5 },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <TopShimmer color="#059669" visible={isFetchingDay} />

        {/* Top Row: Quiet Inline Type + Minimal Swiss Countdown Numeral */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, pt: 0.5 }}>
            <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#059669' }} />
            <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#065F46' }}>
              {isJob ? 'Opportunity' : 'Listing'}
            </Typography>
          </Box>

          <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
            <Typography sx={{ fontFamily: 'var(--font-dosis)', fontWeight: 600, fontSize: { xs: '2.25rem', md: '2.9rem' }, lineHeight: 0.9, color: '#059669', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.03em' }}>
              {daysLeft !== null ? `${daysLeft}d` : 'Open'}
            </Typography>
            <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 600, fontSize: '0.72rem', color: '#4B6B5C', mt: 0.4 }}>
              {daysLeft !== null ? 'left to apply' : 'accepting now'}
            </Typography>
          </Box>
        </Box>

        {/* Center Crisp Role Title + Single Context Line */}
        <Box sx={{ my: 2 }}>
          <Typography
            variant="h3"
            sx={{
              fontFamily: 'var(--font-dosis)',
              fontWeight: 700,
              fontSize: { xs: '1.65rem', md: '2.25rem' },
              lineHeight: 1.14,
              letterSpacing: '-0.025em',
              color: '#0F172A',
              maxWidth: '24ch',
              mb: 1.25,
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {alertItem?.title}
          </Typography>
          <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 600, fontSize: '0.92rem', color: '#52655D' }}>
            {orgName}{startParts.fullDate ? ` · Posted ${startParts.fullDate}` : ''}
          </Typography>
        </Box>

        {/* Clean Single Action */}
        <Box>
          {rawLink && (
            <Button
              variant="contained"
              component={Link}
              href={rawLink}
              endIcon={<ArrowForwardIcon sx={{ fontSize: '1rem !important' }} />}
              sx={{
                fontFamily: 'var(--font-quicksand)',
                bgcolor: '#059669',
                color: '#FFFFFF',
                fontWeight: 700,
                borderRadius: '999px',
                px: 3.25,
                py: 1,
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': { bgcolor: '#047857', boxShadow: 'none' },
              }}
            >
              {isJob ? 'View Role & Apply' : 'View Listing'}
            </Button>
          )}
        </Box>
      </Box>
    );
  }

  // =========================================================================
  // 4. BOOKS & PROJECTS -> Protruding-Top Soft-Cover Monograph Showcase
  // =========================================================================
  if (src === 'campaign') {
    const slug = String(alertItem?.slug || alertItem?.sourceId || '');
    const title = String(alertItem?.title || 'FoodNerve Edition');
    const isBook =
      String(alertItem?.categoryLabel || '').toUpperCase() === 'BOOK' ||
      String(alertItem?.link || '').startsWith('/books/') ||
      slug.includes('sons') ||
      title.toLowerCase().includes('book') ||
      title.toLowerCase().includes('chapter') ||
      title.toLowerCase().includes('sons');
    const publicHref =
      alertItem?.link || (isBook ? `/books/${slug}` : `/projects/${slug}`);
    const shortCoverTitle = title.split(':')[0].trim();
    const coverArtUrl = alertItem?.imageUrl || null;

    return (
      <HeroProtrudingBookCard
        href={publicHref}
        slug={slug}
        title={title}
        coverArtUrl={coverArtUrl}
        shortCoverTitle={shortCoverTitle}
        isBook={isBook}
        status={alertItem?.status}
        launchDate={alertItem?.launchDate ?? null}
        baseCardSx={baseCardSx}
        isFetchingDay={isFetchingDay}
      />
    );
  }

  // =========================================================================
  // 5. FELLOWSHIP MEETUP -> Quiet Twilight Architectural Date Invitation
  // =========================================================================
  if (src === 'meetevent' || src === 'meetup') {
    return (
      <Box
        sx={{
          ...baseCardSx,
          bgcolor: '#15182E',
          background: 'linear-gradient(155deg, #1E2140 0%, #131629 100%)',
          border: '1px solid rgba(199, 210, 254, 0.16)',
          px: { xs: 6.5, md: 8 },
          py: { xs: 3.5, md: 4.5 },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <TopShimmer color="#A5B4FC" visible={isFetchingDay} />

        {/* Architectural Typographic Date Stack (no bulky white box) */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.25 }}>
          <Typography sx={{ fontFamily: 'var(--font-dosis)', fontWeight: 500, fontSize: { xs: '2.75rem', md: '3.4rem' }, lineHeight: 0.85, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.03em' }}>
            {startParts.day || '--'}
          </Typography>
          <Box sx={{ width: '1px', height: 34, bgcolor: 'rgba(199, 210, 254, 0.24)' }} />
          <Box>
            <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.1em', color: '#A5B4FC', textTransform: 'uppercase' }}>
              {startParts.month || 'EVENT'} · Fellowship Meetup
            </Typography>
            <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 600, fontSize: '0.88rem', color: 'rgba(224, 231, 255, 0.78)', fontVariantNumeric: 'tabular-nums' }}>
              {startParts.time || 'Evening Session'}
            </Typography>
          </Box>
        </Box>

        {/* Quiet Invitation Headline */}
        <Box sx={{ my: 2 }}>
          <Typography
            variant="h3"
            sx={{
              fontFamily: 'var(--font-dosis)',
              fontWeight: 700,
              fontSize: { xs: '1.65rem', md: '2.25rem' },
              lineHeight: 1.14,
              letterSpacing: '-0.02em',
              color: '#FFFFFF',
              maxWidth: '24ch',
              mb: 1,
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {alertItem?.title}
          </Typography>
          <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 600, fontSize: '0.9rem', color: 'rgba(199, 210, 254, 0.75)' }}>
            {orgName}
          </Typography>
        </Box>

        {/* Clean White Action */}
        <Box>
          {rawLink && (
            <Button
              variant="contained"
              component={Link}
              href={rawLink}
              endIcon={<ArrowForwardIcon sx={{ fontSize: '1rem !important' }} />}
              sx={{
                fontFamily: 'var(--font-quicksand)',
                bgcolor: '#FFFFFF',
                color: '#15182E',
                fontWeight: 700,
                borderRadius: '999px',
                px: 3.25,
                py: 1,
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': { bgcolor: '#E0E7FF', boxShadow: 'none' },
              }}
            >
              View Meetup
            </Button>
          )}
        </Box>
      </Box>
    );
  }

  // =========================================================================
  // 6. ARTICLE / REPORT / VIDEO -> Uncluttered 50/50 Magazine Plate
  // =========================================================================
  const isVideo = src === 'video';
  const labelText = isVideo ? 'Video' : src === 'report' ? 'Report' : 'Article';
  return (
    <Box
      sx={{
        ...baseCardSx,
        bgcolor: '#FFFFFF',
        border: '1px solid #E5E9F0',
        display: 'grid',
        gridTemplateRows: '46% 54%',
      }}
    >
      <TopShimmer color="#0284C7" visible={isFetchingDay} />

      {/* Clean Unadorned Top Photograph */}
      <Box sx={{ position: 'relative', overflow: 'hidden', bgcolor: '#0F172A' }}>
        {alertItem?.imageUrl && (
          <Box component="img" src={alertItem.imageUrl} alt={alertItem?.title || labelText} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        )}
      </Box>

      {/* Crisp White Editorial Lower Half */}
      <Box sx={{ px: { xs: 6.5, md: 8 }, py: { xs: 2.5, md: 3 }, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', bgcolor: '#FFFFFF' }}>
        <Box>
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.85, mb: 0.85 }}>
            <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#0284C7' }} />
            <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 700, fontSize: '0.78rem', letterSpacing: '0.07em', textTransform: 'uppercase', color: '#0369A1' }}>
              {labelText}
            </Typography>
            <Typography sx={{ fontFamily: 'var(--font-ysabeau-infant)', fontWeight: 600, fontSize: '0.82rem', color: '#64748B' }}>
              · {orgName}
            </Typography>
          </Box>

          <Typography
            variant="h3"
            sx={{
              fontFamily: 'var(--font-dosis)',
              fontWeight: 700,
              fontSize: { xs: '1.42rem', md: '1.85rem' },
              lineHeight: 1.18,
              letterSpacing: '-0.02em',
              color: '#0F172A',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {alertItem?.title}
          </Typography>
        </Box>

        <Box sx={{ mt: 1.25 }}>
          {rawLink && (
            <Button
              variant="contained"
              component={Link}
              href={rawLink}
              endIcon={<ArrowForwardIcon sx={{ fontSize: '1rem !important' }} />}
              sx={{
                fontFamily: 'var(--font-quicksand)',
                bgcolor: '#0F172A',
                color: '#FFFFFF',
                fontWeight: 700,
                borderRadius: '999px',
                px: 3,
                py: 0.9,
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': { bgcolor: '#1E293B', boxShadow: 'none' },
              }}
            >
              {isVideo ? 'Watch Video' : 'Read Article'}
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  );
}
