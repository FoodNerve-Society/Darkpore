'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Lock,
  MessageCircle,
  RefreshCw,
  Video,
} from 'lucide-react';
import {
  getAuthorStudioData,
  toggleQuestionAnswered,
  updateCallBookingStatus,
} from '@/lib/actions/books';
import { PILLAR_LABELS } from '@/lib/books/auditEngine';
import DarkporePillNavbar from '@/app/darkpore/components/DarkporePillNavbar';
import DarkporeLuxuryFooter from '@/app/darkpore/components/DarkporeLuxuryFooter';
import { DP_BUTTON_FONT, DP_COLORS, DP_SERIF_FONT } from '@/app/darkpore/components/darkporeProTokens';

type StudioData = Extract<Awaited<ReturnType<typeof getAuthorStudioData>>, { authorized: true }>;

export default function BookStudioClient() {
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<StudioData | null>(null);
  const [activeTab, setActiveTab] = useState<'qa' | 'calls' | 'audits' | 'preorders'>('qa');
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  const loadStudio = async (code: string) => {
    setLoading(true);
    setError(null);
    const res = await getAuthorStudioData(code);
    setLoading(false);
    if (!res.authorized) {
      setError(res.error);
      return;
    }
    setData(res);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    await loadStudio(passcode);
  };

  const handleToggleAnswered = async (rsvpId: string, nextVal: boolean) => {
    if (!data) return;
    setData({
      ...data,
      rsvps: data.rsvps.map((r) => (r.id === rsvpId ? { ...r, isAnswered: nextVal } : r)),
    });
    await toggleQuestionAnswered(rsvpId, nextVal, passcode);
  };

  const handleCallStatus = async (
    bookingId: string,
    status: 'requested' | 'confirmed' | 'completed' | 'cancelled'
  ) => {
    if (!data) return;
    setData({
      ...data,
      callBookings: data.callBookings.map((b) => (b.id === bookingId ? { ...b, status } : b)),
    });
    await updateCallBookingStatus(bookingId, status, passcode);
  };

  const copyWhatsappList = (numbers: string[], label: string) => {
    const unique = Array.from(new Set(numbers.filter(Boolean)));
    navigator.clipboard?.writeText(unique.join('\n'));
    setCopiedMsg(`Copied ${unique.length} ${label} WhatsApp numbers`);
    window.setTimeout(() => setCopiedMsg(null), 2500);
  };

  const exportPreordersCsv = () => {
    if (!data) return;
    const headers = ['Name', 'Email', 'WhatsApp', 'City', 'Tier', 'Copies', 'Total NGN', 'Status', 'Source', 'Date'];
    const rows = data.preorders.map((p) => [
      `"${p.fullName.replace(/"/g, '""')}"`,
      p.email,
      p.whatsapp,
      `"${(p.city || '').replace(/"/g, '""')}"`,
      p.tier,
      p.quantity,
      p.totalAmountNgn,
      p.status,
      p.referralSource || '',
      p.createdAt,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `darkpore-book-preorders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <Box
      sx={{
        minHeight: '100svh',
        bgcolor: DP_COLORS.canvas,
        backgroundImage: 'radial-gradient(circle, rgba(6, 95, 70, 0.05) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
        color: DP_COLORS.ink,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <DarkporePillNavbar variant="books" />

      <Container maxWidth="lg" sx={{ flex: 1, pt: { xs: 17, sm: 20 }, pb: 10, px: { xs: 2, sm: 3 } }}>
        {!data ? (
          <Paper
            elevation={0}
            component="form"
            onSubmit={handleUnlock}
            sx={{
              maxWidth: 460,
              mx: 'auto',
              p: { xs: 3, sm: 4 },
              borderRadius: '26px',
              bgcolor: '#FFFFFF',
              border: '1px solid #E6DDD0',
              boxShadow: '0 22px 60px rgba(11, 26, 21, 0.08)',
              textAlign: 'center',
            }}
          >
            <Box
              sx={{
                width: 54,
                height: 54,
                borderRadius: '16px',
                bgcolor: DP_COLORS.deepForest,
                color: DP_COLORS.goldBright,
                display: 'grid',
                placeItems: 'center',
                mx: 'auto',
                mb: 2,
              }}
            >
              <Lock size={24} />
            </Box>
            <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: '1.6rem', color: DP_COLORS.ink, mb: 0.7 }}>
              Author Launch Studio
            </Typography>
            <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.88rem', mb: 3 }}>
              Private pre-launch dashboard for Dr. Adefolami &amp; team—track Founding 200 copies, live Saturday Q&amp;A questions, 1-on-1 call bookings, and anonymized parent audit trends.
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: '12px', textAlign: 'left' }}>
                {error}
              </Alert>
            )}

            <TextField
              type="password"
              label="Studio Passcode"
              fullWidth
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              sx={{ mb: 2 }}
            />
            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={loading}
              sx={{
                bgcolor: DP_COLORS.emerald,
                borderRadius: '13px',
                py: 1.25,
                fontFamily: DP_BUTTON_FONT,
                fontWeight: 800,
                '&:hover': { bgcolor: '#044735' },
              }}
            >
              {loading ? <CircularProgress size={20} color="inherit" /> : 'Unlock Author Studio'}
            </Button>
          </Paper>
        ) : (
          <Stack spacing={3}>
            {/* Studio Header */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}
            >
              <Box>
                <Button
                  component={Link}
                  href="/books"
                  startIcon={<ArrowLeft size={15} />}
                  size="small"
                  sx={{ color: DP_COLORS.inkMuted, mb: 0.5, px: 0 }}
                >
                  Back to /books
                </Button>
                <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: { xs: '1.7rem', sm: '2.2rem' }, color: DP_COLORS.ink }}>
                  Author Launch &amp; Parent Intelligence Studio
                </Typography>
              </Box>
              <Stack direction="row" spacing={1}>
                <Button
                  variant="outlined"
                  startIcon={<RefreshCw size={15} />}
                  onClick={() => loadStudio(passcode)}
                  sx={{ borderRadius: '12px', borderColor: '#D6CCB9', color: DP_COLORS.ink, fontWeight: 700 }}
                >
                  Refresh
                </Button>
                <Button
                  variant="contained"
                  startIcon={<Download size={15} />}
                  onClick={exportPreordersCsv}
                  sx={{ borderRadius: '12px', bgcolor: DP_COLORS.emerald, fontWeight: 800 }}
                >
                  Export CSV
                </Button>
              </Stack>
            </Stack>

            {copiedMsg && (
              <Alert severity="success" sx={{ borderRadius: '14px' }}>
                {copiedMsg}
              </Alert>
            )}

            {/* 4 Executive KPI Cards */}
            <Grid container spacing={2}>
              {[
                {
                  label: 'Founding Copies Reserved',
                  value: `${data.summary.totalCopies} / ${data.summary.goalCopies}`,
                  sub: `₦${data.summary.totalPipelineNgn.toLocaleString()} pipeline`,
                  accent: DP_COLORS.emerald,
                },
                {
                  label: 'Saturday Q&A RSVPs',
                  value: String(data.summary.rsvpCount),
                  sub: `${data.summary.questionCount} anonymous questions queued`,
                  accent: '#8A5B06',
                },
                {
                  label: '1-on-1 Call Requests',
                  value: String(data.summary.callBookingCount),
                  sub: 'Private 45-min clarity sessions',
                  accent: '#0F766E',
                },
                {
                  label: 'Audited Sons (My Son)',
                  value: String(data.summary.sonProfileCount),
                  sub: data.summary.pillarAverages
                    ? `Avg Readiness: ${data.summary.pillarAverages.overall}/100`
                    : 'Awaiting first scored audit',
                  accent: '#B45309',
                },
              ].map((kpi) => (
                <Grid key={kpi.label} size={{ xs: 12, sm: 6, md: 3 }}>
                  <Paper elevation={0} sx={{ p: 2.5, borderRadius: '20px', bgcolor: '#FFFFFF', border: '1px solid #E6DDD0' }}>
                    <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: DP_COLORS.inkMuted, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                      {kpi.label}
                    </Typography>
                    <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 800, fontSize: '2rem', color: kpi.accent, my: 0.4 }}>
                      {kpi.value}
                    </Typography>
                    <Typography sx={{ fontSize: '0.78rem', color: DP_COLORS.inkMuted }}>
                      {kpi.sub}
                    </Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>

            {/* Main Tabbed Workbench */}
            <Paper elevation={0} sx={{ borderRadius: '24px', bgcolor: '#FFFFFF', border: '1px solid #E6DDD0', overflow: 'hidden' }}>
              <Tabs
                value={activeTab}
                onChange={(_, v) => setActiveTab(v)}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  bgcolor: '#FAF6EE',
                  borderBottom: '1px solid #E6DDD0',
                  '& .MuiTabs-indicator': { bgcolor: DP_COLORS.emerald, height: 3 },
                  '& .MuiTab-root': { fontWeight: 800, textTransform: 'none', py: 1.8 },
                }}
              >
                <Tab value="qa" icon={<MessageCircle size={15} />} iconPosition="start" label={`Live Q&A Queue (${data.summary.questionCount})`} />
                <Tab value="calls" icon={<Video size={15} />} iconPosition="start" label={`1-on-1 Calls (${data.summary.callBookingCount})`} />
                <Tab value="audits" icon={<BarChart3 size={15} />} iconPosition="start" label={`Parent Audit Insights (${data.summary.sonProfileCount})`} />
                <Tab value="preorders" icon={<BookOpen size={15} />} iconPosition="start" label={`Pre-Orders (${data.summary.preorderCount})`} />
              </Tabs>

              <Box sx={{ p: { xs: 2, sm: 3 } }}>
                {/* TAB 1: ANONYMOUS Q&A QUEUE */}
                {activeTab === 'qa' && (
                  <Box>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 2.5 }}>
                      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                        <Chip label={`Online Meeting: ${data.summary.channelCounts.online_meeting}`} size="small" sx={{ bgcolor: DP_COLORS.emeraldSoft, color: DP_COLORS.emerald, fontWeight: 800 }} />
                        <Chip label={`YouTube: ${data.summary.channelCounts.youtube_live}`} size="small" />
                        <Chip label={`Instagram: ${data.summary.channelCounts.instagram_live}`} size="small" />
                        <Chip label={`TikTok: ${data.summary.channelCounts.tiktok_live}`} size="small" />
                      </Stack>
                      <Button
                        size="small"
                        startIcon={<Copy size={14} />}
                        onClick={() => copyWhatsappList(data.rsvps.map((r) => r.whatsapp), 'RSVP')}
                        sx={{ fontWeight: 800, color: DP_COLORS.emerald }}
                      >
                        Copy RSVP WhatsApp Numbers
                      </Button>
                    </Stack>

                    {data.rsvps.filter((r) => r.anonymousQuestion).length === 0 ? (
                      <Typography sx={{ color: DP_COLORS.inkMuted, py: 4, textAlign: 'center' }}>
                        No anonymous questions submitted yet. They appear here live as parents RSVP for Saturday.
                      </Typography>
                    ) : (
                      <Stack spacing={1.5}>
                        {data.rsvps
                          .filter((r) => r.anonymousQuestion)
                          .map((r) => (
                            <Box
                              key={r.id}
                              sx={{
                                p: 2,
                                borderRadius: '16px',
                                bgcolor: r.isAnswered ? '#F3FCF6' : '#FAF8F3',
                                border: r.isAnswered ? `1px solid ${DP_COLORS.emeraldBorder}` : '1px solid #E8DFCE',
                              }}
                            >
                              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}>
                                <Box>
                                  <Stack direction="row" spacing={1} sx={{ mb: 0.6 }}>
                                    <Chip label={`Son age: ${r.sonAgeGroup}`} size="small" sx={{ height: 22, fontSize: '0.68rem', fontWeight: 800 }} />
                                    <Chip label={r.joinChannel} size="small" sx={{ height: 22, fontSize: '0.68rem' }} />
                                  </Stack>
                                  <Typography sx={{ fontSize: '0.96rem', fontWeight: 700, color: DP_COLORS.ink, lineHeight: 1.55 }}>
                                    “{r.anonymousQuestion}”
                                  </Typography>
                                </Box>
                                <Button
                                  size="small"
                                  variant={r.isAnswered ? 'contained' : 'outlined'}
                                  startIcon={r.isAnswered ? <CheckCircle2 size={14} /> : <Check size={14} />}
                                  onClick={() => handleToggleAnswered(r.id, !r.isAnswered)}
                                  sx={{
                                    borderRadius: '10px',
                                    whiteSpace: 'nowrap',
                                    bgcolor: r.isAnswered ? DP_COLORS.emerald : 'transparent',
                                    borderColor: DP_COLORS.emerald,
                                    color: r.isAnswered ? '#FFFFFF' : DP_COLORS.emerald,
                                    fontWeight: 800,
                                  }}
                                >
                                  {r.isAnswered ? 'Answered' : 'Mark Answered'}
                                </Button>
                              </Stack>
                            </Box>
                          ))}
                      </Stack>
                    )}
                  </Box>
                )}

                {/* TAB 2: 1-ON-1 PARENT CALL REQUESTS */}
                {activeTab === 'calls' && (
                  <Box>
                    {data.callBookings.length === 0 ? (
                      <Typography sx={{ color: DP_COLORS.inkMuted, py: 4, textAlign: 'center' }}>
                        No 1-on-1 clarity call requests yet.
                      </Typography>
                    ) : (
                      <Stack spacing={1.8}>
                        {data.callBookings.map((b) => (
                          <Box key={b.id} sx={{ p: 2.2, borderRadius: '16px', bgcolor: '#FAF8F3', border: '1px solid #E6DDD0' }}>
                            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ justifyContent: 'space-between' }}>
                              <Box>
                                <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.6 }}>
                                  <Typography sx={{ fontWeight: 900, fontSize: '1rem', color: DP_COLORS.ink }}>
                                    {b.parentName}
                                  </Typography>
                                  <Chip label={b.slotLabel} size="small" sx={{ bgcolor: DP_COLORS.emeraldSoft, color: DP_COLORS.emerald, fontWeight: 800 }} />
                                  {b.auditCode && (
                                    <Chip label={`Audit ${b.auditCode}`} size="small" sx={{ bgcolor: DP_COLORS.goldSoft, color: '#8A5B06', fontWeight: 800 }} />
                                  )}
                                </Stack>
                                <Typography sx={{ fontSize: '0.82rem', color: DP_COLORS.inkMuted, mb: 0.8 }}>
                                  {b.email} · WhatsApp: <strong>{b.whatsapp}</strong> · {b.timezone} · Son: {b.sonAgeGroup}
                                </Typography>
                                {b.primaryConcern && (
                                  <Typography sx={{ fontSize: '0.86rem', color: DP_COLORS.ink, mb: 0.6 }}>
                                    <strong>Concern:</strong> {b.primaryConcern}
                                  </Typography>
                                )}
                                {b.auditSummary && (
                                  <Typography sx={{ fontSize: '0.8rem', color: DP_COLORS.inkMuted, p: 1.2, borderRadius: '10px', bgcolor: '#FFFFFF', border: '1px solid #EAE1D2' }}>
                                    <strong>Attached Audit Brief:</strong> {b.auditSummary}
                                  </Typography>
                                )}
                              </Box>

                              <Stack spacing={1} sx={{ minWidth: 160 }}>
                                <TextField
                                  select
                                  size="small"
                                  label="Status"
                                  value={b.status}
                                  onChange={(e) =>
                                    handleCallStatus(
                                      b.id,
                                      e.target.value as 'requested' | 'confirmed' | 'completed' | 'cancelled'
                                    )
                                  }
                                >
                                  <MenuItem value="requested">Requested</MenuItem>
                                  <MenuItem value="confirmed">Confirmed</MenuItem>
                                  <MenuItem value="completed">Completed</MenuItem>
                                  <MenuItem value="cancelled">Cancelled</MenuItem>
                                </TextField>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  href={`https://wa.me/${b.whatsapp.replace(/\D/g, '')}`}
                                  target="_blank"
                                  sx={{ borderRadius: '10px', borderColor: DP_COLORS.emerald, color: DP_COLORS.emerald, fontWeight: 800 }}
                                >
                                  WhatsApp Parent
                                </Button>
                              </Stack>
                            </Stack>
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </Box>
                )}

                {/* TAB 3: ANONYMIZED PARENT AUDIT INSIGHTS */}
                {activeTab === 'audits' && (
                  <Box>
                    {data.summary.pillarAverages ? (
                      <Grid container spacing={2.5} sx={{ mb: 3 }}>
                        <Grid size={{ xs: 12, md: 6 }}>
                          <Box sx={{ p: 2.5, borderRadius: '18px', bgcolor: '#FAF7F0', border: '1px solid #E6DAC4' }}>
                            <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: DP_COLORS.emerald, letterSpacing: '0.12em', mb: 1.5 }}>
                              COHORT 5-PILLAR AVERAGES ({data.summary.scoredAuditCount} SCORED AUDITS)
                            </Typography>
                            <Stack spacing={1.4}>
                              {(Object.keys(PILLAR_LABELS) as Array<keyof typeof PILLAR_LABELS>).map((key) => {
                                const val = data.summary.pillarAverages![key];
                                return (
                                  <Box key={key}>
                                    <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.3 }}>
                                      <Typography sx={{ fontSize: '0.82rem', fontWeight: 700 }}>{PILLAR_LABELS[key]}</Typography>
                                      <Typography sx={{ fontSize: '0.82rem', fontWeight: 900, color: DP_COLORS.emerald }}>{val}/100</Typography>
                                    </Stack>
                                    <Box sx={{ height: 7, borderRadius: 99, bgcolor: '#EAE1D2', overflow: 'hidden' }}>
                                      <Box sx={{ width: `${val}%`, height: '100%', bgcolor: DP_COLORS.emerald, borderRadius: 99 }} />
                                    </Box>
                                  </Box>
                                );
                              })}
                            </Stack>
                          </Box>
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>
                          <Box sx={{ p: 2.5, borderRadius: '18px', bgcolor: '#FAF7F0', border: '1px solid #E6DAC4', height: '100%' }}>
                            <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: '#8A5B06', letterSpacing: '0.12em', mb: 1.5 }}>
                              DIAGNOSIS OUTCOME DISTRIBUTION
                            </Typography>
                            <Stack spacing={1.2}>
                              {Object.entries(data.summary.outcomeCounts).map(([key, count]) => (
                                <Stack key={key} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', p: 1.2, borderRadius: '12px', bgcolor: '#FFFFFF', border: '1px solid #EAE1D2' }}>
                                  <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, textTransform: 'capitalize' }}>
                                    {key.replace(/_/g, ' ')}
                                  </Typography>
                                  <Chip label={count} size="small" sx={{ fontWeight: 900, bgcolor: DP_COLORS.emeraldSoft, color: DP_COLORS.emerald }} />
                                </Stack>
                              ))}
                            </Stack>
                          </Box>
                        </Grid>
                      </Grid>
                    ) : (
                      <Typography sx={{ color: DP_COLORS.inkMuted, py: 4, textAlign: 'center' }}>
                        No scored parent audits yet. Once parents complete /books/audit, anonymized cohort trends appear here to inform chapter examples and weekend sessions.
                      </Typography>
                    )}
                  </Box>
                )}

                {/* TAB 4: PRE-ORDER LEDGER */}
                {activeTab === 'preorders' && (
                  <Box>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography sx={{ fontSize: '0.86rem', color: DP_COLORS.inkMuted }}>
                        Total committed copies: <strong>{data.summary.totalCopies}</strong> (₦{data.summary.totalPipelineNgn.toLocaleString()})
                      </Typography>
                      <Button
                        size="small"
                        startIcon={<Copy size={14} />}
                        onClick={() => copyWhatsappList(data.preorders.map((p) => p.whatsapp), 'Pre-order')}
                        sx={{ fontWeight: 800, color: DP_COLORS.emerald }}
                      >
                        Copy Buyer WhatsApp Numbers
                      </Button>
                    </Stack>

                    {data.preorders.length === 0 ? (
                      <Typography sx={{ color: DP_COLORS.inkMuted, py: 4, textAlign: 'center' }}>
                        No book reservations yet.
                      </Typography>
                    ) : (
                      <Stack spacing={1.2}>
                        {data.preorders.map((p) => (
                          <Box key={p.id} sx={{ p: 1.8, borderRadius: '14px', bgcolor: '#FAF8F3', border: '1px solid #EAE1D2' }}>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between' }}>
                              <Box>
                                <Typography sx={{ fontWeight: 800, fontSize: '0.92rem', color: DP_COLORS.ink }}>
                                  {p.fullName} · {p.quantity} {p.quantity === 1 ? 'copy' : 'copies'} (₦{p.totalAmountNgn.toLocaleString()})
                                </Typography>
                                <Typography sx={{ fontSize: '0.8rem', color: DP_COLORS.inkMuted }}>
                                  {p.email} · {p.whatsapp} {p.city ? `· ${p.city}` : ''} · Source: {p.referralSource || 'direct'}
                                </Typography>
                              </Box>
                              <Chip
                                label={p.status}
                                size="small"
                                sx={{
                                  alignSelf: 'flex-start',
                                  textTransform: 'uppercase',
                                  fontWeight: 800,
                                  bgcolor: p.status === 'paid' ? DP_COLORS.emeraldSoft : DP_COLORS.goldSoft,
                                  color: p.status === 'paid' ? DP_COLORS.emerald : '#8A5B06',
                                }}
                              />
                            </Stack>
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </Box>
                )}
              </Box>
            </Paper>
          </Stack>
        )}
      </Container>

      <DarkporeLuxuryFooter variant="books" />
    </Box>
  );
}
