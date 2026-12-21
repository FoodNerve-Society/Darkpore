import React from 'react';
import type { Metadata } from 'next';
import { Avatar, Box, Chip, Typography } from '@mui/material';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  PenLine,
  Play,
} from 'lucide-react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { getTenantConfig } from '@/lib/cms';
import { prisma } from '@/lib/db/client';
import {
  buildArticleJsonLd,
  buildContentMetadata,
  buildLivestreamJsonLd,
} from '@/lib/seo/schema';
import { PublicArticleViewer } from '@/components/learn/PublicArticleViewer';
import { PublicLivestreamViewer } from '@/components/learn/PublicLivestreamViewer';
import {
  extractEmbedVideoInfo,
  getSpinoffFormatLabel,
  normalizeLearnScope,
  normalizeSpinoffFormat,
} from '@/lib/learn/learnScopeConstants';

// Daylight Editorial palette tokens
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
const SANS_FONT = 'var(--font-jakarta), system-ui, sans-serif';

const LEARN_DETAIL_INCLUDE = {
  organization: true,
  campaign: {
    select: {
      id: true,
      slug: true,
      title: true,
      subtitle: true,
      tier: true,
    },
  },
  article: {
    include: {
      blocks: {
        orderBy: { orderIndex: 'asc' as const },
      },
    },
  },
  livestream: {
    include: {
      blocks: {
        orderBy: { orderIndex: 'asc' as const },
      },
    },
  },
  video: true,
  class: true,
  report: true,
};

function getSafeHttpUrl(raw?: string | null): string | null {
  const cleaned = (raw || '').trim();
  if (!cleaned) return null;
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function formatDateShort(raw?: Date | string | null): string | null {
  if (!raw) return null;
  const date = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateTime(raw?: Date | string | null): string | null {
  if (!raw) return null;
  const date = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  const dayStr = date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timeStr = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${dayStr} at ${timeStr}`;
}

function formatTypeFallbackLabel(type: string): string {
  const normalized = (type || '').trim().toLowerCase();
  if (normalized === 'article') return 'Article';
  if (normalized === 'video') return 'Video';
  if (normalized === 'class') return 'Masterclass';
  if (normalized === 'livestream') return 'Livestream';
  if (normalized === 'report') return 'Guide PDF';
  if (!normalized) return 'Learning Material';
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function resolveFormatLabel(spinoffFormat?: string | null, type?: string): string {
  const normalized = normalizeSpinoffFormat(spinoffFormat);
  if (normalized) {
    return getSpinoffFormatLabel(normalized);
  }
  return formatTypeFallbackLabel(type || '');
}

function resolveChapterLabel(chapterNumber?: number | null): string {
  if (typeof chapterNumber === 'number' && chapterNumber > 0) {
    return `Chapter ${chapterNumber}`;
  }
  return 'Whole Book';
}

interface AuthorSummary {
  name: string;
  avatarUrl?: string | null;
}

function buildButtonSx(isLight: boolean, variant: 'primary' | 'outline') {
  if (variant === 'primary') {
    return {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 1,
      px: 2.5,
      py: 1.25,
      borderRadius: '10px',
      bgcolor: isLight ? FOREST : '#10b981',
      color: isLight ? '#FFFFFF' : '#03120b',
      fontWeight: 700,
      fontSize: '0.92rem',
      fontFamily: SANS_FONT,
      lineHeight: 1.2,
      transition: 'background-color 0.2s ease, transform 0.2s ease',
      '&:hover': {
        bgcolor: isLight ? FOREST_DEEP : '#34d399',
      },
    };
  }

  return {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    px: 2.5,
    py: 1.25,
    borderRadius: '10px',
    bgcolor: isLight ? SHEET_WHITE : 'rgba(255,255,255,0.04)',
    color: isLight ? FOREST_DEEP : '#f8fafc',
    border: isLight ? `1px solid ${FOREST}` : '1px solid rgba(255,255,255,0.2)',
    fontWeight: 700,
    fontSize: '0.92rem',
    fontFamily: SANS_FONT,
    lineHeight: 1.2,
    transition: 'background-color 0.2s ease, border-color 0.2s ease',
    '&:hover': {
      bgcolor: isLight ? FOREST_WASH : 'rgba(255,255,255,0.1)',
      borderColor: isLight ? FOREST_DEEP : 'rgba(255,255,255,0.4)',
    },
  };
}

function renderAuthorByline({
  author,
  dateLabel,
  extraMeta,
  isLight,
}: {
  author: AuthorSummary;
  dateLabel: string | null;
  extraMeta?: string | null;
  isLight: boolean;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 1.5,
        mt: 2.5,
        mb: 3.5,
        pb: 2.5,
        borderBottom: isLight
          ? `1px solid ${HAIRLINE}`
          : '1px solid rgba(255,255,255,0.1)',
      }}
    >
      <Avatar
        src={author.avatarUrl || undefined}
        alt={author.name}
        sx={{
          width: 38,
          height: 38,
          bgcolor: isLight ? FOREST_WASH : 'rgba(16, 185, 129, 0.2)',
          color: isLight ? FOREST_DEEP : '#6ee7b7',
          border: isLight
            ? `1px solid ${FOREST_BORDER}`
            : '1px solid rgba(16, 185, 129, 0.35)',
          fontSize: '0.9rem',
          fontWeight: 700,
        }}
      >
        {author.name.charAt(0).toUpperCase()}
      </Avatar>
      <Box>
        <Typography
          sx={{
            fontWeight: 700,
            fontSize: '0.92rem',
            color: isLight ? SLATE_INK : '#f8fafc',
            lineHeight: 1.3,
          }}
        >
          {author.name}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1.25,
            mt: 0.25,
          }}
        >
          {dateLabel && (
            <Typography
              sx={{
                fontSize: '0.8rem',
                color: isLight ? MUTED_INK : 'rgba(255,255,255,0.6)',
              }}
            >
              {dateLabel}
            </Typography>
          )}
          {extraMeta && (
            <Typography
              sx={{
                fontSize: '0.8rem',
                fontWeight: 600,
                color: isLight ? FOREST_DEEP : '#34d399',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
              }}
            >
              <Clock size={13} />
              {extraMeta}
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
  );
}

function renderMembersOnlyPanel({
  title,
  body,
  buttonLabel,
  loginUrl,
  isLight,
}: {
  title: string;
  body: string;
  buttonLabel: string;
  loginUrl: string;
  isLight: boolean;
}) {
  return (
    <Box
      sx={{
        mt: 3,
        p: { xs: 3, sm: 4 },
        borderRadius: '16px',
        bgcolor: isLight ? OCHRE_WASH : 'rgba(245, 158, 11, 0.08)',
        border: isLight
          ? `1px solid ${OCHRE_BORDER}`
          : '1px solid rgba(245, 158, 11, 0.3)',
        textAlign: 'center',
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          borderRadius: '50%',
          mx: 'auto',
          mb: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: isLight ? SHEET_WHITE : 'rgba(245, 158, 11, 0.16)',
          color: isLight ? OCHRE_INK : '#fbbf24',
          border: isLight
            ? `1px solid ${OCHRE_BORDER}`
            : '1px solid rgba(245, 158, 11, 0.35)',
        }}
      >
        <Lock size={22} />
      </Box>
      <Typography
        sx={{
          fontFamily: isLight ? SERIF_FONT : 'inherit',
          fontWeight: 700,
          fontSize: '1.35rem',
          color: isLight ? SLATE_INK : '#ffffff',
          mb: 1,
        }}
      >
        {title}
      </Typography>
      <Typography
        sx={{
          color: isLight ? SECONDARY_INK : 'rgba(255,255,255,0.72)',
          fontSize: '0.96rem',
          lineHeight: 1.65,
          maxWidth: 520,
          mx: 'auto',
          mb: 3,
        }}
      >
        {body}
      </Typography>
      <Link href={loginUrl} style={{ textDecoration: 'none', display: 'inline-flex' }}>
        <Box component="span" sx={buildButtonSx(isLight, 'primary')}>
          {buttonLabel}
          <ArrowRight size={16} />
        </Box>
      </Link>
    </Box>
  );
}

function renderVideoContent({
  material,
  author,
  loginUrl,
  formatLabel,
  isLight,
}: {
  material: any;
  author: AuthorSummary;
  loginUrl: string;
  formatLabel: string;
  isLight: boolean;
}) {
  const dateLabel = formatDateShort(material.createdAt);
  const durationLabel = material.video?.duration || null;
  const embedInfo = extractEmbedVideoInfo(material.video?.videoUrl);

  return (
    <Box
      sx={{
        bgcolor: isLight ? SHEET_WHITE : 'rgba(255,255,255,0.03)',
        border: isLight
          ? `1px solid ${HAIRLINE}`
          : '1px solid rgba(255,255,255,0.08)',
        borderRadius: '20px',
        p: { xs: 2.5, sm: 4, md: 5 },
      }}
    >
      <Typography
        sx={{
          fontSize: '0.74rem',
          fontWeight: 800,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: isLight ? FOREST : '#10b981',
          mb: 1.25,
        }}
      >
        {formatLabel}
      </Typography>

      <Typography
        component="h1"
        sx={{
          fontFamily: isLight ? SERIF_FONT : 'inherit',
          fontWeight: isLight ? 700 : 900,
          fontSize: { xs: '1.85rem', sm: '2.35rem', md: '2.7rem' },
          lineHeight: 1.18,
          letterSpacing: '-0.02em',
          color: isLight ? SLATE_INK : '#ffffff',
        }}
      >
        {material.title}
      </Typography>

      {renderAuthorByline({
        author,
        dateLabel,
        extraMeta: durationLabel,
        isLight,
      })}

      {material.isPaid ? (
        <Box>
          {material.thumbnailUrl && (
            <Box
              sx={{
                position: 'relative',
                width: '100%',
                aspectRatio: '16 / 9',
                borderRadius: '14px',
                overflow: 'hidden',
                border: isLight
                  ? `1px solid ${HAIRLINE}`
                  : '1px solid rgba(255,255,255,0.1)',
                backgroundImage: `url(${material.thumbnailUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                mb: 3,
              }}
            >
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(180deg, rgba(15,23,42,0.15) 0%, rgba(15,23,42,0.72) 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    bgcolor: 'rgba(15,23,42,0.78)',
                    border: '1px solid rgba(255,255,255,0.28)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Lock size={26} />
                </Box>
              </Box>
            </Box>
          )}

          {material.description && (
            <Typography
              sx={{
                color: isLight ? SECONDARY_INK : 'rgba(255,255,255,0.8)',
                fontSize: '1.02rem',
                lineHeight: 1.75,
                whiteSpace: 'pre-line',
                mb: 1,
              }}
            >
              {material.description}
            </Typography>
          )}

          {renderMembersOnlyPanel({
            title: 'Members Only Video',
            body: 'Sign in as a FoodNerve Society member to watch this full video and join the discussion.',
            buttonLabel: 'Sign In to Watch',
            loginUrl,
            isLight,
          })}
        </Box>
      ) : (
        <Box>
          {embedInfo && (embedInfo.kind === 'youtube' || embedInfo.kind === 'vimeo') && (
            <Box
              sx={{
                width: '100%',
                aspectRatio: '16 / 9',
                borderRadius: '14px',
                overflow: 'hidden',
                bgcolor: '#0F172A',
                border: isLight
                  ? `1px solid ${HAIRLINE}`
                  : '1px solid rgba(255,255,255,0.1)',
                mb: 3.5,
              }}
            >
              <iframe
                src={embedInfo.embedUrl}
                title={material.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                style={{
                  width: '100%',
                  height: '100%',
                  border: 0,
                  display: 'block',
                }}
              />
            </Box>
          )}

          {embedInfo && embedInfo.kind === 'direct' && (
            <Box
              sx={{
                width: '100%',
                aspectRatio: '16 / 9',
                borderRadius: '14px',
                overflow: 'hidden',
                bgcolor: '#0F172A',
                border: isLight
                  ? `1px solid ${HAIRLINE}`
                  : '1px solid rgba(255,255,255,0.1)',
                mb: 3.5,
              }}
            >
              <video
                controls
                playsInline
                preload="metadata"
                poster={material.thumbnailUrl || undefined}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                  backgroundColor: '#0F172A',
                }}
              >
                <source src={embedInfo.embedUrl} />
                Your browser does not support video playback.
              </video>
            </Box>
          )}

          {embedInfo && embedInfo.kind === 'external' && (
            <Box
              sx={{
                p: { xs: 2.5, sm: 3.5 },
                borderRadius: '14px',
                bgcolor: isLight ? PAPER_GROUND : 'rgba(255,255,255,0.04)',
                border: isLight
                  ? `1px solid ${HAIRLINE}`
                  : '1px solid rgba(255,255,255,0.1)',
                mb: 3.5,
              }}
            >
              {material.thumbnailUrl && (
                <Box
                  sx={{
                    width: '100%',
                    aspectRatio: '16 / 9',
                    borderRadius: '10px',
                    backgroundImage: `url(${material.thumbnailUrl})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    mb: 2.5,
                  }}
                />
              )}
              <Typography
                sx={{
                  fontWeight: 700,
                  fontSize: '1rem',
                  color: isLight ? SLATE_INK : '#ffffff',
                  mb: 0.75,
                }}
              >
                Watch on External Video Host
              </Typography>
              <Typography
                sx={{
                  fontSize: '0.92rem',
                  color: isLight ? SECONDARY_INK : 'rgba(255,255,255,0.7)',
                  mb: 2.5,
                }}
              >
                This video opens in a new tab on its host platform.
              </Typography>
              <a
                href={embedInfo.embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'none', display: 'inline-flex' }}
              >
                <Box component="span" sx={buildButtonSx(isLight, 'primary')}>
                  <Play size={16} />
                  Watch Video
                  <ExternalLink size={15} />
                </Box>
              </a>
            </Box>
          )}

          {!embedInfo && (
            <Box
              sx={{
                p: 3,
                borderRadius: '14px',
                bgcolor: isLight ? PAPER_GROUND : 'rgba(255,255,255,0.04)',
                border: isLight
                  ? `1px solid ${HAIRLINE}`
                  : '1px solid rgba(255,255,255,0.1)',
                mb: 3.5,
              }}
            >
              <Typography
                sx={{
                  fontSize: '0.95rem',
                  color: isLight ? SECONDARY_INK : 'rgba(255,255,255,0.72)',
                }}
              >
                The video player link is being prepared. Check back soon.
              </Typography>
            </Box>
          )}

          {material.description && (
            <Box>
              <Typography
                sx={{
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: isLight ? MUTED_INK : 'rgba(255,255,255,0.45)',
                  mb: 1.25,
                }}
              >
                About This Video
              </Typography>
              <Typography
                sx={{
                  color: isLight ? SECONDARY_INK : 'rgba(255,255,255,0.82)',
                  fontSize: '1.03rem',
                  lineHeight: 1.8,
                  whiteSpace: 'pre-line',
                }}
              >
                {material.description}
              </Typography>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}

function renderClassContent({
  material,
  author,
  tenantName,
  loginUrl,
  formatLabel,
  isLight,
}: {
  material: any;
  author: AuthorSummary;
  tenantName: string;
  loginUrl: string;
  formatLabel: string;
  isLight: boolean;
}) {
  const dateLabel = formatDateShort(material.createdAt);
  const scheduledStartLabel = formatDateTime(material.targetDate);
  const moduleCount = material.class?.moduleCount;
  const totalDuration = material.class?.totalDuration;
  const introEmbed = !material.isPaid
    ? extractEmbedVideoInfo(material.video?.videoUrl)
    : null;

  return (
    <Box
      sx={{
        bgcolor: isLight ? SHEET_WHITE : 'rgba(255,255,255,0.03)',
        border: isLight
          ? `1px solid ${HAIRLINE}`
          : '1px solid rgba(255,255,255,0.08)',
        borderRadius: '20px',
        p: { xs: 2.5, sm: 4, md: 5 },
      }}
    >
      <Typography
        sx={{
          fontSize: '0.74rem',
          fontWeight: 800,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: isLight ? FOREST : '#10b981',
          mb: 1.25,
        }}
      >
        {formatLabel}
      </Typography>

      <Typography
        component="h1"
        sx={{
          fontFamily: isLight ? SERIF_FONT : 'inherit',
          fontWeight: isLight ? 700 : 900,
          fontSize: { xs: '1.85rem', sm: '2.35rem', md: '2.7rem' },
          lineHeight: 1.18,
          letterSpacing: '-0.02em',
          color: isLight ? SLATE_INK : '#ffffff',
        }}
      >
        {material.title}
      </Typography>

      {renderAuthorByline({
        author,
        dateLabel,
        extraMeta: totalDuration || null,
        isLight,
      })}

      {/* Key Masterclass Facts */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(3, minmax(0, 1fr))',
          },
          gap: 1.5,
          mb: 3.5,
        }}
      >
        <Box
          sx={{
            p: 2,
            borderRadius: '12px',
            bgcolor: isLight ? PAPER_GROUND : 'rgba(255,255,255,0.04)',
            border: isLight
              ? `1px solid ${HAIRLINE}`
              : '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              color: isLight ? MUTED_INK : 'rgba(255,255,255,0.55)',
              fontSize: '0.76rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              mb: 0.5,
            }}
          >
            <Layers size={14} />
            Modules
          </Box>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: '1.05rem',
              color: isLight ? SLATE_INK : '#ffffff',
            }}
          >
            {typeof moduleCount === 'number' && moduleCount > 0
              ? `${moduleCount} ${moduleCount === 1 ? 'Module' : 'Modules'}`
              : 'Structured Lessons'}
          </Typography>
        </Box>

        <Box
          sx={{
            p: 2,
            borderRadius: '12px',
            bgcolor: isLight ? PAPER_GROUND : 'rgba(255,255,255,0.04)',
            border: isLight
              ? `1px solid ${HAIRLINE}`
              : '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              color: isLight ? MUTED_INK : 'rgba(255,255,255,0.55)',
              fontSize: '0.76rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              mb: 0.5,
            }}
          >
            <Clock size={14} />
            Total Duration
          </Box>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: '1.05rem',
              color: isLight ? SLATE_INK : '#ffffff',
            }}
          >
            {totalDuration || 'Self-Paced'}
          </Typography>
        </Box>

        <Box
          sx={{
            p: 2,
            borderRadius: '12px',
            bgcolor: isLight ? PAPER_GROUND : 'rgba(255,255,255,0.04)',
            border: isLight
              ? `1px solid ${HAIRLINE}`
              : '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              color: isLight ? MUTED_INK : 'rgba(255,255,255,0.55)',
              fontSize: '0.76rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              mb: 0.5,
            }}
          >
            <Calendar size={14} />
            Schedule
          </Box>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: '0.96rem',
              color: isLight ? SLATE_INK : '#ffffff',
            }}
          >
            {scheduledStartLabel || 'Open Enrollment'}
          </Typography>
        </Box>
      </Box>

      {/* Optional Intro Video or Cover Image */}
      {introEmbed && (introEmbed.kind === 'youtube' || introEmbed.kind === 'vimeo') ? (
        <Box
          sx={{
            width: '100%',
            aspectRatio: '16 / 9',
            borderRadius: '14px',
            overflow: 'hidden',
            bgcolor: '#0F172A',
            border: isLight
              ? `1px solid ${HAIRLINE}`
              : '1px solid rgba(255,255,255,0.1)',
            mb: 3.5,
          }}
        >
          <iframe
            src={introEmbed.embedUrl}
            title={`${material.title} intro video`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
          />
        </Box>
      ) : introEmbed && introEmbed.kind === 'direct' ? (
        <Box
          sx={{
            width: '100%',
            aspectRatio: '16 / 9',
            borderRadius: '14px',
            overflow: 'hidden',
            bgcolor: '#0F172A',
            border: isLight
              ? `1px solid ${HAIRLINE}`
              : '1px solid rgba(255,255,255,0.1)',
            mb: 3.5,
          }}
        >
          <video
            controls
            playsInline
            preload="metadata"
            poster={material.thumbnailUrl || undefined}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              backgroundColor: '#0F172A',
            }}
          >
            <source src={introEmbed.embedUrl} />
            Your browser does not support video playback.
          </video>
        </Box>
      ) : (
        material.thumbnailUrl && (
          <Box
            sx={{
              width: '100%',
              aspectRatio: '16 / 9',
              borderRadius: '14px',
              backgroundImage: `url(${material.thumbnailUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              border: isLight
                ? `1px solid ${HAIRLINE}`
                : '1px solid rgba(255,255,255,0.1)',
              mb: 3.5,
            }}
          />
        )
      )}

      {material.description && (
        <Box sx={{ mb: 4 }}>
          <Typography
            sx={{
              fontSize: '0.76rem',
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: isLight ? MUTED_INK : 'rgba(255,255,255,0.45)',
              mb: 1.25,
            }}
          >
            What You Will Learn
          </Typography>
          <Typography
            sx={{
              color: isLight ? SECONDARY_INK : 'rgba(255,255,255,0.82)',
              fontSize: '1.03rem',
              lineHeight: 1.8,
              whiteSpace: 'pre-line',
            }}
          >
            {material.description}
          </Typography>
        </Box>
      )}

      {/* Society Enrollment CTA */}
      <Box
        sx={{
          p: { xs: 2.5, sm: 3.5 },
          borderRadius: '16px',
          bgcolor: isLight ? FOREST_WASH : 'rgba(16, 185, 129, 0.08)',
          border: isLight
            ? `1px solid ${FOREST_BORDER}`
            : '1px solid rgba(16, 185, 129, 0.25)',
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          gap: 2.5,
        }}
      >
        <Box>
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              color: isLight ? FOREST_DEEP : '#34d399',
              fontWeight: 800,
              fontSize: '0.75rem',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              mb: 0.75,
            }}
          >
            <GraduationCap size={16} />
            {material.isPaid ? 'Members Only Masterclass' : 'Society Classroom'}
          </Box>
          <Typography
            sx={{
              fontFamily: isLight ? SERIF_FONT : 'inherit',
              fontWeight: 700,
              fontSize: '1.2rem',
              color: isLight ? SLATE_INK : '#ffffff',
              mb: 0.5,
            }}
          >
            Enroll in {tenantName} Society
          </Typography>
          <Typography
            sx={{
              fontSize: '0.92rem',
              color: isLight ? SECONDARY_INK : 'rgba(255,255,255,0.74)',
              lineHeight: 1.6,
            }}
          >
            Sign in to save your seat, follow each lesson, and download class notes.
          </Typography>
        </Box>

        <Link href={loginUrl} style={{ textDecoration: 'none', flexShrink: 0 }}>
          <Box component="span" sx={buildButtonSx(isLight, 'primary')}>
            {material.isPaid ? 'Sign In to Enroll' : 'Join Masterclass'}
            <ArrowRight size={16} />
          </Box>
        </Link>
      </Box>
    </Box>
  );
}

function renderReportContent({
  material,
  author,
  loginUrl,
  formatLabel,
  isLight,
}: {
  material: any;
  author: AuthorSummary;
  loginUrl: string;
  formatLabel: string;
  isLight: boolean;
}) {
  const dateLabel = formatDateShort(material.createdAt);
  const pageCount = material.report?.pageCount;
  const safePdfUrl = getSafeHttpUrl(material.report?.pdfUrl);

  return (
    <Box
      sx={{
        bgcolor: isLight ? SHEET_WHITE : 'rgba(255,255,255,0.03)',
        border: isLight
          ? `1px solid ${HAIRLINE}`
          : '1px solid rgba(255,255,255,0.08)',
        borderRadius: '20px',
        p: { xs: 2.5, sm: 4, md: 5 },
      }}
    >
      <Typography
        sx={{
          fontSize: '0.74rem',
          fontWeight: 800,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: isLight ? FOREST : '#10b981',
          mb: 1.25,
        }}
      >
        {formatLabel}
      </Typography>

      <Typography
        component="h1"
        sx={{
          fontFamily: isLight ? SERIF_FONT : 'inherit',
          fontWeight: isLight ? 700 : 900,
          fontSize: { xs: '1.85rem', sm: '2.35rem', md: '2.7rem' },
          lineHeight: 1.18,
          letterSpacing: '-0.02em',
          color: isLight ? SLATE_INK : '#ffffff',
        }}
      >
        {material.title}
      </Typography>

      {renderAuthorByline({
        author,
        dateLabel,
        extraMeta:
          typeof pageCount === 'number' && pageCount > 0
            ? `${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`
            : null,
        isLight,
      })}

      {material.thumbnailUrl && (
        <Box
          sx={{
            width: '100%',
            aspectRatio: '16 / 9',
            borderRadius: '14px',
            backgroundImage: `url(${material.thumbnailUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            border: isLight
              ? `1px solid ${HAIRLINE}`
              : '1px solid rgba(255,255,255,0.1)',
            mb: 3.5,
          }}
        />
      )}

      {material.description && (
        <Box sx={{ mb: 4 }}>
          <Typography
            sx={{
              fontSize: '0.76rem',
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: isLight ? MUTED_INK : 'rgba(255,255,255,0.45)',
              mb: 1.25,
            }}
          >
            Guide Overview
          </Typography>
          <Typography
            sx={{
              color: isLight ? SECONDARY_INK : 'rgba(255,255,255,0.82)',
              fontSize: '1.03rem',
              lineHeight: 1.8,
              whiteSpace: 'pre-line',
            }}
          >
            {material.description}
          </Typography>
        </Box>
      )}

      {material.isPaid ? (
        renderMembersOnlyPanel({
          title: 'Members Only PDF Guide',
          body: 'Sign in as a FoodNerve Society member to read and download this full PDF guide.',
          buttonLabel: 'Sign In to Download',
          loginUrl,
          isLight,
        })
      ) : safePdfUrl ? (
        <Box
          sx={{
            p: { xs: 2.5, sm: 3.5 },
            borderRadius: '16px',
            bgcolor: isLight ? FOREST_WASH : 'rgba(16, 185, 129, 0.08)',
            border: isLight
              ? `1px solid ${FOREST_BORDER}`
              : '1px solid rgba(16, 185, 129, 0.25)',
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
            gap: 2.5,
          }}
        >
          <Box>
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                color: isLight ? FOREST_DEEP : '#34d399',
                fontWeight: 800,
                fontSize: '0.75rem',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                mb: 0.75,
              }}
            >
              <FileText size={15} />
              Ready to Read
              {typeof pageCount === 'number' && pageCount > 0
                ? ` (${pageCount} ${pageCount === 1 ? 'Page' : 'Pages'})`
                : ''}
            </Box>
            <Typography
              sx={{
                fontFamily: isLight ? SERIF_FONT : 'inherit',
                fontWeight: 700,
                fontSize: '1.18rem',
                color: isLight ? SLATE_INK : '#ffffff',
                mb: 0.5,
              }}
            >
              Open the Full PDF Edition
            </Typography>
            <Typography
              sx={{
                fontSize: '0.92rem',
                color: isLight ? SECONDARY_INK : 'rgba(255,255,255,0.74)',
              }}
            >
              Opens in a new tab so you can read online or save a copy.
            </Typography>
          </Box>

          <a
            href={safePdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: 'none', flexShrink: 0 }}
          >
            <Box component="span" sx={buildButtonSx(isLight, 'primary')}>
              Read / Download PDF Guide
              <ExternalLink size={16} />
            </Box>
          </a>
        </Box>
      ) : (
        <Box
          sx={{
            p: 3,
            borderRadius: '14px',
            bgcolor: isLight ? PAPER_GROUND : 'rgba(255,255,255,0.04)',
            border: isLight
              ? `1px solid ${HAIRLINE}`
              : '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <Typography
            sx={{
              fontSize: '0.95rem',
              color: isLight ? SECONDARY_INK : 'rgba(255,255,255,0.72)',
            }}
          >
            The PDF file for this guide is being prepared. Check back soon.
          </Typography>
        </Box>
      )}
    </Box>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string; slug: string }>;
}): Promise<Metadata> {
  const { type, slug } = await params;
  const headersList = await headers();
  const host = headersList.get('host');

  const material = await prisma.learnContent.findFirst({
    where: {
      type,
      status: { in: ['published', 'scheduled'] },
      OR: [{ slug }, { id: slug }],
    },
    include: LEARN_DETAIL_INCLUDE,
  });

  if (!material) {
    return {
      title: 'Material Not Found',
    };
  }

  const canonicalPath = `/learn/${type}/${material.slug || slug}`;
  return buildContentMetadata(material, host, canonicalPath);
}

export default async function GlobalLearnContentPage({
  params,
}: {
  params: Promise<{ type: string; slug: string }>;
}) {
  const { type, slug } = await params;
  const headersList = await headers();
  const rawTenantId = headersList.get('x-tenant-id') || 'food';
  const tenantId = rawTenantId.includes('energy') ? 'energy' : 'food';
  const tenant = getTenantConfig(tenantId);

  const material = await prisma.learnContent.findFirst({
    where: {
      type,
      status: { in: ['published', 'scheduled'] },
      OR: [{ slug }, { id: slug }],
    },
    include: LEARN_DETAIL_INCLUDE,
  });

  if (!material) {
    return (
      <Box
        sx={{
          minHeight: '70vh',
          bgcolor: PAPER_GROUND,
          color: SLATE_INK,
          pt: { xs: 16, md: 20 },
          pb: 12,
          px: 3,
          textAlign: 'center',
        }}
      >
        <Typography
          sx={{
            fontFamily: SERIF_FONT,
            fontWeight: 700,
            fontSize: '2rem',
            mb: 1.5,
          }}
        >
          Material Not Found
        </Typography>
        <Typography sx={{ color: SECONDARY_INK, mb: 4 }}>
          We could not find this page. It may have moved or not been published yet.
        </Typography>
        <Box sx={{ display: 'inline-flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link href="/learn" style={{ textDecoration: 'none' }}>
            <Box component="span" sx={buildButtonSx(true, 'primary')}>
              Browse Insights
            </Box>
          </Link>
          <Link href="/books" style={{ textDecoration: 'none' }}>
            <Box component="span" sx={buildButtonSx(true, 'outline')}>
              Explore Books
            </Box>
          </Link>
        </Box>
      </Box>
    );
  }

  // Resolve author details if authorId exists
  let authorObj: any = null;
  if (material.authorId) {
    try {
      authorObj = await prisma.user.findFirst({
        where: {
          OR: [{ id: material.authorId }, { firebaseUid: material.authorId }],
        },
      });
    } catch {
      authorObj = null;
    }
  }

  const authorSummary: AuthorSummary = {
    name: authorObj?.name || material.authorName || 'FoodNerve Editorial Desk',
    avatarUrl: authorObj?.avatarUrl || material.authorAvatarUrl || null,
  };

  // Format the material for the public viewer components
  const formattedMaterial = {
    ...material,
    isPremium: Boolean(material.isPaid),
    fullContent: material.description || '',
    author:
      authorObj ||
      (material.authorName
        ? { name: material.authorName, avatarUrl: material.authorAvatarUrl }
        : null),
    articleBlocks: material.article?.blocks || [],
  };

  const orgDomain = tenantId === 'energy' ? 'energynerve.org' : 'foodnerve.org';
  const redirectUrl =
    type === 'livestream'
      ? `https://${orgDomain}/learn/livestream/${material.id || slug}`
      : `https://${orgDomain}/academy/${material.category || 'global'}/${slug}`;
  const loginUrl = `/join?redirect=${encodeURIComponent(redirectUrl)}`;

  const isBookOrProjectMaterial =
    normalizeLearnScope(material.contentScope) === 'book_project' ||
    Boolean(material.campaign);

  const formatLabel = resolveFormatLabel(material.spinoffFormat, material.type);
  const chapterLabel = resolveChapterLabel(material.chapterNumber);

  const host = headersList.get('host');
  const canonicalPath = `/learn/${type}/${material.slug || slug}`;
  const jsonLd =
    type === 'livestream'
      ? buildLivestreamJsonLd(material, host, canonicalPath)
      : buildArticleJsonLd(material, host, canonicalPath);

  if (isBookOrProjectMaterial) {
    const campaign = material.campaign;
    const isBookCampaign = !campaign || campaign.tier === 'book';
    const campaignSlug = campaign?.slug || campaign?.id || '';
    const campaignHref = campaign
      ? isBookCampaign
        ? `/books/${campaignSlug}`
        : `/projects/${campaignSlug}`
      : '/books';
    const campaignSupportHref = campaign ? `${campaignHref}#support` : '/books';
    const campaignTitle = campaign?.title || 'FoodNerve Books';

    const siblingSpinoffs = material.campaignId
      ? await prisma.learnContent.findMany({
          where: {
            campaignId: material.campaignId,
            status: { in: ['published', 'scheduled'] },
            NOT: { id: material.id },
          },
          select: {
            id: true,
            slug: true,
            type: true,
            title: true,
            description: true,
            chapterNumber: true,
            spinoffFormat: true,
            isPaid: true,
            createdAt: true,
          },
          take: 3,
          orderBy: { createdAt: 'desc' },
        })
      : [];

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Box
          sx={{
            minHeight: '100vh',
            bgcolor: PAPER_GROUND,
            color: SLATE_INK,
            fontFamily: SANS_FONT,
            pt: { xs: 14, md: 16 },
            pb: 12,
          }}
        >
          <Box
            sx={{
              maxWidth: type === 'livestream' ? 1040 : 900,
              mx: 'auto',
              px: { xs: 2, sm: 3, md: 4 },
            }}
          >
            {/* Top Editorial Context Bar */}
            <Box
              sx={{
                bgcolor: SHEET_WHITE,
                border: `1px solid ${HAIRLINE}`,
                borderRadius: '16px',
                px: { xs: 2, sm: 3 },
                py: 1.75,
                mb: 3.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1.5,
              }}
            >
              <Link
                href={campaignHref}
                style={{ textDecoration: 'none', display: 'inline-flex' }}
              >
                <Box
                  component="span"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 1,
                    color: FOREST_DEEP,
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    '&:hover': { textDecoration: 'underline' },
                  }}
                >
                  <ArrowLeft size={16} />
                  Back to {campaignTitle}
                </Box>
              </Link>

              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 1,
                }}
              >
                <Chip
                  label={formatLabel}
                  size="small"
                  sx={{
                    bgcolor: FOREST_WASH,
                    color: FOREST_DEEP,
                    border: `1px solid ${FOREST_BORDER}`,
                    fontWeight: 700,
                    fontSize: '0.75rem',
                  }}
                />
                <Chip
                  label={chapterLabel}
                  size="small"
                  sx={{
                    bgcolor: PAPER_GROUND,
                    color: SECONDARY_INK,
                    border: `1px solid ${HAIRLINE}`,
                    fontWeight: 600,
                    fontSize: '0.75rem',
                  }}
                />
                <Chip
                  label={material.isPaid ? 'Members Only' : 'Free'}
                  size="small"
                  sx={{
                    bgcolor: material.isPaid ? OCHRE_WASH : FOREST_WASH,
                    color: material.isPaid ? OCHRE_INK : FOREST,
                    border: `1px solid ${material.isPaid ? OCHRE_BORDER : FOREST_BORDER}`,
                    fontWeight: 700,
                    fontSize: '0.75rem',
                  }}
                />
              </Box>
            </Box>

            {/* Main Content Area (all 5 types) */}
            {type === 'article' && (
              <Box
                sx={{
                  bgcolor: SHEET_WHITE,
                  border: `1px solid ${HAIRLINE}`,
                  borderRadius: '20px',
                  px: { xs: 2.5, sm: 4 },
                  pt: { xs: 5, md: 9 },
                  pb: { xs: 4, md: 6 },
                  overflow: 'visible',
                }}
              >
                <PublicArticleViewer
                  material={formattedMaterial}
                  tenant={tenant}
                  loginUrl={loginUrl}
                  themeMode="light"
                />
              </Box>
            )}

            {type === 'livestream' && (
              <Box
                sx={{
                  bgcolor: SLATE_INK,
                  color: '#FFFFFF',
                  border: `1px solid ${HAIRLINE}`,
                  borderRadius: '20px',
                  px: { xs: 2.5, sm: 4 },
                  pt: { xs: 5, md: 9 },
                  pb: { xs: 4, md: 6 },
                  overflow: 'visible',
                }}
              >
                <PublicLivestreamViewer
                  material={formattedMaterial}
                  tenant={tenant}
                  loginUrl={loginUrl}
                  themeMode="light"
                />
              </Box>
            )}

            {type === 'video' &&
              renderVideoContent({
                material,
                author: authorSummary,
                loginUrl,
                formatLabel,
                isLight: true,
              })}

            {type === 'class' &&
              renderClassContent({
                material,
                author: authorSummary,
                tenantName: tenant.name,
                loginUrl,
                formatLabel,
                isLight: true,
              })}

            {type === 'report' &&
              renderReportContent({
                material,
                author: authorSummary,
                loginUrl,
                formatLabel,
                isLight: true,
              })}

            {!['article', 'livestream', 'video', 'class', 'report'].includes(type) && (
              <Box
                sx={{
                  bgcolor: SHEET_WHITE,
                  border: `1px solid ${HAIRLINE}`,
                  borderRadius: '20px',
                  px: { xs: 2.5, sm: 4 },
                  pt: { xs: 5, md: 9 },
                  pb: { xs: 4, md: 6 },
                  overflow: 'visible',
                }}
              >
                <PublicArticleViewer
                  material={formattedMaterial}
                  tenant={tenant}
                  loginUrl={loginUrl}
                  themeMode="light"
                />
              </Box>
            )}

            {/* Smart Book & Writers Residency CTAs */}
            <Box
              sx={{
                mt: 6,
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 2.5,
              }}
            >
              {/* Card 1: Reserve or Sponsor Copies */}
              <Box
                sx={{
                  bgcolor: FOREST_WASH,
                  border: `1px solid ${FOREST_BORDER}`,
                  borderRadius: '18px',
                  p: { xs: 3, sm: 3.5 },
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 2.5,
                }}
              >
                <Box>
                  <Box
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.75,
                      color: FOREST_DEEP,
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      mb: 1,
                    }}
                  >
                    <BookOpen size={15} />
                    {isBookCampaign ? 'Book Support' : 'Project Support'}
                  </Box>
                  <Typography
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontWeight: 700,
                      fontSize: '1.35rem',
                      lineHeight: 1.25,
                      color: SLATE_INK,
                      mb: 1,
                    }}
                  >
                    {campaign
                      ? `Reserve or Sponsor Copies of ${campaign.title}`
                      : 'Explore FoodNerve Books'}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: '0.94rem',
                      color: SECONDARY_INK,
                      lineHeight: 1.65,
                    }}
                  >
                    {isBookCampaign
                      ? 'Reserve your own copy today, or sponsor copies for a school or campus.'
                      : 'Back this work with time, verified data, tools, or field support.'}
                  </Typography>
                </Box>

                <Box>
                  <Link
                    href={campaignSupportHref}
                    style={{ textDecoration: 'none', display: 'inline-flex' }}
                  >
                    <Box component="span" sx={buildButtonSx(true, 'primary')}>
                      {isBookCampaign ? 'Reserve or Sponsor Copies' : 'Support This Project'}
                      <ArrowRight size={16} />
                    </Box>
                  </Link>
                </Box>
              </Box>

              {/* Card 2: Writers Residency */}
              <Box
                sx={{
                  bgcolor: SHEET_WHITE,
                  border: `1px solid ${HAIRLINE}`,
                  borderRadius: '18px',
                  p: { xs: 3, sm: 3.5 },
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 2.5,
                }}
              >
                <Box>
                  <Box
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.75,
                      color: FOREST,
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      mb: 1,
                    }}
                  >
                    <PenLine size={15} />
                    Writers Residency
                  </Box>
                  <Typography
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontWeight: 700,
                      fontSize: '1.35rem',
                      lineHeight: 1.25,
                      color: SLATE_INK,
                      mb: 1,
                    }}
                  >
                    Research & Write With Our Desk
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: '0.94rem',
                      color: SECONDARY_INK,
                      lineHeight: 1.65,
                    }}
                  >
                    Join our desk to research real stories, test facts, and write clear books and guides.
                  </Typography>
                </Box>

                <Box>
                  <Link
                    href="/writers"
                    style={{ textDecoration: 'none', display: 'inline-flex' }}
                  >
                    <Box component="span" sx={buildButtonSx(true, 'outline')}>
                      Apply to Join the Writers Residency
                      <ArrowRight size={16} />
                    </Box>
                  </Link>
                </Box>
              </Box>
            </Box>

            {/* Sibling Spin-Offs from the Same Book / Project */}
            {siblingSpinoffs.length > 0 && (
              <Box sx={{ mt: 7 }}>
                <Typography
                  sx={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: FOREST,
                    mb: 0.75,
                  }}
                >
                  More From This Work
                </Typography>
                <Typography
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontWeight: 700,
                    fontSize: '1.55rem',
                    color: SLATE_INK,
                    mb: 3,
                  }}
                >
                  Related Spin-Offs From {campaignTitle}
                </Typography>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: '1fr 1fr',
                      md: 'repeat(3, 1fr)',
                    },
                    gap: 2.5,
                  }}
                >
                  {siblingSpinoffs.map((rel) => {
                    const relHref = `/learn/${rel.type}/${rel.type === 'livestream' ? rel.id : rel.slug}`;
                    const relFormatLabel = resolveFormatLabel(rel.spinoffFormat, rel.type);
                    const relChapterLabel = resolveChapterLabel(rel.chapterNumber);

                    return (
                      <Link
                        key={rel.id}
                        href={relHref}
                        style={{ textDecoration: 'none', display: 'block' }}
                      >
                        <Box
                          sx={{
                            bgcolor: SHEET_WHITE,
                            border: `1px solid ${HAIRLINE}`,
                            borderRadius: '16px',
                            p: 2.75,
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 2,
                            transition:
                              'border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease',
                            '&:hover': {
                              borderColor: FOREST_BORDER,
                              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
                              transform: 'translateY(-2px)',
                            },
                          }}
                        >
                          <Box>
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: 0.75,
                                mb: 1.5,
                              }}
                            >
                              <Chip
                                label={relFormatLabel}
                                size="small"
                                sx={{
                                  height: 22,
                                  bgcolor: FOREST_WASH,
                                  color: FOREST_DEEP,
                                  border: `1px solid ${FOREST_BORDER}`,
                                  fontWeight: 700,
                                  fontSize: '0.68rem',
                                }}
                              />
                              <Chip
                                label={relChapterLabel}
                                size="small"
                                sx={{
                                  height: 22,
                                  bgcolor: PAPER_GROUND,
                                  color: SECONDARY_INK,
                                  border: `1px solid ${HAIRLINE}`,
                                  fontWeight: 600,
                                  fontSize: '0.68rem',
                                }}
                              />
                            </Box>

                            <Typography
                              sx={{
                                fontFamily: SERIF_FONT,
                                fontWeight: 700,
                                fontSize: '1.08rem',
                                lineHeight: 1.35,
                                color: SLATE_INK,
                                mb: 1,
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}
                            >
                              {rel.title}
                            </Typography>

                            {rel.description && (
                              <Typography
                                sx={{
                                  fontSize: '0.86rem',
                                  lineHeight: 1.6,
                                  color: SECONDARY_INK,
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                }}
                              >
                                {rel.description}
                              </Typography>
                            )}
                          </Box>

                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              pt: 1.5,
                              borderTop: `1px solid ${HAIRLINE}`,
                            }}
                          >
                            <Typography
                              sx={{
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                color: rel.isPaid ? OCHRE_INK : MUTED_INK,
                              }}
                            >
                              {rel.isPaid ? 'Members Only' : 'Free'}
                            </Typography>
                            <Box
                              component="span"
                              sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.5,
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                color: FOREST,
                              }}
                            >
                              Open
                              <ArrowRight size={14} />
                            </Box>
                          </Box>
                        </Box>
                      </Link>
                    );
                  })}
                </Box>
              </Box>
            )}
          </Box>
        </Box>
      </>
    );
  }

  // Core FoodNerve / EnergyNerve Dark Intelligence Mode
  const relatedRaw = await prisma.learnContent.findMany({
    where: {
      AND: [
        {
          type,
          status: { in: ['published', 'scheduled'] },
          NOT: { OR: [{ id: material.id }, { slug: material.slug }] },
        },
        {
          OR: [
            { contentScope: { not: 'book_project' } },
            { crossPostToCore: true },
          ],
        },
      ],
    },
    take: 3,
    orderBy: { createdAt: 'desc' },
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Box
        sx={{
          minHeight: '100vh',
          bgcolor: '#0f172a',
          backgroundImage: 'radial-gradient(circle at top right, #1e293b 0%, #0f172a 100%)',
          color: 'white',
          pb: 12,
        }}
      >
        <Box
          sx={{
            maxWidth: type === 'livestream' ? 1040 : 860,
            mx: 'auto',
            px: { xs: 2, sm: 3, md: 4 },
            pt: { xs: 14, md: 16 },
          }}
        >
          {/* Main Content Area */}
          {type === 'livestream' ? (
            <PublicLivestreamViewer
              material={formattedMaterial}
              tenant={tenant}
              loginUrl={loginUrl}
              themeMode="dark"
            />
          ) : type === 'video' ? (
            renderVideoContent({
              material,
              author: authorSummary,
              loginUrl,
              formatLabel,
              isLight: false,
            })
          ) : type === 'class' ? (
            renderClassContent({
              material,
              author: authorSummary,
              tenantName: tenant.name,
              loginUrl,
              formatLabel,
              isLight: false,
            })
          ) : type === 'report' ? (
            renderReportContent({
              material,
              author: authorSummary,
              loginUrl,
              formatLabel,
              isLight: false,
            })
          ) : (
            <PublicArticleViewer
              material={formattedMaterial}
              tenant={tenant}
              loginUrl={loginUrl}
              themeMode="dark"
            />
          )}

          {/* Related Knowledge */}
          {relatedRaw.length > 0 && (
            <Box sx={{ mt: 10 }}>
              <Typography
                sx={{
                  color: 'rgba(255,255,255,0.3)',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  letterSpacing: 2.5,
                  textTransform: 'uppercase',
                  mb: 4,
                }}
              >
                More Intelligence
              </Typography>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
                  gap: 2,
                }}
              >
                {relatedRaw.map((related) => (
                  <Link
                    key={related.id}
                    href={`/learn/${related.type}/${related.type === 'livestream' ? related.id : related.slug}`}
                    style={{ textDecoration: 'none' }}
                  >
                    <Box
                      sx={{
                        bgcolor: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.06)',
                        borderRadius: '14px',
                        p: 3,
                        transition: 'all 0.25s',
                        height: '100%',
                        '&:hover': {
                          borderColor: 'rgba(255,255,255,0.15)',
                          bgcolor: 'rgba(255,255,255,0.05)',
                        },
                      }}
                    >
                      <Typography
                        sx={{
                          fontWeight: 700,
                          fontSize: '1rem',
                          color: 'white',
                          mb: 1.5,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {related.title}
                      </Typography>
                    </Box>
                  </Link>
                ))}
              </Box>
            </Box>
          )}
        </Box>
      </Box>
    </>
  );
}
