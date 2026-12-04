'use client';

import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  IconButton,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { BookOpen, CheckCircle2, MessageCircle, Users, X } from 'lucide-react';
import { BOOK_LAUNCH_CONFIG } from '@/lib/config/bookLaunch';
import { submitBookPreorder, submitWeekendSessionRsvp } from '@/lib/actions/books';
import { DP_BUTTON_FONT, DP_COLORS, DP_SERIF_FONT } from '@/app/darkpore/components/darkporeProTokens';

export interface PreorderAndRsvpModalProps {
  open: boolean;
  initialTab: 'preorder' | 'rsvp';
  referralSource?: string;
  onClose: () => void;
  onSuccessStatsRefresh?: () => void;
}

export default function PreorderAndRsvpModal({
  open,
  initialTab,
  referralSource = 'direct',
  onClose,
  onSuccessStatsRefresh,
}: PreorderAndRsvpModalProps) {
  const [tab, setTab] = useState<'preorder' | 'rsvp'>(initialTab);

  // Sync tab whenever modal opens
  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setPreorderError(null);
      setRsvpError(null);
    }
  }, [open, initialTab]);

  // Pre-Order State
  const [tierId, setTierId] = useState<'single' | 'sponsor_5' | 'institutional'>('single');
  const activeTier =
    BOOK_LAUNCH_CONFIG.preorderTiers.find((t) => t.id === tierId) ||
    BOOK_LAUNCH_CONFIG.preorderTiers[0];
  const [quantity, setQuantity] = useState<number>(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [note, setNote] = useState('');
  const [preorderSubmitting, setPreorderSubmitting] = useState(false);
  const [preorderError, setPreorderError] = useState<string | null>(null);
  const [preorderReceipt, setPreorderReceipt] = useState<{
    id: string;
    quantity: number;
    totalAmountNgn: number;
  } | null>(null);

  // Weekend RSVP State
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpWhatsapp, setRsvpWhatsapp] = useState('');
  const [rsvpEmail, setRsvpEmail] = useState('');
  const [sonAgeGroup, setSonAgeGroup] = useState('14_17');
  const [joinChannel, setJoinChannel] = useState('online_meeting');
  const [anonymousQuestion, setAnonymousQuestion] = useState('');
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [rsvpDone, setRsvpDone] = useState<string | null>(null);

  const handleSelectTier = (nextTier: 'single' | 'sponsor_5' | 'institutional') => {
    setTierId(nextTier);
    const cfg = BOOK_LAUNCH_CONFIG.preorderTiers.find((t) => t.id === nextTier);
    if (cfg) setQuantity(cfg.defaultQuantity);
  };

  const handlePreorderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPreorderError(null);
    setPreorderSubmitting(true);
    const res = await submitBookPreorder({
      fullName,
      email,
      whatsapp,
      city,
      tier: tierId,
      quantity,
      referralSource,
      note,
    });
    setPreorderSubmitting(false);

    if (!res.success || !res.reservation) {
      setPreorderError(res.error || 'Could not save your reservation.');
      return;
    }

    setPreorderReceipt({
      id: res.reservation.id,
      quantity: res.reservation.quantity,
      totalAmountNgn: res.reservation.totalAmountNgn,
    });
    onSuccessStatsRefresh?.();
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRsvpError(null);
    setRsvpSubmitting(true);
    const res = await submitWeekendSessionRsvp({
      parentName: rsvpName,
      whatsapp: rsvpWhatsapp,
      email: rsvpEmail,
      sonAgeGroup,
      joinChannel,
      anonymousQuestion,
    });
    setRsvpSubmitting(false);

    if (!res.success || !res.rsvp) {
      setRsvpError(res.error || 'Could not save your RSVP.');
      return;
    }
    setRsvpDone(res.rsvp.id);
    onSuccessStatsRefresh?.();
  };

  const totalPreviewNgn = activeTier.unitPriceNgn * quantity;

  return (
    <Dialog
      open={open}
      onClose={onClose}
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
      {/* Header */}
      <Box
        sx={{
          px: { xs: 2.5, sm: 3.5 },
          pt: 2.5,
          pb: 1.5,
          bgcolor: DP_COLORS.deepForest,
          color: '#FAF7F1',
        }}
      >
        <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography
              sx={{
                color: DP_COLORS.goldBright,
                fontSize: '0.7rem',
                fontWeight: 800,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              {BOOK_LAUNCH_CONFIG.workingTitle} · {BOOK_LAUNCH_CONFIG.launchDateLabel}
            </Typography>
            <Typography
              sx={{
                fontFamily: DP_SERIF_FONT,
                fontWeight: 700,
                fontSize: { xs: '1.3rem', sm: '1.5rem' },
                mt: 0.4,
              }}
            >
              {tab === 'preorder'
                ? 'Lock in your Early-Bird Copy (₦9,999)'
                : 'Reserve Free Saturday Parent Advisory'}
            </Typography>
          </Box>
          <IconButton
            aria-label="Close dialog"
            onClick={onClose}
            sx={{ color: '#FAF7F1', bgcolor: 'rgba(255,255,255,0.1)' }}
          >
            <X size={18} />
          </IconButton>
        </Stack>

        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{
            mt: 1.5,
            minHeight: 40,
            '& .MuiTabs-indicator': { bgcolor: DP_COLORS.goldBright, height: 3 },
            '& .MuiTab-root': {
              color: 'rgba(250,247,241,0.68)',
              fontWeight: 800,
              fontSize: '0.82rem',
              textTransform: 'none',
              minHeight: 40,
              '&.Mui-selected': { color: '#FFFFFF' },
            },
          }}
        >
          <Tab value="preorder" icon={<BookOpen size={15} />} iconPosition="start" label="Pre-Order Book" />
          <Tab value="rsvp" icon={<Users size={15} />} iconPosition="start" label="Saturday Live Q&A (Free)" />
        </Tabs>
      </Box>

      {/* Body */}
      <Box sx={{ p: { xs: 2.5, sm: 3.5 } }}>
        {tab === 'preorder' ? (
          preorderReceipt ? (
            <Box sx={{ textAlign: 'center', py: 1.5 }}>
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
              <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: '1.35rem', color: DP_COLORS.ink, mb: 0.75 }}>
                Early-Bird Allocation Reserved!
              </Typography>
              <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.9rem', lineHeight: 1.6, mb: 2 }}>
                <strong>{preorderReceipt.quantity} {preorderReceipt.quantity === 1 ? 'copy' : 'copies'}</strong> reserved at{' '}
                <strong>₦{preorderReceipt.totalAmountNgn.toLocaleString()}</strong> (Ref: {preorderReceipt.id.slice(-6).toUpperCase()}). You will receive your private checkout link on WhatsApp and email as soon as print orders open.
              </Typography>
              <Stack direction="row" spacing={1.2} sx={{ justifyContent: 'center' }}>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setPreorderReceipt(null);
                    setTab('rsvp');
                  }}
                  sx={{ borderRadius: '12px', borderColor: '#D6CCB9', color: DP_COLORS.ink, fontWeight: 700 }}
                >
                  Also RSVP for Saturday Q&amp;A
                </Button>
                <Button
                  variant="contained"
                  onClick={onClose}
                  sx={{ borderRadius: '12px', bgcolor: DP_COLORS.emerald, fontWeight: 800 }}
                >
                  Done
                </Button>
              </Stack>
            </Box>
          ) : (
            <Box component="form" onSubmit={handlePreorderSubmit}>
              {preorderError && (
                <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>
                  {preorderError}
                </Alert>
              )}

              {/* Tier selector pills */}
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mb: 2 }}>
                {BOOK_LAUNCH_CONFIG.preorderTiers.map((t) => {
                  const selected = tierId === t.id;
                  return (
                    <Box
                      key={t.id}
                      onClick={() => handleSelectTier(t.id)}
                      sx={{
                        p: 1.25,
                        borderRadius: '14px',
                        border: selected
                          ? `2px solid ${DP_COLORS.emerald}`
                          : '1px solid #E2D9CB',
                        bgcolor: selected ? DP_COLORS.emeraldSoft : '#FFFFFF',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: selected ? DP_COLORS.emerald : DP_COLORS.ink }}>
                        {t.id === 'single' ? '1 Copy' : t.id === 'sponsor_5' ? 'Sponsor 5' : 'Bulk 20+'}
                      </Typography>
                      <Typography sx={{ fontSize: '0.82rem', fontWeight: 900, color: DP_COLORS.ink, mt: 0.2 }}>
                        ₦{t.unitPriceNgn.toLocaleString()}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>

              <Stack spacing={1.6}>
                <TextField
                  label="Full Name"
                  required
                  fullWidth
                  size="small"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4}>
                  <TextField
                    label="Email Address"
                    type="email"
                    required
                    fullWidth
                    size="small"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <TextField
                    label="WhatsApp Number"
                    required
                    fullWidth
                    size="small"
                    placeholder="+234 803..."
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                  />
                </Stack>
                <Stack direction="row" spacing={1.4}>
                  <TextField
                    label="Copies"
                    type="number"
                    size="small"
                    slotProps={{ htmlInput: { min: activeTier.minQuantity, max: activeTier.maxQuantity } }}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(activeTier.minQuantity, Number(e.target.value) || activeTier.minQuantity))}
                    sx={{ width: 110 }}
                  />
                  <TextField
                    label="City / Country (Nigeria or Diaspora)"
                    fullWidth
                    size="small"
                    placeholder="e.g. Lagos / London / Houston"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </Stack>
                <TextField
                  label="Optional Note (e.g. sponsoring a school, gifting a son)"
                  size="small"
                  fullWidth
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </Stack>

              <Box
                sx={{
                  mt: 2.2,
                  mb: 2,
                  p: 1.6,
                  borderRadius: '14px',
                  bgcolor: '#F6F1E7',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Box>
                  <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: DP_COLORS.inkMuted }}>
                    EARLY-BIRD RESERVATION TOTAL
                  </Typography>
                  <Typography sx={{ fontSize: '0.76rem', color: DP_COLORS.inkSubtle }}>
                    No charge today · Locks in ₦{activeTier.unitPriceNgn.toLocaleString()}/copy
                  </Typography>
                </Box>
                <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 800, fontSize: '1.4rem', color: DP_COLORS.emerald }}>
                  ₦{totalPreviewNgn.toLocaleString()}
                </Typography>
              </Box>

              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={preorderSubmitting}
                sx={{
                  bgcolor: DP_COLORS.emerald,
                  color: '#FFFFFF',
                  borderRadius: '14px',
                  py: 1.35,
                  fontFamily: DP_BUTTON_FONT,
                  fontWeight: 800,
                  '&:hover': { bgcolor: '#044735' },
                }}
              >
                {preorderSubmitting ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  `Reserve ${quantity} ${quantity === 1 ? 'Copy' : 'Copies'} at Early-Bird Rate`
                )}
              </Button>
            </Box>
          )
        ) : rsvpDone ? (
          <Box sx={{ textAlign: 'center', py: 1.5 }}>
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
              <MessageCircle size={30} />
            </Box>
            <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: '1.35rem', color: DP_COLORS.ink, mb: 0.75 }}>
              Seat Reserved for Saturday!
            </Typography>
            <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.9rem', lineHeight: 1.6, mb: 2.5 }}>
              We’ll drop your private meeting link on WhatsApp before Saturday 7:00 PM WAT. Any question you submitted has been queued anonymously for Dr. Adefolami.
            </Typography>
            <Button
              variant="contained"
              onClick={onClose}
              sx={{ borderRadius: '12px', bgcolor: DP_COLORS.emerald, px: 4, fontWeight: 800 }}
            >
              Back to Books Page
            </Button>
          </Box>
        ) : (
          <Box component="form" onSubmit={handleRsvpSubmit}>
            {rsvpError && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>
                {rsvpError}
              </Alert>
            )}
            <Typography sx={{ fontSize: '0.84rem', color: DP_COLORS.inkMuted, mb: 2, lineHeight: 1.55 }}>
              <strong>{BOOK_LAUNCH_CONFIG.nextWeekendSession.dayAndTime}:</strong>{' '}
              {BOOK_LAUNCH_CONFIG.nextWeekendSession.formatNote}
            </Typography>
            <Stack spacing={1.6}>
              <TextField
                label="Your Name"
                required
                fullWidth
                size="small"
                value={rsvpName}
                onChange={(e) => setRsvpName(e.target.value)}
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4}>
                <TextField
                  label="WhatsApp Number (for meeting link)"
                  required
                  fullWidth
                  size="small"
                  placeholder="+234 803..."
                  value={rsvpWhatsapp}
                  onChange={(e) => setRsvpWhatsapp(e.target.value)}
                />
                <TextField
                  label="Email (Optional)"
                  type="email"
                  fullWidth
                  size="small"
                  value={rsvpEmail}
                  onChange={(e) => setRsvpEmail(e.target.value)}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4}>
                <TextField
                  select
                  label="Son’s Age Group"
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
                  select
                  label="Preferred Way to Join"
                  size="small"
                  fullWidth
                  value={joinChannel}
                  onChange={(e) => setJoinChannel(e.target.value)}
                >
                  {BOOK_LAUNCH_CONFIG.nextWeekendSession.channels.map((ch) => (
                    <MenuItem key={ch.id} value={ch.id}>
                      {ch.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
              <TextField
                label="Ask Dr. Adefolami an Anonymous Question (Optional)"
                multiline
                minRows={3}
                fullWidth
                size="small"
                placeholder="Never linked to your name on the call..."
                value={anonymousQuestion}
                onChange={(e) => setAnonymousQuestion(e.target.value)}
              />
            </Stack>

            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={rsvpSubmitting}
              sx={{
                mt: 2.2,
                bgcolor: DP_COLORS.emerald,
                color: '#FFFFFF',
                borderRadius: '14px',
                py: 1.35,
                fontFamily: DP_BUTTON_FONT,
                fontWeight: 800,
                '&:hover': { bgcolor: '#044735' },
              }}
            >
              {rsvpSubmitting ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                'Reserve My Free Saturday Seat'
              )}
            </Button>
          </Box>
        )}
      </Box>
    </Dialog>
  );
}
