'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  Sun,
  Sunrise,
  Sunset,
  Video,
  X,
} from 'lucide-react';
import { BOOK_LAUNCH_CONFIG } from '@/lib/config/bookLaunch';
import { submitBookCallBooking } from '@/lib/actions/books';
import { DP_BUTTON_FONT, DP_COLORS, DP_SERIF_FONT } from '@/app/darkpore/components/darkporeProTokens';

export interface OneOnOneCallModalProps {
  open: boolean;
  onClose: () => void;
  defaultParentName?: string;
  defaultEmail?: string;
  defaultWhatsapp?: string;
  defaultSonAgeGroup?: string;
  attachedAuditCode?: string;
  attachedAuditSummary?: string;
}

type PeriodKey = 'morning' | 'afternoon' | 'evening';

const COUNTRY_CODES = ['+234', '+44', '+1', '+233', '+254', '+27', '+971', '+49', '+33'];

const PERIOD_THEMES: Array<{
  key: PeriodKey;
  label: string;
  hoursWat: number[];
  Icon: typeof Sunrise;
  bg: string;
  border: string;
  accent: string;
}> = [
  {
    key: 'morning',
    label: 'Morning',
    hoursWat: [9, 10, 11],
    Icon: Sunrise,
    bg: 'linear-gradient(145deg, #FFFEF7, #FFF1C4)',
    border: '#D6A63A',
    accent: '#82550A',
  },
  {
    key: 'afternoon',
    label: 'Afternoon',
    hoursWat: [13, 15, 16],
    Icon: Sun,
    bg: 'linear-gradient(145deg, #FFFDF8, #FDE2C4)',
    border: '#CE8547',
    accent: '#944314',
  },
  {
    key: 'evening',
    label: 'Evening',
    hoursWat: [18, 19, 20],
    Icon: Sunset,
    bg: 'linear-gradient(145deg, #F3FCF6, #D4F3DF)',
    border: '#2E9966',
    accent: '#065F46',
  },
];

interface CuratedSlot {
  iso: string;
  dateLabel: string;
  timeLabel: string;
  fullLabel: string;
}

function buildCuratedSlots(period: PeriodKey, timezone: string): CuratedSlot[] {
  const theme = PERIOD_THEMES.find((p) => p.key === period) || PERIOD_THEMES[2];
  const slots: CuratedSlot[] = [];
  const now = new Date();

  for (let dayOffset = 2; dayOffset <= 5 && slots.length < 3; dayOffset++) {
    const d = new Date(now.getTime() + dayOffset * 86400000);
    // Avoid Sundays for 1-on-1 calls
    if (d.getUTCDay() === 0) continue;
    const hourWat = theme.hoursWat[slots.length % theme.hoursWat.length];
    // WAT is UTC+1
    const slotDate = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hourWat - 1, 0, 0)
    );
    const dateLabel = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(slotDate);
    const timeLabel = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      minute: '2-digit',
    }).format(slotDate);

    slots.push({
      iso: slotDate.toISOString(),
      dateLabel,
      timeLabel,
      fullLabel: `${dateLabel} · ${timeLabel}`,
    });
  }

  return slots;
}

function downloadCallIcs(params: { id: string; slotIso: string; parentName: string }) {
  const start = new Date(params.slotIso);
  if (!Number.isFinite(start.getTime())) return;
  const end = new Date(start.getTime() + 45 * 60000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Darkpore Books//1-on-1 Parent Clarity Call//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:darkpore-call-${params.id}@darkpore.com`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    'SUMMARY:Darkpore Books · 1-on-1 Parent Clarity Call (45 mins)',
    `DESCRIPTION:Private 45-minute Parent Clarity Call for ${params.parentName}. Your Google Meet link will be sent via WhatsApp and email before the call.`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `darkpore-parent-call-${params.id.slice(0, 8)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function OneOnOneCallModal({
  open,
  onClose,
  defaultParentName = '',
  defaultEmail = '',
  defaultWhatsapp = '',
  defaultSonAgeGroup = '14_17',
  attachedAuditCode,
  attachedAuditSummary,
}: OneOnOneCallModalProps) {
  const timezone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Lagos';
    } catch {
      return 'Africa/Lagos';
    }
  }, []);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [period, setPeriod] = useState<PeriodKey>('evening');
  const slots = useMemo(() => buildCuratedSlots(period, timezone), [period, timezone]);
  const [selectedSlotIso, setSelectedSlotIso] = useState<string>('');

  const [parentName, setParentName] = useState(defaultParentName);
  const [email, setEmail] = useState(defaultEmail);
  const [countryCode, setCountryCode] = useState('+234');
  const [phoneDigits, setPhoneDigits] = useState(defaultWhatsapp.replace(/^\+\d{1,3}\s*/, ''));
  const [sonAgeGroup, setSonAgeGroup] = useState(defaultSonAgeGroup);
  const [primaryConcern, setPrimaryConcern] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{
    id: string;
    slotIso: string;
    slotLabel: string;
  } | null>(null);

  const activeSlot = slots.find((s) => s.iso === selectedSlotIso) || slots[0];

  const handleClose = () => {
    setError(null);
    if (step === 3) {
      setStep(1);
      setConfirmed(null);
    }
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSlot) return;
    setError(null);
    setSubmitting(true);

    const fullWhatsapp = `${countryCode}${phoneDigits.replace(/\D/g, '').replace(/^0+/, '')}`;
    const res = await submitBookCallBooking({
      parentName,
      email,
      whatsapp: fullWhatsapp,
      timezone,
      period,
      slotIso: activeSlot.iso,
      slotLabel: activeSlot.fullLabel,
      sonAgeGroup,
      auditCode: attachedAuditCode,
      auditSummary: attachedAuditSummary,
      primaryConcern,
    });

    setSubmitting(false);
    if (!res.success || !res.booking) {
      setError(res.error || 'Could not reserve your slot.');
      return;
    }

    setConfirmed({
      id: res.booking.id,
      slotIso: res.booking.slotIso,
      slotLabel: res.booking.slotLabel,
    });
    setStep(3);
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: { xs: '20px', sm: '26px' },
            bgcolor: '#FFFDF8',
            border: '1px solid #E6DDD0',
            boxShadow: '0 28px 80px rgba(11, 26, 21, 0.28)',
            overflow: 'hidden',
          },
        },
      }}
    >
      {/* Modal Header */}
      <Box
        sx={{
          px: { xs: 2.5, sm: 3.5 },
          py: 2.5,
          bgcolor: DP_COLORS.deepForest,
          color: '#FAF7F1',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center', mb: 0.6 }}>
            <Video size={14} color={DP_COLORS.goldBright} />
            <Typography
              sx={{
                color: DP_COLORS.goldBright,
                fontSize: '0.7rem',
                fontWeight: 800,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              Private 1-on-1 Parent Clarity Call
            </Typography>
          </Stack>
          <Typography
            sx={{
              fontFamily: DP_SERIF_FONT,
              fontWeight: 700,
              fontSize: { xs: '1.35rem', sm: '1.55rem' },
              lineHeight: 1.18,
            }}
          >
            {step === 1 && 'Pick a calm 45-minute window'}
            {step === 2 && 'Where should we send your Meet link?'}
            {step === 3 && 'Your 1-on-1 call request is locked in'}
          </Typography>
          <Typography sx={{ color: 'rgba(250,247,241,0.72)', fontSize: '0.82rem', mt: 0.5 }}>
            {BOOK_LAUNCH_CONFIG.oneOnOneCallDurationLabel} · Times shown in {timezone}
          </Typography>
        </Box>

        <IconButton
          aria-label="Close booking modal"
          onClick={handleClose}
          sx={{
            color: '#FAF7F1',
            bgcolor: 'rgba(255,255,255,0.1)',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' },
          }}
        >
          <X size={18} />
        </IconButton>
      </Box>

      {/* Modal Body */}
      <Box sx={{ p: { xs: 2.5, sm: 3.5 } }}>
        {attachedAuditCode && step !== 3 && (
          <Box
            sx={{
              mb: 2.5,
              px: 1.8,
              py: 1.2,
              borderRadius: '14px',
              bgcolor: DP_COLORS.emeraldSoft,
              border: `1px solid ${DP_COLORS.emeraldBorder}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
            }}
          >
            <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: DP_COLORS.emerald }}>
              ✓ Son Audit Brief ({attachedAuditCode}) will be attached automatically
            </Typography>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>
            {error}
          </Alert>
        )}

        {/* STEP 1: PERIOD & SLOT PICKER */}
        {step === 1 && (
          <Box>
            <Typography sx={{ fontSize: '0.78rem', fontWeight: 800, color: DP_COLORS.inkMuted, mb: 1.2, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              1. Preferred time of day
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.25, mb: 2.8 }}>
              {PERIOD_THEMES.map((p) => {
                const selected = period === p.key;
                const Icon = p.Icon;
                return (
                  <Box
                    key={p.key}
                    onClick={() => {
                      setPeriod(p.key);
                      setSelectedSlotIso('');
                    }}
                    sx={{
                      p: 1.5,
                      borderRadius: '16px',
                      background: p.bg,
                      border: selected ? `2px solid ${p.border}` : '1.5px solid rgba(22,33,29,0.08)',
                      cursor: 'pointer',
                      textAlign: 'center',
                      boxShadow: selected ? '0 8px 20px rgba(11,26,21,0.09)' : 'none',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <Icon size={20} color={p.accent} style={{ margin: '0 auto 6px' }} />
                    <Typography sx={{ fontSize: '0.84rem', fontWeight: 800, color: p.accent }}>
                      {p.label}
                    </Typography>
                  </Box>
                );
              })}
            </Box>

            <Typography sx={{ fontSize: '0.78rem', fontWeight: 800, color: DP_COLORS.inkMuted, mb: 1.2, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              2. Pick a curated upcoming slot
            </Typography>
            <Stack spacing={1.2} sx={{ mb: 3 }}>
              {slots.map((slot) => {
                const isSelected = activeSlot?.iso === slot.iso;
                return (
                  <Box
                    key={slot.iso}
                    onClick={() => setSelectedSlotIso(slot.iso)}
                    sx={{
                      p: 1.8,
                      borderRadius: '14px',
                      border: isSelected
                        ? `2px solid ${DP_COLORS.emerald}`
                        : '1px solid #E2D9CB',
                      bgcolor: isSelected ? DP_COLORS.emeraldSoft : '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      transition: 'all 0.18s ease',
                    }}
                  >
                    <Stack direction="row" spacing={1.2} sx={{ alignItems: 'center' }}>
                      <Clock3 size={17} color={isSelected ? DP_COLORS.emerald : DP_COLORS.inkMuted} />
                      <Box>
                        <Typography sx={{ fontWeight: 800, fontSize: '0.92rem', color: DP_COLORS.ink }}>
                          {slot.dateLabel}
                        </Typography>
                        <Typography sx={{ fontSize: '0.78rem', color: DP_COLORS.inkMuted }}>
                          {slot.timeLabel} ({timezone})
                        </Typography>
                      </Box>
                    </Stack>
                    <Typography
                      sx={{
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        color: isSelected ? DP_COLORS.emerald : DP_COLORS.inkSubtle,
                      }}
                    >
                      {isSelected ? 'Selected ✓' : 'Select'}
                    </Typography>
                  </Box>
                );
              })}
            </Stack>

            <Box
              sx={{
                p: 1.6,
                borderRadius: '14px',
                bgcolor: '#F6F1E7',
                mb: 2.5,
                display: 'flex',
                alignItems: 'center',
                gap: 1,
              }}
            >
              <LockKeyhole size={15} color={DP_COLORS.emerald} />
              <Typography sx={{ fontSize: '0.78rem', color: DP_COLORS.inkMuted, lineHeight: 1.45 }}>
                Pre-launch priority reservation · No upfront charge today. We confirm your slot directly on WhatsApp.
              </Typography>
            </Box>

            <Button
              variant="contained"
              fullWidth
              endIcon={<ArrowRight size={17} />}
              onClick={() => setStep(2)}
              sx={{
                bgcolor: DP_COLORS.emerald,
                color: '#FFFFFF',
                borderRadius: '14px',
                py: 1.35,
                fontFamily: DP_BUTTON_FONT,
                fontWeight: 800,
                fontSize: '0.94rem',
                '&:hover': { bgcolor: '#044735' },
              }}
            >
              Continue with {activeSlot?.fullLabel}
            </Button>
          </Box>
        )}

        {/* STEP 2: CONTACT DETAILS */}
        {step === 2 && (
          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={1.8}>
              <TextField
                label="Your Full Name"
                required
                fullWidth
                size="small"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
              />
              <TextField
                label="Email Address (for Google Meet invite)"
                type="email"
                required
                fullWidth
                size="small"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Stack direction="row" spacing={1}>
                <TextField
                  select
                  label="Code"
                  size="small"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  sx={{ width: 108, flexShrink: 0 }}
                >
                  {COUNTRY_CODES.map((c) => (
                    <MenuItem key={c} value={c}>
                      {c}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="WhatsApp Number"
                  required
                  fullWidth
                  size="small"
                  placeholder="803 123 4567"
                  value={phoneDigits}
                  onChange={(e) => setPhoneDigits(e.target.value)}
                />
              </Stack>

              <TextField
                select
                label="Your Son’s Age Bracket"
                size="small"
                fullWidth
                value={sonAgeGroup}
                onChange={(e) => setSonAgeGroup(e.target.value)}
              >
                {BOOK_LAUNCH_CONFIG.sonAgeGroups.map((g) => (
                  <MenuItem key={g.id} value={g.id}>
                    {g.label}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                label="What is the #1 thing you want clarity on during our call? (Optional)"
                multiline
                minRows={3}
                fullWidth
                size="small"
                placeholder="e.g., He shuts down whenever we discuss his phone usage and school focus..."
                value={primaryConcern}
                onChange={(e) => setPrimaryConcern(e.target.value)}
              />
            </Stack>

            <Stack direction="row" spacing={1.2} sx={{ mt: 2.5 }}>
              <Button
                variant="outlined"
                startIcon={<ArrowLeft size={16} />}
                onClick={() => setStep(1)}
                sx={{
                  borderRadius: '14px',
                  borderColor: '#D6CCB9',
                  color: DP_COLORS.ink,
                  px: 2.2,
                  fontWeight: 700,
                }}
              >
                Back
              </Button>
              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={submitting}
                sx={{
                  bgcolor: DP_COLORS.emerald,
                  color: '#FFFFFF',
                  borderRadius: '14px',
                  py: 1.3,
                  fontFamily: DP_BUTTON_FONT,
                  fontWeight: 800,
                  '&:hover': { bgcolor: '#044735' },
                }}
              >
                {submitting ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  'Confirm 1-on-1 Slot Request'
                )}
              </Button>
            </Stack>
          </Box>
        )}

        {/* STEP 3: CONFIRMED */}
        {step === 3 && confirmed && (
          <Box sx={{ textAlign: 'center', py: 1 }}>
            <Box
              sx={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                bgcolor: DP_COLORS.emeraldSoft,
                color: DP_COLORS.emerald,
                display: 'grid',
                placeItems: 'center',
                mx: 'auto',
                mb: 2,
              }}
            >
              <CheckCircle2 size={32} />
            </Box>
            <Typography sx={{ fontWeight: 800, fontSize: '1.1rem', color: DP_COLORS.ink, mb: 0.5 }}>
              {confirmed.slotLabel}
            </Typography>
            <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.88rem', lineHeight: 1.6, mb: 2.5 }}>
              We have logged your private clarity call request ({confirmed.id.slice(-6).toUpperCase()}). Our team will confirm your Google Meet link on WhatsApp and email.
            </Typography>

            <Stack spacing={1.2}>
              <Button
                variant="contained"
                startIcon={<CalendarPlus size={17} />}
                onClick={() =>
                  downloadCallIcs({
                    id: confirmed.id,
                    slotIso: confirmed.slotIso,
                    parentName: parentName || 'Parent',
                  })
                }
                sx={{
                  bgcolor: DP_COLORS.emerald,
                  color: '#FFFFFF',
                  borderRadius: '14px',
                  py: 1.25,
                  fontWeight: 800,
                }}
              >
                Add to Calendar (.ics)
              </Button>
              <Button
                component={Link}
                href={attachedAuditCode ? `/books/my-son?code=${attachedAuditCode}` : '/books/my-son'}
                onClick={handleClose}
                variant="outlined"
                sx={{
                  borderRadius: '14px',
                  borderColor: '#D6CCB9',
                  color: DP_COLORS.ink,
                  py: 1.15,
                  fontWeight: 700,
                }}
              >
                Open My Son Page
              </Button>
            </Stack>
          </Box>
        )}
      </Box>
    </Dialog>
  );
}
