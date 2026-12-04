'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  UserCheck,
  Video,
} from 'lucide-react';
import { BOOK_LAUNCH_CONFIG } from '@/lib/config/bookLaunch';
import {
  addSonObservationNote,
  createManualSonProfile,
  deleteSonObservationNote,
  lookupSonProfile,
  updateSonActionStatus,
  updateSonBasicInfo,
  type HydratedSonProfile,
} from '@/lib/actions/books';
import { PILLAR_LABELS } from '@/lib/books/auditEngine';
import DarkporePillNavbar from '@/app/darkpore/components/DarkporePillNavbar';
import DarkporeLuxuryFooter from '@/app/darkpore/components/DarkporeLuxuryFooter';
import {
  DP_BUTTON_FONT,
  DP_COLORS,
  DP_SERIF_FONT,
  primaryHaloButtonSx,
} from '@/app/darkpore/components/darkporeProTokens';
import OneOnOneCallModal from '../components/OneOnOneCallModal';
import PreorderAndRsvpModal from '../components/PreorderAndRsvpModal';

const STORAGE_KEY = 'darkpore_son_code';

export default function MySonClient() {
  const searchParams = useSearchParams();
  const codeFromUrl = searchParams.get('code');

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<HydratedSonProfile | null>(null);
  const [entryTab, setEntryTab] = useState<'lookup' | 'create'>('lookup');

  // Lookup Form
  const [lookupInput, setLookupInput] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);

  // Manual Create Form
  const [cParentName, setCParentName] = useState('');
  const [cParentRole, setCParentRole] = useState('mother');
  const [cWhatsapp, setCWhatsapp] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cLocation, setCLocation] = useState<'nigeria' | 'diaspora'>('nigeria');
  const [cSonNickname, setCSonNickname] = useState('');
  const [cSonAgeGroup, setCSonAgeGroup] = useState('14_17');
  const [cSonStrengths, setCSonStrengths] = useState('');
  const [cCoreChallenge, setCCoreChallenge] = useState('');
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Inline Edit Son Info
  const [editingInfo, setEditingInfo] = useState(false);
  const [eNickname, setENickname] = useState('');
  const [eAgeGroup, setEAgeGroup] = useState('14_17');
  const [eStrengths, setEStrengths] = useState('');
  const [eChallenge, setEChallenge] = useState('');
  const [savingInfo, setSavingInfo] = useState(false);

  // Observation Note Input
  const [noteText, setNoteText] = useState('');
  const [noteTag, setNoteTag] = useState<'win' | 'friction' | 'conversation' | 'reminder'>('win');
  const [addingNote, setAddingNote] = useState(false);

  // Copy code + Modals
  const [copiedCode, setCopiedCode] = useState(false);
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  const hydrateEditFields = (p: HydratedSonProfile) => {
    setENickname(p.sonNickname);
    setEAgeGroup(p.sonAgeGroup);
    setEStrengths(p.sonStrengths || '');
    setEChallenge(p.coreChallenge || '');
  };

  const loadByQuery = useCallback(async (q: string) => {
    setLoading(true);
    const res = await lookupSonProfile(q);
    if (res.found && res.profile) {
      setProfile(res.profile);
      hydrateEditFields(res.profile);
      try {
        window.localStorage.setItem(STORAGE_KEY, res.profile.accessCode);
      } catch {
        // ignore
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const initialCode =
      codeFromUrl?.trim() ||
      (typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null);
    if (initialCode) {
      loadByQuery(initialCode);
    } else {
      setLoading(false);
    }
  }, [codeFromUrl, loadByQuery]);

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupBusy(true);
    const res = await lookupSonProfile(lookupInput);
    setLookupBusy(false);
    if (!res.found || !res.profile) {
      setLookupError(res.error || 'Profile not found.');
      return;
    }
    setProfile(res.profile);
    hydrateEditFields(res.profile);
    try {
      window.localStorage.setItem(STORAGE_KEY, res.profile.accessCode);
    } catch {
      // ignore
    }
  };

  const handleManualCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreateBusy(true);
    const res = await createManualSonProfile({
      parentName: cParentName,
      parentRole: cParentRole,
      whatsapp: cWhatsapp,
      email: cEmail,
      location: cLocation,
      sonNickname: cSonNickname,
      sonAgeGroup: cSonAgeGroup,
      sonStrengths: cSonStrengths,
      coreChallenge: cCoreChallenge,
    });
    setCreateBusy(false);
    if (!res.success) {
      setCreateError(res.error);
      return;
    }
    setProfile(res.profile);
    hydrateEditFields(res.profile);
    try {
      window.localStorage.setItem(STORAGE_KEY, res.accessCode);
    } catch {
      // ignore
    }
  };

  const handleSaveBasicInfo = async () => {
    if (!profile) return;
    setSavingInfo(true);
    const res = await updateSonBasicInfo({
      accessCode: profile.accessCode,
      sonNickname: eNickname,
      sonAgeGroup: eAgeGroup,
      sonStrengths: eStrengths,
      coreChallenge: eChallenge,
    });
    setSavingInfo(false);
    if (res.success) {
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              sonNickname: res.profile.sonNickname,
              sonAgeGroup: res.profile.sonAgeGroup,
              sonStrengths: res.profile.sonStrengths,
              coreChallenge: res.profile.coreChallenge,
            }
          : prev
      );
      setEditingInfo(false);
    }
  };

  const handleActionStatusChange = async (
    actionId: string,
    status: 'pending' | 'done' | 'trying' | 'blocked'
  ) => {
    if (!profile) return;
    // Optimistic UI update
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            actionPlan: prev.actionPlan.map((a) =>
              a.id === actionId ? { ...a, status } : a
            ),
          }
        : prev
    );
    await updateSonActionStatus({
      accessCode: profile.accessCode,
      actionId,
      status,
    });
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || noteText.trim().length < 3) return;
    setAddingNote(true);
    const res = await addSonObservationNote({
      accessCode: profile.accessCode,
      text: noteText,
      tag: noteTag,
    });
    setAddingNote(false);
    if (res.success) {
      setProfile((prev) => (prev ? { ...prev, notes: res.notes } : prev));
      setNoteText('');
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!profile) return;
    setProfile((prev) =>
      prev ? { ...prev, notes: prev.notes.filter((n) => n.id !== noteId) } : prev
    );
    await deleteSonObservationNote({ accessCode: profile.accessCode, noteId });
  };

  const handleSwitchProfile = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setProfile(null);
    setLookupInput('');
  };

  const ageLabel = (id: string) =>
    BOOK_LAUNCH_CONFIG.sonAgeGroups.find((g) => g.id === id)?.label || id;

  const doneCount = profile
    ? profile.actionPlan.filter((a) => a.status === 'done').length
    : 0;
  const totalActions = profile ? profile.actionPlan.length : 0;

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

      <Container
        maxWidth="lg"
        sx={{
          flex: 1,
          pt: { xs: 17, sm: 20 },
          pb: { xs: 8, md: 11 },
          px: { xs: 2, sm: 3 },
        }}
      >
        {loading ? (
          <Box sx={{ py: 12, textAlign: 'center' }}>
            <CircularProgress sx={{ color: DP_COLORS.emerald }} />
            <Typography sx={{ mt: 2, color: DP_COLORS.inkMuted, fontWeight: 600 }}>
              Loading your son’s private page...
            </Typography>
          </Box>
        ) : !profile ? (
          /* CLEAN ENTRY CARD WHEN NO PROFILE IS OPEN */
          <Box sx={{ maxWidth: 640, mx: 'auto' }}>
            <Box sx={{ textAlign: 'center', mb: 3.5 }}>
              <Chip
                icon={<UserCheck size={14} />}
                label="ONE CALM PAGE FOR YOUR SON"
                sx={{
                  bgcolor: DP_COLORS.emeraldSoft,
                  color: DP_COLORS.emerald,
                  fontWeight: 800,
                  fontSize: '0.72rem',
                  mb: 1.5,
                }}
              />
              <Typography
                component="h1"
                sx={{
                  fontFamily: DP_SERIF_FONT,
                  fontWeight: 700,
                  fontSize: { xs: '1.95rem', sm: '2.55rem' },
                  lineHeight: 1.15,
                  color: DP_COLORS.ink,
                  mb: 1,
                }}
              >
                Manage your son’s growth without messy dashboards.
              </Typography>
              <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.96rem' }}>
                Open an existing profile with your Family Access Code or WhatsApp number—or take the 5-minute Free Audit first.
              </Typography>
            </Box>

            <Paper
              elevation={0}
              sx={{
                borderRadius: '26px',
                bgcolor: '#FFFFFF',
                border: '1px solid #E6DDD0',
                boxShadow: '0 22px 60px rgba(11, 26, 21, 0.08)',
                overflow: 'hidden',
              }}
            >
              <Tabs
                value={entryTab}
                onChange={(_, v) => setEntryTab(v)}
                variant="fullWidth"
                sx={{
                  bgcolor: '#FAF6EE',
                  borderBottom: '1px solid #E6DDD0',
                  '& .MuiTabs-indicator': { bgcolor: DP_COLORS.emerald, height: 3 },
                  '& .MuiTab-root': { fontWeight: 800, textTransform: 'none', py: 1.6 },
                }}
              >
                <Tab value="lookup" icon={<KeyRound size={16} />} iconPosition="start" label="Open Saved Profile" />
                <Tab value="create" icon={<Plus size={16} />} iconPosition="start" label="Create Son Profile" />
              </Tabs>

              <Box sx={{ p: { xs: 2.5, sm: 3.8 } }}>
                {entryTab === 'lookup' ? (
                  <Box component="form" onSubmit={handleLookupSubmit}>
                    {lookupError && (
                      <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>
                        {lookupError}
                      </Alert>
                    )}
                    <TextField
                      label="Family Access Code (e.g. SON-4829) or WhatsApp Number"
                      placeholder="SON-4829 or +234803..."
                      fullWidth
                      required
                      value={lookupInput}
                      onChange={(e) => setLookupInput(e.target.value)}
                      sx={{ mb: 2 }}
                    />
                    <Button
                      type="submit"
                      variant="contained"
                      fullWidth
                      disabled={lookupBusy}
                      endIcon={<ArrowRight size={17} />}
                      sx={{ ...primaryHaloButtonSx }}
                    >
                      {lookupBusy ? <CircularProgress size={20} color="inherit" /> : 'Open My Son Page'}
                    </Button>

                    <Box sx={{ mt: 3, pt: 2.5, borderTop: '1px solid #EFE8DB', textAlign: 'center' }}>
                      <Typography sx={{ fontSize: '0.84rem', color: DP_COLORS.inkMuted, mb: 1.2 }}>
                        Haven’t audited your son yet? Start with the 5-minute diagnostic—it creates his page automatically.
                      </Typography>
                      <Button
                        component={Link}
                        href="/books/audit"
                        startIcon={<Sparkles size={16} />}
                        sx={{ color: DP_COLORS.emerald, fontWeight: 800 }}
                      >
                        Start Free 5-Minute Son Audit →
                      </Button>
                    </Box>
                  </Box>
                ) : (
                  <Box component="form" onSubmit={handleManualCreate}>
                    {createError && (
                      <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>
                        {createError}
                      </Alert>
                    )}
                    <Grid container spacing={1.6}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          label="Your Name"
                          required
                          fullWidth
                          size="small"
                          value={cParentName}
                          onChange={(e) => setCParentName(e.target.value)}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          label="WhatsApp Number"
                          required
                          fullWidth
                          size="small"
                          placeholder="+234 803..."
                          value={cWhatsapp}
                          onChange={(e) => setCWhatsapp(e.target.value)}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          label="Son’s First Name / Nickname"
                          required
                          fullWidth
                          size="small"
                          value={cSonNickname}
                          onChange={(e) => setCSonNickname(e.target.value)}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          select
                          label="Age Bracket"
                          fullWidth
                          size="small"
                          value={cSonAgeGroup}
                          onChange={(e) => setCSonAgeGroup(e.target.value)}
                        >
                          {BOOK_LAUNCH_CONFIG.sonAgeGroups.map((g) => (
                            <MenuItem key={g.id} value={g.id}>
                              {g.label}
                            </MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          select
                          label="Your Role"
                          fullWidth
                          size="small"
                          value={cParentRole}
                          onChange={(e) => setCParentRole(e.target.value)}
                        >
                          <MenuItem value="mother">Mother</MenuItem>
                          <MenuItem value="father">Father</MenuItem>
                          <MenuItem value="guardian">Guardian / Mentor</MenuItem>
                          <MenuItem value="self">Young Man (Self)</MenuItem>
                        </TextField>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          select
                          label="Family Location"
                          fullWidth
                          size="small"
                          value={cLocation}
                          onChange={(e) => setCLocation(e.target.value as 'nigeria' | 'diaspora')}
                        >
                          <MenuItem value="nigeria">Nigeria / Africa</MenuItem>
                          <MenuItem value="diaspora">Diaspora</MenuItem>
                        </TextField>
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <TextField
                          label="Email (Optional)"
                          type="email"
                          fullWidth
                          size="small"
                          value={cEmail}
                          onChange={(e) => setCEmail(e.target.value)}
                        />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <TextField
                          label="His Top Strengths (Optional)"
                          placeholder="e.g., Creative, empathetic, sharp in math"
                          fullWidth
                          size="small"
                          value={cSonStrengths}
                          onChange={(e) => setCSonStrengths(e.target.value)}
                        />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <TextField
                          label="Main Focus Area Right Now (Optional)"
                          placeholder="e.g., Evening screen discipline, opening up during correction"
                          fullWidth
                          size="small"
                          value={cCoreChallenge}
                          onChange={(e) => setCCoreChallenge(e.target.value)}
                        />
                      </Grid>
                    </Grid>
                    <Button
                      type="submit"
                      variant="contained"
                      fullWidth
                      disabled={createBusy}
                      sx={{ ...primaryHaloButtonSx, mt: 2.4 }}
                    >
                      {createBusy ? <CircularProgress size={20} color="inherit" /> : 'Create My Son Page'}
                    </Button>
                  </Box>
                )}
              </Box>
            </Paper>
          </Box>
        ) : (
          /* LOADED SINGLE "MY SON" MANAGEMENT WORKSPACE */
          <Stack spacing={3}>
            {/* Top Executive Summary Card */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2.5, sm: 3.8 },
                borderRadius: '28px',
                bgcolor: DP_COLORS.deepForest,
                color: '#FAF7F1',
                border: `1.5px solid ${DP_COLORS.deepForestBorder}`,
                boxShadow: '0 22px 64px rgba(11, 26, 21, 0.22)',
              }}
            >
              <Stack
                direction={{ xs: 'column', md: 'row' }}
                spacing={2.5}
                sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' } }}
              >
                <Box>
                  <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
                    <Chip
                      label={`Code: ${profile.accessCode}`}
                      size="small"
                      onClick={() => {
                        navigator.clipboard?.writeText(profile.accessCode);
                        setCopiedCode(true);
                        window.setTimeout(() => setCopiedCode(false), 1800);
                      }}
                      icon={copiedCode ? <Check size={13} color="#065F46" /> : <Copy size={13} color="#065F46" />}
                      sx={{
                        bgcolor: DP_COLORS.goldSoft,
                        color: '#5C3C04',
                        fontWeight: 900,
                        letterSpacing: '0.06em',
                        cursor: 'pointer',
                      }}
                    />
                    <Chip
                      label={ageLabel(profile.sonAgeGroup)}
                      size="small"
                      sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#FAF7F1', fontWeight: 700 }}
                    />
                    <Button
                      size="small"
                      startIcon={<LogOut size={13} />}
                      onClick={handleSwitchProfile}
                      sx={{ color: 'rgba(250,247,241,0.65)', fontSize: '0.74rem', minWidth: 0 }}
                    >
                      Switch
                    </Button>
                  </Stack>

                  <Typography
                    component="h1"
                    sx={{
                      fontFamily: DP_SERIF_FONT,
                      fontWeight: 700,
                      fontSize: { xs: '1.85rem', sm: '2.45rem' },
                      lineHeight: 1.12,
                    }}
                  >
                    {profile.sonNickname}’s Growth Plan
                  </Typography>
                  <Typography sx={{ color: 'rgba(250,247,241,0.72)', fontSize: '0.88rem', mt: 0.5 }}>
                    Managed by {profile.parentName} · {doneCount} of {totalActions} weekly habits completed
                  </Typography>
                </Box>

                <Stack direction="row" spacing={1.2} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  <Button
                    component={Link}
                    href={`/books/audit?code=${profile.accessCode}`}
                    variant="outlined"
                    startIcon={<RefreshCw size={15} />}
                    sx={{
                      borderRadius: '12px',
                      borderColor: 'rgba(255,255,255,0.28)',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', borderColor: '#FFFFFF' },
                    }}
                  >
                    {profile.scores ? 'Re-Audit' : 'Take 5-Min Audit'}
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<Video size={16} />}
                    onClick={() => setCallModalOpen(true)}
                    sx={{
                      borderRadius: '12px',
                      bgcolor: DP_COLORS.goldBright,
                      color: '#0B1A15',
                      fontFamily: DP_BUTTON_FONT,
                      fontWeight: 800,
                      '&:hover': { bgcolor: '#F3BE47' },
                    }}
                  >
                    Book 1-on-1 Call
                  </Button>
                </Stack>
              </Stack>
            </Paper>

            <Grid container spacing={3}>
              {/* LEFT COLUMN: SON PROFILE INFO + 7-DAY HABITS + PRIVATE NOTES */}
              <Grid size={{ xs: 12, lg: 7 }}>
                <Stack spacing={3}>
                  {/* 1. Son's Editable Info Card */}
                  <Paper elevation={0} sx={{ p: { xs: 2.5, sm: 3.2 }, borderRadius: '24px', bgcolor: '#FFFFFF', border: '1px solid #E6DDD0' }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography sx={{ fontSize: '0.74rem', fontWeight: 800, color: DP_COLORS.emerald, letterSpacing: '0.12em' }}>
                        SON INFORMATION
                      </Typography>
                      {!editingInfo ? (
                        <Button
                          size="small"
                          startIcon={<Edit3 size={14} />}
                          onClick={() => setEditingInfo(true)}
                          sx={{ color: DP_COLORS.ink, fontWeight: 700 }}
                        >
                          Edit Info
                        </Button>
                      ) : (
                        <Stack direction="row" spacing={1}>
                          <Button size="small" onClick={() => setEditingInfo(false)} sx={{ color: DP_COLORS.inkMuted }}>
                            Cancel
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            disabled={savingInfo}
                            startIcon={<Save size={14} />}
                            onClick={handleSaveBasicInfo}
                            sx={{ bgcolor: DP_COLORS.emerald, borderRadius: '10px', fontWeight: 800 }}
                          >
                            Save
                          </Button>
                        </Stack>
                      )}
                    </Stack>

                    {editingInfo ? (
                      <Grid container spacing={1.6}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            label="Name / Nickname"
                            size="small"
                            fullWidth
                            value={eNickname}
                            onChange={(e) => setENickname(e.target.value)}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            select
                            label="Age Bracket"
                            size="small"
                            fullWidth
                            value={eAgeGroup}
                            onChange={(e) => setEAgeGroup(e.target.value)}
                          >
                            {BOOK_LAUNCH_CONFIG.sonAgeGroups.map((g) => (
                              <MenuItem key={g.id} value={g.id}>
                                {g.label}
                              </MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                          <TextField
                            label="Strengths & Gifts"
                            size="small"
                            fullWidth
                            value={eStrengths}
                            onChange={(e) => setEStrengths(e.target.value)}
                          />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                          <TextField
                            label="Primary Growth Focus"
                            size="small"
                            fullWidth
                            multiline
                            minRows={2}
                            value={eChallenge}
                            onChange={(e) => setEChallenge(e.target.value)}
                          />
                        </Grid>
                      </Grid>
                    ) : (
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: DP_COLORS.inkSubtle }}>
                            STRENGTHS &amp; GIFTS
                          </Typography>
                          <Typography sx={{ fontSize: '0.92rem', color: DP_COLORS.ink, mt: 0.35, lineHeight: 1.5 }}>
                            {profile.sonStrengths || 'Tap “Edit Info” to note what he excels at and enjoys.'}
                          </Typography>
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: DP_COLORS.inkSubtle }}>
                            PRIMARY FOCUS RIGHT NOW
                          </Typography>
                          <Typography sx={{ fontSize: '0.92rem', color: DP_COLORS.ink, mt: 0.35, lineHeight: 1.5 }}>
                            {profile.coreChallenge || 'Tap “Edit Info” or run the 5-minute Audit to define his key focus.'}
                          </Typography>
                        </Grid>
                      </Grid>
                    )}
                  </Paper>

                  {/* 2. 7-Day Parent–Son Micro-Action Checklist */}
                  <Paper elevation={0} sx={{ p: { xs: 2.5, sm: 3.2 }, borderRadius: '24px', bgcolor: '#FFFFFF', border: '1px solid #E6DDD0' }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Box>
                        <Typography sx={{ fontSize: '0.74rem', fontWeight: 800, color: DP_COLORS.emerald, letterSpacing: '0.12em' }}>
                          7-DAY PARENT–SON CHECKLIST
                        </Typography>
                        <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: '1.3rem', color: DP_COLORS.ink }}>
                          Weekly micro-actions with {profile.sonNickname}
                        </Typography>
                      </Box>
                      <Chip
                        label={`${doneCount}/${totalActions} done`}
                        size="small"
                        sx={{ bgcolor: DP_COLORS.emeraldSoft, color: DP_COLORS.emerald, fontWeight: 900 }}
                      />
                    </Stack>

                    <Stack spacing={1.5}>
                      {profile.actionPlan.map((act) => (
                        <Box
                          key={act.id}
                          sx={{
                            p: 2,
                            borderRadius: '18px',
                            bgcolor: act.status === 'done' ? '#F3FCF6' : '#FAF8F3',
                            border:
                              act.status === 'done'
                                ? `1.5px solid ${DP_COLORS.emeraldBorder}`
                                : '1px solid #E8DFCE',
                          }}
                        >
                          <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.75 }}>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                              <Chip
                                label={act.dayLabel}
                                size="small"
                                sx={{ bgcolor: '#FFFFFF', border: '1px solid #E2D9CB', fontWeight: 800, fontSize: '0.7rem' }}
                              />
                              <Typography sx={{ fontWeight: 800, fontSize: '0.94rem', color: DP_COLORS.ink }}>
                                {act.title}
                              </Typography>
                            </Stack>
                          </Stack>
                          <Typography sx={{ fontSize: '0.84rem', color: DP_COLORS.inkMuted, lineHeight: 1.55, mb: 1.4 }}>
                            {act.detail}
                          </Typography>

                          <Stack direction="row" spacing={0.8} useFlexGap sx={{ flexWrap: 'wrap' }}>
                            {(
                              [
                                { k: 'done', label: '✓ Did it', activeBg: DP_COLORS.emerald, activeColor: '#FFF' },
                                { k: 'trying', label: 'Still working', activeBg: DP_COLORS.goldSoft, activeColor: '#7C5104' },
                                { k: 'blocked', label: 'Hit resistance', activeBg: '#FEE2E2', activeColor: '#991B1B' },
                              ] as const
                            ).map((opt) => {
                              const isCurrent = act.status === opt.k;
                              return (
                                <Button
                                  key={opt.k}
                                  size="small"
                                  onClick={() => handleActionStatusChange(act.id, opt.k)}
                                  sx={{
                                    borderRadius: '999px',
                                    px: 1.5,
                                    py: 0.35,
                                    fontSize: '0.74rem',
                                    fontWeight: 800,
                                    bgcolor: isCurrent ? opt.activeBg : '#FFFFFF',
                                    color: isCurrent ? opt.activeColor : DP_COLORS.inkMuted,
                                    border: isCurrent ? '1px solid transparent' : '1px solid #DED5C5',
                                    '&:hover': { bgcolor: opt.activeBg, color: opt.activeColor },
                                  }}
                                >
                                  {opt.label}
                                </Button>
                              );
                            })}
                          </Stack>
                        </Box>
                      ))}
                    </Stack>
                  </Paper>

                  {/* 3. Private Parent Observation Log */}
                  <Paper elevation={0} sx={{ p: { xs: 2.5, sm: 3.2 }, borderRadius: '24px', bgcolor: '#FFFFFF', border: '1px solid #E6DDD0' }}>
                    <Typography sx={{ fontSize: '0.74rem', fontWeight: 800, color: '#8A5B06', letterSpacing: '0.12em', mb: 0.5 }}>
                      PRIVATE PARENT LOG
                    </Typography>
                    <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: '1.28rem', color: DP_COLORS.ink, mb: 2 }}>
                      Wins, conversations &amp; moments to remember
                    </Typography>

                    <Box component="form" onSubmit={handleAddNote} sx={{ mb: 2.5 }}>
                      <TextField
                        multiline
                        minRows={2}
                        fullWidth
                        size="small"
                        placeholder={`e.g., “${profile.sonNickname} put his phone down at 9:30 PM without a reminder tonight...”`}
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        sx={{ mb: 1.2 }}
                      />
                      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                        <Stack direction="row" spacing={0.7}>
                          {(['win', 'conversation', 'friction', 'reminder'] as const).map((t) => (
                            <Chip
                              key={t}
                              label={t}
                              size="small"
                              onClick={() => setNoteTag(t)}
                              sx={{
                                textTransform: 'capitalize',
                                fontWeight: 800,
                                bgcolor: noteTag === t ? DP_COLORS.emerald : '#F5F0E6',
                                color: noteTag === t ? '#FFFFFF' : DP_COLORS.inkMuted,
                              }}
                            />
                          ))}
                        </Stack>
                        <Button
                          type="submit"
                          variant="contained"
                          size="small"
                          disabled={addingNote || noteText.trim().length < 3}
                          startIcon={<Plus size={15} />}
                          sx={{ bgcolor: DP_COLORS.emerald, borderRadius: '10px', px: 2, fontWeight: 800 }}
                        >
                          Log Entry
                        </Button>
                      </Stack>
                    </Box>

                    {profile.notes.length === 0 ? (
                      <Typography sx={{ fontSize: '0.84rem', color: DP_COLORS.inkSubtle, fontStyle: 'italic' }}>
                        No private notes yet. Capture one small win or honest observation this week.
                      </Typography>
                    ) : (
                      <Stack spacing={1.2}>
                        {profile.notes.map((n) => (
                          <Box
                            key={n.id}
                            sx={{
                              p: 1.6,
                              borderRadius: '14px',
                              bgcolor: '#FAF8F3',
                              border: '1px solid #EAE1D2',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              gap: 1,
                            }}
                          >
                            <Box>
                              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
                                <Chip
                                  label={n.tag}
                                  size="small"
                                  sx={{
                                    height: 20,
                                    fontSize: '0.66rem',
                                    fontWeight: 800,
                                    textTransform: 'uppercase',
                                    bgcolor: n.tag === 'win' ? DP_COLORS.emeraldSoft : DP_COLORS.goldSoft,
                                    color: n.tag === 'win' ? DP_COLORS.emerald : '#8A5B06',
                                  }}
                                />
                                <Typography sx={{ fontSize: '0.72rem', color: DP_COLORS.inkSubtle }}>
                                  {new Date(n.createdAt).toLocaleDateString()}
                                </Typography>
                              </Stack>
                              <Typography sx={{ fontSize: '0.88rem', color: DP_COLORS.ink, lineHeight: 1.55 }}>
                                {n.text}
                              </Typography>
                            </Box>
                            <IconButton
                              size="small"
                              aria-label="Delete note"
                              onClick={() => handleDeleteNote(n.id)}
                              sx={{ color: DP_COLORS.inkSubtle }}
                            >
                              <Trash2 size={14} />
                            </IconButton>
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </Paper>
                </Stack>
              </Grid>

              {/* RIGHT COLUMN: 5-PILLAR SCORE + CHAPTERS + CALL/BOOK STATUS */}
              <Grid size={{ xs: 12, lg: 5 }}>
                <Stack spacing={3}>
                  {/* 5-Pillar Readiness Score */}
                  <Paper elevation={0} sx={{ p: 3, borderRadius: '24px', bgcolor: '#FFFFFF', border: '1px solid #E6DDD0' }}>
                    <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: DP_COLORS.emerald, letterSpacing: '0.12em', mb: 1 }}>
                      LATEST 5-PILLAR READINESS SCORE
                    </Typography>

                    {profile.scores ? (
                      <>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', mb: 1.8 }}>
                          <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 800, fontSize: '2.4rem', color: DP_COLORS.ink }}>
                            {profile.scores.overall}
                          </Typography>
                          <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.85rem' }}>
                            / 100 overall
                          </Typography>
                        </Stack>

                        <Stack spacing={1.3} sx={{ mb: 2 }}>
                          {(Object.keys(PILLAR_LABELS) as Array<keyof typeof PILLAR_LABELS>).map((key) => {
                            const val = profile.scores![key];
                            const col = val >= 70 ? '#065F46' : val >= 52 ? '#C68B17' : '#DC2626';
                            return (
                              <Box key={key}>
                                <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.35 }}>
                                  <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: DP_COLORS.ink }}>
                                    {PILLAR_LABELS[key]}
                                  </Typography>
                                  <Typography sx={{ fontSize: '0.8rem', fontWeight: 900, color: col }}>
                                    {val}%
                                  </Typography>
                                </Stack>
                                <Box sx={{ height: 6.5, borderRadius: 99, bgcolor: '#F3ECE0', overflow: 'hidden' }}>
                                  <Box sx={{ width: `${val}%`, height: '100%', bgcolor: col, borderRadius: 99 }} />
                                </Box>
                              </Box>
                            );
                          })}
                        </Stack>

                        {profile.mirrorSummary && (
                          <Typography sx={{ fontSize: '0.82rem', color: DP_COLORS.inkMuted, lineHeight: 1.6, pt: 1.5, borderTop: '1px solid #EFE8DB' }}>
                            {profile.mirrorSummary}
                          </Typography>
                        )}
                      </>
                    ) : (
                      <Box sx={{ py: 1 }}>
                        <Typography sx={{ fontSize: '0.88rem', color: DP_COLORS.inkMuted, lineHeight: 1.6, mb: 2 }}>
                          Run the 5-minute Parent–Son Audit to unlock {profile.sonNickname}’s 5-pillar readiness scores and custom chapter recommendations.
                        </Typography>
                        <Button
                          component={Link}
                          href={`/books/audit?code=${profile.accessCode}`}
                          variant="contained"
                          startIcon={<Sparkles size={15} />}
                          sx={{ bgcolor: DP_COLORS.emerald, borderRadius: '12px', fontWeight: 800 }}
                        >
                          Take Free Son Audit
                        </Button>
                      </Box>
                    )}
                  </Paper>

                  {/* Prescribed Chapters */}
                  {profile.prescribedChapters.length > 0 && (
                    <Paper elevation={0} sx={{ p: 3, borderRadius: '24px', bgcolor: '#FAF6EC', border: '1px solid #E6DAC4' }}>
                      <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: '#8A5B06', letterSpacing: '0.12em', mb: 1.5 }}>
                        CHAPTERS TO READ FIRST
                      </Typography>
                      <Stack spacing={1.4}>
                        {profile.prescribedChapters.map((ch) => (
                          <Box key={ch.chapter} sx={{ p: 1.6, borderRadius: '14px', bgcolor: '#FFFFFF', border: '1px solid #EAE1D1' }}>
                            <Typography sx={{ fontSize: '0.7rem', fontWeight: 800, color: DP_COLORS.emerald }}>
                              {ch.chapter.toUpperCase()}
                            </Typography>
                            <Typography sx={{ fontWeight: 800, fontSize: '0.9rem', color: DP_COLORS.ink, mb: 0.25 }}>
                              {ch.title}
                            </Typography>
                            <Typography sx={{ fontSize: '0.78rem', color: DP_COLORS.inkMuted, lineHeight: 1.5 }}>
                              {ch.why}
                            </Typography>
                          </Box>
                        ))}
                      </Stack>
                    </Paper>
                  )}

                  {/* Linked 1-on-1 Calls & Book Pre-Order Status */}
                  <Paper elevation={0} sx={{ p: 3, borderRadius: '24px', bgcolor: '#FFFFFF', border: '1px solid #E6DDD0' }}>
                    <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: DP_COLORS.emerald, letterSpacing: '0.12em', mb: 1.5 }}>
                      BOOK &amp; 1-ON-1 CALL STATUS
                    </Typography>

                    {profile.linkedBookings.length > 0 && (
                      <Stack spacing={1} sx={{ mb: 2 }}>
                        {profile.linkedBookings.map((b) => (
                          <Box key={b.id} sx={{ p: 1.4, borderRadius: '12px', bgcolor: DP_COLORS.emeraldSoft, border: `1px solid ${DP_COLORS.emeraldBorder}` }}>
                            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                              <Typography sx={{ fontSize: '0.8rem', fontWeight: 800, color: DP_COLORS.emerald }}>
                                1-on-1 Call · {b.slotLabel}
                              </Typography>
                              <Chip label={b.status} size="small" sx={{ height: 20, fontSize: '0.66rem', fontWeight: 800, textTransform: 'uppercase' }} />
                            </Stack>
                          </Box>
                        ))}
                      </Stack>
                    )}

                    {profile.linkedPreorders.length > 0 && (
                      <Stack spacing={1} sx={{ mb: 2 }}>
                        {profile.linkedPreorders.map((p) => (
                          <Box key={p.id} sx={{ p: 1.4, borderRadius: '12px', bgcolor: DP_COLORS.goldSoft, border: `1px solid ${DP_COLORS.goldBorder}` }}>
                            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                              <Typography sx={{ fontSize: '0.8rem', fontWeight: 800, color: '#7D5104' }}>
                                Book Reserved · {p.quantity} {p.quantity === 1 ? 'copy' : 'copies'} (₦{p.totalAmountNgn.toLocaleString()})
                              </Typography>
                              <CheckCircle2 size={15} color="#7D5104" />
                            </Stack>
                          </Box>
                        ))}
                      </Stack>
                    )}

                    <Stack spacing={1.2}>
                      <Button
                        variant="contained"
                        fullWidth
                        startIcon={<BookOpen size={16} />}
                        onClick={() => setOrderModalOpen(true)}
                        sx={{ bgcolor: DP_COLORS.emerald, borderRadius: '12px', py: 1.1, fontWeight: 800 }}
                      >
                        Pre-Order Handbook (₦9,999)
                      </Button>
                      <Button
                        variant="outlined"
                        fullWidth
                        startIcon={<Calendar size={16} />}
                        onClick={() => setCallModalOpen(true)}
                        sx={{ borderColor: '#D6CCB9', color: DP_COLORS.ink, borderRadius: '12px', py: 1.05, fontWeight: 800 }}
                      >
                        Request 1-on-1 Clarity Call
                      </Button>
                    </Stack>
                  </Paper>
                </Stack>
              </Grid>
            </Grid>
          </Stack>
        )}
      </Container>

      <DarkporeLuxuryFooter variant="books" />

      <OneOnOneCallModal
        open={callModalOpen}
        onClose={() => setCallModalOpen(false)}
        defaultParentName={profile?.parentName}
        defaultEmail={profile?.email || ''}
        defaultWhatsapp={profile?.whatsapp || ''}
        defaultSonAgeGroup={profile?.sonAgeGroup || '14_17'}
        attachedAuditCode={profile?.accessCode}
        attachedAuditSummary={profile?.mirrorSummary || undefined}
      />

      <PreorderAndRsvpModal
        open={orderModalOpen}
        initialTab="preorder"
        referralSource="my_son_page"
        onClose={() => setOrderModalOpen(false)}
      />
    </Box>
  );
}
