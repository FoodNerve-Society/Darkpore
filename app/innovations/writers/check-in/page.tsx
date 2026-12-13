'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert, Box, Chip, CircularProgress, Container, Typography } from '@mui/material';
import { CalendarCheck, CheckCircle2, ArrowRight } from 'lucide-react';
import { plusJakartaSans } from '@/theme/fonts';
import PremiumButton from '@/components/PremiumButton';
import PremiumTextField from '@/components/PremiumTextField';
import { checkInWriterCallAttendance } from '@/lib/actions/writers';
import { getCurrentCheckInSession } from '@/lib/writers/draftStages';

const BRAND = '#1B5E20';
const INK = '#111827';
const MUTED = '#6B7280';
const BORDER = 'rgba(17, 24, 39, 0.09)';
const DRAFT_STORAGE_KEY = 'foodnerve_writers_application_draft_v1';

type CheckInResult = {
  firstName: string;
  alreadyCheckedIn: boolean;
  sessionLabel: string;
  applicationState: 'completed' | 'draft' | 'none';
};

export default function WritersCallCheckInPage() {
  const [session] = useState(() => getCurrentCheckInSession());
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckInResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      const params = new URLSearchParams(window.location.search);
      const qName = params.get('name')?.trim() || '';
      const qEmail = params.get('email')?.trim() || '';
      const qPhone = params.get('phone')?.trim() || '';

      let storedName = '';
      let storedEmail = '';
      let storedPhone = '';
      try {
        const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            fullName?: string;
            email?: string;
            whatsappPhone?: string;
          };
          storedName = (parsed.fullName || '').trim();
          storedEmail = (parsed.email || '').trim();
          storedPhone = (parsed.whatsappPhone || '').trim();
        }
      } catch {
        // Ignore storage read errors
      }

      if (qName || storedName) setFullName(qName || storedName);
      if (qEmail || storedEmail) setEmail(qEmail || storedEmail);
      if (qPhone || storedPhone) setWhatsappPhone(qPhone || storedPhone);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await checkInWriterCallAttendance({
        fullName,
        email,
        whatsappPhone,
        note,
        sessionKey: session.sessionKey,
        sessionLabel: session.sessionLabel,
      });

      setSubmitting(false);

      if (!res.success) {
        setError(res.error || 'Could not save your check-in. Please try again.');
        return;
      }

      setResult({
        firstName: res.firstName || fullName.trim().split(/\s+/)[0] || 'there',
        alreadyCheckedIn: Boolean(res.alreadyCheckedIn),
        sessionLabel: res.sessionLabel || session.sessionLabel,
        applicationState: res.applicationState || 'none',
      });
    } catch (err: unknown) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#F8FAFC',
        pt: { xs: 15, md: 17 },
        pb: { xs: 10, md: 14 },
        fontFamily: plusJakartaSans.style.fontFamily,
      }}
    >
      <Container maxWidth="sm" sx={{ maxWidth: '560px !important', px: { xs: 2, sm: 3 } }}>
        <Box
          sx={{
            bgcolor: '#FFFFFF',
            border: `1.5px solid ${BORDER}`,
            borderRadius: '18px',
            p: { xs: 2.75, sm: 4 },
            boxShadow: '0 2px 14px rgba(17, 24, 39, 0.04)',
          }}
        >
          {result ? (
            <Box sx={{ display: 'grid', gap: 1.75 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: BRAND }}>
                <CheckCircle2 size={26} />
                <Typography
                  sx={{
                    fontFamily: plusJakartaSans.style.fontFamily,
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    color: INK,
                  }}
                >
                  {result.alreadyCheckedIn
                    ? `You already checked in, ${result.firstName}!`
                    : `Attendance saved, ${result.firstName}!`}
                </Typography>
              </Box>

              <Typography sx={{ fontSize: '0.94rem', color: MUTED, lineHeight: 1.6 }}>
                We marked you present for <strong style={{ color: INK }}>{result.sessionLabel}</strong>.
              </Typography>

              <Box
                sx={{
                  p: 1.75,
                  borderRadius: '12px',
                  bgcolor: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                  fontSize: '0.9rem',
                  color: '#14532D',
                  lineHeight: 1.55,
                }}
              >
                {result.applicationState === 'completed' ? (
                  <>We already have your completed Batch 3 form. We will message you on WhatsApp with next steps.</>
                ) : result.applicationState === 'draft' ? (
                  <>We linked this call to your saved draft. Tap below when you are ready to finish your form.</>
                ) : (
                  <>Ready to join Batch 3? Tap below to fill the short application form.</>
                )}
              </Box>

              <Box sx={{ pt: 0.5, display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
                <Link href="/writers" style={{ textDecoration: 'none' }}>
                  <PremiumButton variant="filled" baseColor={BRAND} endIcon={<ArrowRight size={16} />}>
                    {result.applicationState === 'draft'
                      ? 'Continue My Form'
                      : result.applicationState === 'completed'
                        ? 'View Writers Page'
                        : 'Open Application Form'}
                  </PremiumButton>
                </Link>
              </Box>
            </Box>
          ) : (
            <Box component="form" noValidate onSubmit={handleSubmit} sx={{ display: 'grid', gap: 2 }}>
              <Box>
                <Chip
                  icon={<CalendarCheck size={14} />}
                  label={session.sessionLabel}
                  size="small"
                  sx={{
                    mb: 1.25,
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    bgcolor: 'rgba(27, 94, 32, 0.08)',
                    color: BRAND,
                    border: '1px solid rgba(27, 94, 32, 0.22)',
                  }}
                />
                <Typography
                  sx={{
                    fontFamily: plusJakartaSans.style.fontFamily,
                    fontSize: { xs: '1.25rem', sm: '1.4rem' },
                    fontWeight: 800,
                    letterSpacing: '-0.02em',
                    color: INK,
                    lineHeight: 1.25,
                  }}
                >
                  Confirm You Joined Today&apos;s Call
                </Typography>
                <Typography sx={{ fontSize: '0.92rem', color: MUTED, mt: 0.65, lineHeight: 1.55 }}>
                  Drop your name and email below so Raphael knows you attended this live Q&amp;A call.
                </Typography>
              </Box>

              <PremiumTextField
                fullWidth
                required
                colorTheme={BRAND}
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
              />

              <PremiumTextField
                fullWidth
                required
                type="email"
                colorTheme={BRAND}
                label="Email Address (use the same email as your form if you started)"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />

              <PremiumTextField
                fullWidth
                colorTheme={BRAND}
                label="WhatsApp Number (optional)"
                placeholder="e.g. 0803 123 4567"
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                autoComplete="tel"
              />

              <PremiumTextField
                fullWidth
                multiline
                minRows={2}
                colorTheme={BRAND}
                label="Any question from the call? (optional)"
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 280))}
                slotProps={{ htmlInput: { maxLength: 280 } }}
              />

              {error && (
                <Alert severity="error" sx={{ borderRadius: '12px' }}>
                  {error}
                </Alert>
              )}

              <Box sx={{ pt: 0.25 }}>
                <PremiumButton
                  type="submit"
                  variant="filled"
                  baseColor={BRAND}
                  fullWidth
                  disabled={submitting}
                  startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <CheckCircle2 size={17} />}
                >
                  {submitting ? 'Saving Attendance…' : 'I Attended Today’s Call'}
                </PremiumButton>
              </Box>
            </Box>
          )}
        </Box>

        <Typography sx={{ mt: 2.25, textAlign: 'center', fontSize: '0.82rem', color: MUTED }}>
          Looking for the Batch 3 Writers application?{' '}
          <Link href="/writers" style={{ color: BRAND, fontWeight: 600, textDecoration: 'underline' }}>
            Go to form
          </Link>
        </Typography>
      </Container>
    </Box>
  );
}
