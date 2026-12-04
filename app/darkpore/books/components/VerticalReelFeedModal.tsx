'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Button, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { BookTeaserClip } from '@/lib/config/bookLaunch';
import { BOOK_LAUNCH_CONFIG } from '@/lib/config/bookLaunch';
import { DP_BUTTON_FONT, DP_COLORS, DP_SERIF_FONT } from '@/app/darkpore/components/darkporeProTokens';

export interface VerticalReelFeedModalProps {
  open: boolean;
  reels: readonly BookTeaserClip[];
  initialIndex: number;
  onClose: () => void;
  onReserveFromReel: (reelId: string) => void;
}

interface SingleReelSlideProps {
  reel: BookTeaserClip;
  index: number;
  total: number;
  isActive: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onAuditClick: (focus: string) => void;
  onReserveClick: (reelId: string) => void;
  onShareClick: (reel: BookTeaserClip) => void;
  sharedId: string | null;
  onRequestNext: () => void;
}

function SingleReelSlide({
  reel,
  index,
  total,
  isActive,
  isMuted,
  onToggleMute,
  onAuditClick,
  onReserveClick,
  onShareClick,
  sharedId,
  onRequestNext,
}: SingleReelSlideProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [lineIndex, setLineIndex] = useState(0);

  // Sync real HTML5 video when videoUrl is provided
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = isMuted;
    if (isActive && !isPaused) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isActive, isPaused, isMuted]);

  // Reset pause & line progress whenever slide enters view
  useEffect(() => {
    if (isActive) {
      setIsPaused(false);
      setProgress(0);
      setLineIndex(0);
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
      }
    }
  }, [isActive]);

  // Kinetic vertical prose playback when videoUrl is not yet uploaded
  useEffect(() => {
    if (reel.videoUrl || !isActive || isPaused) return;
    const totalMs = Math.max(12000, reel.lines.length * 4200);
    const tickMs = 80;
    let elapsed = (progress / 100) * totalMs;

    const timer = window.setInterval(() => {
      elapsed += tickMs;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      setProgress(pct);
      const nextLine = Math.min(
        reel.lines.length - 1,
        Math.floor((pct / 100) * reel.lines.length)
      );
      setLineIndex(nextLine);
      if (pct >= 100) {
        elapsed = 0;
        setProgress(0);
        setLineIndex(0);
      }
    }, tickMs);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reel.videoUrl, reel.lines.length, isActive, isPaused]);

  // Optional gentle speech synthesis narration when parent taps Unmute on kinetic prose reels
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (reel.videoUrl) return;

    if (!isActive || isMuted || isPaused) {
      window.speechSynthesis.cancel();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(
      `${reel.title}. ${reel.lines.join(' ')} ${reel.ctaLine}`
    );
    utterance.rate = 0.96;
    utterance.pitch = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [isActive, isMuted, isPaused, reel]);

  const handleTogglePlay = () => {
    setIsPaused((prev) => !prev);
  };

  const isCopied = sharedId === reel.id;

  return (
    <Box
      data-reel-index={index}
      sx={{
        height: '100dvh',
        width: '100%',
        scrollSnapAlign: 'start',
        scrollSnapStop: 'always',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        flexShrink: 0,
        px: { xs: 0, sm: 2 },
        py: { xs: 0, sm: 2 },
      }}
    >
      {/* 9:16 Vertical Cinema Frame */}
      <Box
        onClick={handleTogglePlay}
        sx={{
          position: 'relative',
          width: { xs: '100%', sm: 'min(430px, 52vh)' },
          height: { xs: '100dvh', sm: 'min(92dvh, 800px)' },
          borderRadius: { xs: 0, sm: '28px' },
          overflow: 'hidden',
          background: reel.posterGradient,
          border: { xs: 'none', sm: '1.5px solid rgba(255, 255, 255, 0.16)' },
          boxShadow: { xs: 'none', sm: '0 30px 90px rgba(0, 0, 0, 0.72)' },
          cursor: 'pointer',
          userSelect: 'none',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Top Ambient Chapter Glow */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            top: '-18%',
            left: '-15%',
            width: '130%',
            height: '55%',
            background: `radial-gradient(circle, ${reel.accentColor}30 0%, transparent 70%)`,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        {/* Real Vertical Video OR Kinetic Book Prose Cinema */}
        {reel.videoUrl ? (
          <Box
            component="video"
            ref={videoRef}
            src={reel.videoUrl}
            playsInline
            loop
            muted={isMuted}
            onTimeUpdate={() => {
              const v = videoRef.current;
              if (v && v.duration > 0) {
                setProgress((v.currentTime / v.duration) * 100);
              }
            }}
            sx={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              zIndex: 0,
            }}
          />
        ) : (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              px: { xs: 3, sm: 3.5 },
              pr: { xs: 8.5, sm: 9 },
              pb: 13,
              pt: 9,
            }}
          >
            {/* Large decorative chapter watermark */}
            <Typography
              aria-hidden="true"
              sx={{
                position: 'absolute',
                top: '12%',
                right: 18,
                fontFamily: DP_SERIF_FONT,
                fontSize: '7.5rem',
                fontWeight: 800,
                lineHeight: 0.85,
                color: 'rgba(255, 255, 255, 0.045)',
                pointerEvents: 'none',
              }}
            >
              {reel.chapterNumber}
            </Typography>

            <Box
              sx={{
                display: 'inline-flex',
                alignSelf: 'flex-start',
                alignItems: 'center',
                gap: 0.8,
                px: 1.4,
                py: 0.45,
                borderRadius: '999px',
                bgcolor: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                backdropFilter: 'blur(10px)',
                mb: 2.5,
              }}
            >
              <Box
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  bgcolor: reel.accentColor,
                  boxShadow: `0 0 10px ${reel.accentColor}`,
                }}
              />
              <Typography
                sx={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                  color: '#FAF7F1',
                }}
              >
                {reel.chapterTag}
              </Typography>
            </Box>

            {/* Animated Line-by-Line Vertical Book Prose */}
            <Stack spacing={1.8}>
              {reel.lines.map((line, i) => {
                const isCurrent = i === lineIndex;
                const isPast = i < lineIndex;
                return (
                  <Typography
                    key={i}
                    sx={{
                      fontFamily: i === 0 ? DP_SERIF_FONT : undefined,
                      fontSize:
                        i === 0
                          ? { xs: '1.65rem', sm: '1.82rem' }
                          : { xs: '1.08rem', sm: '1.14rem' },
                      fontWeight: i === 0 ? 700 : isCurrent ? 700 : 500,
                      lineHeight: i === 0 ? 1.22 : 1.5,
                      color: isCurrent
                        ? '#FFFFFF'
                        : isPast
                          ? 'rgba(250, 247, 241, 0.52)'
                          : 'rgba(250, 247, 241, 0.25)',
                      transform: isCurrent ? 'translateX(0px)' : 'translateX(-2px)',
                      borderLeft: isCurrent
                        ? `3px solid ${reel.accentColor}`
                        : '3px solid transparent',
                      pl: 1.6,
                      transition: 'all 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    {line}
                  </Typography>
                );
              })}
            </Stack>

            {/* Author signature */}
            <Typography
              sx={{
                mt: 3,
                pl: 1.8,
                fontSize: '0.76rem',
                fontWeight: 700,
                color: reel.accentColor,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              — {BOOK_LAUNCH_CONFIG.authorName}
            </Typography>
          </Box>
        )}

        {/* Center Pause Indicator */}
        {isPaused && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              zIndex: 5,
              display: 'grid',
              placeItems: 'center',
              bgcolor: 'rgba(0, 0, 0, 0.25)',
              pointerEvents: 'none',
            }}
          >
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                bgcolor: 'rgba(11, 26, 21, 0.72)',
                backdropFilter: 'blur(12px)',
                border: '1.5px solid rgba(255,255,255,0.35)',
                display: 'grid',
                placeItems: 'center',
                color: '#FFFFFF',
              }}
            >
              <Play size={30} fill="#FFFFFF" style={{ marginLeft: 3 }} />
            </Box>
          </Box>
        )}

        {/* Top Bar Inside Reel */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 6,
            p: 2,
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.65) 0%, transparent 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box
            sx={{
              px: 1.3,
              py: 0.4,
              borderRadius: '999px',
              bgcolor: 'rgba(0, 0, 0, 0.48)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.16)',
            }}
          >
            <Typography sx={{ color: '#FFFFFF', fontSize: '0.72rem', fontWeight: 800 }}>
              Reel {index + 1} / {total} · {reel.duration}
            </Typography>
          </Box>

          <Box
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePlay();
            }}
            sx={{
              px: 1.2,
              py: 0.4,
              borderRadius: '999px',
              bgcolor: 'rgba(0, 0, 0, 0.45)',
              color: 'rgba(255,255,255,0.88)',
              fontSize: '0.7rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
            }}
          >
            {isPaused ? <Play size={12} /> : <Pause size={12} />}
            {isPaused ? 'Paused' : 'Playing'}
          </Box>
        </Box>

        {/* TikTok-Style Right Floating Action Rail */}
        <Stack
          spacing={1.8}
          onClick={(e) => e.stopPropagation()}
          sx={{
            position: 'absolute',
            right: 12,
            bottom: 136,
            zIndex: 7,
            alignItems: 'center',
          }}
        >
          <Tooltip title="Audit your son on this topic" placement="left">
            <Stack spacing={0.4} sx={{ alignItems: 'center' }}>
              <IconButton
                onClick={() => onAuditClick(reel.auditFocus)}
                sx={{
                  width: 46,
                  height: 46,
                  bgcolor: 'rgba(6, 95, 70, 0.88)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255,255,255,0.28)',
                  backdropFilter: 'blur(10px)',
                  '&:hover': { bgcolor: DP_COLORS.emeraldBright, transform: 'scale(1.06)' },
                }}
              >
                <Sparkles size={20} />
              </IconButton>
              <Typography sx={{ color: '#FFFFFF', fontSize: '0.66rem', fontWeight: 800, textShadow: '0 1px 4px #000' }}>
                Audit
              </Typography>
            </Stack>
          </Tooltip>

          <Tooltip title="Reserve Early-Bird Book (₦9,999)" placement="left">
            <Stack spacing={0.4} sx={{ alignItems: 'center' }}>
              <IconButton
                onClick={() => onReserveClick(reel.id)}
                sx={{
                  width: 46,
                  height: 46,
                  bgcolor: 'rgba(198, 139, 23, 0.9)',
                  color: '#0B1A15',
                  border: '1px solid rgba(255,255,255,0.3)',
                  backdropFilter: 'blur(10px)',
                  '&:hover': { bgcolor: DP_COLORS.goldBright, transform: 'scale(1.06)' },
                }}
              >
                <BookOpen size={20} />
              </IconButton>
              <Typography sx={{ color: '#FFFFFF', fontSize: '0.66rem', fontWeight: 800, textShadow: '0 1px 4px #000' }}>
                ₦9,999
              </Typography>
            </Stack>
          </Tooltip>

          <Tooltip title={isMuted ? 'Unmute audio / voice' : 'Mute audio'} placement="left">
            <Stack spacing={0.4} sx={{ alignItems: 'center' }}>
              <IconButton
                onClick={onToggleMute}
                sx={{
                  width: 44,
                  height: 44,
                  bgcolor: 'rgba(0, 0, 0, 0.5)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255,255,255,0.22)',
                  backdropFilter: 'blur(10px)',
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.75)' },
                }}
              >
                {isMuted ? <VolumeX size={19} /> : <Volume2 size={19} />}
              </IconButton>
              <Typography sx={{ color: '#FFFFFF', fontSize: '0.66rem', fontWeight: 700, textShadow: '0 1px 4px #000' }}>
                {isMuted ? 'Sound' : 'On'}
              </Typography>
            </Stack>
          </Tooltip>

          <Tooltip title="Share this chapter reel" placement="left">
            <Stack spacing={0.4} sx={{ alignItems: 'center' }}>
              <IconButton
                onClick={() => onShareClick(reel)}
                sx={{
                  width: 44,
                  height: 44,
                  bgcolor: 'rgba(0, 0, 0, 0.5)',
                  color: isCopied ? '#34D399' : '#FFFFFF',
                  border: '1px solid rgba(255,255,255,0.22)',
                  backdropFilter: 'blur(10px)',
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.75)' },
                }}
              >
                {isCopied ? <Check size={19} /> : <Share2 size={19} />}
              </IconButton>
              <Typography sx={{ color: '#FFFFFF', fontSize: '0.66rem', fontWeight: 700, textShadow: '0 1px 4px #000' }}>
                {isCopied ? 'Copied' : 'Share'}
              </Typography>
            </Stack>
          </Tooltip>
        </Stack>

        {/* Bottom Caption, Scrubber & Direct Pre-Order CTA */}
        <Box
          onClick={(e) => e.stopPropagation()}
          sx={{
            position: 'relative',
            zIndex: 6,
            px: 2.2,
            pb: 2.2,
            pt: 5,
            background:
              'linear-gradient(to top, rgba(4, 10, 8, 0.96) 0%, rgba(4, 10, 8, 0.78) 65%, transparent 100%)',
          }}
        >
          <Typography
            sx={{
              fontFamily: DP_SERIF_FONT,
              fontWeight: 700,
              fontSize: '1.08rem',
              color: '#FFFFFF',
              lineHeight: 1.25,
              mb: 0.4,
              pr: 7,
            }}
          >
            {reel.title}
          </Typography>
          <Typography
            sx={{
              fontSize: '0.8rem',
              color: 'rgba(250, 247, 241, 0.78)',
              lineHeight: 1.45,
              mb: 1.5,
              pr: 7,
            }}
          >
            {reel.ctaLine}
          </Typography>

          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
            <Button
              onClick={() => onReserveClick(reel.id)}
              variant="contained"
              endIcon={<ArrowRight size={15} />}
              fullWidth
              sx={{
                bgcolor: DP_COLORS.goldBright,
                color: '#0B1A15',
                fontFamily: DP_BUTTON_FONT,
                fontWeight: 800,
                fontSize: '0.82rem',
                borderRadius: '12px',
                py: 0.95,
                '&:hover': { bgcolor: '#F3BE47' },
              }}
            >
              Pre-Order Book · ₦9,999
            </Button>
            {index < total - 1 && (
              <IconButton
                aria-label="Scroll to next reel"
                onClick={onRequestNext}
                sx={{
                  bgcolor: 'rgba(255,255,255,0.12)',
                  color: '#FFFFFF',
                  borderRadius: '12px',
                  width: 40,
                  height: 40,
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.22)' },
                }}
              >
                <ChevronDown size={19} />
              </IconButton>
            )}
          </Stack>

          {/* Progress Scrubber */}
          <Box
            sx={{
              width: '100%',
              height: 3.5,
              borderRadius: 99,
              bgcolor: 'rgba(255, 255, 255, 0.2)',
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                width: `${progress}%`,
                height: '100%',
                bgcolor: reel.accentColor,
                transition: 'width 80ms linear',
              }}
            />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default function VerticalReelFeedModal({
  open,
  reels,
  initialIndex,
  onClose,
  onReserveFromReel,
}: VerticalReelFeedModalProps) {
  const router = useRouter();
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [isMuted, setIsMuted] = useState(true);
  const [sharedId, setSharedId] = useState<string | null>(null);

  const scrollToReel = useCallback((idx: number) => {
    const container = scrollerRef.current;
    if (!container) return;
    const clamped = Math.max(0, Math.min(reels.length - 1, idx));
    const target = container.querySelector<HTMLElement>(`[data-reel-index="${clamped}"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [reels.length]);

  // Lock body scroll & jump immediately to tapped reel when modal opens
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setActiveIndex(initialIndex);

    const timer = window.setTimeout(() => {
      const container = scrollerRef.current;
      const target = container?.querySelector<HTMLElement>(`[data-reel-index="${initialIndex}"]`);
      if (target) {
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }, 20);

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [open, initialIndex]);

  // IntersectionObserver for native TikTok active-slide tracking
  useEffect(() => {
    if (!open || !scrollerRef.current) return;
    const root = scrollerRef.current;
    const slides = Array.from(root.querySelectorAll<HTMLElement>('[data-reel-index]'));

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number(entry.target.getAttribute('data-reel-index'));
            if (Number.isFinite(idx)) setActiveIndex(idx);
          }
        }
      },
      { root, threshold: [0.6, 0.85] }
    );

    slides.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [open, reels.length]);

  // Keyboard navigation (Escape, ArrowDown, ArrowUp)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToReel(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToReel(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, activeIndex, onClose, scrollToReel]);

  const handleShare = async (reel: BookTeaserClip) => {
    const shareUrl = `${BOOK_LAUNCH_CONFIG.publicShareBaseUrl}?reel=${reel.id}`;
    const shareText = `${reel.title} — "${reel.hook}" (${BOOK_LAUNCH_CONFIG.workingTitle} by ${BOOK_LAUNCH_CONFIG.authorName})`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: reel.title, text: shareText, url: shareUrl });
      } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      }
      setSharedId(reel.id);
      window.setTimeout(() => setSharedId(null), 2200);
    } catch {
      // User dismissed native share sheet
    }
  };

  if (!open) return null;

  return (
    <Box
      role="dialog"
      aria-modal="true"
      aria-label="Vertical book chapter video feed"
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        bgcolor: '#040907',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Floating Close Button */}
      <Button
        onClick={onClose}
        startIcon={<X size={18} />}
        sx={{
          position: 'fixed',
          top: { xs: 14, sm: 22 },
          right: { xs: 14, sm: 24 },
          zIndex: 20,
          px: 1.8,
          py: 0.8,
          borderRadius: '999px',
          bgcolor: 'rgba(11, 26, 21, 0.78)',
          backdropFilter: 'blur(14px)',
          border: '1px solid rgba(255, 255, 255, 0.22)',
          color: '#FFFFFF',
          fontWeight: 800,
          fontSize: '0.8rem',
          '&:hover': { bgcolor: DP_COLORS.emerald, borderColor: DP_COLORS.goldBright },
        }}
      >
        Close
      </Button>

      {/* Desktop Left Helper Pill */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          position: 'fixed',
          left: 28,
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 20,
          flexDirection: 'column',
          gap: 1.5,
          maxWidth: 220,
        }}
      >
        <Typography
          sx={{
            color: DP_COLORS.goldBright,
            fontSize: '0.72rem',
            fontWeight: 800,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
          }}
        >
          Chapter Reels
        </Typography>
        <Typography sx={{ color: 'rgba(250,247,241,0.72)', fontSize: '0.84rem', lineHeight: 1.55 }}>
          Scroll down or use the arrow keys to flip to the next vertical chapter story.
        </Typography>
        <Stack direction="row" spacing={1}>
          <IconButton
            aria-label="Previous reel"
            disabled={activeIndex === 0}
            onClick={() => scrollToReel(activeIndex - 1)}
            sx={{
              bgcolor: 'rgba(255,255,255,0.1)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.18)',
              '&.Mui-disabled': { opacity: 0.3, color: '#FFFFFF' },
            }}
          >
            <ChevronUp size={20} />
          </IconButton>
          <IconButton
            aria-label="Next reel"
            disabled={activeIndex >= reels.length - 1}
            onClick={() => scrollToReel(activeIndex + 1)}
            sx={{
              bgcolor: 'rgba(255,255,255,0.1)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.18)',
              '&.Mui-disabled': { opacity: 0.3, color: '#FFFFFF' },
            }}
          >
            <ChevronDown size={20} />
          </IconButton>
        </Stack>
      </Box>

      {/* TikTok Vertical Snap-Scroll Feed */}
      <Box
        ref={scrollerRef}
        sx={{
          height: '100dvh',
          width: '100%',
          overflowY: 'auto',
          scrollSnapType: 'y mandatory',
          overscrollBehaviorY: 'contain',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        {reels.map((reel, idx) => (
          <SingleReelSlide
            key={reel.id}
            reel={reel}
            index={idx}
            total={reels.length}
            isActive={idx === activeIndex}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted((m) => !m)}
            onAuditClick={(focus) => {
              onClose();
              router.push(`/books/audit?focus=${encodeURIComponent(focus)}`);
            }}
            onReserveClick={(reelId) => {
              onClose();
              onReserveFromReel(reelId);
            }}
            onShareClick={handleShare}
            sharedId={sharedId}
            onRequestNext={() => scrollToReel(idx + 1)}
          />
        ))}
      </Box>
    </Box>
  );
}
