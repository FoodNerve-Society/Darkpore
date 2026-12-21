'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Box,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  ArrowUpRight,
  BookMarked,
  Calendar,
  Clock,
  FileText,
  Film,
  GraduationCap,
  Lock,
  PlayCircle,
  Plus,
  Radio,
} from 'lucide-react';
import { plusJakartaSans } from '@/theme/fonts';
import {
  SPINOFF_FORMAT_OPTIONS,
  getSpinoffFormatLabel,
  type BookSpinoffFormat,
  type LearnContentTypeKey,
  type PublicBookSpinoffItem,
} from '@/lib/learn/learnScopeConstants';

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

export interface BookSpinoffsShelfProps {
  bookId: string;
  bookSlug: string;
  bookTitle: string;
  isBook: boolean;
  chapters: Array<{ number: number; title: string }>;
  materials: PublicBookSpinoffItem[];
  mode: 'public' | 'society';
  canPublish?: boolean;
  selectedChapterFilter?: number | 'all' | 'general';
  onSelectedChapterFilterChange?: (val: number | 'all' | 'general') => void;
}

function capitalizeType(type: LearnContentTypeKey): string {
  switch (type) {
    case 'article':
      return 'Article';
    case 'video':
      return 'Video';
    case 'class':
      return 'Masterclass';
    case 'livestream':
      return 'Livestream';
    case 'report':
      return 'Guide';
    default:
      return 'Material';
  }
}

function getFormatDisplayLabel(item: PublicBookSpinoffItem): string {
  if (item.spinoffFormat) {
    return getSpinoffFormatLabel(item.spinoffFormat);
  }
  return capitalizeType(item.type);
}

function SpinoffFormatIcon({
  spinoffFormat,
  type,
  size,
  color,
}: {
  spinoffFormat: BookSpinoffFormat | null;
  type: LearnContentTypeKey;
  size: number;
  color: string;
}) {
  if (spinoffFormat === 'masterclass') return <GraduationCap size={size} color={color} />;
  if (spinoffFormat === 'documentary') return <Film size={size} color={color} />;
  if (spinoffFormat === 'short_form') return <PlayCircle size={size} color={color} />;
  if (spinoffFormat === 'long_form') return <FileText size={size} color={color} />;
  if (spinoffFormat === 'guide') return <BookMarked size={size} color={color} />;

  switch (type) {
    case 'livestream':
      return <Radio size={size} color={color} />;
    case 'class':
      return <GraduationCap size={size} color={color} />;
    case 'video':
      return <PlayCircle size={size} color={color} />;
    case 'report':
      return <BookMarked size={size} color={color} />;
    default:
      return <FileText size={size} color={color} />;
  }
}

function getSpinoffLink(
  item: PublicBookSpinoffItem,
  mode: 'public' | 'society',
): { href: string; external: boolean } {
  if (mode === 'public') {
    const segment = item.type === 'livestream' ? item.id : item.slug;
    return { href: `/learn/${item.type}/${segment}`, external: false };
  }

  // Society mode: use existing authenticated routes where available and open the
  // canonical public reader for video/report so members never hit a 404.
  if (item.type === 'article') {
    return { href: `/learn/article/${item.slug}`, external: false };
  }
  if (item.type === 'livestream') {
    return { href: `/learn/livestream/${item.id}`, external: false };
  }
  if (item.type === 'class') {
    return { href: `/learn/class/${item.id}`, external: false };
  }
  return {
    href: `https://foodnerve.com/learn/${item.type}/${item.slug}`,
    external: true,
  };
}

function formatShortDate(iso?: string | null): string {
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

function getAccessLabel(item: PublicBookSpinoffItem): string {
  if (item.isPaid) return 'Members Only';
  if (item.type === 'video' || item.type === 'livestream') return 'Free to watch';
  return 'Free to read';
}

function getMetaDisplay(item: PublicBookSpinoffItem): {
  kind: 'calendar' | 'clock';
  text: string;
} | null {
  if (item.status === 'scheduled' && item.scheduledFor) {
    const formatted = formatShortDate(item.scheduledFor);
    if (formatted) return { kind: 'calendar', text: `Scheduled ${formatted}` };
  }
  if (item.duration) {
    return { kind: 'clock', text: item.duration };
  }
  if (item.readTime) {
    return { kind: 'clock', text: item.readTime };
  }
  if (item.scheduledFor) {
    const formatted = formatShortDate(item.scheduledFor);
    if (formatted) return { kind: 'calendar', text: formatted };
  }
  const created = formatShortDate(item.createdAt);
  return created ? { kind: 'calendar', text: created } : null;
}

export default function BookSpinoffsShelf({
  bookId,
  bookSlug,
  bookTitle,
  isBook,
  chapters,
  materials,
  mode,
  canPublish = false,
  selectedChapterFilter,
  onSelectedChapterFilterChange,
}: BookSpinoffsShelfProps) {
  const [internalChapterFilter, setInternalChapterFilter] = useState<number | 'all' | 'general'>('all');
  const [activeFormatFilter, setActiveFormatFilter] = useState<'all' | BookSpinoffFormat>('all');

  const activeChapterFilter =
    selectedChapterFilter !== undefined ? selectedChapterFilter : internalChapterFilter;

  const updateChapterFilter = (nextVal: number | 'all' | 'general') => {
    if (onSelectedChapterFilterChange) {
      onSelectedChapterFilterChange(nextVal);
    } else {
      setInternalChapterFilter(nextVal);
    }
  };

  const chapterScopedMaterials = useMemo(() => {
    if (activeChapterFilter === 'all') return materials;
    if (activeChapterFilter === 'general') {
      return materials.filter((item) => item.chapterNumber === null);
    }
    return materials.filter((item) => item.chapterNumber === activeChapterFilter);
  }, [materials, activeChapterFilter]);

  const formatCounts = useMemo(() => {
    const counts: Record<BookSpinoffFormat, number> = {
      masterclass: 0,
      documentary: 0,
      short_form: 0,
      long_form: 0,
      guide: 0,
    };
    for (const item of chapterScopedMaterials) {
      if (item.spinoffFormat && item.spinoffFormat in counts) {
        counts[item.spinoffFormat] += 1;
      }
    }
    return counts;
  }, [chapterScopedMaterials]);

  const filteredMaterials = useMemo(() => {
    if (activeFormatFilter === 'all') return chapterScopedMaterials;
    return chapterScopedMaterials.filter((item) => item.spinoffFormat === activeFormatFilter);
  }, [chapterScopedMaterials, activeFormatFilter]);

  const publishHref = `/learn?createScope=book_project&campaignId=${encodeURIComponent(bookId)}&type=article`;
  const chapterSelectValue =
    activeChapterFilter === 'all'
      ? 'all'
      : activeChapterFilter === 'general'
        ? 'general'
        : String(activeChapterFilter);

  const hasActiveFilter = activeFormatFilter !== 'all' || activeChapterFilter !== 'all';

  return (
    <Box
      id="learning-library"
      data-book-slug={bookSlug}
      component="section"
      aria-label={isBook ? 'Learning library and spin-offs' : 'Learning materials and briefings'}
      sx={{
        scrollMarginTop: '110px',
        bgcolor: SHEET_WHITE,
        border: `1px solid ${HAIRLINE}`,
        borderRadius: '18px',
        p: { xs: 2.5, sm: 3.5 },
        fontFamily: SANS_FONT,
      }}
    >
      {/* HEADER */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'flex-start' },
          mb: 2.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{
              fontFamily: SERIF_FONT,
              fontSize: { xs: '1.4rem', md: '1.65rem' },
              fontWeight: 600,
              color: SLATE_INK,
              letterSpacing: '-0.015em',
              mb: 0.6,
            }}
          >
            {isBook ? 'Learning library & spin-offs' : 'Learning materials & briefings'}
          </Typography>
          <Typography
            sx={{
              fontSize: '0.9rem',
              color: SECONDARY_INK,
              lineHeight: 1.6,
              maxWidth: '60ch',
            }}
          >
            Masterclasses, documentaries, short clips, briefings, and guides built from verified
            research.
          </Typography>
        </Box>

        {mode === 'society' && canPublish && (
          <Button
            component={Link}
            href={publishHref}
            variant="contained"
            disableElevation
            startIcon={<Plus size={16} />}
            sx={{
              bgcolor: FOREST,
              color: SHEET_WHITE,
              fontFamily: SANS_FONT,
              fontWeight: 600,
              fontSize: '0.84rem',
              textTransform: 'none',
              borderRadius: '10px',
              px: 2,
              py: 1,
              flexShrink: 0,
              '&:hover': { bgcolor: FOREST_DEEP },
            }}
          >
            Publish Spin-Off
          </Button>
        )}
      </Stack>

      {/* EMPTY STATE WHEN NO MATERIALS EXIST YET */}
      {materials.length === 0 ? (
        <Box
          sx={{
            p: { xs: 2.5, sm: 3.25 },
            borderRadius: '14px',
            bgcolor: PAPER_GROUND,
            border: `1px solid ${HAIRLINE}`,
          }}
        >
          <Typography
            sx={{
              fontFamily: SERIF_FONT,
              fontSize: '1.12rem',
              fontWeight: 600,
              color: SLATE_INK,
              mb: 0.65,
            }}
          >
            Learning materials will appear here
          </Typography>
          <Typography
            sx={{
              fontSize: '0.88rem',
              color: SECONDARY_INK,
              lineHeight: 1.62,
              maxWidth: '58ch',
              mb: mode === 'public' || canPublish ? 2 : 0,
            }}
          >
            {isBook
              ? `Masterclasses, documentaries, short clips, and chapter guides for ${bookTitle} will appear here as chapters lock.`
              : `Briefings, short clips, and field guides for ${bookTitle} will appear here as milestones are completed.`}
          </Typography>

          {mode === 'public' && (
            <Button
              component="a"
              href="#support"
              variant="outlined"
              size="small"
              sx={{
                borderColor: FOREST,
                color: FOREST_DEEP,
                bgcolor: SHEET_WHITE,
                fontFamily: SANS_FONT,
                fontWeight: 600,
                fontSize: '0.84rem',
                textTransform: 'none',
                borderRadius: '9px',
                px: 2,
                py: 0.75,
                '&:hover': {
                  borderColor: FOREST_DEEP,
                  bgcolor: FOREST_WASH,
                },
              }}
            >
              {isBook ? 'Reserve copies or support this book' : 'Support this project'}
            </Button>
          )}

          {mode === 'society' && canPublish && (
            <Button
              component={Link}
              href={publishHref}
              variant="contained"
              disableElevation
              size="small"
              startIcon={<Plus size={15} />}
              sx={{
                bgcolor: FOREST,
                color: SHEET_WHITE,
                fontFamily: SANS_FONT,
                fontWeight: 600,
                fontSize: '0.84rem',
                textTransform: 'none',
                borderRadius: '9px',
                px: 2,
                py: 0.85,
                '&:hover': { bgcolor: FOREST_DEEP },
              }}
            >
              Publish First Spin-Off
            </Button>
          )}
        </Box>
      ) : (
        <>
          {/* FILTER BAR */}
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.75}
            sx={{
              justifyContent: 'space-between',
              alignItems: { xs: 'stretch', md: 'center' },
              mb: 2.75,
            }}
          >
            <Stack
              direction="row"
              spacing={0.85}
              useFlexGap
              sx={{ flexWrap: 'wrap', alignItems: 'center' }}
            >
              <Button
                type="button"
                size="small"
                onClick={() => setActiveFormatFilter('all')}
                aria-pressed={activeFormatFilter === 'all'}
                sx={{
                  textTransform: 'none',
                  fontFamily: SANS_FONT,
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  borderRadius: '999px',
                  px: 1.5,
                  py: 0.45,
                  minWidth: 0,
                  fontVariantNumeric: 'tabular-nums',
                  border: `1px solid ${activeFormatFilter === 'all' ? FOREST : HAIRLINE}`,
                  bgcolor: activeFormatFilter === 'all' ? FOREST : PAPER_GROUND,
                  color: activeFormatFilter === 'all' ? SHEET_WHITE : SECONDARY_INK,
                  '&:hover': {
                    bgcolor: activeFormatFilter === 'all' ? FOREST_DEEP : FOREST_WASH,
                    borderColor: FOREST,
                  },
                }}
              >
                All ({chapterScopedMaterials.length})
              </Button>

              {SPINOFF_FORMAT_OPTIONS.map((option) => {
                const selected = activeFormatFilter === option.value;
                const count = formatCounts[option.value];
                return (
                  <Button
                    key={option.value}
                    type="button"
                    size="small"
                    onClick={() => setActiveFormatFilter(option.value)}
                    aria-pressed={selected}
                    sx={{
                      textTransform: 'none',
                      fontFamily: SANS_FONT,
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      borderRadius: '999px',
                      px: 1.5,
                      py: 0.45,
                      minWidth: 0,
                      fontVariantNumeric: 'tabular-nums',
                      border: `1px solid ${selected ? FOREST : HAIRLINE}`,
                      bgcolor: selected ? FOREST : PAPER_GROUND,
                      color: selected ? SHEET_WHITE : SECONDARY_INK,
                      '&:hover': {
                        bgcolor: selected ? FOREST_DEEP : FOREST_WASH,
                        borderColor: FOREST,
                      },
                    }}
                  >
                    {option.pluralLabel} ({count})
                  </Button>
                );
              })}
            </Stack>

            {chapters.length > 0 && (
              <TextField
                select
                size="small"
                label={isBook ? 'Chapter' : 'Milestone'}
                value={chapterSelectValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'all') {
                    updateChapterFilter('all');
                  } else if (val === 'general') {
                    updateChapterFilter('general');
                  } else {
                    const parsed = Number(val);
                    updateChapterFilter(Number.isFinite(parsed) ? parsed : 'all');
                  }
                }}
                sx={{
                  minWidth: { xs: '100%', md: 220 },
                  maxWidth: { xs: '100%', md: 260 },
                  flexShrink: 0,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '10px',
                    bgcolor: SHEET_WHITE,
                    fontSize: '0.84rem',
                  },
                }}
                slotProps={{
                  inputLabel: { shrink: true },
                  select: {
                    MenuProps: {
                      slotProps: {
                        paper: {
                          sx: {
                            bgcolor: SHEET_WHITE,
                            border: `1px solid ${HAIRLINE}`,
                            boxShadow: '0 12px 28px -8px rgba(15, 23, 42, 0.14)',
                            maxHeight: 320,
                          },
                        },
                      },
                    },
                  },
                }}
              >
                <MenuItem value="all">
                  {isBook ? 'All Chapters' : 'All Milestones'}
                </MenuItem>
                <MenuItem value="general">
                  {isBook ? 'Whole Book / General' : 'Whole Project / General'}
                </MenuItem>
                {chapters.map((ch) => (
                  <MenuItem key={ch.number} value={String(ch.number)}>
                    {isBook ? `Ch ${ch.number}: ${ch.title}` : `M${ch.number}: ${ch.title}`}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Stack>

          {/* FILTERED EMPTY STATE OR RESPONSIVE CARDS GRID */}
          {filteredMaterials.length === 0 ? (
            <Box
              sx={{
                p: 2.75,
                borderRadius: '14px',
                bgcolor: PAPER_GROUND,
                border: `1px solid ${HAIRLINE}`,
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: { xs: 'flex-start', sm: 'center' },
                justifyContent: 'space-between',
                gap: 1.5,
              }}
            >
              <Typography sx={{ fontSize: '0.88rem', color: SECONDARY_INK }}>
                No materials match this filter yet. Try another format or view all chapters.
              </Typography>
              {hasActiveFilter && (
                <Button
                  type="button"
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    setActiveFormatFilter('all');
                    updateChapterFilter('all');
                  }}
                  sx={{
                    borderColor: FOREST,
                    color: FOREST_DEEP,
                    bgcolor: SHEET_WHITE,
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    borderRadius: '8px',
                    flexShrink: 0,
                  }}
                >
                  Show all materials
                </Button>
              )}
            </Box>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(2, minmax(0, 1fr))',
                },
                gap: 2.5,
              }}
            >
              {filteredMaterials.map((item) => (
                <SpinoffCard
                  key={item.id}
                  item={item}
                  bookTitle={bookTitle}
                  isBook={isBook}
                  mode={mode}
                />
              ))}
            </Box>
          )}
        </>
      )}
    </Box>
  );
}

function SpinoffCard({
  item,
  bookTitle,
  isBook,
  mode,
}: {
  item: PublicBookSpinoffItem;
  bookTitle: string;
  isBook: boolean;
  mode: 'public' | 'society';
}) {
  const { href, external } = getSpinoffLink(item, mode);
  const formatLabel = getFormatDisplayLabel(item);
  const chapterLabel = item.chapterNumber
    ? `Chapter ${item.chapterNumber}`
    : isBook
      ? 'Whole Book'
      : 'General';
  const accessLabel = getAccessLabel(item);
  const meta = getMetaDisplay(item);

  const cardInner = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '14px',
        border: `1px solid ${HAIRLINE}`,
        bgcolor: SHEET_WHITE,
        overflow: 'hidden',
        transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        '&:hover': {
          borderColor: FOREST_BORDER,
          boxShadow: '0 10px 26px -18px rgba(6, 78, 59, 0.3)',
        },
      }}
    >
      {/* 16:9 THUMBNAIL OR TYPOGRAPHIC FALLBACK */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          overflow: 'hidden',
          borderBottom: `1px solid ${HAIRLINE}`,
          bgcolor: FOREST_DEEP,
        }}
      >
        {item.thumbnailUrl ? (
          <Box
            component="img"
            src={item.thumbnailUrl}
            alt={item.title}
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        ) : (
          <Box
            sx={{
              width: '100%',
              height: '100%',
              p: 2.25,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              bgcolor: FOREST_DEEP,
              color: SHEET_WHITE,
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{ justifyContent: 'space-between', alignItems: 'center' }}
            >
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.75,
                  px: 1.15,
                  py: 0.35,
                  borderRadius: '999px',
                  bgcolor: 'rgba(236, 253, 245, 0.14)',
                  border: '1px solid rgba(167, 243, 208, 0.28)',
                  color: '#D1FAE5',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                }}
              >
                <SpinoffFormatIcon
                  spinoffFormat={item.spinoffFormat}
                  type={item.type}
                  size={13}
                  color="#A7F3D0"
                />
                <span>{formatLabel}</span>
              </Box>

              <Typography
                sx={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  color: '#A7F3D0',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {chapterLabel}
              </Typography>
            </Stack>

            <Box>
              <Box sx={{ width: 28, height: 2, bgcolor: '#A7F3D0', mb: 1 }} />
              <Typography
                sx={{
                  fontFamily: SERIF_FONT,
                  fontSize: '0.96rem',
                  fontWeight: 600,
                  lineHeight: 1.25,
                  color: SHEET_WHITE,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {bookTitle}
              </Typography>
            </Box>
          </Box>
        )}
      </Box>

      {/* CARD BODY */}
      <Box
        sx={{
          p: 2.25,
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
        }}
      >
        {/* PILLS ROW */}
        <Stack
          direction="row"
          spacing={0.75}
          useFlexGap
          sx={{ flexWrap: 'wrap', alignItems: 'center', mb: 1.25 }}
        >
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              px: 1,
              py: 0.25,
              borderRadius: '999px',
              bgcolor: FOREST_WASH,
              border: `1px solid ${FOREST_BORDER}`,
              color: FOREST_DEEP,
              fontSize: '0.71rem',
              fontWeight: 600,
            }}
          >
            <SpinoffFormatIcon
              spinoffFormat={item.spinoffFormat}
              type={item.type}
              size={12}
              color={FOREST_DEEP}
            />
            <span>{formatLabel}</span>
          </Box>

          <Box
            component="span"
            sx={{
              px: 1,
              py: 0.25,
              borderRadius: '999px',
              bgcolor: PAPER_GROUND,
              border: `1px solid ${HAIRLINE}`,
              color: SECONDARY_INK,
              fontSize: '0.71rem',
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {chapterLabel}
          </Box>

          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.45,
              px: 1,
              py: 0.25,
              borderRadius: '999px',
              bgcolor: item.isPaid ? OCHRE_WASH : SHEET_WHITE,
              border: `1px solid ${item.isPaid ? OCHRE_BORDER : HAIRLINE}`,
              color: item.isPaid ? OCHRE_INK : FOREST_DEEP,
              fontSize: '0.71rem',
              fontWeight: 600,
            }}
          >
            {item.isPaid && <Lock size={11} color={OCHRE_INK} />}
            <span>{accessLabel}</span>
          </Box>
        </Stack>

        {/* TITLE */}
        <Typography
          component="h3"
          sx={{
            fontFamily: SERIF_FONT,
            fontSize: '1.08rem',
            fontWeight: 600,
            color: SLATE_INK,
            lineHeight: 1.32,
            mb: 0.75,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {item.title}
        </Typography>

        {/* DESCRIPTION */}
        {item.description && (
          <Typography
            sx={{
              fontSize: '0.84rem',
              color: SECONDARY_INK,
              lineHeight: 1.55,
              mb: 1.75,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {item.description}
          </Typography>
        )}

        {/* FOOTER METADATA */}
        <Stack
          direction="row"
          spacing={1}
          sx={{
            mt: 'auto',
            pt: 1.4,
            borderTop: `1px solid ${HAIRLINE}`,
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography
            sx={{
              fontSize: '0.78rem',
              fontWeight: 600,
              color: SLATE_INK,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {item.authorName}
          </Typography>

          <Stack
            direction="row"
            spacing={0.5}
            sx={{ alignItems: 'center', color: MUTED_INK, flexShrink: 0 }}
          >
            {meta && (
              <>
                {meta.kind === 'calendar' ? (
                  <Calendar size={12} color={MUTED_INK} />
                ) : (
                  <Clock size={12} color={MUTED_INK} />
                )}
                <Typography
                  sx={{
                    fontSize: '0.74rem',
                    color: MUTED_INK,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {meta.text}
                </Typography>
              </>
            )}
            {external && <ArrowUpRight size={13} color={FOREST} />}
          </Stack>
        </Stack>
      </Box>
    </Box>
  );

  if (external) {
    return (
      <Box
        component="a"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        sx={{
          textDecoration: 'none',
          color: 'inherit',
          display: 'block',
          height: '100%',
          borderRadius: '14px',
          '&:focus-visible': {
            outline: `2px solid ${FOREST}`,
            outlineOffset: '2px',
          },
        }}
      >
        {cardInner}
      </Box>
    );
  }

  return (
    <Box
      component={Link}
      href={href}
      sx={{
        textDecoration: 'none',
        color: 'inherit',
        display: 'block',
        height: '100%',
        borderRadius: '14px',
        '&:focus-visible': {
          outline: `2px solid ${FOREST}`,
          outlineOffset: '2px',
        },
      }}
    >
      {cardInner}
    </Box>
  );
}
