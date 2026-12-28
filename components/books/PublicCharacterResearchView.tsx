'use client';

import React, { useId, useMemo, useState } from 'react';
import Link from 'next/link';
import { Avatar, Box, Container, Grid, Stack, Typography } from '@mui/material';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { plusJakartaSans } from '@/theme/fonts';
import {
  getSlotKindLabel,
  type PublicBookCharacterDetail,
} from '@/lib/books/storyDeskConstants';
import { resolveBookPresentation } from './useBookTypewriter';

// Daylight Editorial tokens matching /books/[slug]
const PAPER_GROUND = '#FAFBF9';
const SLATE_INK = '#0F172A';
const SECONDARY_INK = '#475569';
const MUTED_INK = '#64748B';
const FOREST_DEEP = '#064E3B';
const FOREST_INK = '#065F46';
const HAIRLINE = '#E2E8F0';
const SOFT_HAIRLINE = 'rgba(148, 163, 184, 0.24)';

const SERIF_FONT = 'var(--font-source-serif), Georgia, serif';
const SANS_FONT = plusJakartaSans.style.fontFamily;

const PARCHMENT_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.3'/%3E%3C/svg%3E\")";

const SUMMARY_GLASS = {
  surface:
    'linear-gradient(155deg, rgba(252, 246, 234, 0.9) 0%, rgba(248, 242, 229, 0.85) 54%, rgba(244, 234, 212, 0.76) 100%)',
  border: 'rgba(180, 130, 50, 0.24)',
  shadow:
    '0 22px 52px -30px rgba(120, 74, 24, 0.22), 0 0 0 1px rgba(255, 252, 244, 0.76), inset 0 0 30px rgba(130, 92, 46, 0.08), inset 0 1px 0 rgba(255, 253, 246, 0.94)',
};

const LEDGER_GLASS = {
  surface:
    'linear-gradient(155deg, rgba(241, 249, 242, 0.88) 0%, rgba(248, 242, 229, 0.84) 54%, rgba(226, 244, 232, 0.74) 100%)',
  border: 'rgba(16, 185, 129, 0.24)',
  shadow:
    '0 22px 52px -30px rgba(16, 185, 129, 0.22), 0 0 0 1px rgba(255, 252, 244, 0.74), inset 0 0 30px rgba(130, 92, 46, 0.07), inset 0 1px 0 rgba(255, 253, 246, 0.92)',
};

const FOOTER_GLASS = {
  surface:
    'linear-gradient(155deg, rgba(246, 248, 245, 0.92) 0%, rgba(248, 244, 234, 0.86) 100%)',
  border: 'rgba(100, 116, 139, 0.22)',
  shadow:
    '0 18px 40px -28px rgba(15, 23, 42, 0.16), 0 0 0 1px rgba(255, 253, 248, 0.82), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
};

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
  if (!iso) return '';
  try {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function isSafeHttpUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function getSafeImageUrl(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/images/') && !trimmed.includes('..')) {
    return trimmed;
  }
  return isSafeHttpUrl(trimmed) ? trimmed : null;
}

function getHostnameLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return 'View source';
  }
}

function cleanDashes(text: string): string {
  return text
    .replace(/\s+[\u2014\u2013]\s+/g, ', ')
    .replace(/[\u2014\u2013]/g, ', ');
}

export interface PublicCharacterResearchViewProps {
  character: PublicBookCharacterDetail;
}

export default function PublicCharacterResearchView({
  character,
}: PublicCharacterResearchViewProps) {
  const heroArchClipId = `character-hero-arch-${useId().replace(/:/g, '')}`;
  const [photoFailed, setPhotoFailed] = useState(false);

  const presentation = useMemo(
    () => resolveBookPresentation(character.bookSlug, character.bookTitle),
    [character.bookSlug, character.bookTitle],
  );
  const theme = presentation.theme;

  const bookHref = `/books/${encodeURIComponent(character.bookSlug)}`;
  const displayName = character.displayName.trim() || 'Featured Subject';
  const safePhotoUrl = photoFailed ? null : getSafeImageUrl(character.publicPhotoUrl);
  const chapterCode = String(character.chapterNumber).padStart(2, '0');
  const cleanChapterTitle = cleanDashes(character.chapterTitle || '').trim();
  const chapterChipLabel = cleanChapterTitle
    ? `Chapter ${chapterCode} · ${cleanChapterTitle}`
    : `Chapter ${chapterCode}`;

  const locationLabel = [character.country.trim(), character.continent.trim()]
    .filter(Boolean)
    .join(', ');

  const updatedLabel = formatDateShort(character.updatedAt);
  const slotKindLabel = getSlotKindLabel(character.slotKind);
  const summaryParagraphs = useMemo(() => {
    const clean = cleanDashes(character.publicResearchSummary || '').trim();
    if (!clean) return [];
    return clean
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [character.publicResearchSummary]);

  const researcher = character.researcherCredit;
  const researcherHandle = researcher?.username
    ? `@${researcher.username.replace(/^@/, '')}`
    : null;

  return (
    <Box
      sx={{
        bgcolor: PAPER_GROUND,
        backgroundImage:
          'radial-gradient(ellipse 76% 520px at 50% 420px, rgba(249, 168, 92, 0.085) 0%, rgba(16, 185, 129, 0.035) 50%, transparent 82%)',
        color: SLATE_INK,
        minHeight: '100vh',
        fontFamily: SANS_FONT,
        pb: { xs: 10, md: 14 },
      }}
    >
      {/* 1. COVER-MATCHED SMOKED-CRIMSON DARK EDITORIAL HERO */}
      <Box
        component="header"
        sx={{
          position: 'relative',
          color: theme.ink,
          pt: { xs: 13, md: 15.5 },
          pb: { xs: 7, md: 10 },
          overflow: 'visible',
        }}
      >
        {/* Subtle open-book bottom arch matching /books/[slug] */}
        <svg
          aria-hidden="true"
          width="0"
          height="0"
          style={{ position: 'absolute', pointerEvents: 'none' }}
        >
          <defs>
            <clipPath id={heroArchClipId} clipPathUnits="objectBoundingBox">
              <path d="M 0 0 L 1 0 L 1 1 Q 0.5 0.9 0 1 Z" />
            </clipPath>
          </defs>
        </svg>

        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
            zIndex: 0,
            background: theme.barGradient,
            clipPath: `url(#${heroArchClipId})`,
            WebkitClipPath: `url(#${heroArchClipId})`,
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

        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2 }}>
          {/* Breadcrumb navigation */}
          <Box
            component="nav"
            aria-label="Back to book"
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1.5,
              mb: { xs: 3.5, md: 4.5 },
            }}
          >
            <Box
              component={Link}
              href={bookHref}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                color: theme.accentSoft,
                textDecoration: 'none',
                fontSize: '0.88rem',
                fontWeight: 600,
                borderRadius: '8px',
                px: 0.5,
                py: 0.25,
                ml: -0.5,
                transition: 'color 0.2s ease',
                '&:hover': {
                  color: theme.ink,
                },
                '&:focus-visible': {
                  outline: `2px solid ${theme.accent}`,
                  outlineOffset: 3,
                },
              }}
            >
              <ArrowLeft size={16} />
              <span>Back to {character.bookTitle}</span>
            </Box>

            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1.5,
                py: 0.55,
                borderRadius: '999px',
                bgcolor: 'rgba(255, 245, 232, 0.1)',
                border: '1px solid rgba(255, 245, 232, 0.2)',
                color: theme.accentSoft,
                fontSize: '0.76rem',
                fontWeight: 700,
              }}
            >
              <BookOpen size={13} />
              <span>{slotKindLabel}</span>
            </Box>
          </Box>

          <Grid
            container
            spacing={{ xs: 3.5, md: 6 }}
            sx={{ alignItems: { xs: 'flex-start', md: 'center' } }}
          >
            {/* LEFT: Framed editorial portrait or serif monogram fallback */}
            <Grid size={{ xs: 12, sm: 5, md: 3.6 }}>
              <Box
                sx={{
                  position: 'relative',
                  width: '100%',
                  maxWidth: { xs: 230, sm: 255, md: 276 },
                  mx: { xs: 'auto', sm: 0 },
                  aspectRatio: '4 / 5',
                  borderRadius: '24px',
                  overflow: 'hidden',
                  bgcolor: theme.coverBase,
                  border: '1px solid rgba(255, 245, 232, 0.24)',
                  boxShadow:
                    '0 30px 64px -20px rgba(0, 0, 0, 0.62), 0 10px 24px -10px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 250, 240, 0.2)',
                }}
              >
                {safePhotoUrl ? (
                  <>
                    <Box
                      component="img"
                      src={safePhotoUrl}
                      alt={`Portrait of ${displayName}`}
                      onError={() => setPhotoFailed(true)}
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: 'center top',
                        display: 'block',
                      }}
                    />
                    <Box
                      aria-hidden="true"
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg, rgba(24, 12, 16, 0) 64%, rgba(24, 12, 16, 0.42) 100%)',
                        pointerEvents: 'none',
                      }}
                    />
                  </>
                ) : (
                  <Box
                    aria-label={`${displayName} editorial monogram`}
                    sx={{
                      position: 'relative',
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      textAlign: 'center',
                      p: 3,
                      background:
                        'linear-gradient(160deg, rgba(64, 28, 30, 0.96) 0%, rgba(33, 16, 21, 0.98) 62%, rgba(22, 10, 14, 1) 100%)',
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        inset: 0,
                        backgroundImage: PARCHMENT_GRAIN_URI,
                        opacity: 0.22,
                        mixBlendMode: 'soft-light',
                        pointerEvents: 'none',
                      },
                    }}
                  >
                    <Box
                      aria-hidden="true"
                      sx={{
                        position: 'absolute',
                        inset: 12,
                        borderRadius: '16px',
                        border: '1px solid rgba(253, 215, 176, 0.18)',
                        pointerEvents: 'none',
                      }}
                    />

                    <Typography
                      sx={{
                        position: 'relative',
                        zIndex: 1,
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        letterSpacing: '0.14em',
                        textTransform: 'uppercase',
                        color: theme.accentSoft,
                        opacity: 0.88,
                      }}
                    >
                      Chapter {chapterCode}
                    </Typography>

                    <Typography
                      sx={{
                        position: 'relative',
                        zIndex: 1,
                        fontFamily: SERIF_FONT,
                        fontSize: { xs: '3.6rem', md: '4.1rem' },
                        fontWeight: 600,
                        lineHeight: 1,
                        letterSpacing: '-0.03em',
                        color: theme.ink,
                      }}
                    >
                      {getInitials(displayName)}
                    </Typography>

                    <Typography
                      sx={{
                        position: 'relative',
                        zIndex: 1,
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        color: 'rgba(253, 248, 244, 0.72)',
                      }}
                    >
                      {displayName.toLowerCase().includes('pseudonym')
                        ? 'Identity protected'
                        : 'Portrait coming soon'}
                    </Typography>
                  </Box>
                )}
              </Box>
            </Grid>

            {/* RIGHT: Name, headline, chapter chip, location, verification pill, and chapter question */}
            <Grid size={{ xs: 12, sm: 7, md: 8.4 }}>
              <Stack
                direction="row"
                spacing={1}
                useFlexGap
                sx={{ flexWrap: 'wrap', alignItems: 'center', mb: 2 }}
              >
                {/* Chapter chip */}
                <Box
                  component="span"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    px: 1.5,
                    py: 0.55,
                    borderRadius: '999px',
                    bgcolor: 'rgba(255, 245, 232, 0.12)',
                    border: '1px solid rgba(255, 245, 232, 0.24)',
                    color: theme.ink,
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {chapterChipLabel}
                </Box>

                {/* Verification status pill */}
                {character.isVerified ? (
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.6,
                      px: 1.4,
                      py: 0.55,
                      borderRadius: '999px',
                      bgcolor: 'rgba(16, 185, 129, 0.2)',
                      border: '1px solid rgba(110, 231, 183, 0.45)',
                      color: '#D1FAE5',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                    }}
                  >
                    <CheckCircle2 size={14} />
                    <span>Verified</span>
                  </Box>
                ) : (
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.6,
                      px: 1.4,
                      py: 0.55,
                      borderRadius: '999px',
                      bgcolor: 'rgba(245, 158, 11, 0.2)',
                      border: '1px solid rgba(252, 211, 77, 0.45)',
                      color: '#FEF3C7',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                    }}
                  >
                    <Clock size={14} />
                    <span>In verification</span>
                  </Box>
                )}
              </Stack>

              <Typography
                component="h1"
                sx={{
                  fontFamily: SERIF_FONT,
                  fontSize: { xs: '2.15rem', sm: '2.7rem', md: '3.2rem' },
                  fontWeight: 500,
                  lineHeight: 1.08,
                  letterSpacing: '-0.025em',
                  color: theme.ink,
                  mb: character.roleOrHeadline ? 1.25 : 2,
                }}
              >
                {displayName}
              </Typography>

              {character.roleOrHeadline && (
                <Typography
                  sx={{
                    fontFamily: SANS_FONT,
                    fontSize: { xs: '1.02rem', md: '1.14rem' },
                    fontWeight: 500,
                    lineHeight: 1.5,
                    color: theme.accentSoft,
                    maxWidth: '58ch',
                    mb: 2,
                  }}
                >
                  {cleanDashes(character.roleOrHeadline)}
                </Typography>
              )}

              {(locationLabel || updatedLabel) && (
                <Stack
                  direction="row"
                  spacing={{ xs: 2, sm: 3 }}
                  useFlexGap
                  sx={{
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    mb: character.chapterQuestion ? 2.75 : 0,
                    color: 'rgba(253, 248, 244, 0.8)',
                    fontSize: '0.86rem',
                  }}
                >
                  {locationLabel && (
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.7 }}>
                      <MapPin size={15} color={theme.accent} />
                      <span>{locationLabel}</span>
                    </Box>
                  )}

                  {updatedLabel && (
                    <Box sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      Updated {updatedLabel}
                    </Box>
                  )}
                </Stack>
              )}

              {/* Approved central chapter question */}
              {character.chapterQuestion && (
                <Box
                  sx={{
                    mt: 1,
                    p: { xs: 2, sm: 2.35 },
                    borderRadius: '18px',
                    bgcolor: 'rgba(255, 245, 232, 0.08)',
                    border: '1px solid rgba(255, 245, 232, 0.16)',
                    borderLeft: `3px solid ${theme.accent}`,
                    maxWidth: '64ch',
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      color: theme.accentSoft,
                      mb: 0.55,
                    }}
                  >
                    Question this story tests
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontStyle: 'italic',
                      fontSize: { xs: '1.05rem', md: '1.18rem' },
                      lineHeight: 1.5,
                      color: theme.ink,
                    }}
                  >
                    &ldquo;{cleanDashes(character.chapterQuestion)}&rdquo;
                  </Typography>
                </Box>
              )}
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 2. WARM DAYLIGHT LOWER ARCHIVAL WORKSPACE */}
      <Container maxWidth="lg" sx={{ mt: { xs: 3, md: 4.5 } }}>
        <Stack spacing={{ xs: 3.5, md: 4.5 }} sx={{ maxWidth: 960, mx: 'auto' }}>
          {/* SECTION A: RESEARCH SUMMARY & RESEARCHER CREDIT */}
          <Box
            component="section"
            aria-labelledby="research-summary-heading"
            sx={{
              position: 'relative',
              overflow: 'hidden',
              background: SUMMARY_GLASS.surface,
              border: `1px solid ${SUMMARY_GLASS.border}`,
              borderRadius: '24px',
              p: { xs: 3, sm: 4, md: 4.5 },
              boxShadow: SUMMARY_GLASS.shadow,
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: 0,
                borderRadius: 'inherit',
                backgroundImage: PARCHMENT_GRAIN_URI,
                mixBlendMode: 'multiply',
                opacity: 0.22,
                pointerEvents: 'none',
                zIndex: 0,
              },
            }}
          >
            <Box sx={{ position: 'relative', zIndex: 1 }}>
              <Typography
                id="research-summary-heading"
                component="h2"
                sx={{
                  fontFamily: SERIF_FONT,
                  fontSize: { xs: '1.6rem', md: '1.95rem' },
                  fontWeight: 500,
                  letterSpacing: '-0.02em',
                  color: SLATE_INK,
                  mb: 1.75,
                }}
              >
                What the research found
              </Typography>

              {summaryParagraphs.length > 0 ? (
                <Stack spacing={1.75} sx={{ maxWidth: '68ch' }}>
                  {summaryParagraphs.map((paragraph, idx) => (
                    <Typography
                      key={`summary-p-${idx}`}
                      sx={{
                        fontFamily: SANS_FONT,
                        fontSize: { xs: '0.98rem', md: '1.03rem' },
                        lineHeight: 1.75,
                        color: SLATE_INK,
                      }}
                    >
                      {paragraph}
                    </Typography>
                  ))}
                </Stack>
              ) : (
                <Typography
                  sx={{
                    fontSize: '0.96rem',
                    lineHeight: 1.7,
                    color: SECONDARY_INK,
                    maxWidth: '64ch',
                  }}
                >
                  The research desk is preparing the public summary for this profile. Verified
                  facts and sources appear below once checked.
                </Typography>
              )}

              {/* Researcher credit card */}
              {researcher && (
                <Box
                  sx={{
                    mt: 3.25,
                    pt: 2.75,
                    borderTop: `1px solid rgba(180, 130, 50, 0.2)`,
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#78350F',
                      mb: 1.35,
                    }}
                  >
                    Researcher credit
                  </Typography>

                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 2,
                      p: 2,
                      borderRadius: '18px',
                      bgcolor: 'rgba(255, 255, 255, 0.64)',
                      border: '1px solid rgba(180, 130, 50, 0.18)',
                      boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.9)',
                    }}
                  >
                    <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center', minWidth: 0 }}>
                      <Avatar
                        src={getSafeImageUrl(researcher.avatarUrl) ?? undefined}
                        alt={researcher.name}
                        sx={{
                          width: 46,
                          height: 46,
                          bgcolor: theme.coverBase,
                          color: theme.ink,
                          fontFamily: SERIF_FONT,
                          fontSize: '0.9rem',
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(researcher.name)}
                      </Avatar>

                      <Box sx={{ minWidth: 0 }}>
                        {researcher.profileHref ? (
                          <Box
                            component={Link}
                            href={researcher.profileHref}
                            sx={{
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 0.65,
                              color: SLATE_INK,
                              borderRadius: '6px',
                              '&:hover': {
                                color: '#92400E',
                                textDecoration: 'underline',
                              },
                              '&:focus-visible': {
                                outline: '2px solid #92400E',
                                outlineOffset: 3,
                              },
                            }}
                          >
                            <Typography
                              component="span"
                              sx={{
                                fontSize: '0.98rem',
                                fontWeight: 700,
                                color: 'inherit',
                              }}
                            >
                              {researcher.name}
                            </Typography>
                            <ArrowUpRight size={14} color="#92400E" />
                          </Box>
                        ) : (
                          <Typography
                            sx={{ fontSize: '0.98rem', fontWeight: 700, color: SLATE_INK }}
                          >
                            {researcher.name}
                          </Typography>
                        )}

                        <Typography sx={{ fontSize: '0.84rem', color: SECONDARY_INK, mt: 0.15 }}>
                          {researcherHandle ? researcherHandle : 'FoodNerve Research Desk'}
                        </Typography>
                      </Box>
                    </Stack>

                    {researcher.profileHref && (
                      <Box
                        component={Link}
                        href={researcher.profileHref}
                        sx={{
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.75,
                          px: 1.75,
                          py: 0.85,
                          borderRadius: '999px',
                          bgcolor: 'rgba(255, 255, 255, 0.82)',
                          border: '1px solid rgba(146, 64, 14, 0.24)',
                          color: '#78350F',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          transition: 'background-color 0.2s ease, border-color 0.2s ease',
                          '&:hover': {
                            bgcolor: '#FFFFFF',
                            borderColor: '#92400E',
                          },
                          '&:focus-visible': {
                            outline: '2px solid #92400E',
                            outlineOffset: 3,
                          },
                        }}
                      >
                        <span>View profile</span>
                        <ArrowUpRight size={14} />
                      </Box>
                    )}
                  </Box>
                </Box>
              )}
            </Box>
          </Box>

          {/* SECTION B: VERIFIED FACTS & SOURCES LEDGER */}
          <Box
            component="section"
            aria-labelledby="verified-facts-heading"
            sx={{
              position: 'relative',
              overflow: 'hidden',
              background: LEDGER_GLASS.surface,
              border: `1px solid ${LEDGER_GLASS.border}`,
              borderRadius: '24px',
              p: { xs: 3, sm: 4, md: 4.5 },
              boxShadow: LEDGER_GLASS.shadow,
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: 0,
                borderRadius: 'inherit',
                backgroundImage: PARCHMENT_GRAIN_URI,
                mixBlendMode: 'multiply',
                opacity: 0.2,
                pointerEvents: 'none',
                zIndex: 0,
              },
            }}
          >
            <Box sx={{ position: 'relative', zIndex: 1 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                sx={{
                  justifyContent: 'space-between',
                  alignItems: { xs: 'flex-start', sm: 'baseline' },
                  mb: 2.5,
                }}
              >
                <Box>
                  <Typography
                    id="verified-facts-heading"
                    component="h2"
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontSize: { xs: '1.6rem', md: '1.95rem' },
                      fontWeight: 500,
                      letterSpacing: '-0.02em',
                      color: SLATE_INK,
                    }}
                  >
                    Verified facts &amp; sources
                  </Typography>
                  <Typography sx={{ fontSize: '0.9rem', color: SECONDARY_INK, mt: 0.45 }}>
                    Only dates and facts marked accurate during editorial checks show here.
                  </Typography>
                </Box>

                {character.verifiedFacts.length > 0 && (
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.65,
                      px: 1.4,
                      py: 0.45,
                      borderRadius: '999px',
                      bgcolor: 'rgba(16, 185, 129, 0.14)',
                      border: '1px solid rgba(16, 185, 129, 0.28)',
                      color: FOREST_DEEP,
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      fontVariantNumeric: 'tabular-nums',
                      flexShrink: 0,
                    }}
                  >
                    <CheckCircle2 size={14} color="#059669" />
                    <span>
                      {character.verifiedFacts.length}{' '}
                      {character.verifiedFacts.length === 1 ? 'verified fact' : 'verified facts'}
                    </span>
                  </Box>
                )}
              </Stack>

              {character.verifiedFacts.length > 0 ? (
                <Box
                  component="ol"
                  sx={{
                    listStyle: 'none',
                    m: 0,
                    p: 0,
                    borderTop: `1px solid ${SOFT_HAIRLINE}`,
                  }}
                >
                  {character.verifiedFacts.map((fact) => {
                    const hasValidLink = isSafeHttpUrl(fact.sourceUrl);
                    const cleanSourceTitle = cleanDashes(fact.sourceTitle || '').trim();
                    const linkLabel =
                      cleanSourceTitle || (hasValidLink ? getHostnameLabel(fact.sourceUrl) : '');

                    return (
                      <Box
                        key={fact.id}
                        component="li"
                        sx={{
                          py: { xs: 2.25, sm: 2.5 },
                          borderBottom: `1px solid ${SOFT_HAIRLINE}`,
                          display: 'grid',
                          gridTemplateColumns: { xs: '1fr', sm: '128px 1fr' },
                          gap: { xs: 1.25, sm: 2.5 },
                          alignItems: 'start',
                        }}
                      >
                        {/* Date / year tabular pill */}
                        <Box>
                          <Box
                            component="span"
                            sx={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              px: 1.35,
                              py: 0.42,
                              borderRadius: '999px',
                              bgcolor: 'rgba(255, 255, 255, 0.78)',
                              border: '1px solid rgba(16, 185, 129, 0.24)',
                              color: FOREST_DEEP,
                              fontSize: '0.78rem',
                              fontWeight: 800,
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {fact.dateOrYear.trim() || 'Date noted'}
                          </Box>
                        </Box>

                        {/* Fact statement, verified mark, and external source link */}
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            sx={{
                              fontSize: { xs: '0.96rem', md: '1rem' },
                              lineHeight: 1.68,
                              color: SLATE_INK,
                              mb: 1.1,
                            }}
                          >
                            {cleanDashes(fact.statement)}
                          </Typography>

                          <Stack
                            direction="row"
                            spacing={1.5}
                            useFlexGap
                            sx={{ flexWrap: 'wrap', alignItems: 'center' }}
                          >
                            <Box
                              component="span"
                              sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.5,
                                color: FOREST_INK,
                                fontSize: '0.78rem',
                                fontWeight: 700,
                              }}
                            >
                              <CheckCircle2 size={14} color="#059669" />
                              <span>Verified</span>
                            </Box>

                            {hasValidLink ? (
                              <Box
                                component="a"
                                href={fact.sourceUrl.trim()}
                                target="_blank"
                                rel="noopener noreferrer"
                                sx={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 0.55,
                                  color: FOREST_DEEP,
                                  fontSize: '0.82rem',
                                  fontWeight: 600,
                                  textDecoration: 'none',
                                  borderBottom: '1px solid rgba(6, 78, 59, 0.34)',
                                  pb: '1px',
                                  '&:hover': {
                                    color: '#047857',
                                    borderBottomColor: '#047857',
                                  },
                                  '&:focus-visible': {
                                    outline: '2px solid #059669',
                                    outlineOffset: 3,
                                    borderRadius: '3px',
                                  },
                                }}
                              >
                                <span>{linkLabel}</span>
                                <ExternalLink size={13} />
                              </Box>
                            ) : cleanSourceTitle ? (
                              <Typography
                                component="span"
                                sx={{ fontSize: '0.82rem', color: MUTED_INK }}
                              >
                                Source: {cleanSourceTitle}
                              </Typography>
                            ) : null}
                          </Stack>
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              ) : (
                <Box
                  sx={{
                    p: { xs: 2.5, sm: 3 },
                    borderRadius: '18px',
                    bgcolor: 'rgba(255, 255, 255, 0.62)',
                    border: `1px solid ${HAIRLINE}`,
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: '0.94rem',
                      lineHeight: 1.65,
                      color: SECONDARY_INK,
                    }}
                  >
                    Verified facts and source links will appear here once editorial checks are
                    finished.
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>

          {/* SECTION C: SAFEGUARDING & CHARACTER SELF-UPDATE FOOTER */}
          <Box
            component="footer"
            aria-label="Safeguarding and profile updates"
            sx={{
              position: 'relative',
              overflow: 'hidden',
              background: FOOTER_GLASS.surface,
              border: `1px solid ${FOOTER_GLASS.border}`,
              borderRadius: '24px',
              p: { xs: 3, sm: 3.5 },
              boxShadow: FOOTER_GLASS.shadow,
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: 0,
                borderRadius: 'inherit',
                backgroundImage: PARCHMENT_GRAIN_URI,
                mixBlendMode: 'multiply',
                opacity: 0.16,
                pointerEvents: 'none',
                zIndex: 0,
              },
            }}
          >
            <Stack
              spacing={2}
              sx={{ position: 'relative', zIndex: 1 }}
            >
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: '12px',
                    bgcolor: 'rgba(16, 185, 129, 0.12)',
                    border: '1px solid rgba(16, 185, 129, 0.24)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    mt: 0.25,
                  }}
                >
                  <ShieldCheck size={18} color={FOREST_DEEP} />
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    component="h3"
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontSize: '1.18rem',
                      fontWeight: 600,
                      color: SLATE_INK,
                      mb: 0.5,
                    }}
                  >
                    Safeguarding and editorial standards
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: '0.9rem',
                      lineHeight: 1.65,
                      color: SECONDARY_INK,
                      maxWidth: '68ch',
                    }}
                  >
                    Only verified, approved details appear on this page. Private contact notes,
                    draft questions, and personal files stay off the public site.
                  </Typography>
                </Box>
              </Stack>

              <Box
                sx={{
                  pt: 2,
                  borderTop: `1px solid ${HAIRLINE}`,
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  justifyContent: 'space-between',
                  alignItems: { xs: 'flex-start', sm: 'center' },
                  gap: 2,
                }}
              >
                <Typography
                  sx={{
                    fontSize: '0.88rem',
                    lineHeight: 1.6,
                    color: SECONDARY_INK,
                    maxWidth: '58ch',
                  }}
                >
                  Are you featured on this page and need to update a detail or photo? Use your
                  private editorial link or reach the desk on the book page.
                  {character.hasGuestSelfUpdateFlow
                    ? ' Your private editorial link is active.'
                    : ''}
                </Typography>

                <Box
                  component={Link}
                  href={bookHref}
                  sx={{
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.85,
                    px: 2.25,
                    py: 1.1,
                    borderRadius: '999px',
                    bgcolor: '#FFFFFF',
                    border: '1px solid rgba(15, 23, 42, 0.16)',
                    color: SLATE_INK,
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    transition: 'border-color 0.2s ease, background-color 0.2s ease',
                    '&:hover': {
                      borderColor: FOREST_DEEP,
                      bgcolor: '#F8FAF8',
                    },
                    '&:focus-visible': {
                      outline: `2px solid ${FOREST_DEEP}`,
                      outlineOffset: 3,
                    },
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>Back to {character.bookTitle}</span>
                </Box>
              </Box>
            </Stack>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
