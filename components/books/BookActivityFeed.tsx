'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Collapse,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { CheckCircle2, ImagePlus, Lock, Plus, Trash2, X } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase/client';
import { plusJakartaSans } from '@/theme/fonts';
import {
  checkCanLogBookWork,
  submitBookWorkLog,
  type CampaignMemberGroup,
  type PublicWorkLogEntry,
  type WorkLogType,
} from '@/lib/actions/booksAndProjects';

const SHEET_WHITE = '#FFFFFF';
const SLATE_INK = '#0F172A';
const SECONDARY_INK = '#475569';
const MUTED_INK = '#64748B';
const FOREST_DEEP = '#064E3B';
const FOREST_WASH = '#ECFDF5';
const HAIRLINE = '#E2E8F0';

const SERIF_FONT = 'var(--font-source-serif), Georgia, serif';
const SANS_FONT = plusJakartaSans.style.fontFamily;

interface WorkTypeMeta {
  value: WorkLogType;
  label: string;
  bg: string;
  color: string;
  border: string;
}

const WORK_TYPE_OPTIONS: WorkTypeMeta[] = [
  {
    value: 'research',
    label: 'Field Research',
    bg: '#ECFDF5',
    color: '#064E3B',
    border: '#A7F3D0',
  },
  {
    value: 'interview',
    label: 'Interview',
    bg: '#FFF7ED',
    color: '#9A3412',
    border: '#FED7AA',
  },
  {
    value: 'fact_check',
    label: 'Fact-Check',
    bg: '#EFF6FF',
    color: '#1E40AF',
    border: '#BFDBFE',
  },
  {
    value: 'writing',
    label: 'Writing',
    bg: '#F1F5F9',
    color: '#0F172A',
    border: '#CBD5E1',
  },
  {
    value: 'editorial',
    label: 'Editorial Review',
    bg: '#FAF5FF',
    color: '#6B21A8',
    border: '#E9D5FF',
  },
];

const WORK_TYPE_MAP: Record<WorkLogType, WorkTypeMeta> = WORK_TYPE_OPTIONS.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {} as Record<WorkLogType, WorkTypeMeta>,
);

const ROLE_STICKER_META: Record<
  CampaignMemberGroup,
  { initial: string; label: string; bg: string; color: string }
> = {
  co_author: {
    initial: 'C',
    label: 'Co-Author',
    bg: '#7C2D12',
    color: '#FEF3C7',
  },
  technical: {
    initial: 'T',
    label: 'Technical & Supporting',
    bg: '#1E3A8A',
    color: '#EFF6FF',
  },
  writer: {
    initial: 'W',
    label: 'Writer & Researcher',
    bg: '#065F46',
    color: '#ECFDF5',
  },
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

function cleanDashes(text: string): string {
  return text.replace(/\s+[—–]\s+/g, ', ').replace(/[—–]/g, ', ');
}

function toAuthorHandle(name: string, explicitHandle?: string | null): string {
  if (explicitHandle && explicitHandle.trim()) {
    return `@${explicitHandle.trim().replace(/^@/, '')}`;
  }
  const slug = name
    .replace(/^Dr\.?\s+/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 15);
  return `@${slug || 'foodnerve'}`;
}

function formatLogTimestamp(iso: string, hydrated: boolean): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const shortDate = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  if (!hydrated) return shortDate;

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 0) return shortDate;

  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 2) return 'now';
  if (diffMin < 60) return `${diffMin}m`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export interface BookActivityFeedProps {
  campaignId: string;
  isBook: boolean;
  chapters: Array<{ number: number; title: string }>;
  logs: PublicWorkLogEntry[];
  onLogAdded: (entry: PublicWorkLogEntry) => void;
  accentColor: string;
  accentInk: string;
  selectedChapterFilter?: number | 'all';
  onChapterFilterChange?: (chapter: number | 'all') => void;
}

export default function BookActivityFeed({
  campaignId,
  isBook,
  chapters,
  logs,
  onLogAdded,
  accentColor,
  accentInk,
  selectedChapterFilter = 'all',
  onChapterFilterChange,
}: BookActivityFeedProps) {
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const prefersReducedMotion = useReducedMotion();

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [canLog, setCanLog] = useState(false);
  const [writerDisplayName, setWriterDisplayName] = useState<string | null>(null);

  const [composerOpen, setComposerOpen] = useState(false);
  const [chapterChoice, setChapterChoice] = useState<string>('general');
  const [workType, setWorkType] = useState<WorkLogType>('research');
  const [publicSummary, setPublicSummary] = useState('');
  const [privateNote, setPrivateNote] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justPosted, setJustPosted] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const clearAttachedPhoto = () => {
    if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoUrl(null);
    setPhotoPreviewUrl(null);
    if (photoInputRef.current) {
      photoInputRef.current.value = '';
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Pick an image file such as JPG, PNG, or WebP.');
      if (photoInputRef.current) photoInputRef.current.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Keep photos under 10 MB.');
      if (photoInputRef.current) photoInputRef.current.value = '';
      return;
    }

    if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    const localObjectUrl = URL.createObjectURL(file);
    setPhotoPreviewUrl(localObjectUrl);
    setPhotoUrl(null);
    setUploadingPhoto(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'book_updates');

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = (await res.json()) as { secure_url?: string; error?: string };

      if (!res.ok || !data.secure_url) {
        URL.revokeObjectURL(localObjectUrl);
        setPhotoPreviewUrl(null);
        setPhotoUrl(null);
        setErrorMsg(data.error || 'Could not upload your photo. Try again.');
        return;
      }

      setPhotoUrl(data.secure_url);
    } catch {
      URL.revokeObjectURL(localObjectUrl);
      setPhotoPreviewUrl(null);
      setPhotoUrl(null);
      setErrorMsg('A network error stopped your photo upload. Try again.');
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        setCanLog(false);
        setWriterDisplayName(null);
        setComposerOpen(false);
        return;
      }

      try {
        const idToken = await user.getIdToken();
        const res = await checkCanLogBookWork(campaignId, idToken, user.uid);
        if (!active) return;
        setCanLog(Boolean(res.allowed));
        setWriterDisplayName(res.displayName || user.displayName || null);
      } catch {
        if (!active) return;
        setCanLog(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [campaignId]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setJustPosted(false);

    const trimmed = publicSummary.trim();
    if (trimmed.length < 8) {
      setErrorMsg('Write at least 8 characters describing what moved forward today.');
      return;
    }
    if (trimmed.length > 500) {
      setErrorMsg('Keep the public update under 500 characters.');
      return;
    }
    if (!firebaseUser) {
      setErrorMsg('Please sign in again to post a progress update.');
      return;
    }

    if (uploadingPhoto) {
      setErrorMsg('Wait for your photo to finish uploading.');
      return;
    }

    setSubmitting(true);
    try {
      const idToken = await firebaseUser.getIdToken();
      const parsedChapter = chapterChoice === 'general' ? null : Number(chapterChoice);
      const result = await submitBookWorkLog({
        campaignId,
        idToken,
        fallbackUid: firebaseUser.uid,
        chapterNumber: Number.isFinite(parsedChapter) ? parsedChapter : null,
        workType,
        publicSummary: trimmed,
        imageUrl: photoUrl || null,
        privateNote: privateNote.trim() || null,
      });

      if (!result.success || !result.log) {
        setErrorMsg(result.error || 'Could not save your update. Please try again.');
        return;
      }

      onLogAdded(result.log);
      setPublicSummary('');
      setPrivateNote('');
      clearAttachedPhoto();
      setChapterChoice('general');
      setComposerOpen(false);
      setJustPosted(true);
    } catch {
      setErrorMsg('A network error stopped your update. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      component="section"
      aria-label={isBook ? 'Recent book updates' : 'Recent project updates'}
      sx={{ maxWidth: 740, mx: 'auto' }}
    >
      {/* Simple, unmistakable header + optional assigned-writer toggle */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'flex-end' },
          mb: 3,
        }}
      >
        <Box>
          <Typography
            component="h2"
            sx={{
              fontFamily: SERIF_FONT,
              fontSize: { xs: '1.7rem', md: '2.1rem' },
              fontWeight: 500,
              color: SLATE_INK,
              letterSpacing: '-0.022em',
              mb: 0.45,
            }}
          >
            {isBook ? 'Recent book updates' : 'Recent project updates'}
          </Typography>
          <Typography sx={{ fontSize: '0.93rem', color: SECONDARY_INK, lineHeight: 1.55 }}>
            {isBook
              ? 'See what the writers have been working on.'
              : 'See what the team has been working on.'}
          </Typography>
        </Box>

        {canLog && (
          <Button
            type="button"
            variant={composerOpen ? 'outlined' : 'contained'}
            disableElevation
            onClick={() => {
              setComposerOpen((prev) => !prev);
              setErrorMsg(null);
              setJustPosted(false);
            }}
            startIcon={composerOpen ? <X size={15} /> : <Plus size={15} />}
            sx={{
              borderRadius: '999px',
              textTransform: 'none',
              fontFamily: SANS_FONT,
              fontWeight: 600,
              fontSize: '0.84rem',
              px: 2.25,
              py: 0.9,
              flexShrink: 0,
              ...(composerOpen
                ? {
                    borderColor: HAIRLINE,
                    color: SLATE_INK,
                    bgcolor: SHEET_WHITE,
                    '&:hover': { borderColor: SLATE_INK, bgcolor: SHEET_WHITE },
                  }
                : {
                    bgcolor: accentColor,
                    color: accentInk,
                    '&:hover': { bgcolor: FOREST_DEEP, color: SHEET_WHITE },
                  }),
            }}
          >
            {composerOpen ? 'Close form' : "Log today's progress"}
          </Button>
        )}
      </Stack>

      {justPosted && (
        <Alert
          icon={<CheckCircle2 size={18} />}
          severity="success"
          onClose={() => setJustPosted(false)}
          sx={{
            mb: 3,
            borderRadius: '14px',
            bgcolor: FOREST_WASH,
            color: FOREST_DEEP,
            border: '1px solid #A7F3D0',
            fontSize: '0.86rem',
          }}
        >
          Your progress update is live on the feed.
        </Alert>
      )}

      {/* Assigned writer inline composer (never shown to public visitors) */}
      {canLog && (
        <Collapse in={composerOpen} unmountOnExit>
          <Box
            component="form"
            onSubmit={handleSubmit}
            noValidate
            sx={{
              mb: 4,
              p: { xs: 2.5, sm: 3.5 },
              bgcolor: SHEET_WHITE,
              border: `1px solid ${HAIRLINE}`,
              borderRadius: '20px',
              boxShadow: '0 14px 36px -24px rgba(15, 23, 42, 0.14)',
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 2.25 }}
            >
              <Typography sx={{ fontSize: '0.96rem', fontWeight: 700, color: SLATE_INK }}>
                Log today&apos;s progress
              </Typography>
              {writerDisplayName && (
                <Typography sx={{ fontSize: '0.78rem', color: MUTED_INK }}>
                  Posting as {writerDisplayName}
                </Typography>
              )}
            </Stack>

            {errorMsg && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: '12px', fontSize: '0.84rem' }}>
                {errorMsg}
              </Alert>
            )}

            <Stack spacing={2.25}>
              <TextField
                select
                label={isBook ? 'Chapter' : 'Milestone'}
                size="small"
                fullWidth
                value={chapterChoice}
                onChange={(e) => setChapterChoice(e.target.value)}
              >
                <MenuItem value="general">
                  {isBook ? 'General (Whole book)' : 'General (Whole project)'}
                </MenuItem>
                {chapters.map((ch) => (
                  <MenuItem key={ch.number} value={String(ch.number)}>
                    {isBook ? `Ch. ${String(ch.number).padStart(2, '0')}` : `M${ch.number}`}:{' '}
                    {ch.title}
                  </MenuItem>
                ))}
              </TextField>

              <Box>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: SLATE_INK, mb: 0.9 }}>
                  Work type
                </Typography>
                <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {WORK_TYPE_OPTIONS.map((opt) => {
                    const selected = workType === opt.value;
                    return (
                      <Box
                        key={opt.value}
                        component="button"
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setWorkType(opt.value)}
                        sx={{
                          px: 1.5,
                          py: 0.65,
                          borderRadius: '999px',
                          cursor: 'pointer',
                          fontFamily: SANS_FONT,
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          border: `1px solid ${selected ? opt.color : HAIRLINE}`,
                          bgcolor: selected ? opt.bg : SHEET_WHITE,
                          color: selected ? opt.color : SECONDARY_INK,
                          transition: 'all 0.16s ease',
                          '&:hover': {
                            borderColor: opt.color,
                            color: opt.color,
                          },
                          '&:focus-visible': {
                            outline: `2px solid ${FOREST_DEEP}`,
                            outlineOffset: 2,
                          },
                        }}
                      >
                        {opt.label}
                      </Box>
                    );
                  })}
                </Stack>
              </Box>

              <TextField
                label="What moved forward today"
                multiline
                minRows={3}
                required
                fullWidth
                value={publicSummary}
                onChange={(e) => setPublicSummary(e.target.value)}
                placeholder="Share a short, spoiler-free update readers can see. Keep living names and private quotes out."
                helperText={`${publicSummary.trim().length}/500 characters. Public and spoiler-free.`}
                slotProps={{ htmlInput: { maxLength: 500 } }}
              />

              {/* Optional photo upload with instant rounded thumbnail preview */}
              <Box>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  style={{ display: 'none' }}
                  aria-label="Add photo to progress update"
                />

                {photoPreviewUrl || photoUrl ? (
                  <Box
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 1.5,
                      p: 1,
                      pr: 1.5,
                      borderRadius: '14px',
                      border: `1px solid ${HAIRLINE}`,
                      bgcolor: '#FAFBF9',
                      maxWidth: '100%',
                    }}
                  >
                    <Box
                      sx={{
                        position: 'relative',
                        width: 68,
                        height: 68,
                        borderRadius: '10px',
                        overflow: 'hidden',
                        flexShrink: 0,
                        bgcolor: '#E2E8F0',
                      }}
                    >
                      <Box
                        component="img"
                        src={photoUrl || photoPreviewUrl || ''}
                        alt="Attached update photo preview"
                        sx={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                          opacity: uploadingPhoto ? 0.55 : 1,
                        }}
                      />
                      {uploadingPhoto && (
                        <Box
                          sx={{
                            position: 'absolute',
                            inset: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            bgcolor: 'rgba(15, 23, 42, 0.28)',
                          }}
                        >
                          <CircularProgress size={20} sx={{ color: SHEET_WHITE }} />
                        </Box>
                      )}
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: '0.82rem', fontWeight: 600, color: SLATE_INK }}>
                        {uploadingPhoto ? 'Uploading photo...' : 'Photo attached'}
                      </Typography>
                      <Typography sx={{ fontSize: '0.75rem', color: MUTED_INK }}>
                        {uploadingPhoto
                          ? 'Wait a moment before posting.'
                          : 'Readers will see this with your update.'}
                      </Typography>
                    </Box>

                    <IconButton
                      type="button"
                      size="small"
                      onClick={clearAttachedPhoto}
                      aria-label="Remove photo"
                      sx={{
                        ml: 0.5,
                        color: SECONDARY_INK,
                        border: `1px solid ${HAIRLINE}`,
                        bgcolor: SHEET_WHITE,
                        '&:hover': { color: '#B91C1C', borderColor: '#FCA5A5', bgcolor: '#FEF2F2' },
                      }}
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  </Box>
                ) : (
                  <Button
                    type="button"
                    variant="outlined"
                    size="small"
                    startIcon={<ImagePlus size={15} />}
                    onClick={() => photoInputRef.current?.click()}
                    sx={{
                      borderRadius: '999px',
                      textTransform: 'none',
                      fontFamily: SANS_FONT,
                      fontWeight: 600,
                      fontSize: '0.8rem',
                      color: SECONDARY_INK,
                      borderColor: HAIRLINE,
                      bgcolor: '#FAFBF9',
                      px: 1.75,
                      py: 0.65,
                      '&:hover': {
                        borderColor: FOREST_DEEP,
                        color: FOREST_DEEP,
                        bgcolor: FOREST_WASH,
                      },
                    }}
                  >
                    Add photo
                  </Button>
                )}
              </Box>

              <TextField
                label="Private desk note (optional)"
                multiline
                minRows={2}
                fullWidth
                value={privateNote}
                onChange={(e) => setPrivateNote(e.target.value)}
                placeholder="Internal note for the editorial desk only. Never shown publicly."
              />

              <Stack
                direction="row"
                spacing={1.5}
                sx={{ justifyContent: 'flex-end', alignItems: 'center', pt: 0.5 }}
              >
                <Button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  sx={{
                    color: SECONDARY_INK,
                    textTransform: 'none',
                    fontFamily: SANS_FONT,
                    fontWeight: 600,
                    fontSize: '0.86rem',
                    borderRadius: '999px',
                    px: 2,
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disableElevation
                  disabled={submitting || uploadingPhoto}
                  sx={{
                    bgcolor: accentColor,
                    color: accentInk,
                    textTransform: 'none',
                    fontFamily: SANS_FONT,
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    borderRadius: '999px',
                    px: 2.75,
                    py: 1,
                    '&:hover': { bgcolor: FOREST_DEEP, color: SHEET_WHITE },
                    '&.Mui-disabled': { bgcolor: '#94A3B8', color: SHEET_WHITE },
                  }}
                >
                  {submitting ? (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <CircularProgress size={14} color="inherit" />
                      <span>Posting...</span>
                    </Stack>
                  ) : (
                    'Post update'
                  )}
                </Button>
              </Stack>
            </Stack>
          </Box>
        </Collapse>
      )}

      {/* Clean active-filter pill (shown ONLY when filtered to a specific chapter) + X-style updates stream */}
      {(() => {
        const filteredLogs =
          selectedChapterFilter === 'all'
            ? logs
            : logs.filter((entry) => entry.chapterNumber === selectedChapterFilter);

        return (
          <>
            {selectedChapterFilter !== 'all' && (
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: 'center', mb: 2 }}
              >
                <Box
                  component="span"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 1,
                    pl: 1.5,
                    pr: 0.85,
                    py: 0.45,
                    borderRadius: '999px',
                    bgcolor: 'rgba(6, 78, 59, 0.1)',
                    border: '1px solid rgba(6, 78, 59, 0.24)',
                    color: FOREST_DEEP,
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  <span>
                    Showing{' '}
                    {isBook
                      ? `Chapter ${String(selectedChapterFilter).padStart(2, '0')}`
                      : `Milestone ${selectedChapterFilter}`}{' '}
                    updates
                  </span>
                  {onChapterFilterChange && (
                    <Box
                      component="button"
                      type="button"
                      onClick={() => onChapterFilterChange('all')}
                      aria-label="Clear chapter filter"
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.35,
                        px: 0.9,
                        py: 0.2,
                        border: 0,
                        borderRadius: '999px',
                        bgcolor: FOREST_DEEP,
                        color: SHEET_WHITE,
                        cursor: 'pointer',
                        fontFamily: SANS_FONT,
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        '&:hover': { bgcolor: '#04382A' },
                      }}
                    >
                      <X size={11} />
                      <span>All</span>
                    </Box>
                  )}
                </Box>
              </Stack>
            )}

            {/* Independent X-style cards with grouped corner radii and scroll-triggered upward vertical flip */}
            {filteredLogs.length > 0 ? (
              <Stack
                spacing={1.15}
                sx={{
                  perspective: '1100px',
                }}
              >
                {filteredLogs.map((entry, idx) => {
                  const total = filteredLogs.length;
                  const cardRadius =
                    total === 1
                      ? '22px'
                      : idx === 0
                        ? '24px 24px 8px 8px'
                        : idx === total - 1
                          ? '8px 8px 24px 24px'
                          : '8px';
                  const typeMeta = WORK_TYPE_MAP[entry.workType] || WORK_TYPE_OPTIONS[0];
                  const hasChapterNum =
                    entry.chapterNumber !== null && entry.chapterNumber !== undefined;
                  const chapterLabel = hasChapterNum
                    ? isBook
                      ? `Ch. ${String(entry.chapterNumber).padStart(2, '0')}`
                      : `M${entry.chapterNumber}`
                    : 'General';
                  const isChapterFilterActive =
                    hasChapterNum && selectedChapterFilter === entry.chapterNumber;
                  const handle = toAuthorHandle(entry.authorName, entry.authorHandle);
                  const postImageUrl = entry.imageUrl || null;
                  const roleSticker =
                    ROLE_STICKER_META[entry.authorGroup || 'writer'] || ROLE_STICKER_META.writer;

                  return (
                    <motion.article
                      key={entry.id}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, y: 26, rotateX: 16, scale: 0.975 }
                      }
                      whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.16 }}
                      transition={{
                        duration: 0.54,
                        delay: Math.min(idx, 3) * 0.06,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{
                        transformOrigin: 'center top',
                        willChange: 'transform, opacity',
                      }}
                    >
                      <Box
                        sx={{
                          px: { xs: 2, sm: 2.75 },
                          py: { xs: 2.25, sm: 2.6 },
                          borderRadius: cardRadius,
                          bgcolor: 'rgba(255, 255, 255, 0.62)',
                          border: '1px solid rgba(16, 185, 129, 0.16)',
                          boxShadow:
                            '0 10px 26px -20px rgba(6, 78, 59, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.92)',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: { xs: 1.5, sm: 1.85 },
                          transition: 'background-color 0.18s ease, border-color 0.18s ease',
                          '&:hover': {
                            bgcolor: 'rgba(255, 255, 255, 0.78)',
                            borderColor: 'rgba(16, 185, 129, 0.3)',
                          },
                        }}
                      >
                        {/* Profile picture with role initial sticker (C / W / T) */}
                        <Box sx={{ position: 'relative', flexShrink: 0, mt: 0.15 }}>
                          <Avatar
                            src={entry.authorAvatarUrl || undefined}
                            alt={entry.authorName}
                            sx={{
                              width: 44,
                              height: 44,
                              bgcolor: accentColor,
                              color: accentInk,
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              border: '2px solid rgba(255, 252, 245, 0.92)',
                            }}
                          >
                            {getInitials(entry.authorName)}
                          </Avatar>

                          <Tooltip title={roleSticker.label} arrow placement="top">
                            <Box
                              component="span"
                              tabIndex={0}
                              aria-label={roleSticker.label}
                              sx={{
                                position: 'absolute',
                                right: -3,
                                bottom: -3,
                                width: 19,
                                height: 19,
                                borderRadius: '999px',
                                bgcolor: roleSticker.bg,
                                color: roleSticker.color,
                                border: '2px solid #FFFFFF',
                                boxShadow: '0 2px 6px rgba(15, 23, 42, 0.28)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.62rem',
                                fontWeight: 900,
                                lineHeight: 1,
                                cursor: 'help',
                                userSelect: 'none',
                                transition: 'transform 0.18s ease',
                                '&:hover': {
                                  transform: 'scale(1.12)',
                                },
                                '&:focus-visible': {
                                  outline: `2px solid ${roleSticker.bg}`,
                                  outlineOffset: 1,
                                },
                              }}
                            >
                              {roleSticker.initial}
                            </Box>
                          </Tooltip>
                        </Box>

                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          {/* X-style top line: Name, verified check, @handle, dot, compact time */}
                          <Stack
                            direction="row"
                            spacing={0.65}
                            useFlexGap
                            sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.65 }}
                          >
                            <Typography
                              component="span"
                              sx={{
                                fontSize: '0.94rem',
                                fontWeight: 800,
                                color: SLATE_INK,
                                lineHeight: 1.25,
                              }}
                            >
                              {entry.authorName}
                            </Typography>

                            <CheckCircle2
                              size={14}
                              color="#059669"
                              style={{ flexShrink: 0 }}
                              aria-label="Verified writer"
                            />

                            <Typography
                              component="span"
                              sx={{
                                fontSize: '0.84rem',
                                color: MUTED_INK,
                                lineHeight: 1.25,
                              }}
                            >
                              {handle}
                            </Typography>

                            <Typography
                              component="span"
                              sx={{ fontSize: '0.82rem', color: MUTED_INK }}
                            >
                              ·
                            </Typography>

                            <Typography
                              component="time"
                              dateTime={entry.createdAt}
                              sx={{
                                fontSize: '0.82rem',
                                color: MUTED_INK,
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {formatLogTimestamp(entry.createdAt, hydrated)}
                            </Typography>
                          </Stack>

                          {/* Post body text */}
                          <Typography
                            sx={{
                              fontSize: '0.97rem',
                              lineHeight: 1.56,
                              color: SLATE_INK,
                              mb: postImageUrl ? 1.5 : 1.25,
                              whiteSpace: 'pre-line',
                            }}
                          >
                            {cleanDashes(entry.publicSummary)}
                          </Typography>

                          {/* Optional X-style rounded photo attachment */}
                          {postImageUrl && (
                            <Box
                              sx={{
                                mb: 1.4,
                                borderRadius: '16px',
                                overflow: 'hidden',
                                border: '1px solid rgba(15, 23, 42, 0.1)',
                                bgcolor: 'rgba(15, 23, 42, 0.04)',
                                maxHeight: 360,
                              }}
                            >
                              <Box
                                component="img"
                                src={postImageUrl}
                                alt={`Update photo from ${entry.authorName}`}
                                sx={{
                                  width: '100%',
                                  height: '100%',
                                  maxHeight: 360,
                                  objectFit: 'cover',
                                  display: 'block',
                                }}
                              />
                            </Box>
                          )}

                          {/* Quiet bottom context tags (clickable chapter filter + work type) */}
                          <Stack
                            direction="row"
                            spacing={0.85}
                            useFlexGap
                            sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                          >
                            {hasChapterNum && onChapterFilterChange ? (
                              <Tooltip
                                title={
                                  isChapterFilterActive
                                    ? 'Click to show all updates'
                                    : `Filter updates by ${chapterLabel}`
                                }
                                arrow
                                placement="top"
                              >
                                <Box
                                  component="button"
                                  type="button"
                                  aria-pressed={isChapterFilterActive}
                                  onClick={() =>
                                    onChapterFilterChange(
                                      isChapterFilterActive
                                        ? 'all'
                                        : (entry.chapterNumber as number),
                                    )
                                  }
                                  sx={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    px: 1.05,
                                    py: 0.24,
                                    borderRadius: '999px',
                                    cursor: 'pointer',
                                    fontFamily: SANS_FONT,
                                    border: `1px solid ${
                                      isChapterFilterActive
                                        ? FOREST_DEEP
                                        : 'rgba(15, 23, 42, 0.12)'
                                    }`,
                                    bgcolor: isChapterFilterActive
                                      ? FOREST_DEEP
                                      : 'rgba(255, 255, 255, 0.82)',
                                    color: isChapterFilterActive ? SHEET_WHITE : SECONDARY_INK,
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    fontVariantNumeric: 'tabular-nums',
                                    transition: 'all 0.16s ease',
                                    '&:hover': {
                                      borderColor: FOREST_DEEP,
                                      bgcolor: isChapterFilterActive ? FOREST_DEEP : FOREST_WASH,
                                      color: isChapterFilterActive ? SHEET_WHITE : FOREST_DEEP,
                                    },
                                  }}
                                >
                                  {chapterLabel}
                                </Box>
                              </Tooltip>
                            ) : (
                              <Box
                                component="span"
                                sx={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  px: 1.05,
                                  py: 0.22,
                                  borderRadius: '999px',
                                  border: '1px solid rgba(15, 23, 42, 0.1)',
                                  bgcolor: 'rgba(255, 255, 255, 0.78)',
                                  color: SECONDARY_INK,
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                {chapterLabel}
                              </Box>
                            )}

                            <Typography
                              component="span"
                              sx={{
                                fontSize: '0.76rem',
                                fontWeight: 600,
                                color: typeMeta.color,
                                opacity: 0.88,
                              }}
                            >
                              · {typeMeta.label}
                            </Typography>
                          </Stack>
                        </Box>
                      </Box>
                    </motion.article>
                  );
                })}
              </Stack>
            ) : (
              <Box
                sx={{
                  p: { xs: 3, sm: 4 },
                  borderRadius: '20px',
                  bgcolor: 'rgba(255, 255, 255, 0.5)',
                  border: '1px dashed rgba(16, 185, 129, 0.28)',
                }}
              >
                <Typography
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: '1.15rem',
                    color: SLATE_INK,
                    mb: 0.75,
                  }}
                >
                  {selectedChapterFilter !== 'all'
                    ? `No updates posted for ${
                        isBook
                          ? `Chapter ${String(selectedChapterFilter).padStart(2, '0')}`
                          : `Milestone ${selectedChapterFilter}`
                      } yet`
                    : 'No updates posted yet'}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.9rem',
                    color: SECONDARY_INK,
                    lineHeight: 1.6,
                    mb: selectedChapterFilter !== 'all' ? 2 : 0,
                  }}
                >
                  {isBook
                    ? 'As writers finish interviews, fact checks, and drafts, short updates will appear here.'
                    : 'As the team completes research and milestones, short updates will appear here.'}
                </Typography>
                {selectedChapterFilter !== 'all' && onChapterFilterChange && (
                  <Button
                    type="button"
                    size="small"
                    variant="outlined"
                    onClick={() => onChapterFilterChange('all')}
                    sx={{
                      borderRadius: '999px',
                      textTransform: 'none',
                      fontFamily: SANS_FONT,
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      color: FOREST_DEEP,
                      borderColor: FOREST_DEEP,
                    }}
                  >
                    Show all updates
                  </Button>
                )}
              </Box>
            )}
          </>
        );
      })()}

      {/* Calm safeguarding note + quiet writer sign-in link for logged-out visitors */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{
          mt: 3,
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: MUTED_INK }}>
          <Lock size={13} style={{ flexShrink: 0 }} />
          <Typography sx={{ fontSize: '0.78rem', color: MUTED_INK }}>
            Updates stay spoiler-free. Private notes and living names never appear here.
          </Typography>
        </Box>

        {authReady && !firebaseUser && (
          <Typography sx={{ fontSize: '0.8rem', color: MUTED_INK, flexShrink: 0 }}>
            {isBook ? 'Assigned to this book? ' : 'Assigned to this project? '}
            <Link
              href="/join"
              style={{
                color: FOREST_DEEP,
                fontWeight: 600,
                textDecoration: 'none',
                borderBottom: '1px solid rgba(6, 78, 59, 0.3)',
              }}
            >
              Sign in to log progress
            </Link>
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
