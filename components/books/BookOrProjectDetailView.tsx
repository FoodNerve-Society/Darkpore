'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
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
  alpha,
  keyframes,
} from '@mui/material';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Database,
  Globe,
  HeartHandshake,
  LandPlot,
  Library,
  Lock,
  MessageSquareHeart,
  Pencil,
  Plus,
  UserRound,
  Wrench,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase/client';
import { plusJakartaSans } from '@/theme/fonts';
import {
  checkBookWorkerPermissions,
  submitCampaignContribution,
  type BookOrProjectDetailRecord,
  type ChapterOrMilestoneEntry,
  type PublicWorkLogEntry,
  type SupportContributionType,
  type TeamMemberEntry,
} from '@/lib/actions/booksAndProjects';
import { getWorkerChapterCharacters } from '@/lib/actions/bookStoryDesk';
import type {
  PublicBookCharacterCard,
  PublicChapterStoryStats,
  WorkerBookCharacterDraft,
} from '@/lib/books/storyDeskConstants';
import BookActivityFeed from './BookActivityFeed';
import BookSpinoffsShelf from './BookSpinoffsShelf';
import { getBookReleaseStage } from './bookStageHelpers';
import WriterDossierModal, {
  TwitterVerifiedBadge,
  formatTenureSince,
} from './WriterDossierModal';

const CharacterEditorDrawer = dynamic(() => import('./CharacterEditorDrawer'), {
  ssr: false,
});
import {
  resolveBookPresentation,
  useBookTypewriter,
  type BookCardTheme,
  type BookTypewriterSlide,
} from './useBookTypewriter';

// Daylight Editorial tokens for the lower workspace
const PAPER_GROUND = '#FAFBF9';
const SHEET_WHITE = '#FFFFFF';
const SLATE_INK = '#0F172A';
const SECONDARY_INK = '#475569';
const MUTED_INK = '#64748B';
const FOREST_DEEP = '#064E3B';
const FOREST = '#1B5E20';
const FOREST_WASH = '#ECFDF5';
const HAIRLINE = '#E2E8F0';
const SOFT_HAIRLINE = '#EDF2F0';

const SERIF_FONT = 'var(--font-source-serif), Georgia, serif';
const SANS_FONT = plusJakartaSans.style.fontFamily;

type DetailTabKey = 'activity' | 'chapters' | 'members' | 'support';

const TAB_GLASS_THEME: Record<
  DetailTabKey,
  { surface: string; border: string; shadow: string; fadeColor: string }
> = {
  activity: {
    surface:
      'linear-gradient(155deg, rgba(241, 249, 242, 0.86) 0%, rgba(248, 242, 229, 0.82) 54%, rgba(226, 244, 232, 0.72) 100%)',
    border: 'rgba(16, 185, 129, 0.24)',
    shadow:
      '0 22px 52px -30px rgba(16, 185, 129, 0.24), 0 0 0 1px rgba(255, 252, 244, 0.72), inset 0 0 30px rgba(130, 92, 46, 0.08)',
    fadeColor: 'rgba(244, 245, 236, 0.96)',
  },
  chapters: {
    surface:
      'linear-gradient(155deg, rgba(241, 245, 252, 0.86) 0%, rgba(248, 242, 229, 0.82) 54%, rgba(224, 235, 250, 0.72) 100%)',
    border: 'rgba(59, 130, 246, 0.24)',
    shadow:
      '0 22px 52px -30px rgba(59, 130, 246, 0.24), 0 0 0 1px rgba(255, 252, 244, 0.72), inset 0 0 30px rgba(130, 92, 46, 0.08)',
    fadeColor: 'rgba(244, 244, 240, 0.96)',
  },
  members: {
    surface:
      'linear-gradient(155deg, rgba(252, 245, 230, 0.88) 0%, rgba(248, 240, 222, 0.84) 54%, rgba(246, 231, 198, 0.74) 100%)',
    border: 'rgba(217, 119, 6, 0.26)',
    shadow:
      '0 22px 52px -30px rgba(217, 119, 6, 0.24), 0 0 0 1px rgba(255, 252, 244, 0.72), inset 0 0 30px rgba(130, 92, 46, 0.1)',
    fadeColor: 'rgba(249, 242, 226, 0.96)',
  },
  support: {
    surface:
      'linear-gradient(155deg, rgba(242, 248, 239, 0.86) 0%, rgba(248, 242, 229, 0.82) 54%, rgba(226, 241, 223, 0.72) 100%)',
    border: 'rgba(27, 94, 32, 0.24)',
    shadow:
      '0 22px 52px -30px rgba(27, 94, 32, 0.22), 0 0 0 1px rgba(255, 252, 244, 0.72), inset 0 0 30px rgba(130, 92, 46, 0.08)',
    fadeColor: 'rgba(244, 245, 234, 0.96)',
  },
};

interface BookAuthorCredit {
  name: string;
  role: string;
  avatarUrl?: string;
  handle?: string;
  bio?: string | null;
  verified?: boolean;
  profileHref?: string | null;
  hasLinkedAccount?: boolean;
  startedAt?: string | null;
}

const pulseSoft = keyframes`
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.45;
    transform: scale(0.84);
  }
`;

const sonarPing = keyframes`
  0% {
    transform: scale(0.9);
    opacity: 0.78;
  }
  75%, 100% {
    transform: scale(2.5);
    opacity: 0;
  }
`;

const stickerSheen = keyframes`
  0%, 68% {
    transform: translateX(-160%) skewX(-22deg);
  }
  100% {
    transform: translateX(280%) skewX(-22deg);
  }
`;

const HERO_ARCH_MASK_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath fill='black' d='M 0 0 L 100 0 L 100 100 Q 50 81 0 100 Z'/%3E%3C/svg%3E\")";

const HERO_ARCH_MASK_MOBILE_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath fill='black' d='M 0 0 L 100 0 L 100 100 Q 50 97.5 0 100 Z'/%3E%3C/svg%3E\")";

interface ContributionTypeMeta {
  shortLabel: string;
  cardHint: string;
  title: string;
  helper: string;
  placeholder: string;
  submitLabel: string;
  icon: React.ComponentType<{ size?: number }>;
}

const CONTRIBUTION_META: Record<SupportContributionType, ContributionTypeMeta> = {
  copies: {
    shortLabel: 'Copies & Sponsorship',
    cardHint: 'Reserve your copy or sponsor a school. No payment today.',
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
    cardHint: 'Help with research, interviews, or fact checks.',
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
    cardHint: 'Point the desk to records, studies, or real data.',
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
    cardHint: 'Introduce a person whose real story fits a chapter.',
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
    cardHint: 'Offer field sites or local testing spaces.',
    title: 'Offer land, workspace, or field-testing access',
    helper:
      'Share location, approximate size or facility type, and timing for community deployment or testing.',
    placeholder: 'Describe the site location, access terms, and how it could support this project.',
    submitLabel: 'Offer site access',
    icon: LandPlot,
  },
  equipment: {
    shortLabel: 'Tools & Equipment',
    cardHint: 'Lend recording gear or field equipment.',
    title: 'Lend or contribute equipment and technical tools',
    helper:
      'Share what hardware, recording gear, or field tools you can make available and where they are located.',
    placeholder: 'List the equipment, condition, location, and availability window.',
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
      timeZone: 'UTC',
    });
  } catch {
    return '';
  }
}

function cleanDashes(text: string): string {
  return text.replace(/\s+[—–]\s+/g, ', ').replace(/[—–]/g, ', ');
}

function extractMappedStoriesCount(item: BookOrProjectDetailRecord): number | null {
  const match = item.tractionMetric?.match(/(\d+)\s+real\s+(?:lives|stories)/i);
  if (match) return Number(match[1]);
  return null;
}

function LaunchBookSticker({
  stage,
  badgeLabel,
  badgeCount,
  ariaDetail,
  onClick,
}: {
  stage: 'planning' | 'writing' | 'dated' | 'published';
  badgeLabel: string;
  badgeCount: string | null;
  ariaDetail: string;
  onClick: () => void;
}) {
  const isPublished = stage === 'published';
  const isPlanning = stage === 'planning';
  const dotColor = isPublished ? '#047857' : isPlanning ? '#B45309' : '#B91C1C';

  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      aria-label={`${badgeLabel}, ${ariaDetail}`}
      sx={{
        position: 'absolute',
        bottom: { xs: -14, sm: -18 },
        right: { xs: -8, sm: -22 },
        zIndex: 6,
        overflow: 'hidden',
        display: 'inline-flex',
        alignItems: 'center',
        gap: { xs: 0.85, sm: 1.05 },
        px: { xs: 1.4, sm: 1.95 },
        py: { xs: 0.78, sm: 1 },
        borderRadius: '14px',
        border: '1px solid rgba(114, 74, 34, 0.42)',
        background: isPublished
          ? 'linear-gradient(135deg, #E8F2E4 0%, #D5E7CE 52%, #C4DCB9 100%)'
          : 'linear-gradient(135deg, #F5E8CC 0%, #E9D3AA 52%, #DCBF8C 100%)',
        color: '#2B1708',
        cursor: 'pointer',
        fontFamily: SANS_FONT,
        transform: 'rotate(-3deg)',
        transformOrigin: 'center center',
        boxShadow:
          '0 14px 30px -8px rgba(15, 10, 6, 0.48), 0 4px 10px -2px rgba(15, 10, 6, 0.28), inset 0 0 14px rgba(107, 65, 24, 0.22), inset 0 1px 0 rgba(255, 250, 238, 0.65)',
        transition:
          'transform 0.34s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.25s ease',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 18% 22%, rgba(255, 252, 240, 0.42) 0%, transparent 52%), radial-gradient(circle at 86% 84%, rgba(120, 72, 26, 0.16) 0%, transparent 58%), linear-gradient(115deg, rgba(255, 250, 235, 0.18) 0%, transparent 45%, rgba(114, 70, 26, 0.12) 100%)',
          pointerEvents: 'none',
        },
        '&::after': {
          content: '""',
          display: { xs: 'none', sm: 'block' },
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: '36%',
          background:
            'linear-gradient(90deg, transparent, rgba(255, 252, 240, 0.35), transparent)',
          animation: `${stickerSheen} 6s ease-in-out infinite`,
          pointerEvents: 'none',
          '@media (prefers-reduced-motion: reduce)': {
            display: 'none',
          },
        },
        '&:hover': {
          transform: 'rotate(0deg) translateY(-3px) scale(1.03)',
          boxShadow:
            '0 20px 38px -10px rgba(15, 10, 6, 0.54), 0 6px 14px -2px rgba(15, 10, 6, 0.32), inset 0 0 14px rgba(107, 65, 24, 0.2), inset 0 1px 0 rgba(255, 250, 238, 0.78)',
          '& .sticker-arrow': {
            transform: 'translate(1.5px, -1.5px)',
          },
        },
        '&:active': {
          transform: 'rotate(-1.5deg) scale(0.98)',
        },
        '&:focus-visible': {
          outline: '2px solid #7C4A1B',
          outlineOffset: 3,
        },
      }}
    >
      {/* Live dual-ring sonar beacon */}
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          position: 'relative',
          zIndex: 1,
          width: 9,
          height: 9,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {!isPlanning && (
          <Box
            component="span"
            sx={{
              position: 'absolute',
              inset: 0,
              borderRadius: '999px',
              bgcolor: dotColor,
              animation: `${sonarPing} 2.1s cubic-bezier(0.22, 1, 0.36, 1) infinite`,
              '@media (prefers-reduced-motion: reduce)': {
                display: 'none',
              },
            }}
          />
        )}
        <Box
          component="span"
          sx={{
            position: 'relative',
            width: 7,
            height: 7,
            borderRadius: '999px',
            bgcolor: dotColor,
          }}
        />
      </Box>

      {/* Crisp deep-sepia primary status */}
      <Box
        component="span"
        sx={{
          position: 'relative',
          zIndex: 1,
          fontSize: { xs: '0.8rem', sm: '0.85rem' },
          fontWeight: 800,
          letterSpacing: '-0.015em',
          lineHeight: 1,
          color: '#2B1708',
          whiteSpace: 'nowrap',
        }}
      >
        {badgeLabel}
      </Box>

      {/* Number-only count badge + exit icon */}
      <Box
        component="span"
        sx={{
          position: 'relative',
          zIndex: 1,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.55,
          pl: 0.15,
        }}
      >
        {badgeCount && (
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 20,
              height: 20,
              px: 0.6,
              borderRadius: '999px',
              bgcolor: 'rgba(67, 36, 12, 0.14)',
              border: '1px solid rgba(67, 36, 12, 0.24)',
              color: '#2B1708',
              fontSize: '0.72rem',
              fontWeight: 800,
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {badgeCount}
          </Box>
        )}
        <ArrowUpRight
          size={14}
          color="#4A290E"
          className="sticker-arrow"
          style={{ transition: 'transform 0.2s ease', flexShrink: 0 }}
        />
      </Box>
    </Box>
  );
}

function AuthorsHeroSticker({
  authors,
  onClick,
}: {
  authors: BookAuthorCredit[];
  onClick: () => void;
}) {
  if (authors.length === 0) return null;

  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      aria-label={`Authors: ${authors.map((a) => a.name).join(' and ')}`}
      sx={{
        position: 'relative',
        overflow: 'hidden',
        maxWidth: '100%',
        display: 'inline-flex',
        alignItems: 'center',
        gap: { xs: 0.85, sm: 1.25 },
        px: { xs: 1.1, sm: 1.75 },
        py: { xs: 0.58, sm: 0.78 },
        borderRadius: '14px',
        border: '1px solid rgba(114, 74, 34, 0.42)',
        background: 'linear-gradient(135deg, #F5E8CC 0%, #E9D3AA 52%, #DCBF8C 100%)',
        color: '#2B1708',
        cursor: 'pointer',
        textAlign: 'left',
        fontFamily: SANS_FONT,
        transform: { xs: 'none', sm: 'rotate(2deg)' },
        transformOrigin: 'center center',
        boxShadow:
          '0 14px 28px -8px rgba(15, 10, 6, 0.44), 0 4px 10px -2px rgba(15, 10, 6, 0.26), inset 0 0 14px rgba(107, 65, 24, 0.22), inset 0 1px 0 rgba(255, 250, 238, 0.65)',
        transition:
          'transform 0.34s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.25s ease',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 18% 22%, rgba(255, 252, 240, 0.42) 0%, transparent 52%), radial-gradient(circle at 86% 84%, rgba(120, 72, 26, 0.16) 0%, transparent 58%), linear-gradient(115deg, rgba(255, 250, 235, 0.18) 0%, transparent 45%, rgba(114, 70, 26, 0.12) 100%)',
          pointerEvents: 'none',
        },
        '&::after': {
          content: '""',
          display: { xs: 'none', sm: 'block' },
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: '34%',
          background:
            'linear-gradient(90deg, transparent, rgba(255, 252, 240, 0.36), transparent)',
          animation: `${stickerSheen} 6.6s ease-in-out 2.4s infinite`,
          pointerEvents: 'none',
          '@media (prefers-reduced-motion: reduce)': {
            display: 'none',
          },
        },
        '&:hover': {
          transform: 'rotate(0deg) translateY(-3px) scale(1.03)',
          boxShadow:
            '0 20px 36px -10px rgba(15, 10, 6, 0.52), 0 6px 14px -2px rgba(15, 10, 6, 0.3), inset 0 0 14px rgba(107, 65, 24, 0.18), inset 0 1px 0 rgba(255, 250, 238, 0.78)',
          '& .author-avatar-second': {
            marginLeft: '-4px',
          },
          '& .authors-sticker-arrow': {
            transform: 'translate(1.5px, -1.5px)',
          },
        },
        '&:active': {
          transform: 'rotate(1deg) scale(0.98)',
        },
        '&:focus-visible': {
          outline: '2px solid #F9A85C',
          outlineOffset: 3,
        },
      }}
    >
      {/* Overlapping author portrait stack with live active-desk presence beacon */}
      <Box sx={{ position: 'relative', zIndex: 1, flexShrink: 0, display: 'inline-flex' }}>
        <Stack direction="row">
          {authors.slice(0, 2).map((author, idx) => (
            <Avatar
              key={author.name}
              src={author.avatarUrl}
              alt={author.name}
              className={idx > 0 ? 'author-avatar-second' : undefined}
              slotProps={{
                img: {
                  style: { objectPosition: 'center top' },
                },
              }}
              sx={{
                width: { xs: 26, sm: 34 },
                height: { xs: 26, sm: 34 },
                ml: idx > 0 ? { xs: -0.9, sm: -1.1 } : 0,
                border: '2px solid #F4E7CA',
                bgcolor: idx === 0 ? '#3E1A14' : '#2B1708',
                color: '#FDF4E3',
                fontFamily: SERIF_FONT,
                fontSize: { xs: '0.64rem', sm: '0.72rem' },
                fontWeight: 700,
                boxShadow: '0 2px 6px rgba(20, 10, 4, 0.3)',
                transition: 'margin-left 0.28s cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
            >
              {getInitials(author.name)}
            </Avatar>
          ))}
        </Stack>

        {/* Live active-desk beacon on the portrait stack */}
        <Box
          component="span"
          aria-hidden="true"
          sx={{
            position: 'absolute',
            right: -2,
            bottom: -1,
            width: 10,
            height: 10,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Box
            component="span"
            sx={{
              position: 'absolute',
              inset: 0,
              borderRadius: '999px',
              bgcolor: '#10B981',
              animation: `${sonarPing} 2.3s cubic-bezier(0.22, 1, 0.36, 1) infinite`,
              '@media (prefers-reduced-motion: reduce)': {
                display: 'none',
              },
            }}
          />
          <Box
            component="span"
            sx={{
              position: 'relative',
              width: 8,
              height: 8,
              borderRadius: '999px',
              bgcolor: '#059669',
              border: '1.5px solid #F4E7CA',
            }}
          />
        </Box>
      </Box>

      <Box sx={{ position: 'relative', zIndex: 1, minWidth: 0 }}>
        <Typography
          component="span"
          sx={{
            display: 'block',
            fontSize: { xs: '0.54rem', sm: '0.6rem' },
            fontWeight: 800,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: '#6B421D',
            lineHeight: 1.1,
            mb: 0.2,
          }}
        >
          {authors.length > 1 ? 'Co-Authors' : 'Author'}
        </Typography>
        <Typography
          component="span"
          sx={{
            display: 'block',
            fontSize: { xs: '0.68rem', sm: '0.78rem' },
            fontWeight: 800,
            color: '#2B1708',
            lineHeight: 1.2,
            letterSpacing: '-0.01em',
          }}
        >
          {authors.map((a) => a.name).join(' · ')}
        </Typography>
      </Box>

      <ArrowUpRight
        size={14}
        color="#4A290E"
        className="authors-sticker-arrow"
        style={{ position: 'relative', zIndex: 1, transition: 'transform 0.2s ease', flexShrink: 0 }}
      />
    </Box>
  );
}

function DetailBookCover({
  item,
  coverUrl,
  coverObjectPosition,
  theme,
  authors,
  coverFooter,
}: {
  item: BookOrProjectDetailRecord;
  coverUrl: string | null;
  coverObjectPosition?: string;
  theme: BookCardTheme;
  authors: BookAuthorCredit[];
  coverFooter?: string;
}) {
  if (coverUrl) {
    return (
      <Box
        aria-label={`${item.title} soft-cover edition`}
        sx={{
          position: 'relative',
          width: '100%',
          aspectRatio: '3 / 4',
          maxWidth: { xs: 196, sm: 250, md: 310 },
          mx: 'auto',
          borderRadius: '4px 16px 16px 4px',
          overflow: 'hidden',
          bgcolor: theme.coverBase,
          border: '1px solid rgba(255, 245, 232, 0.2)',
          boxShadow:
            '0 34px 70px -18px rgba(0, 0, 0, 0.65), 0 12px 28px -10px rgba(0, 0, 0, 0.42)',
        }}
      >
        <Box
          component="img"
          src={coverUrl}
          alt={item.title}
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: coverObjectPosition || 'center bottom',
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
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: 16,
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
            left: 16,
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
            pt: { xs: 1.5, sm: 2.25 },
            pb: { xs: 3.1, sm: 2.6 },
            px: { xs: 1.75, sm: 2.75 },
            pl: { xs: 2.6, sm: 3.6 },
          }}
        >
          <Box sx={{ width: '100%' }}>
            <Typography
              sx={{
                fontFamily: SERIF_FONT,
                fontSize: { xs: '1.26rem', sm: '1.78rem', md: '1.98rem' },
                fontWeight: 600,
                lineHeight: 1.03,
                letterSpacing: '-0.02em',
                color: theme.ink,
                mx: 'auto',
                maxWidth: '11ch',
                textShadow: '0 2px 12px rgba(0, 0, 0, 0.42)',
              }}
            >
              {item.title}
            </Typography>
          </Box>

          <Stack spacing={0.25} sx={{ width: '100%', alignItems: 'center' }}>
            {authors.map((author, idx) => (
              <Typography
                key={author.name}
                sx={{
                  fontFamily: SERIF_FONT,
                  fontSize:
                    idx === 0
                      ? { xs: '0.62rem', sm: '0.78rem' }
                      : { xs: '0.55rem', sm: '0.68rem' },
                  fontWeight: idx === 0 ? 600 : 500,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color:
                    idx === 0
                      ? 'rgba(253, 248, 244, 0.94)'
                      : 'rgba(253, 248, 244, 0.84)',
                  textShadow: '0 1px 8px rgba(0, 0, 0, 0.6)',
                  lineHeight: 1.2,
                }}
              >
                {author.name}
              </Typography>
            ))}
          </Stack>
        </Box>
      </Box>
    );
  }

  return (
    <Box
      aria-label={`${item.title} soft-cover edition`}
      sx={{
        position: 'relative',
        width: '100%',
        aspectRatio: '3 / 4',
        maxWidth: { xs: 196, sm: 250, md: 300 },
        mx: 'auto',
        borderRadius: '4px 16px 16px 4px',
        overflow: 'hidden',
        background: theme.barGradient,
        color: theme.ink,
        p: 3.5,
        pl: 4.5,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxShadow: '0 30px 60px -18px rgba(0, 0, 0, 0.55)',
        border: `1px solid ${theme.border}`,
      }}
    >
      <Box
        aria-hidden="true"
        sx={{ position: 'absolute', inset: 0, background: theme.glowGradient, pointerEvents: 'none' }}
      />
      <Box
        aria-hidden="true"
        sx={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 16, bgcolor: 'rgba(0,0,0,0.24)' }}
      />
      <Box
        aria-hidden="true"
        sx={{ position: 'absolute', top: 0, bottom: 0, left: 16, width: '1px', bgcolor: 'rgba(255,255,255,0.2)' }}
      />
      <Typography
        sx={{
          position: 'relative',
          zIndex: 1,
          fontSize: '0.68rem',
          fontWeight: 700,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: theme.accentSoft,
        }}
      >
        {item.organizationName || 'FoodNerve Press'}
      </Typography>
      <Box sx={{ position: 'relative', zIndex: 1 }}>
        <Box sx={{ width: 34, height: 2, bgcolor: theme.accentSoft, opacity: 0.72, mb: 2 }} />
        <Typography
          sx={{
            fontFamily: SERIF_FONT,
            fontSize: { xs: '1.7rem', sm: '1.9rem' },
            fontWeight: 500,
            lineHeight: 1.12,
            letterSpacing: '-0.02em',
            color: theme.ink,
          }}
        >
          {item.title}
        </Typography>
      </Box>
      <Typography
        sx={{
          position: 'relative',
          zIndex: 1,
          fontSize: '0.74rem',
          fontWeight: 600,
          color: theme.accentSoft,
          pt: 1.5,
          borderTop: '1px solid rgba(255, 255, 255, 0.16)',
        }}
      >
        {coverFooter || authors.map((a) => a.name).join(' · ') || 'FoodNerve Press'}
      </Typography>
    </Box>
  );
}

// Isolated so typewriter ticks never re-render the heavy tab workspace below
function HeroTypewriterBlock({
  slides,
  theme,
}: {
  slides: BookTypewriterSlide[];
  theme: BookCardTheme;
}) {
  const [isPaused, setIsPaused] = useState(false);
  const { slideIndex, totalSlides, activeSlide, slideProgress, selectSlide } =
    useBookTypewriter(slides, isPaused);

  return (
    <Box
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <Box sx={{ minHeight: { xs: '4.15rem', sm: '6.8rem', md: '7.6rem' }, mb: { xs: 1.25, md: 1.5 } }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`hero-main-${slideIndex}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          >
            <Typography
              component="p"
              aria-live="off"
              sx={{
                fontFamily: SERIF_FONT,
                fontSize: { xs: '1.72rem', sm: '2.5rem', md: '3.15rem' },
                fontWeight: 500,
                lineHeight: 1.12,
                letterSpacing: '-0.025em',
                color: theme.ink,
                maxWidth: '21ch',
              }}
            >
              {activeSlide.main}
            </Typography>
          </motion.div>
        </AnimatePresence>
      </Box>

      <Box sx={{ minHeight: { xs: '2.85rem', md: '2.1rem' }, mb: { xs: 1.5, md: 1.75 } }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`hero-question-${slideIndex}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          >
            <Typography
              sx={{
                fontFamily: SANS_FONT,
                fontSize: { xs: '0.98rem', md: '1.14rem' },
                fontWeight: 500,
                lineHeight: 1.48,
                color: theme.accentSoft,
                maxWidth: '42ch',
              }}
            >
              {activeSlide.question}
            </Typography>
          </motion.div>
        </AnimatePresence>
      </Box>

      {/* Compact typewriter progress rail & count sits under the subtext */}
      {totalSlides > 1 && (
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: { xs: 2.5, md: 2.25 } }}>
          <Stack
            direction="row"
            spacing={0.7}
            role="group"
            aria-label="Story highlights progress"
            sx={{ alignItems: 'center' }}
          >
            {slides.map((slide, idx) => {
              const isCurrent = idx === slideIndex;
              const isPast = idx < slideIndex;
              return (
                <Box
                  key={`${slide.main}-${idx}`}
                  component="button"
                  type="button"
                  onClick={() => selectSlide(idx)}
                  aria-label={`Show statement ${idx + 1} of ${totalSlides}`}
                  aria-pressed={isCurrent}
                  sx={{
                    position: 'relative',
                    p: 0,
                    border: 'none',
                    cursor: 'pointer',
                    height: 4,
                    width: isCurrent ? 34 : 12,
                    borderRadius: '999px',
                    overflow: 'hidden',
                    bgcolor: isPast
                      ? 'rgba(249, 168, 92, 0.56)'
                      : 'rgba(255, 245, 232, 0.2)',
                    transition:
                      'width 0.28s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease',
                    '&:hover': {
                      bgcolor: 'rgba(255, 245, 232, 0.36)',
                    },
                    '&:focus-visible': {
                      outline: `2px solid ${theme.accent}`,
                      outlineOffset: 2,
                    },
                  }}
                >
                  {isCurrent && (
                    <Box
                      component="span"
                      sx={{
                        display: 'block',
                        height: '100%',
                        width: `${Math.round(slideProgress * 100)}%`,
                        borderRadius: '999px',
                        bgcolor: theme.accent,
                        transition: 'width 100ms linear',
                      }}
                    />
                  )}
                </Box>
              );
            })}
          </Stack>

          <Typography
            component="span"
            sx={{
              fontFamily: SANS_FONT,
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: 'rgba(253, 248, 244, 0.66)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {String(slideIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
          </Typography>
        </Stack>
      )}
    </Box>
  );
}

export interface BookOrProjectDetailViewProps {
  item: BookOrProjectDetailRecord;
}

export default function BookOrProjectDetailView({ item }: BookOrProjectDetailViewProps) {
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const isBook = item.tier === 'book';
  const presentation = useMemo(
    () => resolveBookPresentation(item.slug, item.title, item.imageUrl),
    [item.slug, item.title, item.imageUrl],
  );
  const theme = presentation.theme;

  const stageInfo = useMemo(
    () => getBookReleaseStage({ status: item.status, launchDate: item.launchDate }),
    [item.status, item.launchDate],
  );
  const isPlanning = stageInfo.stage === 'planning';

  const livePillDetail = useMemo(() => {
    if (stageInfo.stage === 'planning') return 'Early planning';
    if (stageInfo.stage === 'dated' && stageInfo.daysUntilLaunch !== null) {
      if (stageInfo.daysUntilLaunch === 0) return 'Today';
      return `${stageInfo.daysUntilLaunch}d left`;
    }
    if (stageInfo.stage === 'published') return 'First edition';
    return item.workLogs && item.workLogs.length > 0
      ? `${item.workLogs.length} live ${item.workLogs.length === 1 ? 'update' : 'updates'}`
      : 'Desk active';
  }, [stageInfo, item.workLogs]);

  const availableTypes = useMemo<SupportContributionType[]>(() => {
    if (item.contributionTypes && item.contributionTypes.length > 0) {
      return item.contributionTypes;
    }
    return isBook
      ? ['copies', 'time', 'data', 'intro']
      : ['time', 'data', 'intro', 'land', 'equipment'];
  }, [item.contributionTypes, isBook]);

  const [selectedDetailTab, setSelectedDetailTab] = useState<DetailTabKey>(stageInfo.defaultTab);
  const prefersReducedMotion = useReducedMotion();
  const [workLogs, setWorkLogs] = useState<PublicWorkLogEntry[]>(item.workLogs || []);
  const [activityChapterFilter, setActivityChapterFilter] = useState<number | 'all'>('all');
  const [collapsedChapters, setCollapsedChapters] = useState<Set<number>>(() => {
    const chaptersWithKnownCharacters = new Set(
      (item.publicCharacters || [])
        .filter((card) => card.isPublicOnBook)
        .map((card) => card.chapterNumber),
    );
    return new Set(
      item.chapters
        .filter((ch) => !chaptersWithKnownCharacters.has(ch.number))
        .map((ch) => ch.number),
    );
  });
  const [spinoffChapterFilter, setSpinoffChapterFilter] = useState<number | 'all' | 'general'>(
    'all',
  );
  const [activeSupportType, setActiveSupportType] = useState<SupportContributionType>(
    availableTypes[0] || 'copies',
  );
  const [mobileSupportStep, setMobileSupportStep] = useState<'choose' | 'form'>('choose');

  // Linked book worker permissions & chapter characters state
  const [canEditCharacters, setCanEditCharacters] = useState(false);
  const [canPublishCharacters, setCanPublishCharacters] = useState(false);
  const [workerCharacters, setWorkerCharacters] = useState<WorkerBookCharacterDraft[]>([]);
  const [characterDrawerOpen, setCharacterDrawerOpen] = useState(false);
  const [drawerChapterNumber, setDrawerChapterNumber] = useState<number>(
    item.chapters[0]?.number ?? 1,
  );
  const [editingCharacter, setEditingCharacter] = useState<WorkerBookCharacterDraft | null>(null);

  useEffect(() => {
    if (!isBook) return;
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        setCanEditCharacters(false);
        setCanPublishCharacters(false);
        setWorkerCharacters([]);
        setCharacterDrawerOpen(false);
        setEditingCharacter(null);
        return;
      }
      try {
        const idToken = await user.getIdToken();
        const perms = await checkBookWorkerPermissions(item.id, idToken, user.uid);
        if (!active) return;
        setCanEditCharacters(Boolean(perms.canEditCharacters));
        setCanPublishCharacters(Boolean(perms.canPublishCharacters));
        if (perms.canEditCharacters) {
          const charRes = await getWorkerChapterCharacters(item.id, idToken, user.uid);
          if (!active) return;
          if (charRes.allowed) {
            setWorkerCharacters(charRes.characters);
            setCanPublishCharacters(Boolean(charRes.canPublish));
          }
        } else {
          setWorkerCharacters([]);
        }
      } catch {
        if (!active) return;
        setCanEditCharacters(false);
        setCanPublishCharacters(false);
        setWorkerCharacters([]);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [isBook, item.id]);

  // Writer dossier modal state
  const [selectedWriterForDossier, setSelectedWriterForDossier] =
    useState<TeamMemberEntry | null>(null);

  // Planning-mode lightweight notify form state
  const [planningName, setPlanningName] = useState('');
  const [planningEmail, setPlanningEmail] = useState('');
  const [planningNote, setPlanningNote] = useState('');
  const [planningSubmitting, setPlanningSubmitting] = useState(false);
  const [planningError, setPlanningError] = useState<string | null>(null);
  const [planningSaved, setPlanningSaved] = useState<{ name: string; id: string } | null>(null);

  // Support form state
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
  const totalMembersCount = activeTeam.length + alumniTeam.length;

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
          ? `${liveRollup.interviewsCount} ${liveRollup.interviewsCount === 1 ? 'interview' : 'interviews'}`
          : '',
        liveRollup.continentsCount > 0
          ? `${liveRollup.continentsCount} ${liveRollup.continentsCount === 1 ? 'continent' : 'continents'}`
          : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : '';
  const totalPledgesDisplay = Math.max(item.totalPledges, item.backerCount) + localPledgeDelta;

  const activeMeta = CONTRIBUTION_META[activeSupportType];
  const leadName = activeTeam[0]?.name || item.organizerName || 'FoodNerve Research Desk';
  const peopleBuildingCount = activeTeam.length + totalPledgesDisplay;

  const bookAuthors = useMemo<BookAuthorCredit[]>(() => {
    const activeCoAuthors = activeTeam.filter((m) => m.group === 'co_author');
    const resolvedAuthors =
      activeCoAuthors.length > 0
        ? activeCoAuthors
        : item.team.filter((m) => m.group === 'co_author');

    if (resolvedAuthors.length > 0) {
      return resolvedAuthors.map((member) => ({
        name: member.name,
        role: member.role,
        avatarUrl: member.avatarUrl || member.linkedAccount?.avatarUrl || undefined,
        handle: member.handle || member.linkedAccount?.username || undefined,
        bio: member.linkedAccount?.bio ?? member.scope ?? null,
        verified: Boolean(member.linkedAccount?.userId),
        profileHref: member.linkedAccount?.profileHref ?? null,
        hasLinkedAccount: Boolean(member.linkedAccount?.userId),
        startedAt: member.startedAt ?? null,
      }));
    }

    const primary = activeTeam[0];
    return [
      {
        name: leadName,
        role: primary?.role || 'Lead',
        avatarUrl: primary?.avatarUrl || primary?.linkedAccount?.avatarUrl || undefined,
        handle: primary?.handle || primary?.linkedAccount?.username || undefined,
        bio: primary?.linkedAccount?.bio ?? primary?.scope ?? null,
        verified: Boolean(primary?.linkedAccount?.userId),
        profileHref: primary?.linkedAccount?.profileHref ?? null,
        hasLinkedAccount: Boolean(primary?.linkedAccount?.userId),
        startedAt: primary?.startedAt ?? null,
      },
    ];
  }, [activeTeam, item.team, leadName]);

  const technicalAndSupportingTeam = useMemo(
    () => activeTeam.filter((member) => member.group === 'technical'),
    [activeTeam],
  );

  const writersAndResearchersTeam = useMemo(
    () => activeTeam.filter((member) => member.group === 'writer'),
    [activeTeam],
  );

  const heroSlides = useMemo<BookTypewriterSlide[]>(() => {
    if (presentation.slides && presentation.slides.length > 0) {
      return presentation.slides;
    }
    const raw = cleanDashes(item.subtitle || item.description || item.title);
    const words = raw.split(/\s+/).filter(Boolean);
    const shortMain = words.slice(0, 7).join(' ');
    const firstQuestion = item.chapters.find((c) => Boolean(c.question?.trim()))?.question?.trim();
    return [
      {
        main: shortMain || item.title,
        question:
          firstQuestion ||
          (isBook ? 'What did the field desk uncover?' : 'What is the team building right now?'),
        cta: 'Find out',
      },
    ];
  }, [presentation.slides, item.subtitle, item.description, item.title, item.chapters, isBook]);

  const heroCtaLabel = availableTypes.includes('copies')
    ? stageInfo.heroCtaLabel
    : 'Back this project';

  const hasChaptersSection =
    item.chapters.length > 0 || (item.spinoffMaterials?.length ?? 0) > 0;
  const hasMembersSection = totalMembersCount > 0 || item.publicSupporters.length > 0;

  const detailTabs = useMemo<
    Array<{
      key: DetailTabKey;
      label: string;
      color: string;
      count?: number;
      liveDot?: boolean;
    }>
  >(() => {
    const tabs: Array<{
      key: DetailTabKey;
      label: string;
      color: string;
      count?: number;
      liveDot?: boolean;
    }> = [
      { key: 'activity', label: 'Activity', color: '#10b981', count: workLogs.length, liveDot: true },
    ];
    if (hasChaptersSection) {
      tabs.push({
        key: 'chapters',
        label: isBook ? 'Chapters' : 'Milestones',
        color: '#3b82f6',
        count: item.chapters.length,
      });
    }
    if (hasMembersSection) {
      tabs.push({ key: 'members', label: 'Members', color: '#f59e0b', count: totalMembersCount });
    }
    tabs.push({ key: 'support', label: 'Support', color: '#1b5e20' });
    return tabs;
  }, [hasChaptersSection, hasMembersSection, isBook, item.chapters.length, totalMembersCount, workLogs.length]);

  const activeDetailTab: DetailTabKey = detailTabs.some((t) => t.key === selectedDetailTab)
    ? selectedDetailTab
    : detailTabs[0].key;

  const selectDetailTab = (nextTab: DetailTabKey) => {
    if (!detailTabs.some((t) => t.key === nextTab)) return;
    if (nextTab !== activeDetailTab) {
      setSelectedDetailTab(nextTab);
    }
  };

  const openDetailTab = (tab: DetailTabKey) => {
    selectDetailTab(tab);
    requestAnimationFrame(() => {
      document.getElementById('book-tabs')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  const openSupportTab = (preferredType?: SupportContributionType) => {
    if (preferredType && availableTypes.includes(preferredType)) {
      setActiveSupportType(preferredType);
      setMobileSupportStep('form');
      setConfirmation(null);
      setSubmitError(null);
    }
    openDetailTab('support');
  };

  const handleLogAdded = (entry: PublicWorkLogEntry) => {
    setWorkLogs((prev) => [entry, ...prev.filter((existing) => existing.id !== entry.id)]);
  };

  const handlePlanningNotifySubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPlanningError(null);
    setPlanningSubmitting(true);
    try {
      const trimmedNote = planningNote.trim();
      const result = await submitCampaignContribution({
        campaignId: item.id,
        contributionType: 'copies',
        contributorName: planningName.trim(),
        contributorEmail: planningEmail.trim(),
        copiesCount: 1,
        recipientGroup: 'Early interest waitlist',
        details:
          trimmedNote.length >= 5
            ? trimmedNote
            : trimmedNote
              ? `Early interest note: ${trimmedNote}`
              : 'Notify me when research opens for this book.',
        isPublicCreditOk: false,
      });

      if (!result.success) {
        setPlanningError(result.error || 'Please check your name and email, then try again.');
        return;
      }

      setPlanningSaved({
        name: planningName.trim(),
        id: result.contributionId || 'recorded',
      });
      setPlanningNote('');
    } catch {
      setPlanningError('A network error interrupted your request. Please try again.');
    } finally {
      setPlanningSubmitting(false);
    }
  };

  const scrollToPlanningNotify = () => {
    const section = document.getElementById('planning-notify');
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const nameInput = document.getElementById('planning-notify-name');
    if (nameInput instanceof HTMLInputElement) {
      window.setTimeout(() => nameInput.focus({ preventScroll: true }), 400);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const parsedCopies =
      activeSupportType === 'copies' ? Math.max(1, Math.floor(Number(copiesCount) || 1)) : null;

    setSubmitting(true);
    try {
      const result = await submitCampaignContribution({
        campaignId: item.id,
        contributionType: activeSupportType,
        contributorName: contributorName.trim(),
        contributorEmail: contributorEmail.trim(),
        contributorPhone: contributorPhone.trim(),
        copiesCount: parsedCopies,
        recipientGroup:
          activeSupportType === 'copies' ? recipientGroup.trim() || 'Personal copy' : null,
        details: details.trim(),
        isPublicCreditOk,
      });

      if (!result.success) {
        setSubmitError(
          result.error || 'Could not save your pledge. Check the fields and try again.',
        );
        return;
      }

      setConfirmation({
        contributionId: result.contributionId || 'recorded',
        type: activeSupportType,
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
    setCollapsedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(chapterNum)) {
        next.delete(chapterNum);
      } else {
        next.add(chapterNum);
      }
      return next;
    });
  };

  const liveBadgeRightText =
    stageInfo.stage === 'writing' && workLogs.length > 0
      ? `${workLogs.length} live ${workLogs.length === 1 ? 'update' : 'updates'}`
      : livePillDetail;

  const stickerCount =
    stageInfo.stage === 'writing'
      ? workLogs.length > 0
        ? String(workLogs.length)
        : null
      : stageInfo.stage === 'dated' && stageInfo.daysUntilLaunch !== null
        ? stageInfo.daysUntilLaunch === 0
          ? '0d'
          : `${stageInfo.daysUntilLaunch}d`
        : null;

  const activeTabIndex = Math.max(
    0,
    detailTabs.findIndex((t) => t.key === activeDetailTab),
  );

  return (
    <Box
      sx={{
        bgcolor: PAPER_GROUND,
        backgroundImage:
          'radial-gradient(ellipse 78% 580px at 50% 440px, rgba(249, 168, 92, 0.09) 0%, rgba(16, 185, 129, 0.035) 48%, transparent 80%)',
        color: SLATE_INK,
        width: '100%',
        maxWidth: '100%',
        overflowX: 'clip',
        minHeight: '100vh',
        fontFamily: SANS_FONT,
        pb: { xs: 10, md: 14 },
      }}
    >
      {/* 1. COVER-MATCHED DARK HERO WITH TRANSPARENT OPEN-BOOK ARCH */}
      <Box
        component="header"
        sx={{
          position: 'relative',
          color: theme.ink,
          pt: { xs: 14, sm: 14.5, md: 15.5 },
          pb: { xs: 9.5, sm: 10, md: 10.5 },
          overflowX: 'clip',
          overflowY: 'visible',
        }}
      >
        {/* Dark hero backdrop + ambient bloom masked cleanly by the open-book concave bottom arch */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
            zIndex: 0,
            background: theme.barGradient,
            maskImage: { xs: HERO_ARCH_MASK_MOBILE_URI, md: HERO_ARCH_MASK_URI },
            WebkitMaskImage: { xs: HERO_ARCH_MASK_MOBILE_URI, md: HERO_ARCH_MASK_URI },
            maskSize: '100% 100%',
            WebkitMaskSize: '100% 100%',
            maskRepeat: 'no-repeat',
            WebkitMaskRepeat: 'no-repeat',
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
          {/* Top bar: quiet back link + parchment Authors sticker on the opposite side */}
          <Box
            component="nav"
            aria-label="Breadcrumb and authors"
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: { xs: 1.25, sm: 1.5 },
              mb: { xs: 3.5, md: 4.5 },
            }}
          >
            <Link
              href={isBook ? '/books' : '/projects'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                color: theme.accentSoft,
                textDecoration: 'none',
                fontSize: '0.84rem',
                fontWeight: 600,
              }}
            >
              <ArrowLeft size={15} />
              <span>{isBook ? 'Books' : 'Books & Projects'}</span>
            </Link>

            {(!isPlanning || activeTeam.length > 0) && (
              <AuthorsHeroSticker
                authors={bookAuthors}
                onClick={() =>
                  isPlanning
                    ? scrollToPlanningNotify()
                    : openDetailTab(hasMembersSection ? 'members' : 'activity')
                }
              />
            )}
          </Box>

          <Grid
            container
            spacing={{ xs: 5.5, md: 7 }}
            sx={{
              alignItems: { xs: 'center', md: 'flex-end' },
              flexDirection: { xs: 'column', md: 'row' },
            }}
          >
            {/* LEFT: Soft-cover book bridging halfway across the open-book arch + hand-placed release sticker */}
            <Grid
              size={{ xs: 12, md: 4.2 }}
              sx={{
                position: 'relative',
                zIndex: 3,
                mb: { xs: 0, md: -24 },
              }}
            >
              <Box
                sx={{
                  position: 'relative',
                  width: '100%',
                  maxWidth: { xs: 196, sm: 250, md: 310 },
                  mx: 'auto',
                }}
              >
                <DetailBookCover
                  item={item}
                  coverUrl={presentation.coverUrl}
                  coverObjectPosition={presentation.coverObjectPosition}
                  theme={theme}
                  authors={bookAuthors}
                  coverFooter={isPlanning ? stageInfo.coverFooter : undefined}
                />

                {/* Ancient-paper parchment release sticker */}
                <LaunchBookSticker
                  stage={stageInfo.stage}
                  badgeLabel={stageInfo.badgeLabel}
                  badgeCount={stickerCount}
                  ariaDetail={liveBadgeRightText}
                  onClick={() =>
                    isPlanning
                      ? scrollToPlanningNotify()
                      : openDetailTab(stageInfo.stage === 'published' ? 'support' : 'activity')
                  }
                />
              </Box>
            </Grid>

            {/* RIGHT: Planning premise OR 4-slide typewriter hook + question */}
            <Grid size={{ xs: 12, md: 7.8 }} sx={{ pt: { xs: 1.5, md: 0 }, pb: { xs: 0, md: 2.5 } }}>
              {isPlanning ? (
                <Box>
                  <Typography
                    component="h1"
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontSize: { xs: '2.15rem', sm: '2.85rem', md: '3.25rem' },
                      fontWeight: 500,
                      lineHeight: 1.08,
                      letterSpacing: '-0.025em',
                      color: theme.ink,
                      maxWidth: '20ch',
                      mb: 2,
                    }}
                  >
                    {item.title}
                  </Typography>

                  <Typography
                    sx={{
                      fontFamily: SANS_FONT,
                      fontSize: { xs: '1.02rem', md: '1.14rem' },
                      fontWeight: 500,
                      lineHeight: 1.55,
                      color: theme.accentSoft,
                      maxWidth: '48ch',
                      mb: 3.25,
                    }}
                  >
                    {cleanDashes(
                      item.subtitle ||
                        item.description ||
                        'This book is in early planning at the FoodNerve Press desk. Leave your email and we will write you when research opens.',
                    )}
                  </Typography>

                  <Button
                    type="button"
                    onClick={scrollToPlanningNotify}
                    variant="contained"
                    disableElevation
                    endIcon={<ArrowRight size={16} />}
                    sx={{
                      bgcolor: theme.ctaBg,
                      color: theme.ctaInk,
                      fontFamily: SANS_FONT,
                      fontWeight: 700,
                      fontSize: '0.94rem',
                      textTransform: 'none',
                      px: 3.5,
                      py: 1.35,
                      borderRadius: '999px',
                      whiteSpace: 'nowrap',
                      '&:hover': { bgcolor: theme.accent, color: theme.ctaInk },
                    }}
                  >
                    Notify me when research opens
                  </Button>
                </Box>
              ) : (
                <>
                  <Box
                    component="h1"
                    sx={{
                      position: 'absolute',
                      width: 1,
                      height: 1,
                      p: 0,
                      m: -1,
                      overflow: 'hidden',
                      clip: 'rect(0, 0, 0, 0)',
                      whiteSpace: 'nowrap',
                      border: 0,
                    }}
                  >
                    {item.title}
                  </Box>

                  <HeroTypewriterBlock slides={heroSlides} theme={theme} />

                  <Stack
                    direction="row"
                    spacing={{ xs: 1.5, sm: 3 }}
                    useFlexGap
                    sx={{
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      pt: { xs: 2, md: 1.75 },
                      mb: { xs: 3.25, md: 3.5 },
                      borderTop: '1px solid rgba(255, 245, 232, 0.14)',
                      color: 'rgba(253, 248, 244, 0.74)',
                      fontSize: { xs: '0.8rem', sm: '0.86rem' },
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <Box>
                      <Box component="span" sx={{ fontWeight: 700, color: theme.ink }}>
                        {item.chapters.length}
                      </Box>{' '}
                      {isBook ? 'chapters' : 'milestones'}
                    </Box>

                    {liveRollup ? (
                      <Box>
                        <Box component="span" sx={{ fontWeight: 700, color: theme.ink }}>
                          {liveRollup.mappedCount}/{liveRollup.totalSlots}
                        </Box>{' '}
                        stories mapped
                        {rollupCaption && (
                          <Box
                            component="span"
                            sx={{ display: { xs: 'none', sm: 'inline' } }}
                          >
                            {` · ${rollupCaption}`}
                          </Box>
                        )}
                      </Box>
                    ) : mappedStoriesCount !== null ? (
                      <Box>
                        <Box component="span" sx={{ fontWeight: 700, color: theme.ink }}>
                          {mappedStoriesCount}
                        </Box>{' '}
                        real lives
                      </Box>
                    ) : totalSources > 0 ? (
                      <Box>
                        <Box component="span" sx={{ fontWeight: 700, color: theme.ink }}>
                          {totalSources}
                        </Box>{' '}
                        primary sources
                      </Box>
                    ) : null}

                    {peopleBuildingCount > 0 && (
                      <Box>
                        <Box component="span" sx={{ fontWeight: 700, color: theme.ink }}>
                          {peopleBuildingCount}
                        </Box>{' '}
                        {isBook ? 'writers & supporters' : 'builders & supporters'}
                      </Box>
                    )}
                  </Stack>

                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1.5}
                    sx={{ alignItems: { xs: 'stretch', sm: 'center' } }}
                  >
                    <Button
                      type="button"
                      onClick={() =>
                        openSupportTab(
                          availableTypes.includes('copies') ? 'copies' : availableTypes[0],
                        )
                      }
                      variant="contained"
                      disableElevation
                      endIcon={<ArrowRight size={16} />}
                      sx={{
                        bgcolor: theme.ctaBg,
                        color: theme.ctaInk,
                        fontFamily: SANS_FONT,
                        fontWeight: 700,
                        fontSize: '0.94rem',
                        textTransform: 'none',
                        px: 3.5,
                        py: 1.35,
                        borderRadius: '999px',
                        whiteSpace: 'nowrap',
                        '&:hover': { bgcolor: theme.accent, color: theme.ctaInk },
                      }}
                    >
                      {heroCtaLabel}
                    </Button>

                    <Button
                      type="button"
                      onClick={() => openDetailTab('chapters')}
                      variant="outlined"
                      endIcon={<ChevronDown size={16} />}
                      sx={{
                        borderColor: 'rgba(255, 245, 232, 0.3)',
                        color: theme.ink,
                        bgcolor: 'rgba(255, 255, 255, 0.08)',
                        backdropFilter: { xs: 'none', sm: 'blur(8px)' },
                        fontFamily: SANS_FONT,
                        fontWeight: 600,
                        fontSize: '0.94rem',
                        textTransform: 'none',
                        px: 3.25,
                        py: 1.35,
                        borderRadius: '999px',
                        whiteSpace: 'nowrap',
                        '&:hover': {
                          borderColor: theme.accent,
                          bgcolor: 'rgba(255, 245, 232, 0.14)',
                        },
                      }}
                    >
                      {isBook ? 'Explore chapters' : 'Explore milestones'}
                    </Button>
                  </Stack>
                </>
              )}
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 2. STILL IN PLANNING SINGLE PARCHMENT CARD OR HORIZONTAL FROSTED 4-TAB WORKSPACE */}
      {isPlanning ? (
        <Box
          id="planning-notify"
          component="section"
          aria-label="Early planning notice and notify form"
          sx={{
            position: 'relative',
            width: '100%',
            scrollMarginTop: '96px',
            pt: { xs: 2.5, sm: 4, md: 20 },
            px: 2,
          }}
        >
          <Box
            sx={{
              maxWidth: 720,
              mx: 'auto',
              p: { xs: 3, sm: 4.5 },
              borderRadius: '28px',
              background:
                'linear-gradient(155deg, rgba(252, 245, 230, 0.92) 0%, rgba(248, 240, 222, 0.88) 54%, rgba(246, 231, 198, 0.78) 100%)',
              border: '1px solid rgba(180, 130, 50, 0.28)',
              boxShadow:
                '0 24px 54px -30px rgba(45, 28, 12, 0.24), 0 0 0 1px rgba(255, 252, 244, 0.8), inset 0 1px 0 rgba(255, 253, 246, 0.95)',
            }}
          >
            <Typography
              component="h2"
              sx={{
                fontFamily: SERIF_FONT,
                fontSize: { xs: '1.65rem', sm: '1.95rem' },
                fontWeight: 500,
                color: SLATE_INK,
                letterSpacing: '-0.02em',
                lineHeight: 1.18,
                mb: 1,
              }}
            >
              This book is still in early planning
            </Typography>
            <Typography
              sx={{
                fontSize: '0.94rem',
                color: SECONDARY_INK,
                lineHeight: 1.65,
                mb: 3,
                maxWidth: '58ch',
              }}
            >
              Our editorial desk is shaping the core questions and research scope right now.
              Leave your name and email below, and we will notify you first when interviews,
              chapter previews, or early copies open. No account or payment needed.
            </Typography>

            {planningSaved ? (
              <Box
                role="status"
                sx={{
                  p: { xs: 2.5, sm: 3 },
                  borderRadius: '20px',
                  bgcolor: 'rgba(255, 255, 255, 0.78)',
                  border: '1px solid rgba(6, 78, 59, 0.22)',
                }}
              >
                <Stack direction="row" spacing={1.2} sx={{ alignItems: 'center', mb: 1 }}>
                  <CheckCircle2 size={20} color={FOREST} />
                  <Typography
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontSize: '1.25rem',
                      fontWeight: 600,
                      color: FOREST_DEEP,
                    }}
                  >
                    You are on the early list
                  </Typography>
                </Stack>
                <Typography sx={{ fontSize: '0.92rem', color: SLATE_INK, lineHeight: 1.65, mb: 1.5 }}>
                  Thank you, {planningSaved.name}. We saved your early interest for{' '}
                  <em>{item.title}</em> and will email you as soon as research opens.
                </Typography>
                <Typography sx={{ fontSize: '0.76rem', color: MUTED_INK, mb: 2 }}>
                  Reference ID: {planningSaved.id}
                </Typography>
                <Button
                  type="button"
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    setPlanningSaved(null);
                    setPlanningName('');
                    setPlanningEmail('');
                  }}
                  sx={{
                    borderRadius: '999px',
                    textTransform: 'none',
                    fontFamily: SANS_FONT,
                    fontWeight: 700,
                    borderColor: FOREST_DEEP,
                    color: FOREST_DEEP,
                    px: 2.25,
                  }}
                >
                  Add another email
                </Button>
              </Box>
            ) : (
              <Box
                component="form"
                onSubmit={handlePlanningNotifySubmit}
                noValidate
                sx={{
                  p: { xs: 2.25, sm: 3 },
                  borderRadius: '20px',
                  bgcolor: 'rgba(255, 255, 255, 0.74)',
                  border: '1px solid rgba(180, 130, 50, 0.2)',
                  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.94)',
                }}
              >
                <Typography
                  sx={{
                    fontSize: '0.92rem',
                    fontWeight: 800,
                    color: SLATE_INK,
                    mb: 0.4,
                  }}
                >
                  Get notified or share an early idea
                </Typography>
                <Typography sx={{ fontSize: '0.82rem', color: SECONDARY_INK, mb: 2.25 }}>
                  We will only write to you about this book. Your email stays private.
                </Typography>

                {planningError && (
                  <Alert severity="error" sx={{ mb: 2, borderRadius: '12px', fontSize: '0.84rem' }}>
                    {planningError}
                  </Alert>
                )}

                <Stack spacing={2}>
                  <TextField
                    id="planning-notify-name"
                    label="Your name"
                    size="small"
                    required
                    fullWidth
                    value={planningName}
                    onChange={(e) => setPlanningName(e.target.value)}
                    placeholder="e.g. Tunde Adeyemi"
                  />

                  <TextField
                    label="Email address"
                    type="email"
                    size="small"
                    required
                    fullWidth
                    value={planningEmail}
                    onChange={(e) => setPlanningEmail(e.target.value)}
                    placeholder="you@example.com"
                  />

                  <TextField
                    label="Short note (optional)"
                    multiline
                    minRows={2}
                    fullWidth
                    value={planningNote}
                    onChange={(e) => setPlanningNote(e.target.value)}
                    placeholder="Tell us what question you hope this book answers, or leave blank to just get notified."
                  />

                  <Button
                    type="submit"
                    disabled={planningSubmitting}
                    variant="contained"
                    disableElevation
                    fullWidth
                    sx={{
                      bgcolor: theme.coverBase,
                      color: theme.ink,
                      fontFamily: SANS_FONT,
                      fontWeight: 700,
                      fontSize: '0.94rem',
                      textTransform: 'none',
                      py: 1.35,
                      borderRadius: '999px',
                      '&:hover': { bgcolor: FOREST_DEEP, color: SHEET_WHITE },
                      '&.Mui-disabled': { bgcolor: '#94A3B8', color: SHEET_WHITE },
                    }}
                  >
                    {planningSubmitting ? (
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <CircularProgress size={16} color="inherit" />
                        <span>Saving your spot...</span>
                      </Stack>
                    ) : (
                      'Notify me when research opens'
                    )}
                  </Button>
                </Stack>
              </Box>
            )}
          </Box>
        </Box>
      ) : (
        <Box
          id="book-tabs"
          sx={{
            position: 'relative',
            width: '100%',
            overflowX: 'clip',
            scrollMarginTop: '96px',
            pt: { xs: 2.5, sm: 4, md: 20 },
          }}
        >
        {/* Frosted tab bar: rounded top, flatter bottom with clean breathing space above the section */}
        <Box
          sx={{
            display: 'flex',
            width: '100%',
            justifyContent: 'center',
            alignItems: 'center',
            position: 'relative',
            zIndex: 3,
            px: { xs: 1.25, sm: 2 },
            mb: { xs: 1.5, sm: 2 },
          }}
        >
          <Box sx={{ position: 'relative', width: { xs: '100%', sm: 'max-content' }, maxWidth: '100%' }}>
            <Box
              role="tablist"
              aria-label={isBook ? 'Book sections' : 'Project sections'}
              sx={{
                width: '100%',
                display: 'flex',
                justifyContent: { xs: 'space-between', sm: 'center' },
                alignItems: 'center',
                overflowX: 'auto',
                p: { xs: 0.55, sm: 0.75 },
                gap: { xs: 0.3, sm: 1.1 },
                bgcolor: { xs: 'rgba(251, 247, 238, 0.96)', sm: 'rgba(251, 247, 238, 0.84)' },
                backdropFilter: { xs: 'none', sm: 'blur(10px)' },
                WebkitBackdropFilter: { xs: 'none', sm: 'blur(10px)' },
                borderRadius: '30px 30px 10px 10px',
                border: '1px solid rgba(180, 145, 95, 0.24)',
                boxShadow:
                  '0 8px 26px -10px rgba(45, 28, 12, 0.1), 0 0 0 1px rgba(255, 252, 244, 0.8), inset 0 1px 0 rgba(255,253,246,0.95)',
                scrollbarWidth: 'none',
                '&::-webkit-scrollbar': { display: 'none' },
              }}
            >
              {detailTabs.map((tab, idx) => {
                const active = activeDetailTab === tab.key;
                const isFirst = idx === 0;
                const isLast = idx === detailTabs.length - 1;
                const tabRadius =
                  isFirst && isLast
                    ? '24px 24px 5px 5px'
                    : isFirst
                      ? '24px 24px 24px 5px'
                      : isLast
                        ? '24px 24px 5px 24px'
                        : '24px 24px 24px 24px';

                return (
                  <Box
                    key={tab.key}
                    id={`book-tab-${tab.key}`}
                    component="button"
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls={`book-tabpanel-${tab.key}`}
                    onClick={() => selectDetailTab(tab.key)}
                    sx={{
                      flex: { xs: '1 1 auto', sm: '0 0 auto' },
                      px: { xs: 0.75, sm: 2.8 },
                      py: { xs: 0.95, sm: 1.15 },
                      position: 'relative',
                      zIndex: 2,
                      border: 'none',
                      background: 'transparent',
                      color: active ? '#ffffff' : '#475569',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'color 0.25s ease',
                      borderRadius: tabRadius,
                      outline: 'none',
                      '&:hover': {
                        color: active ? '#ffffff' : '#0f172a',
                      },
                      '&:focus-visible': {
                        boxShadow: `0 0 0 2px ${tab.color}`,
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'row',
                        justifyContent: 'center',
                        gap: { xs: 0.45, sm: 1 },
                        alignItems: 'center',
                        position: 'relative',
                        zIndex: 2,
                      }}
                    >
                      <Box
                        component="span"
                        sx={{
                          position: 'relative',
                          display: 'inline-flex',
                          alignItems: 'center',
                        }}
                      >
                        <Typography
                          component="span"
                          sx={{
                            fontFamily: SANS_FONT,
                            fontWeight: active ? 900 : 700,
                            textTransform: 'none',
                            fontSize: { xs: '0.75rem', sm: '0.92rem' },
                            letterSpacing: '-0.01em',
                          }}
                        >
                          {tab.label}
                        </Typography>

                        {tab.liveDot && (
                          <Box
                            component="span"
                            aria-hidden="true"
                            sx={{
                              position: 'absolute',
                              top: -2,
                              right: { xs: -6, sm: -7 },
                              width: { xs: 5.5, sm: 6.5 },
                              height: { xs: 5.5, sm: 6.5 },
                              borderRadius: '999px',
                              bgcolor: active ? '#FEF08A' : '#10b981',
                              boxShadow: active
                                ? '0 0 0 2px rgba(255, 255, 255, 0.28)'
                                : '0 0 0 2px rgba(16, 185, 129, 0.2)',
                              animation: `${pulseSoft} 2.2s ease-in-out infinite`,
                              '@media (prefers-reduced-motion: reduce)': {
                                animation: 'none',
                              },
                            }}
                          />
                        )}
                      </Box>

                      {tab.count !== undefined && tab.count > 0 && (
                        <Box
                          component="span"
                          sx={{
                            bgcolor: active ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.06)',
                            color: active ? '#ffffff' : '#64748b',
                            ml: tab.liveDot ? { xs: 0.3, sm: 0.5 } : 0,
                            px: { xs: 0.55, sm: 0.9 },
                            py: 0.2,
                            borderRadius: '999px',
                            fontSize: { xs: '0.64rem', sm: '0.7rem' },
                            fontWeight: 800,
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {tab.count}
                        </Box>
                      )}
                    </Box>

                    {active && (
                      <motion.div
                        layoutId="book-detail-tab-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: tabRadius,
                          backgroundColor: tab.color,
                          boxShadow: `0 6px 18px -4px ${alpha(tab.color, 0.55)}`,
                          zIndex: 1,
                        }}
                      />
                    )}
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Box>

        {/* CONTINUOUS CAROUSEL TRACK ON DESKTOP; ACTIVE-ONLY 95% CARD ON PHONES (PURE CSS, SSR-SAFE) */}
        <Box sx={{ width: '100%', maxWidth: '100%', overflowX: 'clip', overflowY: 'visible', pt: 2, pb: 6 }}>
          <Box
            sx={{
              width: { xs: '95%', sm: '86%', md: '80%' },
              maxWidth: 1280,
              mx: 'auto',
              overflow: 'visible',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: { xs: 0, sm: '24px' },
                transform: {
                  xs: 'none',
                  sm: `translate3d(calc(-${activeTabIndex} * (100% + 24px)), 0, 0)`,
                },
                transition: prefersReducedMotion
                  ? 'none'
                  : { xs: 'none', sm: 'transform 0.56s cubic-bezier(0.22, 1, 0.36, 1)' },
              }}
            >
              {detailTabs.map((tab, idx) => {
                const isActive = idx === activeTabIndex;
                const offset = idx - activeTabIndex;
                const glass = TAB_GLASS_THEME[tab.key];

                return (
                  <Box
                    key={tab.key}
                    id={`book-tabpanel-${tab.key}`}
                    role="tabpanel"
                    aria-labelledby={`book-tab-${tab.key}`}
                    sx={{
                      position: 'relative',
                      display: { xs: isActive ? 'block' : 'none', sm: 'block' },
                      flex: '0 0 100%',
                      width: '100%',
                      minWidth: 0,
                      background: glass.surface,
                      border: `1px solid ${glass.border}`,
                      borderRadius: '10px 10px 34px 34px',
                      p: { xs: 2, sm: 4, md: 5.5 },
                      boxShadow: `${glass.shadow}, inset 0 1px 0 rgba(255, 253, 246, 0.94)`,
                      opacity: isActive ? 1 : 0.74,
                      maxHeight: isActive ? 'none' : 500,
                      overflow: isActive ? 'visible' : 'hidden',
                      transform: {
                        xs: 'none',
                        sm: isActive
                          ? 'rotate(0deg) scale(1)'
                          : offset < 0
                            ? 'rotate(-2.2deg) scale(0.955)'
                            : 'rotate(2.2deg) scale(0.955)',
                      },
                      transformOrigin: offset < 0 ? 'top right' : 'top left',
                      transition: prefersReducedMotion
                        ? 'none'
                        : {
                            xs: 'none',
                            sm: 'transform 0.56s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.42s ease, box-shadow 0.42s ease',
                          },
                      ...(!isActive && {
                        cursor: 'pointer',
                        '&:hover': {
                          opacity: 0.94,
                          transform: {
                            xs: 'none',
                            sm:
                              offset < 0
                                ? 'rotate(-1deg) translateX(8px) scale(0.97)'
                                : 'rotate(1deg) translateX(-8px) scale(0.97)',
                          },
                        },
                      }),
                    }}
                  >
                    <Box sx={{ position: 'relative', zIndex: 1, pointerEvents: isActive ? 'auto' : 'none' }}>
                      {/* TAB 1: ACTIVITY */}
                      {tab.key === 'activity' && (
                        <BookActivityFeed
                          campaignId={item.id}
                          isBook={isBook}
                          chapters={shelfChapters}
                          logs={workLogs}
                          onLogAdded={handleLogAdded}
                          accentColor={theme.coverBase}
                          accentInk={theme.ink}
                          selectedChapterFilter={activityChapterFilter}
                          onChapterFilterChange={setActivityChapterFilter}
                        />
                      )}

                      {/* TAB 2: CHAPTERS (OR MILESTONES) + LINKED LEARNING LIBRARY */}
                      {tab.key === 'chapters' && (
                        <Box sx={{ maxWidth: 960, mx: 'auto' }}>
            <Box
              id="chapters"
              component="section"
              aria-label={isBook ? 'Chapter progress ledger' : 'Milestone progress ledger'}
              sx={{ scrollMarginTop: '108px', mb: { xs: 6, md: 8 } }}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{
                  justifyContent: 'space-between',
                  alignItems: { xs: 'flex-start', sm: 'flex-end' },
                  mb: 3.5,
                }}
              >
                <Box>
                  <Typography
                    component="h2"
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontSize: { xs: '1.75rem', md: '2.15rem' },
                      fontWeight: 500,
                      color: SLATE_INK,
                      letterSpacing: '-0.022em',
                      mb: 0.6,
                    }}
                  >
                    {isBook
                      ? `Inside the ${item.chapters.length} chapters`
                      : 'Open milestone ledger'}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: '0.94rem',
                      color: SECONDARY_INK,
                      lineHeight: 1.65,
                      maxWidth: '58ch',
                    }}
                  >
                    {isBook
                      ? 'Tap any chapter to see the question and the real lives we studied.'
                      : 'Tap any milestone to see its question and live progress.'}
                  </Typography>
                </Box>

                {liveRollup && (
                  <Box
                    sx={{
                      px: 2,
                      py: 1.25,
                      borderRadius: '16px',
                      bgcolor: 'rgba(255, 255, 255, 0.56)',
                      border: '1px solid rgba(59, 130, 246, 0.18)',
                      flexShrink: 0,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: MUTED_INK, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Stories mapped
                    </Typography>
                    <Typography sx={{ fontFamily: SERIF_FONT, fontSize: '1.35rem', fontWeight: 600, color: SLATE_INK, lineHeight: 1.2 }}>
                      {liveRollup.mappedCount}
                      <Box component="span" sx={{ fontSize: '0.92rem', color: MUTED_INK, fontWeight: 400 }}>
                        /{liveRollup.totalSlots}
                      </Box>
                    </Typography>
                  </Box>
                )}
              </Stack>

              {item.chapters.length > 0 ? (
                <Box sx={{ borderTop: `1px solid ${HAIRLINE}` }}>
                  {item.chapters.map((chapter) => (
                    <ChapterLedgerRow
                      key={`${chapter.number}-${chapter.title}`}
                      chapter={chapter}
                      isBook={isBook}
                      bookSlug={item.slug}
                      chapterStoryStats={
                        isBook
                          ? (item.storyRollup?.byChapter?.find(
                              (stats) => stats.chapterNumber === chapter.number,
                            ) ?? null)
                          : null
                      }
                      chapterSpinoffsCount={spinoffCountByChapter.get(chapter.number) || 0}
                      chapterUpdatesCount={
                        workLogs.filter((entry) => entry.chapterNumber === chapter.number).length
                      }
                      publicCharacters={(item.publicCharacters || []).filter(
                        (card) => card.chapterNumber === chapter.number,
                      )}
                      workerCharacters={workerCharacters.filter(
                        (draft) => draft.chapterNumber === chapter.number,
                      )}
                      canEditCharacters={canEditCharacters}
                      accentColor={theme.coverBase}
                      accentInk={theme.ink}
                      onSeeChapterUpdates={() => {
                        setActivityChapterFilter(chapter.number);
                        openDetailTab('activity');
                      }}
                      onAddCharacter={() => {
                        setDrawerChapterNumber(chapter.number);
                        setEditingCharacter(null);
                        setCharacterDrawerOpen(true);
                      }}
                      onEditCharacter={(draft) => {
                        setDrawerChapterNumber(draft.chapterNumber);
                        setEditingCharacter(draft);
                        setCharacterDrawerOpen(true);
                      }}
                      onViewChapterMaterials={() => {
                        setSpinoffChapterFilter(chapter.number);
                        document
                          .getElementById('learning-library')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      expanded={!collapsedChapters.has(chapter.number)}
                      onToggle={() => toggleChapter(chapter.number)}
                    />
                  ))}
                </Box>
              ) : (
                <Typography sx={{ fontSize: '0.94rem', color: SECONDARY_INK, py: 3 }}>
                  Chapter and milestone entries are currently being prepared by the editorial desk.
                </Typography>
              )}

              {/* Single calm safeguarding footer note */}
              <Box
                sx={{
                  mt: 2.5,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 1.25,
                  color: MUTED_INK,
                }}
              >
                <Lock size={14} style={{ marginTop: 3, flexShrink: 0 }} />
                <Typography sx={{ fontSize: '0.8rem', lineHeight: 1.6, color: MUTED_INK }}>
                  Editorial safeguarding: unpublished living names, private interview transcripts,
                  and draft text stay confidential until final verification and release.
                </Typography>
              </Box>
            </Box>

            {/* LEARNING LIBRARY & SPIN-OFFS SHELF */}
            <Box>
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
          </Box>
        )}

        {/* TAB 3: MEMBERS (GROUPED: CO-AUTHORS -> TECHNICAL & SUPPORTING -> WRITERS & RESEARCHERS) */}
        {tab.key === 'members' && (
          <Box sx={{ maxWidth: 960, mx: 'auto' }}>
            {/* GROUP 1: CO-AUTHORS */}
            {bookAuthors.length > 0 && (
              <Box component="section" aria-label="Co-Authors" sx={{ mb: 5 }}>
                <Box sx={{ mb: 2.5 }}>
                  <Typography
                    component="h2"
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontSize: { xs: '1.7rem', md: '2.05rem' },
                      fontWeight: 500,
                      color: SLATE_INK,
                      letterSpacing: '-0.02em',
                      mb: 0.4,
                    }}
                  >
                    {bookAuthors.length > 1 ? 'Co-Authors' : 'Lead Author'}
                  </Typography>
                  <Typography sx={{ fontSize: '0.92rem', color: SECONDARY_INK }}>
                    The authors guiding the book&apos;s direction, questions, and voice.
                  </Typography>
                </Box>

                <Grid container spacing={2}>
                  {bookAuthors.map((author, idx) => {
                    const authorTenure = formatTenureSince(author.startedAt, 'book', hydrated);
                    return (
                      <Grid key={author.name} size={{ xs: 12, sm: bookAuthors.length > 1 ? 6 : 12 }}>
                        <Box
                          sx={{
                            height: '100%',
                            p: 2.5,
                            borderRadius: '20px',
                            bgcolor: 'rgba(255, 255, 255, 0.62)',
                            border: '1px solid rgba(217, 119, 6, 0.2)',
                            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.9)',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 2,
                          }}
                        >
                          <Avatar
                            src={author.avatarUrl}
                            alt={author.name}
                            slotProps={{
                              img: {
                                style: { objectPosition: 'center top' },
                              },
                            }}
                            sx={{
                              width: 52,
                              height: 52,
                              bgcolor: idx === 0 ? '#3E1A14' : '#2B1708',
                              color: '#FDF4E3',
                              fontFamily: SERIF_FONT,
                              fontSize: '1.05rem',
                              fontWeight: 700,
                              border: '2px solid #F4E7CA',
                              flexShrink: 0,
                            }}
                          >
                            {getInitials(author.name)}
                          </Avatar>
                          <Box sx={{ minWidth: 0, flex: 1 }}>
                            <Stack
                              direction="row"
                              spacing={0.75}
                              useFlexGap
                              sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                            >
                              {author.profileHref ? (
                                <Link
                                  href={author.profileHref}
                                  style={{
                                    textDecoration: 'none',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5,
                                  }}
                                >
                                  <Typography
                                    sx={{
                                      fontFamily: SERIF_FONT,
                                      fontSize: '1.18rem',
                                      fontWeight: 600,
                                      color: SLATE_INK,
                                      lineHeight: 1.2,
                                      '&:hover': { color: '#92400E', textDecoration: 'underline' },
                                    }}
                                  >
                                    {author.name}
                                  </Typography>
                                  <ArrowUpRight size={14} color="#92400E" />
                                </Link>
                              ) : (
                                <Typography
                                  sx={{
                                    fontFamily: SERIF_FONT,
                                    fontSize: '1.18rem',
                                    fontWeight: 600,
                                    color: SLATE_INK,
                                    lineHeight: 1.2,
                                  }}
                                >
                                  {author.name}
                                </Typography>
                              )}
                              {author.hasLinkedAccount && <TwitterVerifiedBadge size={16} />}
                            </Stack>

                            <Typography
                              sx={{ fontSize: '0.82rem', fontWeight: 700, color: '#92400E', mt: 0.3 }}
                            >
                              {author.role}
                            </Typography>

                            {authorTenure && (
                              <Typography
                                sx={{
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  color: MUTED_INK,
                                  mt: 0.45,
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                {authorTenure}
                              </Typography>
                            )}

                            {author.bio && (
                              <Typography
                                sx={{ fontSize: '0.84rem', color: SECONDARY_INK, mt: 0.6, lineHeight: 1.5 }}
                              >
                                {cleanDashes(author.bio)}
                              </Typography>
                            )}

                            {(author.hasLinkedAccount || author.profileHref) && (
                              <Stack
                                direction="row"
                                spacing={1}
                                useFlexGap
                                sx={{ alignItems: 'center', flexWrap: 'wrap', mt: 1.1 }}
                              >
                                {author.hasLinkedAccount && author.handle && (
                                  <Box
                                    component="span"
                                    sx={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 0.45,
                                      px: 1,
                                      py: 0.25,
                                      borderRadius: '999px',
                                      bgcolor: 'rgba(16, 185, 129, 0.12)',
                                      border: '1px solid rgba(16, 185, 129, 0.24)',
                                      color: '#065F46',
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                    }}
                                  >
                                    <span>@{author.handle.replace(/^@/, '')}</span>
                                    <span>· FoodNerve</span>
                                  </Box>
                                )}
                                {author.profileHref && (
                                  <Link
                                    href={author.profileHref}
                                    style={{
                                      fontSize: '0.76rem',
                                      fontWeight: 700,
                                      color: '#78350F',
                                      textDecoration: 'none',
                                      borderBottom: '1px solid rgba(120, 53, 15, 0.3)',
                                    }}
                                  >
                                    View profile
                                  </Link>
                                )}
                              </Stack>
                            )}
                          </Box>
                        </Box>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            )}

            {/* GROUP 2: TECHNICAL & SUPPORTING */}
            {technicalAndSupportingTeam.length > 0 && (
              <Box
                component="section"
                aria-label="Technical and supporting team"
                sx={{ mb: 5 }}
              >
                <Box sx={{ mb: 2.5 }}>
                  <Typography
                    component="h2"
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontSize: { xs: '1.7rem', md: '2.05rem' },
                      fontWeight: 500,
                      color: SLATE_INK,
                      letterSpacing: '-0.02em',
                      mb: 0.4,
                    }}
                  >
                    Technical &amp; supporting
                  </Typography>
                  <Typography sx={{ fontSize: '0.92rem', color: SECONDARY_INK }}>
                    Systems, publishing tools, and operational support keeping the book moving.
                  </Typography>
                </Box>

                <Grid container spacing={2}>
                  {technicalAndSupportingTeam.map((member) => {
                    const linked = member.linkedAccount;
                    const memberTenure = formatTenureSince(member.startedAt, 'book', hydrated);
                    const isVerifiedAccount = Boolean(linked?.userId);
                    return (
                      <Grid key={`${member.name}-${member.role}`} size={{ xs: 12, md: 6 }}>
                        <Box
                          sx={{
                            height: '100%',
                            p: 2.5,
                            borderRadius: '20px',
                            bgcolor: 'rgba(255, 255, 255, 0.6)',
                            border: '1px solid rgba(180, 130, 50, 0.18)',
                            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.88)',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 2,
                          }}
                        >
                          <Avatar
                            src={member.avatarUrl || linked?.avatarUrl || undefined}
                            alt={member.name}
                            slotProps={{
                              img: {
                                style: { objectPosition: 'center top' },
                              },
                            }}
                            sx={{
                              width: 48,
                              height: 48,
                              bgcolor: theme.coverBase,
                              color: theme.ink,
                              fontSize: '0.84rem',
                              fontWeight: 700,
                              border: '2px solid #F4E7CA',
                              flexShrink: 0,
                            }}
                          >
                            {getInitials(member.name)}
                          </Avatar>
                          <Box sx={{ minWidth: 0, flex: 1 }}>
                            <Stack
                              direction="row"
                              spacing={0.75}
                              useFlexGap
                              sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                            >
                              {linked?.profileHref ? (
                                <Link
                                  href={linked.profileHref}
                                  style={{
                                    textDecoration: 'none',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5,
                                  }}
                                >
                                  <Typography
                                    sx={{
                                      fontSize: '1rem',
                                      fontWeight: 700,
                                      color: SLATE_INK,
                                      '&:hover': { color: '#92400E', textDecoration: 'underline' },
                                    }}
                                  >
                                    {member.name}
                                  </Typography>
                                  <ArrowUpRight size={14} color="#92400E" />
                                </Link>
                              ) : (
                                <Typography sx={{ fontSize: '1rem', fontWeight: 700, color: SLATE_INK }}>
                                  {member.name}
                                </Typography>
                              )}
                              {isVerifiedAccount && <TwitterVerifiedBadge size={15} />}
                            </Stack>

                            <Typography
                              sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#92400E', mt: 0.25 }}
                            >
                              {member.role}
                            </Typography>

                            {memberTenure && (
                              <Typography
                                sx={{
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  color: MUTED_INK,
                                  mt: 0.4,
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                {memberTenure}
                              </Typography>
                            )}

                            {(linked?.bio || member.scope) && (
                              <Typography
                                sx={{
                                  fontSize: '0.85rem',
                                  color: SECONDARY_INK,
                                  mt: 0.65,
                                  lineHeight: 1.55,
                                }}
                              >
                                {cleanDashes(linked?.bio || member.scope || '')}
                              </Typography>
                            )}

                            {(linked?.userId || linked?.profileHref) && (
                              <Stack
                                direction="row"
                                spacing={1}
                                useFlexGap
                                sx={{ alignItems: 'center', flexWrap: 'wrap', mt: 1.15 }}
                              >
                                {linked?.userId && (
                                  <Box
                                    component="span"
                                    sx={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 0.45,
                                      px: 1,
                                      py: 0.25,
                                      borderRadius: '999px',
                                      bgcolor: 'rgba(16, 185, 129, 0.12)',
                                      border: '1px solid rgba(16, 185, 129, 0.24)',
                                      color: '#065F46',
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                    }}
                                  >
                                    <span>
                                      {linked.username
                                        ? `@${linked.username}`
                                        : 'FoodNerve account'}
                                    </span>
                                    <span>· Linked</span>
                                  </Box>
                                )}
                                {linked?.profileHref && (
                                  <Link
                                    href={linked.profileHref}
                                    style={{
                                      fontSize: '0.76rem',
                                      fontWeight: 700,
                                      color: '#78350F',
                                      textDecoration: 'none',
                                      borderBottom: '1px solid rgba(120, 53, 15, 0.3)',
                                    }}
                                  >
                                    View profile
                                  </Link>
                                )}
                              </Stack>
                            )}
                          </Box>
                        </Box>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            )}

            {/* GROUP 3: WRITERS & RESEARCHERS */}
            <Box
              component="section"
              aria-label="Writers and researchers"
              sx={{ mb: { xs: 5, md: 6 } }}
            >
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  justifyContent: 'space-between',
                  alignItems: { xs: 'flex-start', sm: 'flex-end' },
                  gap: 2,
                  mb: 2.5,
                }}
              >
                <Box>
                  <Typography
                    component="h2"
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontSize: { xs: '1.7rem', md: '2.05rem' },
                      fontWeight: 500,
                      color: SLATE_INK,
                      letterSpacing: '-0.02em',
                      mb: 0.4,
                    }}
                  >
                    Writers &amp; researchers
                  </Typography>
                  <Typography sx={{ fontSize: '0.92rem', color: SECONDARY_INK }}>
                    The residency writers doing primary interviews, fact checks, and chapter drafts.
                  </Typography>
                </Box>

                {writersAndResearchersTeam.length > 0 && (
                  <Link href="/writers" style={{ textDecoration: 'none', flexShrink: 0 }}>
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.65,
                        px: 2,
                        py: 0.85,
                        borderRadius: '999px',
                        bgcolor: 'rgba(255, 255, 255, 0.7)',
                        border: '1px solid rgba(146, 64, 14, 0.22)',
                        fontFamily: SANS_FONT,
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        color: '#78350F',
                        transition: 'background-color 0.2s ease, border-color 0.2s ease',
                        '&:hover': {
                          bgcolor: '#FFFFFF',
                          borderColor: '#92400E',
                        },
                      }}
                    >
                      <span>Join the Writers Residency</span>
                      <ArrowRight size={14} />
                    </Box>
                  </Link>
                )}
              </Box>

              {writersAndResearchersTeam.length > 0 ? (
                <Grid container spacing={2}>
                  {writersAndResearchersTeam.map((member) => {
                    const linked = member.linkedAccount;
                    const dossier = member.writerDossier ?? null;
                    const isVerifiedAccount = Boolean(linked?.userId);
                    const writerTenure = formatTenureSince(member.startedAt, 'desk', hydrated);
                    const hasDossier = Boolean(dossier);
                    const academicTeaser = dossier
                      ? [dossier.university, dossier.fieldOfStudy].filter(Boolean).join(' · ')
                      : '';

                    return (
                      <Grid key={`${member.name}-${member.role}`} size={{ xs: 12, md: 6 }}>
                        <Box
                          role={hasDossier ? 'button' : undefined}
                          tabIndex={hasDossier ? 0 : undefined}
                          aria-label={
                            hasDossier
                              ? `View application and video for ${member.name}`
                              : undefined
                          }
                          onClick={
                            hasDossier ? () => setSelectedWriterForDossier(member) : undefined
                          }
                          onKeyDown={
                            hasDossier
                              ? (e: React.KeyboardEvent) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setSelectedWriterForDossier(member);
                                  }
                                }
                              : undefined
                          }
                          sx={{
                            height: '100%',
                            p: 2.5,
                            borderRadius: '20px',
                            bgcolor: 'rgba(255, 255, 255, 0.6)',
                            border: '1px solid rgba(180, 130, 50, 0.18)',
                            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.88)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 1.5,
                            ...(hasDossier && {
                              cursor: 'pointer',
                              transition:
                                'transform 0.2s ease, border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease',
                              '&:hover': {
                                bgcolor: 'rgba(255, 255, 255, 0.88)',
                                borderColor: 'rgba(146, 64, 14, 0.36)',
                                transform: 'translateY(-2px)',
                                boxShadow:
                                  '0 14px 28px -20px rgba(120, 53, 15, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.96)',
                              },
                              '&:focus-visible': {
                                outline: '2px solid #92400E',
                                outlineOffset: 2,
                              },
                            }),
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.75 }}>
                            <Avatar
                              src={member.avatarUrl || linked?.avatarUrl || undefined}
                              alt={member.name}
                              slotProps={{
                                img: {
                                  style: { objectPosition: 'center top' },
                                },
                              }}
                              sx={{
                                width: 46,
                                height: 46,
                                bgcolor: theme.coverBase,
                                color: theme.ink,
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                border: '2px solid #F4E7CA',
                                flexShrink: 0,
                              }}
                            >
                              {getInitials(member.name)}
                            </Avatar>
                            <Box sx={{ minWidth: 0, flex: 1 }}>
                              <Stack
                                direction="row"
                                spacing={0.7}
                                useFlexGap
                                sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                              >
                                {linked?.profileHref && !hasDossier ? (
                                  <Link
                                    href={linked.profileHref}
                                    style={{
                                      textDecoration: 'none',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 5,
                                    }}
                                  >
                                    <Typography
                                      sx={{
                                        fontSize: '0.98rem',
                                        fontWeight: 700,
                                        color: SLATE_INK,
                                        '&:hover': { color: '#92400E', textDecoration: 'underline' },
                                      }}
                                    >
                                      {member.name}
                                    </Typography>
                                    <ArrowUpRight size={13} color="#92400E" />
                                  </Link>
                                ) : (
                                  <Typography
                                    sx={{ fontSize: '0.98rem', fontWeight: 700, color: SLATE_INK }}
                                  >
                                    {member.name}
                                  </Typography>
                                )}
                                {isVerifiedAccount && <TwitterVerifiedBadge size={15} />}
                                {member.handle && !linked?.userId && (
                                  <Typography sx={{ fontSize: '0.78rem', color: MUTED_INK }}>
                                    @{member.handle.replace(/^@/, '')}
                                  </Typography>
                                )}
                              </Stack>

                              <Typography
                                sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#92400E', mt: 0.2 }}
                              >
                                {member.role}
                              </Typography>

                              {writerTenure && (
                                <Typography
                                  sx={{
                                    fontSize: '0.74rem',
                                    fontWeight: 600,
                                    color: MUTED_INK,
                                    mt: 0.4,
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {writerTenure}
                                </Typography>
                              )}

                              {academicTeaser && (
                                <Typography
                                  sx={{
                                    fontSize: '0.82rem',
                                    color: SECONDARY_INK,
                                    mt: 0.6,
                                    lineHeight: 1.45,
                                  }}
                                >
                                  {academicTeaser}
                                </Typography>
                              )}

                              {!academicTeaser && (linked?.bio || member.scope) && (
                                <Typography
                                  sx={{
                                    fontSize: '0.85rem',
                                    color: SECONDARY_INK,
                                    mt: 0.65,
                                    lineHeight: 1.55,
                                  }}
                                >
                                  {cleanDashes(linked?.bio || member.scope || '')}
                                </Typography>
                              )}

                              {linked?.userId && (
                                <Stack
                                  direction="row"
                                  spacing={0.85}
                                  useFlexGap
                                  sx={{ alignItems: 'center', flexWrap: 'wrap', mt: 1 }}
                                >
                                  <Box
                                    component="span"
                                    sx={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 0.45,
                                      px: 1,
                                      py: 0.22,
                                      borderRadius: '999px',
                                      bgcolor: 'rgba(16, 185, 129, 0.12)',
                                      border: '1px solid rgba(16, 185, 129, 0.24)',
                                      color: '#065F46',
                                      fontSize: '0.71rem',
                                      fontWeight: 700,
                                    }}
                                  >
                                    <span>
                                      {linked.username ? `@${linked.username}` : 'FoodNerve account'}
                                    </span>
                                    <span>· Linked</span>
                                  </Box>
                                </Stack>
                              )}
                            </Box>
                          </Box>

                          {hasDossier && (
                            <Box
                              sx={{
                                pt: 1.15,
                                borderTop: '1px solid rgba(180, 130, 50, 0.14)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 1,
                              }}
                            >
                              <Typography
                                sx={{
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  color: '#78350F',
                                }}
                              >
                                View application &amp; video
                              </Typography>
                              <ArrowUpRight size={14} color="#78350F" />
                            </Box>
                          )}
                        </Box>
                      </Grid>
                    );
                  })}
                </Grid>
              ) : (
                <Box
                  sx={{
                    p: { xs: 2.5, sm: 3.25 },
                    borderRadius: '20px',
                    bgcolor: 'rgba(255, 255, 255, 0.52)',
                    border: '1px dashed rgba(180, 130, 50, 0.34)',
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    justifyContent: 'space-between',
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    gap: 2,
                  }}
                >
                  <Typography sx={{ fontSize: '0.92rem', color: SECONDARY_INK, lineHeight: 1.6 }}>
                    {isBook
                      ? 'Writers will appear here once their FoodNerve accounts are linked to this book.'
                      : 'Writers will appear here once their FoodNerve accounts are linked to this project.'}
                  </Typography>
                  <Link href="/writers" style={{ textDecoration: 'none', flexShrink: 0 }}>
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.65,
                        px: 2,
                        py: 0.85,
                        borderRadius: '999px',
                        bgcolor: 'rgba(255, 255, 255, 0.85)',
                        border: '1px solid rgba(146, 64, 14, 0.26)',
                        fontFamily: SANS_FONT,
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        color: '#78350F',
                        transition: 'background-color 0.2s ease, border-color 0.2s ease',
                        '&:hover': {
                          bgcolor: '#FFFFFF',
                          borderColor: '#92400E',
                        },
                      }}
                    >
                      <span>Join the Writers Residency</span>
                      <ArrowRight size={14} />
                    </Box>
                  </Link>
                </Box>
              )}

              {alumniTeam.length > 0 && (
                <Box sx={{ mt: 3.5 }}>
                  <Typography
                    sx={{
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: MUTED_INK,
                      mb: 1.5,
                    }}
                  >
                    Sprint alumni &amp; contributors
                  </Typography>
                  <Stack spacing={1}>
                    {alumniTeam.map((alum) => (
                      <Typography
                        key={`${alum.name}-${alum.role}`}
                        sx={{ fontSize: '0.88rem', color: SECONDARY_INK }}
                      >
                        <Box component="span" sx={{ fontWeight: 600, color: SLATE_INK }}>
                          {alum.name}
                        </Box>
                        {' · '}
                        {alum.role}
                        {alum.scope ? ` (${cleanDashes(alum.scope)})` : ''}
                      </Typography>
                    ))}
                  </Stack>
                </Box>
              )}
            </Box>

            {/* DE-BOXED VERIFIED PUBLIC SUPPORTERS */}
            <Box
              component="section"
              aria-label="Verified public supporters"
              sx={{
                pt: { xs: 5, md: 6 },
                borderTop: `1px solid ${HAIRLINE}`,
              }}
            >
              <Stack
                direction="row"
                spacing={2}
                sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 2.5 }}
              >
                <Typography
                  component="h2"
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: { xs: '1.45rem', md: '1.65rem' },
                    fontWeight: 500,
                    color: SLATE_INK,
                  }}
                >
                  Public acknowledgments
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: FOREST_DEEP,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {item.publicSupporters.length} verified
                </Typography>
              </Stack>

              {item.publicSupporters.length > 0 ? (
                <Box sx={{ borderTop: `1px solid ${SOFT_HAIRLINE}` }}>
                  {item.publicSupporters.map((supporter) => (
                    <Box
                      key={supporter.id}
                      sx={{
                        py: 1.75,
                        borderBottom: `1px solid ${SOFT_HAIRLINE}`,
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
                            width: 32,
                            height: 32,
                            bgcolor: FOREST_WASH,
                            color: FOREST_DEEP,
                            fontSize: '0.74rem',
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
                            {CONTRIBUTION_META[supporter.contributionType]?.shortLabel ||
                              'Support pledge'}
                            {supporter.copiesCount
                              ? ` (${supporter.copiesCount} ${supporter.copiesCount === 1 ? 'copy' : 'copies'})`
                              : ''}
                            {supporter.recipientGroup ? ` · ${supporter.recipientGroup}` : ''}
                          </Typography>
                        </Box>
                      </Stack>
                      <Typography sx={{ fontSize: '0.78rem', color: MUTED_INK }}>
                        {formatDateShort(supporter.createdAt)}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 1 }}>
                  <HeartHandshake size={18} color={FOREST} style={{ marginTop: 2, flexShrink: 0 }} />
                  <Typography sx={{ fontSize: '0.9rem', color: SECONDARY_INK, lineHeight: 1.65 }}>
                    Verified readers, sponsors, and research contributors who opt in to public
                    credit appear here once reviewed by our desk.
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
        )}

        {/* TAB 4: PROGRESSIVE MOBILE PICKER + TWO-COLUMN DESKTOP SUPPORT DESK */}
        {tab.key === 'support' && (
          <Box
            id="support"
            component="section"
            aria-label="Support and copy reservations"
            sx={{ maxWidth: 960, mx: 'auto' }}
          >
            <Grid container spacing={{ xs: 3, md: 5 }} sx={{ alignItems: 'flex-start' }}>
              {/* Option picker: always visible on desktop; Step 1 on mobile */}
              <Grid
                size={{ xs: 12, md: 5 }}
                sx={{ display: { xs: mobileSupportStep === 'choose' ? 'block' : 'none', md: 'block' } }}
              >
                <Typography
                  component="h2"
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: { xs: '1.7rem', sm: '2.05rem' },
                    fontWeight: 500,
                    color: SLATE_INK,
                    letterSpacing: '-0.02em',
                    lineHeight: 1.15,
                    mb: 1,
                  }}
                >
                  {isBook ? 'Reserve copies or back this book' : 'Support this project'}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.92rem',
                    color: SECONDARY_INK,
                    lineHeight: 1.62,
                    mb: stageInfo.stage === 'writing' ? 1.25 : 2.75,
                  }}
                >
                  Pick how you want to help and our desk will reach out directly.
                </Typography>

                {stageInfo.stage === 'writing' && (
                  <Typography
                    sx={{
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: FOREST_DEEP,
                      lineHeight: 1.55,
                      mb: 2.75,
                    }}
                  >
                    Launching soon. No payment today. We will reach out first when copies open.
                  </Typography>
                )}

                <Stack role="tablist" aria-label="Ways to support" spacing={1.15}>
                  {availableTypes.map((typeKey) => {
                    const meta = CONTRIBUTION_META[typeKey];
                    const IconComp = meta.icon;
                    const selected = activeSupportType === typeKey;
                    return (
                      <Box
                        key={typeKey}
                        component="button"
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => {
                          setActiveSupportType(typeKey);
                          setMobileSupportStep('form');
                          setConfirmation(null);
                          setSubmitError(null);
                        }}
                        sx={{
                          width: '100%',
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1.5,
                          px: 2,
                          py: 1.5,
                          borderRadius: '16px',
                          cursor: 'pointer',
                          fontFamily: SANS_FONT,
                          border: `1px solid ${selected ? theme.coverBase : 'rgba(27, 94, 32, 0.16)'}`,
                          bgcolor: {
                            xs: 'rgba(255, 255, 255, 0.68)',
                            md: selected ? theme.coverBase : 'rgba(255, 255, 255, 0.56)',
                          },
                          color: { xs: SLATE_INK, md: selected ? theme.ink : SLATE_INK },
                          boxShadow: {
                            xs: 'inset 0 1px 0 rgba(255, 255, 255, 0.88)',
                            md: selected
                              ? '0 10px 24px -14px rgba(33, 16, 21, 0.45)'
                              : 'inset 0 1px 0 rgba(255, 255, 255, 0.85)',
                          },
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            borderColor: theme.coverBase,
                            bgcolor: {
                              xs: '#FFFFFF',
                              md: selected ? theme.coverBase : 'rgba(255, 255, 255, 0.8)',
                            },
                          },
                        }}
                      >
                        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                          <Box
                            sx={{
                              width: 34,
                              height: 34,
                              borderRadius: '10px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              bgcolor: {
                                xs: 'rgba(27, 94, 32, 0.08)',
                                md: selected
                                  ? 'rgba(255, 255, 255, 0.14)'
                                  : 'rgba(27, 94, 32, 0.08)',
                              },
                              color: {
                                xs: FOREST_DEEP,
                                md: selected ? theme.accent : FOREST_DEEP,
                              },
                            }}
                          >
                            <IconComp size={16} />
                          </Box>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              sx={{
                                fontSize: '0.9rem',
                                fontWeight: 700,
                                color: { xs: SLATE_INK, md: selected ? theme.ink : SLATE_INK },
                                lineHeight: 1.25,
                              }}
                            >
                              {meta.shortLabel}
                            </Typography>
                            <Typography
                              sx={{
                                fontSize: '0.76rem',
                                color: {
                                  xs: SECONDARY_INK,
                                  md: selected ? 'rgba(253, 248, 244, 0.78)' : SECONDARY_INK,
                                },
                                lineHeight: 1.38,
                                mt: 0.25,
                              }}
                            >
                              {meta.cardHint}
                            </Typography>
                          </Box>
                        </Stack>

                        <Box
                          sx={{
                            display: { xs: 'flex', md: 'none' },
                            color: MUTED_INK,
                            flexShrink: 0,
                          }}
                        >
                          <ArrowRight size={15} />
                        </Box>
                      </Box>
                    );
                  })}
                </Stack>
              </Grid>

              {/* Form sheet: always visible on desktop; Step 2 on mobile with back button */}
              <Grid
                size={{ xs: 12, md: 7 }}
                sx={{ display: { xs: mobileSupportStep === 'form' ? 'block' : 'none', md: 'block' } }}
              >
                <Box
                  sx={{
                    p: { xs: 2.5, sm: 3.5 },
                    borderRadius: '22px',
                    bgcolor: 'rgba(255, 255, 255, 0.68)',
                    border: '1px solid rgba(27, 94, 32, 0.16)',
                    boxShadow:
                      '0 14px 32px -24px rgba(6, 78, 59, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
                  }}
                >
                  <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 2 }}>
                    <Button
                      type="button"
                      size="small"
                      startIcon={<ArrowLeft size={14} />}
                      onClick={() => setMobileSupportStep('choose')}
                      sx={{
                        px: 1.25,
                        py: 0.4,
                        borderRadius: '999px',
                        color: FOREST_DEEP,
                        bgcolor: 'rgba(27, 94, 32, 0.08)',
                        textTransform: 'none',
                        fontFamily: SANS_FONT,
                        fontSize: '0.78rem',
                        fontWeight: 700,
                      }}
                    >
                      All ways to help
                    </Button>
                  </Box>

              {confirmation ? (
                <Box
                  role="status"
                  sx={{
                    pt: 2.5,
                    borderTop: `1px solid ${HAIRLINE}`,
                  }}
                >
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 1.25 }}>
                    <CheckCircle2 size={20} color={FOREST} />
                    <Typography
                      sx={{
                        fontFamily: SERIF_FONT,
                        fontSize: '1.25rem',
                        fontWeight: 500,
                        color: FOREST_DEEP,
                      }}
                    >
                      Your pledge is recorded
                    </Typography>
                  </Stack>
                  <Typography
                    sx={{ fontSize: '0.9rem', color: SLATE_INK, lineHeight: 1.65, mb: 1.5 }}
                  >
                    Thank you, {confirmation.name}. We saved your{' '}
                    <strong>
                      {confirmation.type === 'copies' && confirmation.copiesCount
                        ? `${confirmation.copiesCount} ${confirmation.copiesCount === 1 ? 'copy' : 'copies'} reservation`
                        : CONTRIBUTION_META[confirmation.type].shortLabel.toLowerCase()}
                    </strong>{' '}
                    for <em>{item.title}</em>. Our desk will follow up by email or WhatsApp once
                    reviewed.
                  </Typography>
                  <Typography sx={{ fontSize: '0.76rem', color: MUTED_INK, mb: 2.25 }}>
                    Reference ID: {confirmation.contributionId}
                  </Typography>
                  <Button
                    onClick={() => setConfirmation(null)}
                    variant="outlined"
                    size="small"
                    sx={{
                      borderColor: FOREST_DEEP,
                      color: FOREST_DEEP,
                      fontWeight: 600,
                      textTransform: 'none',
                      borderRadius: '999px',
                      px: 2.25,
                    }}
                  >
                    Submit another pledge
                  </Button>
                </Box>
              ) : (
                <Box component="form" onSubmit={handleSubmit} noValidate>
                  {/* Clean typographic guide directly on the sheet (no nested grey box) */}
                  <Box sx={{ pb: 2.25, mb: 2.5, borderBottom: `1px solid ${SOFT_HAIRLINE}` }}>
                    <Typography
                      sx={{ fontSize: '0.92rem', fontWeight: 700, color: SLATE_INK, mb: 0.4 }}
                    >
                      {activeMeta.title}
                    </Typography>
                    <Typography sx={{ fontSize: '0.84rem', color: SECONDARY_INK, lineHeight: 1.58 }}>
                      {activeMeta.helper}
                    </Typography>
                  </Box>

                  {submitError && (
                    <Alert severity="error" sx={{ mb: 2, borderRadius: '12px', fontSize: '0.84rem' }}>
                      {submitError}
                    </Alert>
                  )}

                  <Stack spacing={2}>
                    {activeSupportType === 'copies' && (
                      <>
                        <Box>
                          <Typography
                            sx={{ fontSize: '0.8rem', fontWeight: 600, color: SLATE_INK, mb: 0.85 }}
                          >
                            How many copies?
                          </Typography>
                          <Stack
                            direction="row"
                            spacing={0.85}
                            useFlexGap
                            sx={{ flexWrap: 'wrap', mb: 1.25 }}
                          >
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
                                    borderRadius: '999px',
                                    border: `1px solid ${isChosen ? theme.coverBase : HAIRLINE}`,
                                    bgcolor: isChosen ? theme.coverBase : SHEET_WHITE,
                                    color: isChosen ? theme.ink : SLATE_INK,
                                    '&:hover': {
                                      bgcolor: isChosen ? theme.coverBase : PAPER_GROUND,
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
                          <Typography
                            sx={{ fontSize: '0.8rem', fontWeight: 600, color: SLATE_INK, mb: 0.85 }}
                          >
                            Who are these copies for?
                          </Typography>
                          <Stack
                            direction="row"
                            spacing={0.75}
                            useFlexGap
                            sx={{ flexWrap: 'wrap', mb: 1.25 }}
                          >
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
                                    fontSize: '0.75rem',
                                    fontWeight: 600,
                                    borderRadius: '999px',
                                    px: 1.35,
                                    py: 0.4,
                                    border: `1px solid ${selected ? FOREST_DEEP : HAIRLINE}`,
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
                        activeSupportType === 'copies'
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
                            '&.Mui-checked': { color: FOREST_DEEP },
                          }}
                        />
                      }
                      label={
                        <Typography sx={{ fontSize: '0.8rem', color: SECONDARY_INK }}>
                          List my name in public acknowledgments once verified (email and phone
                          always stay private).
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
                        bgcolor: theme.coverBase,
                        color: theme.ink,
                        fontFamily: SANS_FONT,
                        fontWeight: 700,
                        fontSize: '0.94rem',
                        textTransform: 'none',
                        py: 1.35,
                        borderRadius: '999px',
                        '&:hover': { bgcolor: FOREST_DEEP, color: SHEET_WHITE },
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
              </Grid>
            </Grid>
          </Box>
        )}
                    </Box>

                    {!isActive && (
                      <>
                        <Box
                          aria-hidden="true"
                          sx={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            bottom: 0,
                            height: 110,
                            background: `linear-gradient(180deg, rgba(250, 251, 249, 0) 0%, ${glass.fadeColor} 100%)`,
                            pointerEvents: 'none',
                          }}
                        />
                        <Box
                          component="button"
                          type="button"
                          onClick={() => selectDetailTab(tab.key)}
                          aria-label={`Switch to ${tab.label} section`}
                          sx={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            border: 0,
                            background: 'transparent',
                            cursor: 'pointer',
                            zIndex: 5,
                            borderRadius: 'inherit',
                            '&:focus-visible': {
                              outline: `2px solid ${tab.color}`,
                              outlineOffset: -3,
                            },
                          }}
                        />
                      </>
                    )}
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Box>
      </Box>
      )}

      <WriterDossierModal
        open={Boolean(selectedWriterForDossier)}
        onClose={() => setSelectedWriterForDossier(null)}
        member={selectedWriterForDossier}
      />

      {isBook && canEditCharacters && characterDrawerOpen && (
        <CharacterEditorDrawer
          open={characterDrawerOpen}
          onClose={() => {
            setCharacterDrawerOpen(false);
            setEditingCharacter(null);
          }}
          campaignId={item.id}
          isBook={isBook}
          chapters={shelfChapters}
          initialChapterNumber={drawerChapterNumber}
          editingCharacter={editingCharacter}
          canPublish={canPublishCharacters}
          onSaved={(updatedList) => {
            setWorkerCharacters(updatedList);
          }}
        />
      )}
    </Box>
  );
}

function ChapterLedgerRow({
  chapter,
  isBook,
  bookSlug,
  chapterStoryStats,
  chapterSpinoffsCount,
  chapterUpdatesCount,
  publicCharacters,
  workerCharacters,
  canEditCharacters,
  accentColor,
  accentInk,
  onSeeChapterUpdates,
  onAddCharacter,
  onEditCharacter,
  onViewChapterMaterials,
  expanded,
  onToggle,
}: {
  chapter: ChapterOrMilestoneEntry;
  isBook: boolean;
  bookSlug: string;
  chapterStoryStats: PublicChapterStoryStats | null;
  chapterSpinoffsCount: number;
  chapterUpdatesCount: number;
  publicCharacters: PublicBookCharacterCard[];
  workerCharacters: WorkerBookCharacterDraft[];
  canEditCharacters: boolean;
  accentColor: string;
  accentInk: string;
  onSeeChapterUpdates: () => void;
  onAddCharacter: () => void;
  onEditCharacter: (draft: WorkerBookCharacterDraft) => void;
  onViewChapterMaterials: () => void;
  expanded: boolean;
  onToggle: () => void;
}) {
  const totalComponents = chapter.totalComponents || 10;
  const completedComponents = Math.min(
    totalComponents,
    Math.max(0, chapter.completedComponents ?? 0),
  );
  const formattedNumber = String(chapter.number).padStart(2, '0');
  const storyStats =
    isBook && chapterStoryStats && chapterStoryStats.totalSlots > 0 ? chapterStoryStats : null;
  const showPeopleStrip = isBook && (canEditCharacters || publicCharacters.length > 0);
  const hasWatercolorStoryboard = isBook;
  const parentsIllustrationIndex = ((Math.max(1, chapter.number) - 1) % 13) + 1;
  const parentsIllustrationSrc = `/images/books/illustrations/ch${parentsIllustrationIndex}-parents-asking.webp`;
  const isDrJokeTurn = chapter.number % 2 === 1;
  const coAuthorSpeakerLabel = isDrJokeTurn
    ? 'Dr. Joke Sanwo-Olu (Co-Author) answers'
    : 'Dr. Adefolami (Co-Author) answers';
  const coAuthorPortraitSrc = isDrJokeTurn
    ? '/images/books/illustrations/coauthor-ibijoke-answering.webp'
    : '/images/books/illustrations/ch1-dr-adefolami-answering.webp';
  const coAuthorPortraitAlt = isDrJokeTurn
    ? 'Watercolor portrait of Dr. Joke Sanwo-Olu in ivory and gold Nigerian attire'
    : 'Watercolor portrait of Dr. Adefolami Agunbiade in a charcoal suit and crimson tie';
  const hasLiveStories = canEditCharacters
    ? workerCharacters.some((d) => Boolean(d.subjectFullName?.trim()))
    : publicCharacters.some((c) => c.isPublicOnBook);

  return (
    <Box
      sx={{
        borderBottom: '1px solid rgba(59, 130, 246, 0.14)',
        borderRadius: expanded ? '18px' : 0,
        bgcolor: expanded ? 'rgba(255, 255, 255, 0.58)' : 'transparent',
        my: expanded ? 1 : 0,
        px: expanded ? { xs: 1.5, sm: 2.25 } : 0,
        boxShadow: expanded
          ? '0 12px 28px -22px rgba(30, 58, 138, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.9)'
          : 'none',
        transition: 'background-color 0.22s ease, padding 0.22s ease, border-radius 0.22s ease',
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
          py: { xs: 2.25, sm: 2.5 },
          px: 0.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          fontFamily: SANS_FONT,
          '&:hover': { bgcolor: expanded ? 'transparent' : 'rgba(255, 255, 255, 0.34)' },
          '&:focus-visible': {
            outline: `2px solid ${FOREST_DEEP}`,
            outlineOffset: '-2px',
          },
        }}
      >
        <Stack direction="row" spacing={2.5} sx={{ alignItems: 'baseline', minWidth: 0, flex: 1 }}>
          <Typography
            component="span"
            sx={{
              fontFamily: SERIF_FONT,
              fontSize: '1.2rem',
              fontWeight: 600,
              color: expanded ? '#1D4ED8' : '#64748B',
              fontVariantNumeric: 'tabular-nums',
              flexShrink: 0,
              minWidth: 28,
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
                fontSize: { xs: '1.16rem', sm: '1.3rem' },
                fontWeight: 500,
                color: SLATE_INK,
                lineHeight: 1.24,
              }}
            >
              {chapter.title}
            </Typography>

            {/* Minimal collapsed teaser: italic 2-line question draws readers to open */}
            {!expanded && chapter.question && (
              <Typography
                component="span"
                sx={{
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  fontFamily: SERIF_FONT,
                  fontStyle: 'italic',
                  fontSize: '0.88rem',
                  color: SECONDARY_INK,
                  lineHeight: 1.45,
                  mt: 0.45,
                }}
              >
                &ldquo;{chapter.question}&rdquo;
              </Typography>
            )}
          </Box>
        </Stack>

        <Box
          sx={{
            color: expanded ? FOREST_DEEP : MUTED_INK,
            display: 'flex',
            alignItems: 'center',
            transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.25s ease',
            flexShrink: 0,
          }}
        >
          <ChevronDown size={18} />
        </Box>
      </Box>

      <Collapse in={expanded} unmountOnExit>
        <Box
          sx={{
            pl: { xs: 0.5, sm: hasWatercolorStoryboard ? 1 : 5.75 },
            pr: { xs: 0.5, sm: 1 },
            pb: 3,
            pt: 0.5,
          }}
        >
          {hasWatercolorStoryboard ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2.5, md: 3 } }}>
              {/* SCENE 1: PARENTS ASKING (TRANSPARENT PNG LEFT + "PARENTS ASK" SPANNING TO EDGE OF CARD) */}
              <Grid
                container
                spacing={{ xs: 2, md: 3 }}
                sx={{ alignItems: 'center', pt: { xs: 0.5, md: 1 } }}
              >
                <Grid size={{ xs: 12, sm: 4.5, md: 4.2 }}>
                  <Box
                    component="img"
                    src={parentsIllustrationSrc}
                    alt={`Watercolor illustration of parents reflecting on Chapter ${chapter.number}`}
                    sx={{
                      width: '100%',
                      maxWidth: { xs: 215, sm: 320, md: 330 },
                      aspectRatio: '4 / 3',
                      objectFit: 'contain',
                      display: 'block',
                      mx: { xs: 'auto', sm: 0 },
                    }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 7.5, md: 7.8 }}>
                  <Box
                    sx={{
                      width: '100%',
                      textAlign: { xs: 'center', sm: 'left' },
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        letterSpacing: '0.1em',
                        textTransform: 'uppercase',
                        color: '#92400E',
                        mb: 0.85,
                      }}
                    >
                      Parents ask
                    </Typography>

                    {chapter.question && (
                      <Typography
                        sx={{
                          fontFamily: SERIF_FONT,
                          fontStyle: 'italic',
                          fontSize: { xs: '1.34rem', sm: '1.58rem', md: '1.78rem' },
                          lineHeight: 1.32,
                          color: '#1C140D',
                          letterSpacing: '-0.018em',
                        }}
                      >
                        &ldquo;{chapter.question}&rdquo;
                      </Typography>
                    )}
                  </Box>
                </Grid>
              </Grid>

              {/* SCENE 2: CO-AUTHOR ANSWERS */}
              <Box
                sx={{
                  pt: { xs: 2.25, md: 2.75 },
                  borderTop: '1px solid rgba(59, 130, 246, 0.14)',
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column-reverse', sm: 'row' },
                    alignItems: 'center',
                    justifyContent: { xs: 'center', sm: 'flex-end' },
                    gap: { xs: 2, sm: 2.75 },
                  }}
                >
                  <Box
                    sx={{
                      textAlign: { xs: 'center', sm: 'right' },
                      maxWidth: '42ch',
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        letterSpacing: '0.09em',
                        textTransform: 'uppercase',
                        color: FOREST_DEEP,
                        mb: 0.85,
                      }}
                    >
                      {coAuthorSpeakerLabel}
                    </Typography>

                    <Typography
                      sx={{
                        fontFamily: SERIF_FONT,
                        fontSize: { xs: '1.12rem', sm: '1.22rem', md: '1.28rem' },
                        lineHeight: 1.48,
                        color: SLATE_INK,
                      }}
                    >
                      {hasLiveStories
                        ? '\u201CTo find the answer, we looked deeply into the lives of these men. Tap on each to learn more about them.\u201D'
                        : '\u201CTo find the answer, we are looking deeply into real lives for this chapter. Each story opens here once verified.\u201D'}
                    </Typography>
                  </Box>

                  <Box
                    component="img"
                    src={coAuthorPortraitSrc}
                    alt={coAuthorPortraitAlt}
                    sx={{
                      width: { xs: 112, sm: 156, md: 170 },
                      aspectRatio: '3 / 4',
                      objectFit: 'contain',
                      display: 'block',
                      flexShrink: 0,
                    }}
                  />
                </Box>
              </Box>

              {/* SCENE 3: GLASSY VERTICAL CARD STACK UNDER DR. ADEFOLAMI */}
              <Box sx={{ pt: 0.5 }}>
                <ChapterStoryStack
                  bookSlug={bookSlug}
                  publicCharacters={publicCharacters}
                  workerCharacters={workerCharacters}
                  canEditCharacters={canEditCharacters}
                  accentColor={accentColor}
                  accentInk={accentInk}
                  onAddCharacter={onAddCharacter}
                  onEditCharacter={onEditCharacter}
                />
              </Box>

              {chapterSpinoffsCount > 0 && (
                <Box>
                  <Button
                    type="button"
                    size="small"
                    onClick={onViewChapterMaterials}
                    startIcon={<BookOpen size={13} />}
                    sx={{
                      px: 1.6,
                      py: 0.45,
                      borderRadius: '999px',
                      bgcolor: FOREST_WASH,
                      color: FOREST_DEEP,
                      fontFamily: SANS_FONT,
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      textTransform: 'none',
                      fontVariantNumeric: 'tabular-nums',
                      '&:hover': { bgcolor: '#D1FAE5' },
                    }}
                  >
                    {chapterSpinoffsCount}{' '}
                    {chapterSpinoffsCount === 1 ? 'learning material' : 'learning materials'}
                  </Button>
                </Box>
              )}
            </Box>
          ) : (
            <>
              {/* Approved Central Question */}
              {chapter.question && (
                <Typography
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontStyle: 'italic',
                    fontSize: { xs: '1.1rem', sm: '1.18rem' },
                    lineHeight: 1.5,
                    color: SLATE_INK,
                    pl: 2,
                    borderLeft: '2.5px solid #2563EB',
                    mb: 2,
                  }}
                >
                  &ldquo;{chapter.question}&rdquo;
                </Typography>
              )}

              {/* Slim component readiness hairline bar */}
              {chapter.completedComponents !== undefined && (
                <Box sx={{ mb: 2 }}>
                  <Box
                    aria-label={`${completedComponents} of ${totalComponents} components completed`}
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${totalComponents}, minmax(0, 1fr))`,
                      gap: 0.5,
                      maxWidth: 340,
                    }}
                  >
                    {Array.from({ length: totalComponents }).map((_, idx) => (
                      <Box
                        key={idx}
                        sx={{
                          height: 4,
                          borderRadius: '999px',
                          bgcolor: idx < completedComponents ? FOREST_DEEP : '#E2E8F0',
                        }}
                      />
                    ))}
                  </Box>
                </Box>
              )}

              {/* Spoiler-free summary */}
              {chapter.componentsSummary && (
                <Typography sx={{ fontSize: '0.9rem', lineHeight: 1.66, color: SECONDARY_INK, mb: 2 }}>
                  {cleanDashes(chapter.componentsSummary)}
                </Typography>
              )}

              {/* Evidence & story counts on one clean row */}
              {(chapter.sourcesCount !== undefined ||
                chapter.regionsCount !== undefined ||
                storyStats) && (
                <Stack
                  direction="row"
                  spacing={2.5}
                  useFlexGap
                  sx={{
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    mb: chapterSpinoffsCount > 0 ? 2 : 0,
                    fontSize: '0.8rem',
                    color: MUTED_INK,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {chapter.sourcesCount !== undefined && (
                    <Stack
                      direction="row"
                      spacing={0.65}
                      sx={{ alignItems: 'center', color: SLATE_INK, fontWeight: 600 }}
                    >
                      <Library size={13} color={FOREST_DEEP} />
                      <span>{chapter.sourcesCount} primary sources</span>
                    </Stack>
                  )}
                  {chapter.regionsCount !== undefined && (
                    <Stack
                      direction="row"
                      spacing={0.65}
                      sx={{ alignItems: 'center', color: SLATE_INK, fontWeight: 600 }}
                    >
                      <Globe size={13} color={FOREST_DEEP} />
                      <span>{chapter.regionsCount} regions</span>
                    </Stack>
                  )}
                  {storyStats && (
                    <span>
                      {storyStats.mappedCount}/{storyStats.totalSlots} stories mapped ·{' '}
                      {storyStats.interviewsCount}{' '}
                      {storyStats.interviewsCount === 1 ? 'interview' : 'interviews'}
                    </span>
                  )}
                </Stack>
              )}

              {/* Linked chapter learning materials jump action */}
              {chapterSpinoffsCount > 0 && (
                <Button
                  type="button"
                  size="small"
                  onClick={onViewChapterMaterials}
                  startIcon={<BookOpen size={13} />}
                  sx={{
                    px: 1.6,
                    py: 0.45,
                    borderRadius: '999px',
                    bgcolor: FOREST_WASH,
                    color: FOREST_DEEP,
                    fontFamily: SANS_FONT,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    textTransform: 'none',
                    fontVariantNumeric: 'tabular-nums',
                    '&:hover': { bgcolor: '#D1FAE5' },
                  }}
                >
                  {chapterSpinoffsCount}{' '}
                  {chapterSpinoffsCount === 1 ? 'learning material' : 'learning materials'}
                </Button>
              )}

              {/* People in this chapter + transparent vetting effort proof */}
              {showPeopleStrip && (
                <Box
                  sx={{
                    mt: 2.5,
                    pt: 2.25,
                    borderTop: '1px solid rgba(59, 130, 246, 0.14)',
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1.5}
                    sx={{
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      mb: 1.5,
                    }}
                  >
                    <Box>
                      <Typography
                        sx={{
                          fontFamily: SERIF_FONT,
                          fontSize: '1.12rem',
                          fontWeight: 600,
                          color: SLATE_INK,
                          mb: 0.35,
                        }}
                      >
                        Real people in this chapter
                      </Typography>
                      <Typography sx={{ fontSize: '0.82rem', color: SECONDARY_INK, lineHeight: 1.5, maxWidth: '58ch' }}>
                        Every person here is real and picked only after deep research, source checks, and direct vetting.
                      </Typography>
                    </Box>

                    {canEditCharacters && (
                      <Button
                        type="button"
                        size="small"
                        variant="outlined"
                        startIcon={<Plus size={14} />}
                        onClick={onAddCharacter}
                        sx={{
                          borderRadius: '999px',
                          textTransform: 'none',
                          fontFamily: SANS_FONT,
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          px: 1.6,
                          py: 0.4,
                          borderColor: FOREST_DEEP,
                          color: FOREST_DEEP,
                          bgcolor: 'rgba(255, 255, 255, 0.85)',
                          '&:hover': {
                            bgcolor: FOREST_WASH,
                            borderColor: FOREST_DEEP,
                          },
                        }}
                      >
                        Add character
                      </Button>
                    )}
                  </Stack>

                  {canEditCharacters ? (
                    workerCharacters.length > 0 ? (
                      <Box
                        sx={{
                          display: 'grid',
                          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                          gap: 1.5,
                        }}
                      >
                        {workerCharacters.map((draft) => {
                          const verifiedFactsCount = draft.publicFacts.filter(
                            (f) => draft.factChecks[f.id]?.verdict === 'accurate',
                          ).length;
                          const isVerified = draft.status === 'locked' || verifiedFactsCount > 0;
                          const regionLabel =
                            [draft.country, draft.continent].filter(Boolean).join(', ') || 'Global';
                          const kindLabel =
                            draft.slotKind === 'countercase' ? 'Countercase' : 'Human Story';

                          return (
                            <Box
                              key={draft.id}
                              sx={{
                                p: 1.75,
                                borderRadius: '16px',
                                bgcolor: 'rgba(255, 255, 255, 0.84)',
                                border: '1px solid rgba(180, 145, 95, 0.24)',
                                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.92)',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: 1.25,
                              }}
                            >
                              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
                                <Avatar
                                  variant="rounded"
                                  src={draft.publicPhotoUrl || undefined}
                                  alt={draft.subjectFullName || 'Chapter person'}
                                  slotProps={{
                                    img: {
                                      style: { objectPosition: 'center top' },
                                    },
                                  }}
                                  sx={{
                                    width: 62,
                                    height: 62,
                                    borderRadius: '14px',
                                    bgcolor: accentColor,
                                    color: accentInk,
                                    fontFamily: SERIF_FONT,
                                    fontSize: '0.94rem',
                                    fontWeight: 700,
                                    border: '2px solid #F4E7CA',
                                    flexShrink: 0,
                                  }}
                                >
                                  {getInitials(draft.subjectFullName || 'FN')}
                                </Avatar>

                                <Box sx={{ minWidth: 0, flex: 1 }}>
                                  <Stack
                                    direction="row"
                                    spacing={0.75}
                                    useFlexGap
                                    sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.35 }}
                                  >
                                    <Typography
                                      sx={{
                                        fontFamily: SERIF_FONT,
                                        fontSize: '0.98rem',
                                        fontWeight: 600,
                                        color: SLATE_INK,
                                        lineHeight: 1.2,
                                      }}
                                    >
                                      {draft.subjectFullName || `${kindLabel} ${draft.slotIndex}`}
                                    </Typography>

                                    {isVerified && (
                                      <CheckCircle2
                                        size={14}
                                        color="#059669"
                                        style={{ flexShrink: 0 }}
                                        aria-label="Verified"
                                      />
                                    )}

                                    <Box
                                      component="span"
                                      sx={{
                                        px: 0.85,
                                        py: 0.15,
                                        borderRadius: '999px',
                                        fontSize: '0.68rem',
                                        fontWeight: 700,
                                        bgcolor: draft.isPublicOnBook
                                          ? FOREST_WASH
                                          : 'rgba(217, 119, 6, 0.12)',
                                        color: draft.isPublicOnBook ? FOREST_DEEP : '#92400E',
                                        border: `1px solid ${
                                          draft.isPublicOnBook
                                            ? '#A7F3D0'
                                            : 'rgba(217, 119, 6, 0.28)'
                                        }`,
                                      }}
                                    >
                                      {draft.isPublicOnBook ? 'Live' : 'Draft'}
                                    </Box>
                                  </Stack>

                                  {draft.subjectRoleOrHeadline && (
                                    <Typography
                                      sx={{
                                        fontSize: '0.8rem',
                                        color: SECONDARY_INK,
                                        lineHeight: 1.4,
                                        mb: 0.4,
                                      }}
                                    >
                                      {cleanDashes(draft.subjectRoleOrHeadline)}
                                    </Typography>
                                  )}

                                  <Typography sx={{ fontSize: '0.74rem', color: MUTED_INK }}>
                                    {regionLabel} · {kindLabel}
                                    {verifiedFactsCount > 0
                                      ? ` · ${verifiedFactsCount} verified ${
                                          verifiedFactsCount === 1 ? 'fact' : 'facts'
                                        }`
                                      : ''}
                                  </Typography>
                                </Box>
                              </Stack>

                              <Stack
                                direction="row"
                                spacing={1}
                                sx={{
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  pt: 1,
                                  borderTop: '1px solid rgba(15, 23, 42, 0.06)',
                                }}
                              >
                                <Button
                                  type="button"
                                  size="small"
                                  startIcon={<Pencil size={12} />}
                                  onClick={() => onEditCharacter(draft)}
                                  sx={{
                                    borderRadius: '999px',
                                    textTransform: 'none',
                                    fontFamily: SANS_FONT,
                                    fontWeight: 700,
                                    fontSize: '0.76rem',
                                    color: SLATE_INK,
                                    bgcolor: 'rgba(15, 23, 42, 0.05)',
                                    px: 1.35,
                                    py: 0.3,
                                    '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.1)' },
                                  }}
                                >
                                  Edit
                                </Button>

                                {draft.isPublicOnBook && (
                                  <Link
                                    href={`/books/${bookSlug}/stories/${draft.id}`}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      fontSize: '0.76rem',
                                      fontWeight: 700,
                                      color: FOREST_DEEP,
                                      textDecoration: 'none',
                                    }}
                                  >
                                    <span>Open page</span>
                                    <ArrowUpRight size={13} />
                                  </Link>
                                )}
                              </Stack>
                            </Box>
                          );
                        })}
                      </Box>
                    ) : (
                      <Typography sx={{ fontSize: '0.84rem', color: MUTED_INK }}>
                        No people added to this chapter yet.
                      </Typography>
                    )
                  ) : (
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                        gap: 1.5,
                      }}
                    >
                      {publicCharacters.map((card) => {
                        if (card.isPublicOnBook) {
                          return (
                            <Link
                              key={card.id}
                              href={`/books/${bookSlug}/stories/${card.id}`}
                              style={{ textDecoration: 'none', display: 'block' }}
                            >
                              <Box
                                sx={{
                                  height: '100%',
                                  p: 1.75,
                                  borderRadius: '16px',
                                  bgcolor: 'rgba(255, 255, 255, 0.84)',
                                  border: '1px solid rgba(180, 145, 95, 0.24)',
                                  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.92)',
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  gap: 1.5,
                                  transition:
                                    'border-color 0.18s ease, background-color 0.18s ease, transform 0.18s ease',
                                  '&:hover': {
                                    bgcolor: '#FFFFFF',
                                    borderColor: '#059669',
                                    transform: 'translateY(-1px)',
                                  },
                                }}
                              >
                                <Avatar
                                  variant="rounded"
                                  src={card.publicPhotoUrl || undefined}
                                  alt={card.displayName}
                                  slotProps={{
                                    img: {
                                      style: { objectPosition: 'center top' },
                                    },
                                  }}
                                  sx={{
                                    width: 64,
                                    height: 64,
                                    borderRadius: '14px',
                                    bgcolor: accentColor,
                                    color: accentInk,
                                    fontFamily: SERIF_FONT,
                                    fontSize: '0.96rem',
                                    fontWeight: 700,
                                    border: '2px solid #F4E7CA',
                                    flexShrink: 0,
                                  }}
                                >
                                  {getInitials(card.displayName)}
                                </Avatar>

                                <Box sx={{ minWidth: 0, flex: 1 }}>
                                  <Stack
                                    direction="row"
                                    spacing={0.65}
                                    useFlexGap
                                    sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.3 }}
                                  >
                                    <Typography
                                      sx={{
                                        fontFamily: SERIF_FONT,
                                        fontSize: '0.98rem',
                                        fontWeight: 600,
                                        color: SLATE_INK,
                                        lineHeight: 1.2,
                                      }}
                                    >
                                      {card.displayName}
                                    </Typography>

                                    {card.isVerified && (
                                      <Box
                                        component="span"
                                        sx={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 0.35,
                                          px: 0.75,
                                          py: 0.12,
                                          borderRadius: '999px',
                                          bgcolor: FOREST_WASH,
                                          border: '1px solid #A7F3D0',
                                          color: FOREST_DEEP,
                                          fontSize: '0.67rem',
                                          fontWeight: 700,
                                        }}
                                      >
                                        <CheckCircle2 size={11} color="#059669" />
                                        <span>Verified</span>
                                      </Box>
                                    )}
                                  </Stack>

                                  {card.roleOrHeadline && (
                                    <Typography
                                      sx={{
                                        fontSize: '0.8rem',
                                        color: SECONDARY_INK,
                                        lineHeight: 1.4,
                                        mb: 0.55,
                                      }}
                                    >
                                      {cleanDashes(card.roleOrHeadline)}
                                    </Typography>
                                  )}

                                  <Stack
                                    direction="row"
                                    spacing={0.85}
                                    useFlexGap
                                    sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                                  >
                                    <Typography sx={{ fontSize: '0.73rem', color: MUTED_INK }}>
                                      {card.region || 'Global'}
                                    </Typography>

                                    {card.verifiedFactsCount > 0 && (
                                      <Box
                                        component="span"
                                        sx={{
                                          px: 0.8,
                                          py: 0.12,
                                          borderRadius: '999px',
                                          bgcolor: 'rgba(15, 23, 42, 0.05)',
                                          color: SLATE_INK,
                                          fontSize: '0.69rem',
                                          fontWeight: 600,
                                          fontVariantNumeric: 'tabular-nums',
                                        }}
                                      >
                                        {card.verifiedFactsCount}{' '}
                                        {card.verifiedFactsCount === 1 ? 'fact' : 'facts'}
                                      </Box>
                                    )}
                                  </Stack>
                                </Box>
                              </Box>
                            </Link>
                          );
                        }

                        const placeholderTitle =
                          card.slotKind === 'countercase'
                            ? `Countercase ${card.slotIndex}`
                            : `Story ${card.slotIndex}`;

                        return (
                          <Box
                            key={card.id}
                            sx={{
                              p: 1.75,
                              borderRadius: '16px',
                              bgcolor: 'rgba(255, 255, 255, 0.54)',
                              border: '1px dashed rgba(100, 116, 139, 0.28)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1.5,
                            }}
                          >
                            <Avatar
                              sx={{
                                width: 42,
                                height: 42,
                                bgcolor: 'rgba(15, 23, 42, 0.06)',
                                color: MUTED_INK,
                                flexShrink: 0,
                              }}
                            >
                              <UserRound size={18} />
                            </Avatar>

                            <Box sx={{ minWidth: 0, flex: 1 }}>
                              <Typography
                                sx={{
                                  fontFamily: SERIF_FONT,
                                  fontSize: '0.94rem',
                                  fontWeight: 600,
                                  color: SLATE_INK,
                                  lineHeight: 1.2,
                                  mb: 0.35,
                                }}
                              >
                                {placeholderTitle}
                              </Typography>

                              <Stack
                                direction="row"
                                spacing={0.85}
                                useFlexGap
                                sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                              >
                                <Typography sx={{ fontSize: '0.75rem', color: MUTED_INK }}>
                                  {card.region || 'Global'}
                                </Typography>
                                <Box
                                  component="span"
                                  sx={{
                                    px: 0.85,
                                    py: 0.14,
                                    borderRadius: '999px',
                                    bgcolor: 'rgba(217, 119, 6, 0.1)',
                                    color: '#92400E',
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                  }}
                                >
                                  In research
                                </Box>
                              </Stack>
                            </Box>
                          </Box>
                        );
                      })}
                    </Box>
                  )}
                </Box>
              )}
            </>
          )}

          {/* Premium wide chapter updates button: jumps straight to Tab 1 filtered to this chapter */}
          <Box sx={{ mt: 2.75 }}>
            <Box
              component="button"
              type="button"
              onClick={onSeeChapterUpdates}
              sx={{
                width: '100%',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                borderRadius: '18px',
                px: { xs: 2.25, sm: 2.75 },
                py: { xs: 1.45, sm: 1.6 },
                background: 'linear-gradient(135deg, #111827 0%, #16302B 58%, #064E3B 100%)',
                color: '#FFFFFF',
                fontFamily: SANS_FONT,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
                cursor: 'pointer',
                boxShadow:
                  '0 14px 30px -18px rgba(6, 78, 59, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
                transition: 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow:
                    '0 20px 38px -18px rgba(6, 78, 59, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.26)',
                  '& .updates-btn-arrow': {
                    transform: 'translateX(3px)',
                    bgcolor: '#FFFFFF',
                  },
                },
                '&:focus-visible': {
                  outline: `2px solid ${FOREST_DEEP}`,
                  outlineOffset: '3px',
                },
              }}
            >
              <Stack direction="row" spacing={1.15} sx={{ alignItems: 'center', minWidth: 0 }}>
                <Box
                  component="span"
                  aria-hidden="true"
                  sx={{
                    width: 7,
                    height: 7,
                    borderRadius: '999px',
                    bgcolor: '#34D399',
                    boxShadow: '0 0 0 3px rgba(52, 211, 153, 0.24)',
                    flexShrink: 0,
                  }}
                />
                <Typography
                  component="span"
                  sx={{
                    fontFamily: SANS_FONT,
                    fontWeight: 700,
                    fontSize: { xs: '0.88rem', sm: '0.92rem' },
                    color: '#FFFFFF',
                    letterSpacing: '-0.01em',
                  }}
                >
                  {isBook
                    ? `See updates for Chapter ${formattedNumber}`
                    : `See updates for Milestone ${chapter.number}`}
                </Typography>
                {chapterUpdatesCount > 0 && (
                  <Box
                    component="span"
                    sx={{
                      px: 1,
                      py: 0.2,
                      borderRadius: '999px',
                      bgcolor: 'rgba(255, 255, 255, 0.14)',
                      border: '1px solid rgba(255, 255, 255, 0.16)',
                      color: '#ECFDF5',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {chapterUpdatesCount}
                  </Box>
                )}
              </Stack>

              <Box
                className="updates-btn-arrow"
                component="span"
                aria-hidden="true"
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: '999px',
                  bgcolor: 'rgba(255, 255, 255, 0.9)',
                  color: '#0F172A',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'transform 0.22s ease, background-color 0.22s ease',
                }}
              >
                <ArrowRight size={15} />
              </Box>
            </Box>
          </Box>
        </Box>
      </Collapse>
    </Box>
  );
}

interface StoryStackItem {
  id: string;
  displayName: string;
  photoUrl: string | null;
  isPublicOnBook: boolean;
  isVerified: boolean;
  isPlaceholder?: boolean;
  draft?: WorkerBookCharacterDraft;
}

const CHARACTER_PLACEHOLDER_WATERCOLOR = '/images/books/illustrations/character-placeholder.jpg';

function ChapterStoryStack({
  bookSlug,
  publicCharacters,
  workerCharacters,
  canEditCharacters,
  accentColor,
  accentInk,
  onAddCharacter,
  onEditCharacter,
}: {
  bookSlug: string;
  publicCharacters: PublicBookCharacterCard[];
  workerCharacters: WorkerBookCharacterDraft[];
  canEditCharacters: boolean;
  accentColor: string;
  accentInk: string;
  onAddCharacter: () => void;
  onEditCharacter: (draft: WorkerBookCharacterDraft) => void;
}) {
  const items = useMemo<StoryStackItem[]>(() => {
    const mapped: StoryStackItem[] = canEditCharacters
      ? workerCharacters.map((draft) => {
          const verifiedFactsCount = draft.publicFacts.filter(
            (f) => draft.factChecks[f.id]?.verdict === 'accurate',
          ).length;
          const hasName = Boolean(draft.subjectFullName?.trim());
          return {
            id: draft.id,
            displayName: hasName ? draft.subjectFullName!.trim() : 'Still researching',
            photoUrl: draft.publicPhotoUrl || CHARACTER_PLACEHOLDER_WATERCOLOR,
            isPublicOnBook: draft.isPublicOnBook,
            isVerified: hasName && (draft.status === 'locked' || verifiedFactsCount > 0),
            isPlaceholder: !hasName,
            draft,
          };
        })
      : publicCharacters.map((card) => {
          const live = card.isPublicOnBook;
          return {
            id: card.id,
            displayName: live ? card.displayName : 'Still researching',
            photoUrl: live
              ? card.publicPhotoUrl || CHARACTER_PLACEHOLDER_WATERCOLOR
              : CHARACTER_PLACEHOLDER_WATERCOLOR,
            isPublicOnBook: live,
            isVerified: live && card.isVerified,
            isPlaceholder: !live,
          };
        });

    // Always fill out to 4 square cards with watercolor placeholders when slots are still being researched
    const minSlots = 4;
    while (mapped.length < minSlots) {
      mapped.push({
        id: `placeholder-slot-${mapped.length + 1}`,
        displayName: 'Still researching',
        photoUrl: CHARACTER_PLACEHOLDER_WATERCOLOR,
        isPublicOnBook: false,
        isVerified: false,
        isPlaceholder: true,
      });
    }
    return mapped;
  }, [canEditCharacters, workerCharacters, publicCharacters]);

  return (
    <Box sx={{ minWidth: 0 }}>
      {canEditCharacters && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
          <Button
            type="button"
            size="small"
            variant="outlined"
            startIcon={<Plus size={13} />}
            onClick={onAddCharacter}
            sx={{
              borderRadius: '999px',
              textTransform: 'none',
              fontFamily: SANS_FONT,
              fontWeight: 700,
              fontSize: '0.74rem',
              px: 1.35,
              py: 0.25,
              borderColor: FOREST_DEEP,
              color: FOREST_DEEP,
              bgcolor: 'rgba(255, 255, 255, 0.8)',
              '&:hover': { bgcolor: FOREST_WASH, borderColor: FOREST_DEEP },
            }}
          >
            Add character
          </Button>
        </Box>
      )}

      {/* Responsive glassy card grid — 4/5 portrait on phones so full 2-line names never clip, 1/1 square on sm+ */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            sm: 'repeat(2, minmax(0, 1fr))',
            md: 'repeat(4, minmax(0, 1fr))',
          },
          gap: { xs: 1.25, sm: 2 },
          pt: 0.5,
        }}
      >
        {items.map((card) => {
          const href = card.isPublicOnBook ? `/books/${bookSlug}/stories/${card.id}` : null;

          const cardInner = (
            <Box
              sx={{
                position: 'relative',
                aspectRatio: { xs: '4 / 5', sm: '1 / 1' },
                borderRadius: '20px',
                overflow: 'hidden',
                bgcolor: accentColor,
                border: '1px solid rgba(255, 255, 255, 0.58)',
                boxShadow:
                  '0 14px 32px -18px rgba(15, 23, 42, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.72)',
                transition:
                  'transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.26s ease, border-color 0.26s ease',
                '&:hover': href
                  ? {
                      transform: 'translateY(-4px) scale(1.015)',
                      borderColor: 'rgba(255, 255, 255, 0.9)',
                      boxShadow:
                        '0 22px 42px -18px rgba(15, 23, 42, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.88)',
                      '& .story-card-arrow': {
                        transform: 'translateX(3px)',
                        bgcolor: '#FFFFFF',
                      },
                      '& .story-card-photo': {
                        transform: 'scale(1.05)',
                      },
                    }
                  : undefined,
              }}
            >
              {/* Full-bleed real portrait photo */}
              {card.photoUrl ? (
                <Box
                  className="story-card-photo"
                  component="img"
                  src={card.photoUrl}
                  alt={card.displayName}
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center 20%',
                    display: 'block',
                    transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                />
              ) : (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: alpha(accentInk, 0.28),
                    fontFamily: SERIF_FONT,
                    fontSize: '2.4rem',
                    fontWeight: 700,
                  }}
                >
                  {getInitials(card.displayName)}
                </Box>
              )}

              {/* Subtle diagonal liquid-glass sheen + gentle bottom legibility veil */}
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(135deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.03) 34%, transparent 56%), linear-gradient(180deg, rgba(10, 14, 22, 0.04) 44%, rgba(10, 14, 22, 0.58) 100%)',
                }}
              />

              {/* Worker edit icon button (hidden from public readers; left-aligned on xs so top-right arrow never collides) */}
              {canEditCharacters && card.draft && (
                <Box
                  component="button"
                  type="button"
                  aria-label={`Edit ${card.displayName}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (card.draft) onEditCharacter(card.draft);
                  }}
                  sx={{
                    position: 'absolute',
                    top: { xs: 8, sm: 10 },
                    left: { xs: 8, sm: 'auto' },
                    right: { xs: 'auto', sm: 10 },
                    zIndex: 3,
                    width: 28,
                    height: 28,
                    borderRadius: '999px',
                    border: '1px solid rgba(255, 255, 255, 0.4)',
                    bgcolor: 'rgba(15, 23, 42, 0.72)',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.92)' },
                  }}
                >
                  <Pencil size={12} />
                </Box>
              )}

              {/* Mobile top-right compact arrow so 100% of bottom strip belongs to full name + badge on phones */}
              {href && (
                <Box
                  className="story-card-arrow"
                  component="span"
                  aria-hidden="true"
                  sx={{
                    display: { xs: 'inline-flex', sm: 'none' },
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    zIndex: 3,
                    width: 22,
                    height: 22,
                    borderRadius: '999px',
                    bgcolor: 'rgba(255, 255, 255, 0.92)',
                    color: SLATE_INK,
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.24)',
                    transition: 'transform 0.22s ease, background-color 0.22s ease',
                  }}
                >
                  <ArrowRight size={12} />
                </Box>
              )}

              {/* Layered dark-glass bottom strip (zero nested backdropFilter) */}
              <Box
                sx={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  zIndex: 2,
                  px: { xs: 1.15, sm: 1.5 },
                  py: { xs: 0.9, sm: 1.15 },
                  background:
                    'linear-gradient(180deg, rgba(15, 23, 42, 0.54) 0%, rgba(15, 23, 42, 0.86) 100%)',
                  borderTop: '1px solid rgba(255, 255, 255, 0.28)',
                  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.22)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: { xs: 0.5, sm: 0.85 },
                }}
              >
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', minWidth: 0, flex: 1 }}>
                  <Typography
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontStyle: card.isPlaceholder ? 'italic' : 'normal',
                      fontSize: { xs: '0.84rem', sm: '0.98rem' },
                      fontWeight: card.isPlaceholder ? 500 : 600,
                      color: card.isPlaceholder ? 'rgba(255, 255, 255, 0.88)' : '#FFFFFF',
                      lineHeight: { xs: 1.2, sm: 1.15 },
                      textShadow: '0 1px 8px rgba(0, 0, 0, 0.42)',
                      display: { xs: '-webkit-box', sm: 'block' },
                      WebkitLineClamp: { xs: 2, sm: 'unset' },
                      WebkitBoxOrient: 'vertical',
                      whiteSpace: { xs: 'normal', sm: 'nowrap' },
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {card.displayName}
                  </Typography>

                  {card.isVerified && <TwitterVerifiedBadge size={15} />}
                </Stack>

                {href && (
                  <Box
                    className="story-card-arrow"
                    component="span"
                    aria-hidden="true"
                    sx={{
                      display: { xs: 'none', sm: 'inline-flex' },
                      width: 26,
                      height: 26,
                      borderRadius: '999px',
                      bgcolor: 'rgba(255, 255, 255, 0.9)',
                      color: SLATE_INK,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
                      transition: 'transform 0.22s ease, background-color 0.22s ease',
                    }}
                  >
                    <ArrowRight size={13} />
                  </Box>
                )}
              </Box>
            </Box>
          );

          return (
            <Box key={card.id} sx={{ minWidth: 0 }}>
              {href ? (
                <Link href={href} style={{ textDecoration: 'none', display: 'block' }}>
                  {cardInner}
                </Link>
              ) : (
                cardInner
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
