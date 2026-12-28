'use client';

import React, { useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Avatar,
  Box,
  Button,
  Dialog,
  DialogContent,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Calendar,
  ExternalLink,
  GraduationCap,
  Play,
  Video,
  X,
} from 'lucide-react';
import { plusJakartaSans } from '@/theme/fonts';
import type { TeamMemberEntry } from '@/lib/actions/booksAndProjects';

const SERIF_FONT = 'var(--font-source-serif), Georgia, serif';
const SANS_FONT = plusJakartaSans.style.fontFamily;

const SLATE_INK = '#0F172A';
const SECONDARY_INK = '#475569';
const MUTED_INK = '#64748B';
const SEPIA_INK = '#78350F';
const SEPIA_MID = '#92400E';
const FOREST_DEEP = '#064E3B';
const FOREST_WASH = '#ECFDF5';

const UTC_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

export function TwitterVerifiedBadge({ size = 17 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 22 22"
      fill="none"
      aria-label="Verified FoodNerve account"
      role="img"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <path
        d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816z"
        fill="#1D9BF0"
      />
      <path
        d="M9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246-5.683 6.206z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function formatTenureSince(
  startedAt?: string | null,
  unit: 'book' | 'desk' = 'book',
  hydrated = true,
): string | null {
  if (!startedAt) return null;
  const parsed = new Date(startedAt);
  if (Number.isNaN(parsed.getTime())) return null;

  const dateLabel = UTC_DATE_FORMATTER.format(parsed);
  if (!hydrated) return `Started ${dateLabel}`;

  const now = new Date();
  const todayUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const startUtcMs = Date.UTC(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate(),
  );
  const diffDays = Math.floor((todayUtcMs - startUtcMs) / 86_400_000);

  if (diffDays < 0) return `Starts ${dateLabel}`;
  if (diffDays === 0) return `Started ${dateLabel} · Joined today`;
  if (diffDays === 1) return `Started ${dateLabel} · 1 day on ${unit}`;
  if (diffDays < 14) return `Started ${dateLabel} · ${diffDays} days on ${unit}`;
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `Started ${dateLabel} · ${weeks} ${weeks === 1 ? 'week' : 'weeks'} on ${unit}`;
  }
  if (diffDays < 365) {
    const months = Math.max(1, Math.round(diffDays / 30.4375));
    return `Started ${dateLabel} · ${months} ${months === 1 ? 'month' : 'months'} on ${unit}`;
  }
  const years = Math.floor(diffDays / 365);
  const remMonths = Math.floor((diffDays % 365) / 30);
  const duration =
    remMonths > 0
      ? `${years} ${years === 1 ? 'year' : 'years'} ${remMonths} mo`
      : `${years} ${years === 1 ? 'year' : 'years'}`;
  return `Started ${dateLabel} · ${duration} on ${unit}`;
}

function formatUtcDate(iso?: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return UTC_DATE_FORMATTER.format(parsed);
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

function formatRoleTrack(raw?: string | null): string {
  const clean = (raw || '').trim().toLowerCase();
  if (!clean) return 'Residency Writer';
  if (clean.includes('student')) return 'Student Writer';
  if (clean.includes('staff')) return 'Staff Writer';
  return (raw || '')
    .trim()
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function isDirectPlayableVideo(url: string, method?: string | null): boolean {
  const lower = url.trim().toLowerCase();
  if (!lower) return false;
  const withoutQuery = lower.split('?')[0].split('#')[0];
  if (/\.(mp4|webm|mov|m4v|ogv|ogg)$/.test(withoutQuery)) return true;
  if (
    lower.includes('.r2.dev/') ||
    lower.includes('r2.cloudflarestorage.com/') ||
    lower.includes('/api/media/') ||
    lower.includes('/uploads/')
  ) {
    return true;
  }
  return (
    method === 'upload' &&
    !lower.includes('youtube.com') &&
    !lower.includes('youtu.be') &&
    !lower.includes('drive.google.com') &&
    !lower.includes('loom.com')
  );
}

export interface WriterDossierModalProps {
  open: boolean;
  onClose: () => void;
  member: TeamMemberEntry | null;
}

export default function WriterDossierModal({
  open,
  onClose,
  member,
}: WriterDossierModalProps) {
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  if (!member) return null;

  const dossier = member.writerDossier ?? null;
  const linked = member.linkedAccount ?? null;
  const isVerifiedAccount = Boolean(linked?.userId);
  const avatarSrc = member.avatarUrl || linked?.avatarUrl || undefined;
  const tenureLabel = formatTenureSince(
    member.startedAt,
    member.group === 'writer' ? 'desk' : 'book',
    hydrated,
  );
  const appliedDateLabel = formatUtcDate(dossier?.appliedAt);
  const videoUrl = dossier?.videoUrl?.trim() || null;
  const canPlayInline = videoUrl ? isDirectPlayableVideo(videoUrl, dossier?.videoMethod) : false;

  const academicItems = dossier
    ? [
        { label: 'University', value: dossier.university },
        { label: 'Field of study', value: dossier.fieldOfStudy },
        { label: 'Academic level', value: dossier.academicLevel },
        { label: 'Role track', value: formatRoleTrack(dossier.roleTrack) },
      ].filter((entry) => Boolean(entry.value?.trim()))
    : [];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="writer-dossier-title"
      slotProps={{
        backdrop: {
          sx: {
            bgcolor: 'rgba(15, 23, 42, 0.56)',
            backdropFilter: 'blur(6px)',
          },
        },
        paper: {
          sx: {
            m: { xs: 1.25, sm: 4 },
            width: { xs: 'calc(100% - 20px)', sm: '100%' },
            borderRadius: '26px',
            overflow: 'hidden',
            background:
              'linear-gradient(155deg, #FCF7EC 0%, #F8F0DF 54%, #F4E6C9 100%)',
            border: '1px solid rgba(180, 130, 50, 0.3)',
            boxShadow:
              '0 32px 72px -20px rgba(28, 17, 7, 0.42), inset 0 1px 0 rgba(255, 253, 246, 0.95)',
            fontFamily: SANS_FONT,
            color: SLATE_INK,
          },
        },
      }}
    >
      <DialogContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
        {/* Header: Avatar, Name + Verified Badge (only when linked), Role, Tenure, Close */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 2,
            mb: 2.5,
          }}
        >
          <Stack direction="row" spacing={1.75} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
            <Avatar
              src={avatarSrc}
              alt={member.name}
              slotProps={{
                img: {
                  style: { objectPosition: 'center top' },
                },
              }}
              sx={{
                width: { xs: 54, sm: 62 },
                height: { xs: 54, sm: 62 },
                bgcolor: '#2B1708',
                color: '#FDF4E3',
                fontFamily: SERIF_FONT,
                fontSize: '1.15rem',
                fontWeight: 700,
                border: '2px solid #F4E7CA',
                boxShadow: '0 6px 16px -6px rgba(43, 23, 8, 0.35)',
                flexShrink: 0,
              }}
            >
              {getInitials(member.name)}
            </Avatar>

            <Box sx={{ minWidth: 0 }}>
              <Stack
                direction="row"
                spacing={0.75}
                useFlexGap
                sx={{ alignItems: 'center', flexWrap: 'wrap' }}
              >
                <Typography
                  id="writer-dossier-title"
                  component="h2"
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: { xs: '1.35rem', sm: '1.55rem' },
                    fontWeight: 600,
                    color: SLATE_INK,
                    lineHeight: 1.18,
                    letterSpacing: '-0.02em',
                  }}
                >
                  {member.name}
                </Typography>
                {isVerifiedAccount && <TwitterVerifiedBadge size={18} />}
              </Stack>

              <Typography
                sx={{
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  color: SEPIA_MID,
                  mt: 0.3,
                }}
              >
                {member.role}
              </Typography>

              {tenureLabel && (
                <Box
                  component="span"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.6,
                    mt: 1,
                    px: 1.2,
                    py: 0.35,
                    borderRadius: '999px',
                    bgcolor: 'rgba(255, 255, 255, 0.72)',
                    border: '1px solid rgba(180, 130, 50, 0.24)',
                    color: SEPIA_INK,
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  <Calendar size={12} />
                  <span>{tenureLabel}</span>
                </Box>
              )}
            </Box>
          </Stack>

          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Close writer dossier"
            size="small"
            sx={{
              bgcolor: 'rgba(255, 255, 255, 0.7)',
              border: '1px solid rgba(180, 130, 50, 0.22)',
              color: SLATE_INK,
              flexShrink: 0,
              '&:hover': {
                bgcolor: '#FFFFFF',
              },
              '&:focus-visible': {
                outline: `2px solid ${SEPIA_INK}`,
                outlineOffset: 2,
              },
            }}
          >
            <X size={18} />
          </IconButton>
        </Box>

        {/* High-trust selection proof banner */}
        {dossier && (
          <Box
            sx={{
              mb: 2.5,
              px: 2,
              py: 1.5,
              borderRadius: '16px',
              bgcolor: FOREST_WASH,
              border: '1px solid rgba(6, 78, 59, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1.25,
            }}
          >
            <Stack direction="row" spacing={1.1} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: '10px',
                  bgcolor: FOREST_DEEP,
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Award size={15} />
              </Box>
              <Box>
                <Typography
                  sx={{
                    fontSize: '0.86rem',
                    fontWeight: 800,
                    color: FOREST_DEEP,
                    lineHeight: 1.25,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  Selected #{dossier.selectionRank} of {dossier.selectedWritersCount}
                  {dossier.totalApplicantsCount > 0
                    ? ` · Out of ${dossier.totalApplicantsCount} applicants`
                    : ''}
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#047857', mt: 0.15 }}>
                  Chosen through open writing review and video vetting
                </Typography>
              </Box>
            </Stack>

            {appliedDateLabel && (
              <Typography
                sx={{
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  color: '#065F46',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                Applied {appliedDateLabel}
              </Typography>
            )}
          </Box>
        )}

        {/* Academic background row */}
        {academicItems.length > 0 && (
          <Box
            sx={{
              mb: 2.5,
              p: 2,
              borderRadius: '18px',
              bgcolor: 'rgba(255, 255, 255, 0.72)',
              border: '1px solid rgba(180, 130, 50, 0.2)',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.92)',
            }}
          >
            <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center', mb: 1.35 }}>
              <GraduationCap size={15} color={SEPIA_MID} />
              <Typography
                sx={{
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  color: SEPIA_INK,
                }}
              >
                Academic background
              </Typography>
            </Stack>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                gap: 1.5,
              }}
            >
              {academicItems.map((entry) => (
                <Box key={entry.label} sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      color: MUTED_INK,
                      mb: 0.2,
                    }}
                  >
                    {entry.label}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: '0.88rem',
                      fontWeight: 700,
                      color: SLATE_INK,
                      lineHeight: 1.35,
                      wordBreak: 'break-word',
                    }}
                  >
                    {entry.value}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
        )}

        {/* Inline playable introduction video */}
        {videoUrl && (
          <Box sx={{ mb: 2.5 }}>
            <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center', mb: 1.1 }}>
              <Video size={15} color={SEPIA_MID} />
              <Typography
                sx={{
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  color: SLATE_INK,
                }}
              >
                Introduction video
              </Typography>
            </Stack>

            {canPlayInline ? (
              <Box
                sx={{
                  borderRadius: '18px',
                  overflow: 'hidden',
                  bgcolor: '#0F172A',
                  border: '1px solid rgba(15, 23, 42, 0.16)',
                  boxShadow: '0 14px 30px -18px rgba(15, 23, 42, 0.45)',
                }}
              >
                <Box
                  component="video"
                  controls
                  playsInline
                  preload="metadata"
                  src={videoUrl}
                  sx={{
                    width: '100%',
                    maxHeight: { xs: 250, sm: 360 },
                    display: 'block',
                    bgcolor: '#0F172A',
                  }}
                />
              </Box>
            ) : (
              <Box
                component="a"
                href={videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5,
                  px: 2,
                  py: 1.5,
                  borderRadius: '16px',
                  bgcolor: 'rgba(255, 255, 255, 0.78)',
                  border: '1px solid rgba(180, 130, 50, 0.24)',
                  color: SLATE_INK,
                  textDecoration: 'none',
                  transition: 'background-color 0.18s ease, border-color 0.18s ease',
                  '&:hover': {
                    bgcolor: '#FFFFFF',
                    borderColor: SEPIA_MID,
                  },
                }}
              >
                <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: '999px',
                      bgcolor: SEPIA_INK,
                      color: '#FDF4E3',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Play size={14} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: '0.88rem', fontWeight: 700, color: SLATE_INK }}>
                      Watch introduction video
                    </Typography>
                    <Typography sx={{ fontSize: '0.76rem', color: SECONDARY_INK }}>
                      Opens the original video link in a new tab
                    </Typography>
                  </Box>
                </Stack>
                <ExternalLink size={15} color={SEPIA_MID} />
              </Box>
            )}
          </Box>
        )}

        {/* Two original written application samples */}
        {dossier && (dossier.personalAntiAiText?.trim() || dossier.boyStoryText?.trim()) && (
          <Stack spacing={2}>
            {dossier.personalAntiAiText?.trim() && (
              <Box
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  borderRadius: '18px',
                  bgcolor: 'rgba(255, 255, 255, 0.78)',
                  border: '1px solid rgba(180, 130, 50, 0.2)',
                  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.94)',
                }}
              >
                <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center', mb: 1 }}>
                  <BookOpen size={14} color={SEPIA_MID} />
                  <Typography
                    sx={{
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      color: SEPIA_INK,
                    }}
                  >
                    Why they applied (in their own words)
                  </Typography>
                </Stack>
                <Typography
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: '0.96rem',
                    lineHeight: 1.72,
                    color: SLATE_INK,
                    whiteSpace: 'pre-line',
                    wordBreak: 'break-word',
                  }}
                >
                  {dossier.personalAntiAiText.trim()}
                </Typography>
              </Box>
            )}

            {dossier.boyStoryText?.trim() && (
              <Box
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  borderRadius: '18px',
                  bgcolor: 'rgba(255, 255, 255, 0.78)',
                  border: '1px solid rgba(180, 130, 50, 0.2)',
                  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.94)',
                }}
              >
                <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center', mb: 1 }}>
                  <BookOpen size={14} color={SEPIA_MID} />
                  <Typography
                    sx={{
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      color: SEPIA_INK,
                    }}
                  >
                    Original story sample from their application
                  </Typography>
                </Stack>
                <Typography
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: '0.96rem',
                    lineHeight: 1.72,
                    color: SLATE_INK,
                    whiteSpace: 'pre-line',
                    wordBreak: 'break-word',
                  }}
                >
                  {dossier.boyStoryText.trim()}
                </Typography>
              </Box>
            )}
          </Stack>
        )}

        {/* Quiet footer actions */}
        <Box
          sx={{
            mt: 2.75,
            pt: 2,
            borderTop: '1px solid rgba(180, 130, 50, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1.5,
          }}
        >
          {linked?.profileHref ? (
            <Link
              href={linked.profileHref}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '0.82rem',
                fontWeight: 700,
                color: SEPIA_INK,
                textDecoration: 'none',
              }}
            >
              <span>View FoodNerve profile</span>
              <ArrowUpRight size={14} />
            </Link>
          ) : (
            <Typography sx={{ fontSize: '0.76rem', color: MUTED_INK }}>
              Public residency record from FoodNerve Books
            </Typography>
          )}

          <Button
            type="button"
            onClick={onClose}
            variant="outlined"
            size="small"
            sx={{
              borderRadius: '999px',
              textTransform: 'none',
              fontFamily: SANS_FONT,
              fontWeight: 700,
              fontSize: '0.82rem',
              px: 2.25,
              borderColor: 'rgba(120, 53, 15, 0.34)',
              color: SEPIA_INK,
              bgcolor: 'rgba(255, 255, 255, 0.65)',
              '&:hover': {
                bgcolor: '#FFFFFF',
                borderColor: SEPIA_INK,
              },
            }}
          >
            Close
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
