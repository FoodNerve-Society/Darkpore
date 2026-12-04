'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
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
  TextField,
  Typography,
} from '@mui/material';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Mic,
  MicOff,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Video,
} from 'lucide-react';
import { BOOK_LAUNCH_CONFIG } from '@/lib/config/bookLaunch';
import {
  completeParentSonAudit,
  getAuditReflection,
  saveSonProfileFromAudit,
} from '@/lib/actions/books';
import {
  OUTCOME_META,
  PILLAR_LABELS,
  type AuditSynthesisResult,
  type AuditTurn,
} from '@/lib/books/auditEngine';
import {
  DP_BUTTON_FONT,
  DP_COLORS,
  DP_SERIF_FONT,
  primaryHaloButtonSx,
} from '@/app/darkpore/components/darkporeProTokens';
import OneOnOneCallModal from '../components/OneOnOneCallModal';
import PreorderAndRsvpModal from '../components/PreorderAndRsvpModal';

interface StagePromptConfig {
  stage: number;
  title: string;
  question: (son: string) => string;
  placeholder: string;
  quickStarters: string[];
}

const AUDIT_STAGES: StagePromptConfig[] = [
  {
    stage: 1,
    title: 'Daily Rhythm & Screens',
    question: (son) =>
      `Walk me through a typical weekday evening for ${son}. How does he handle routines, school/work effort, chores, and phone or gaming time?`,
    placeholder: 'Type or tap the mic to share how his evenings usually go...',
    quickStarters: [
      'He spends 3–4 hours on his phone every evening and delays homework.',
      'He does what is asked when supervised, but coasts when left alone.',
      'Good routine overall, just struggles to stay consistent on weekends.',
    ],
  },
  {
    stage: 2,
    title: 'Correction & Triggers',
    question: (son) =>
      `When you try to correct ${son} or enforce a boundary, what usually happens—and what approaches have you tried that did not stick?`,
    placeholder: 'e.g., He shuts down quietly, argues back, promises to change then forgets...',
    quickStarters: [
      'He shuts down silently for hours the moment I raise any concern.',
      'We end up arguing, and taking his phone only makes him resentful.',
      'He apologizes quickly in the moment, then repeats the exact habit next day.',
    ],
  },
  {
    stage: 3,
    title: 'Peers, Drive & Mentors',
    question: (son) =>
      `Who has the loudest influence on ${son} right now (friends, online creators, older men), and how strong is his inner drive without someone pushing him?`,
    placeholder: 'Share honestly about his circle, role models, and personal drive...',
    quickStarters: [
      'He is bright but rarely pushes himself unless someone stands over him.',
      'I worry about his friend group and the shortcut mindset online.',
      'He lacks an older male mentor outside the home he genuinely respects.',
    ],
  },
  {
    stage: 4,
    title: 'Your 90-Day Hope',
    question: (son) =>
      `Last question before I score his 5 pillars: If one clear change happened in ${son} over the next 90 days that would give you real peace of mind, what would it be?`,
    placeholder: 'Tell us the #1 shift you want to see in him...',
    quickStarters: [
      'Calm communication where he opens up without feeling attacked.',
      'Real self-discipline with screens, studies, and household responsibility.',
      'Clear sense of purpose, grit, and healthier friendships.',
    ],
  },
];

const PARENT_ROLES = [
  { id: 'mother', label: 'Mother' },
  { id: 'father', label: 'Father' },
  { id: 'guardian', label: 'Guardian / Mentor' },
  { id: 'self', label: 'Young Man (Self)' },
];

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export default function AuditClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialFocus = searchParams.get('focus') || undefined;
  const existingCodeParam = searchParams.get('code') || undefined;

  // Stage 0 = Setup, 1..4 = Conversational Questions, 5 = Synthesizing/Result
  const [stage, setStage] = useState<number>(0);
  const [parentRole, setParentRole] = useState('mother');
  const [sonNickname, setSonNickname] = useState('');
  const [sonAgeGroup, setSonAgeGroup] = useState('14_17');
  const [location, setLocation] = useState<'nigeria' | 'diaspora'>('nigeria');

  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<AuditTurn[]>([]);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice Dictation
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Final Synthesis Result
  const [result, setResult] = useState<AuditSynthesisResult | null>(null);

  // Save to My Son Page state
  const [saveParentName, setSaveParentName] = useState('');
  const [saveWhatsapp, setSaveWhatsapp] = useState('');
  const [saveEmail, setSaveEmail] = useState('');
  const [saveStrengths, setSaveStrengths] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedCode, setSavedCode] = useState<string | null>(existingCodeParam || null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Modals on Result Screen
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, thinking, stage]);

  const stopVoice = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListening(false);
  };

  const toggleVoice = () => {
    if (isListening) {
      stopVoice();
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice dictation is not supported on this browser—feel free to type below.');
      return;
    }
    setError(null);
    const rec = new SpeechRec();
    rec.lang = 'en-NG';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0]?.transcript || '';
      }
      if (transcript.trim()) {
        setDraft((prev) => (prev ? `${prev} ${transcript.trim()}` : transcript.trim()));
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleStartConversation = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = sonNickname.trim() || (parentRole === 'self' ? 'Myself' : 'My Son');
    setSonNickname(cleanedName);
    setError(null);
    setTurns([
      {
        role: 'guide',
        stage: 1,
        text: AUDIT_STAGES[0].question(cleanedName),
      },
    ]);
    setStage(1);
  };

  const handleSendStageAnswer = async (overrideText?: string) => {
    const text = (overrideText ?? draft).trim();
    if (text.length < 8) {
      setError('Share at least one short sentence so the diagnostic is truly tailored to him.');
      return;
    }
    stopVoice();
    setError(null);
    setDraft('');

    const currentStage = stage;
    const nextAnswers = { ...answers, [currentStage]: text };
    setAnswers(nextAnswers);
    const updatedTurns: AuditTurn[] = [...turns, { role: 'parent', stage: currentStage, text }];
    setTurns(updatedTurns);
    setThinking(true);

    if (currentStage < 4) {
      const { reflection } = await getAuditReflection({
        stage: currentStage,
        sonNickname,
        sonAgeGroup,
        parentAnswer: text,
      });
      const nextStage = currentStage + 1;
      const nextQuestion = AUDIT_STAGES[nextStage - 1].question(sonNickname);
      setTurns([
        ...updatedTurns,
        { role: 'guide', stage: nextStage, text: `${reflection}\n\n${nextQuestion}` },
      ]);
      setStage(nextStage);
      setThinking(false);
      return;
    }

    // Final stage -> Synthesize 5-pillar scores & 7-day plan
    const res = await completeParentSonAudit({
      parentRole,
      sonNickname,
      sonAgeGroup,
      location,
      initialFocus,
      dailyHabitsAnswer: nextAnswers[1] || '',
      correctionAnswer: nextAnswers[2] || '',
      peerAndDriveAnswer: nextAnswers[3] || '',
      biggestWishAnswer: nextAnswers[4] || text,
    });

    setThinking(false);
    if (res.success === false) {
      setError(res.error);
      return;
    }

    setResult(res.result);
    setStage(5);
  };

  const handleSaveToMySon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result) return;
    setSaveError(null);
    setSavingProfile(true);

    const saved = await saveSonProfileFromAudit({
      existingAccessCode: existingCodeParam,
      parentName: saveParentName,
      parentRole,
      whatsapp: saveWhatsapp,
      email: saveEmail,
      location,
      sonNickname,
      sonAgeGroup,
      sonStrengths: saveStrengths,
      coreChallenge: answers[4] || answers[1],
      synthesis: result,
      transcript: turns,
    });

    setSavingProfile(false);
    if (!saved.success) {
      setSaveError(saved.error);
      return;
    }

    setSavedCode(saved.accessCode);
    try {
      window.localStorage.setItem('darkpore_son_code', saved.accessCode);
    } catch {
      // ignore storage errors
    }
  };

  const handleShareWhatsAppCard = () => {
    if (!result) return;
    const text = `I just took the 5-minute Parent–Son Readiness Audit for The Boy-Child Handbook (${result.scores.overall}/100 overall · focus: ${result.weakestPillar}). Every parent raising a boy should try it: ${BOOK_LAUNCH_CONFIG.publicShareBaseUrl}/audit`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const currentStageConfig = AUDIT_STAGES[Math.min(Math.max(stage - 1, 0), 3)];
  const outcomeMeta = result ? OUTCOME_META[result.outcomePath] : null;

  return (
    <Box
      sx={{
        minHeight: '100svh',
        bgcolor: DP_COLORS.canvas,
        backgroundImage: 'radial-gradient(circle, rgba(6, 95, 70, 0.05) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
        color: DP_COLORS.ink,
        pb: 8,
      }}
    >
      {/* Clean Distraction-Free Audit Top Bar */}
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          bgcolor: 'rgba(250, 247, 241, 0.9)',
          backdropFilter: 'blur(18px)',
          borderBottom: '1px solid rgba(22, 33, 29, 0.08)',
          py: 1.4,
          px: { xs: 2, sm: 3 },
        }}
      >
        <Container maxWidth="md" disableGutters>
          <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Button
              component={Link}
              href="/books"
              startIcon={<ArrowLeft size={16} />}
              sx={{ color: DP_COLORS.ink, fontWeight: 700, borderRadius: '999px', px: 1.5 }}
            >
              Books
            </Button>

            <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center' }}>
              {[0, 1, 2, 3, 4, 5].map((dot) => (
                <Box
                  key={dot}
                  sx={{
                    width: stage === dot ? 24 : 8,
                    height: 8,
                    borderRadius: 99,
                    bgcolor:
                      dot < stage
                        ? DP_COLORS.emerald
                        : dot === stage
                          ? DP_COLORS.goldBright
                          : 'rgba(22,33,29,0.16)',
                    transition: 'all 0.25s ease',
                  }}
                />
              ))}
            </Stack>

            <Button
              component={Link}
              href="/books/my-son"
              startIcon={<UserCheck size={15} />}
              sx={{
                color: DP_COLORS.emerald,
                bgcolor: DP_COLORS.emeraldSoft,
                fontWeight: 800,
                fontSize: '0.78rem',
                borderRadius: '999px',
                px: 1.8,
              }}
            >
              My Son
            </Button>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="md" sx={{ pt: { xs: 3.5, sm: 5 }, px: { xs: 2, sm: 3 } }}>
        {error && (
          <Alert severity="warning" onClose={() => setError(null)} sx={{ mb: 2.5, borderRadius: '14px' }}>
            {error}
          </Alert>
        )}

        {/* STAGE 0: QUICK CONTEXT SETUP */}
        {stage === 0 && (
          <Paper
            elevation={0}
            component="form"
            onSubmit={handleStartConversation}
            sx={{
              p: { xs: 2.8, sm: 4.5 },
              borderRadius: '28px',
              bgcolor: '#FFFFFF',
              border: '1px solid #E6DDD0',
              boxShadow: '0 22px 60px rgba(11, 26, 21, 0.08)',
            }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
              <Sparkles size={16} color={DP_COLORS.emerald} />
              <Typography sx={{ fontSize: '0.74rem', fontWeight: 800, color: DP_COLORS.emerald, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                5-Minute Parent–Son Readiness Audit
              </Typography>
            </Stack>

            <Typography
              component="h1"
              sx={{
                fontFamily: DP_SERIF_FONT,
                fontWeight: 700,
                fontSize: { xs: '1.8rem', sm: '2.45rem' },
                lineHeight: 1.15,
                color: DP_COLORS.ink,
                mb: 1.2,
              }}
            >
              Let’s get an honest picture of where your son stands today.
            </Typography>
            <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.96rem', lineHeight: 1.65, mb: 3 }}>
              Answer 4 calm questions by voice or text. You’ll leave with his <strong>5-Pillar Readiness Score</strong>, prescribed book chapters, and a <strong>7-day parent–son action plan</strong> you can save to one private page.
            </Typography>

            <Stack spacing={2.4}>
              {/* Parent Role */}
              <Box>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 800, color: DP_COLORS.inkMuted, mb: 1, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                  1. Who is taking this audit?
                </Typography>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {PARENT_ROLES.map((r) => {
                    const active = parentRole === r.id;
                    return (
                      <Chip
                        key={r.id}
                        label={r.label}
                        onClick={() => setParentRole(r.id)}
                        sx={{
                          px: 1,
                          py: 2.2,
                          fontWeight: 800,
                          borderRadius: '12px',
                          bgcolor: active ? DP_COLORS.emerald : '#F7F3EA',
                          color: active ? '#FFFFFF' : DP_COLORS.ink,
                          border: active ? `1.5px solid ${DP_COLORS.emerald}` : '1px solid #E2D9CB',
                          '&:hover': { bgcolor: active ? '#044735' : '#EFE8DB' },
                        }}
                      />
                    );
                  })}
                </Stack>
              </Box>

              {/* Son Name + Age */}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label={parentRole === 'self' ? 'Your First Name' : 'Son’s First Name or Nickname'}
                    placeholder="e.g., Tobi, David, Junior..."
                    required
                    fullWidth
                    value={sonNickname}
                    onChange={(e) => setSonNickname(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    select
                    label="Age Bracket"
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
                </Grid>
              </Grid>

              {/* Location */}
              <Box>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 800, color: DP_COLORS.inkMuted, mb: 1, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                  3. Where is your family based?
                </Typography>
                <Stack direction="row" spacing={1.2}>
                  {[
                    { id: 'nigeria' as const, label: 'Nigeria / Africa' },
                    { id: 'diaspora' as const, label: 'Diaspora (UK / US / Canada / Europe)' },
                  ].map((loc) => {
                    const active = location === loc.id;
                    return (
                      <Chip
                        key={loc.id}
                        label={loc.label}
                        onClick={() => setLocation(loc.id)}
                        sx={{
                          py: 2.2,
                          fontWeight: 800,
                          borderRadius: '12px',
                          bgcolor: active ? DP_COLORS.goldSoft : '#F7F3EA',
                          color: active ? '#7D5104' : DP_COLORS.ink,
                          border: active ? `1.5px solid ${DP_COLORS.gold}` : '1px solid #E2D9CB',
                        }}
                      />
                    );
                  })}
                </Stack>
              </Box>
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center', mt: 3.5 }}>
              <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center', color: DP_COLORS.inkMuted, fontSize: '0.8rem' }}>
                <ShieldCheck size={16} color={DP_COLORS.emerald} />
                <span>Private &amp; confidential · No judgment, no spam</span>
              </Stack>
              <Button
                type="submit"
                variant="contained"
                endIcon={<ArrowRight size={17} />}
                sx={{ ...primaryHaloButtonSx, width: { xs: '100%', sm: 'auto' } }}
              >
                Begin Stage 1 of 4
              </Button>
            </Stack>
          </Paper>
        )}

        {/* STAGES 1–4: CONVERSATIONAL VOICE / TEXT ROOM */}
        {stage >= 1 && stage <= 4 && (
          <Box>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2, sm: 3.5 },
                borderRadius: '26px',
                bgcolor: '#FFFFFF',
                border: '1px solid #E6DDD0',
                boxShadow: '0 20px 56px rgba(11, 26, 21, 0.08)',
              }}
            >
              {/* Stage Badge */}
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', pb: 2, mb: 2.5, borderBottom: '1px solid #EFE8DB' }}>
                <Box>
                  <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: DP_COLORS.emerald, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                    Stage {stage} of 4 · {currentStageConfig.title}
                  </Typography>
                  <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: '1.2rem', color: DP_COLORS.ink }}>
                    Auditing {sonNickname}’s Readiness
                  </Typography>
                </Box>
                <Chip
                  label={location === 'diaspora' ? 'Diaspora Family' : 'Nigeria'}
                  size="small"
                  sx={{ bgcolor: '#F6F1E7', fontWeight: 700, color: DP_COLORS.inkMuted }}
                />
              </Stack>

              {/* Conversation Thread */}
              <Stack spacing={2} sx={{ mb: 3, maxHeight: '48vh', overflowY: 'auto', pr: 0.5 }}>
                {turns.map((turn, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      alignSelf: turn.role === 'parent' ? 'flex-end' : 'flex-start',
                      maxWidth: { xs: '92%', sm: '82%' },
                      p: 2,
                      borderRadius:
                        turn.role === 'parent'
                          ? '18px 18px 4px 18px'
                          : '18px 18px 18px 4px',
                      bgcolor: turn.role === 'parent' ? DP_COLORS.deepForest : '#FAF6EE',
                      color: turn.role === 'parent' ? '#FAF7F1' : DP_COLORS.ink,
                      border:
                        turn.role === 'parent' ? 'none' : '1px solid #E7DDCB',
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color:
                          turn.role === 'parent'
                            ? DP_COLORS.goldBright
                            : DP_COLORS.emerald,
                        mb: 0.5,
                      }}
                    >
                      {turn.role === 'parent' ? 'You' : 'Darkpore Diagnostic Guide'}
                    </Typography>
                    <Typography sx={{ fontSize: '0.94rem', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                      {turn.text}
                    </Typography>
                  </Box>
                ))}

                {thinking && (
                  <Stack direction="row" spacing={1.2} sx={{ alignItems: 'center', p: 1.5, color: DP_COLORS.emerald }}>
                    <CircularProgress size={16} color="inherit" />
                    <Typography sx={{ fontSize: '0.84rem', fontWeight: 700 }}>
                      {stage === 4
                        ? `Scoring ${sonNickname}’s 5 pillars and building your 7-day plan...`
                        : 'Reflecting on what you shared...'}
                    </Typography>
                  </Stack>
                )}
                <div ref={threadEndRef} />
              </Stack>

              {/* Quick Starter Prompts (for fast mobile input) */}
              {!thinking && (
                <Box sx={{ mb: 2 }}>
                  <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: DP_COLORS.inkSubtle, mb: 0.8 }}>
                    TAP A COMMON PATTERN OR SPEAK / TYPE YOUR OWN:
                  </Typography>
                  <Stack direction="row" spacing={0.8} useFlexGap sx={{ flexWrap: 'wrap' }}>
                    {currentStageConfig.quickStarters.map((starter) => (
                      <Chip
                        key={starter}
                        label={starter}
                        onClick={() => setDraft(starter)}
                        size="small"
                        sx={{
                          height: 'auto',
                          py: 0.6,
                          '& .MuiChip-label': { whiteSpace: 'normal', fontSize: '0.76rem' },
                          bgcolor: '#F8F4EB',
                          border: '1px solid #E4DAC8',
                          color: DP_COLORS.ink,
                          '&:hover': { bgcolor: DP_COLORS.emeraldSoft, borderColor: DP_COLORS.emerald },
                        }}
                      />
                    ))}
                  </Stack>
                </Box>
              )}

              {/* Voice + Text Composer */}
              <Box
                sx={{
                  p: 1.2,
                  borderRadius: '18px',
                  bgcolor: '#FAF8F3',
                  border: isListening
                    ? `2px solid ${DP_COLORS.emerald}`
                    : '1.5px solid #E2D9CB',
                }}
              >
                <TextField
                  multiline
                  minRows={2}
                  maxRows={5}
                  fullWidth
                  variant="standard"
                  slotProps={{ input: { disableUnderline: true } }}
                  placeholder={
                    isListening
                      ? 'Listening... speak naturally about your son'
                      : currentStageConfig.placeholder
                  }
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  disabled={thinking}
                  sx={{ px: 1, fontSize: '0.96rem' }}
                />

                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mt: 1, px: 0.5 }}>
                  <Button
                    onClick={toggleVoice}
                    startIcon={isListening ? <MicOff size={16} /> : <Mic size={16} />}
                    size="small"
                    sx={{
                      borderRadius: '999px',
                      px: 1.8,
                      bgcolor: isListening ? '#DC2626' : DP_COLORS.emeraldSoft,
                      color: isListening ? '#FFFFFF' : DP_COLORS.emerald,
                      fontWeight: 800,
                      '&:hover': { bgcolor: isListening ? '#B91C1C' : '#D1FAE5' },
                    }}
                  >
                    {isListening ? 'Stop Mic' : 'Speak Answer'}
                  </Button>

                  <Button
                    variant="contained"
                    disabled={thinking || draft.trim().length < 8}
                    endIcon={<Send size={15} />}
                    onClick={() => handleSendStageAnswer()}
                    sx={{
                      borderRadius: '12px',
                      px: 2.6,
                      py: 0.9,
                      bgcolor: DP_COLORS.emerald,
                      fontFamily: DP_BUTTON_FONT,
                      fontWeight: 800,
                      '&:hover': { bgcolor: '#044735' },
                    }}
                  >
                    {stage === 4 ? 'Score My Son' : 'Next'}
                  </Button>
                </Stack>
              </Box>
            </Paper>
          </Box>
        )}

        {/* STAGE 5: HONEST 5-PILLAR MIRROR RESULT + SAVE TO MY SON */}
        {stage === 5 && result && outcomeMeta && (
          <Stack spacing={3}>
            {/* Top Readiness Mirror Banner */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2.8, sm: 4 },
                borderRadius: '28px',
                bgcolor: DP_COLORS.deepForest,
                color: '#FAF7F1',
                border: `1.5px solid ${DP_COLORS.deepForestBorder}`,
                boxShadow: '0 24px 70px rgba(11, 26, 21, 0.28)',
              }}
            >
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 2.5 }}
              >
                <Box>
                  <Box
                    sx={{
                      display: 'inline-flex',
                      px: 1.5,
                      py: 0.45,
                      borderRadius: '999px',
                      bgcolor: outcomeMeta.badgeBg,
                      color: outcomeMeta.badgeColor,
                      fontWeight: 800,
                      fontSize: '0.72rem',
                      letterSpacing: '0.06em',
                      mb: 1.2,
                    }}
                  >
                    {result.outcomeLabel}
                  </Box>
                  <Typography
                    component="h1"
                    sx={{
                      fontFamily: DP_SERIF_FONT,
                      fontWeight: 700,
                      fontSize: { xs: '1.65rem', sm: '2.15rem' },
                      lineHeight: 1.16,
                    }}
                  >
                    {sonNickname}’s Readiness Mirror
                  </Typography>
                </Box>

                {/* Big Overall Score Pill */}
                <Box
                  sx={{
                    px: 2.8,
                    py: 1.6,
                    borderRadius: '20px',
                    bgcolor: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(224, 168, 46, 0.35)',
                    textAlign: 'center',
                    minWidth: 120,
                  }}
                >
                  <Typography sx={{ fontSize: '0.68rem', fontWeight: 800, color: DP_COLORS.goldBright, letterSpacing: '0.1em' }}>
                    OVERALL SCORE
                  </Typography>
                  <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 800, fontSize: '2.4rem', lineHeight: 1.05, color: '#FFFFFF' }}>
                    {result.scores.overall}
                    <Box component="span" sx={{ fontSize: '1rem', opacity: 0.65 }}>/100</Box>
                  </Typography>
                </Box>
              </Stack>

              <Typography sx={{ fontWeight: 700, color: DP_COLORS.goldBright, fontSize: '1rem', mb: 1 }}>
                {result.outcomeHeadline}
              </Typography>
              <Typography sx={{ color: 'rgba(250,247,241,0.86)', fontSize: '0.96rem', lineHeight: 1.7 }}>
                {result.mirrorSummary}
              </Typography>

              {/* Action Row */}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} sx={{ mt: 3 }}>
                <Button
                  variant="contained"
                  startIcon={<Video size={17} />}
                  onClick={() => setCallModalOpen(true)}
                  sx={{
                    bgcolor: DP_COLORS.goldBright,
                    color: '#0B1A15',
                    fontFamily: DP_BUTTON_FONT,
                    fontWeight: 800,
                    borderRadius: '13px',
                    px: 2.5,
                    py: 1.15,
                    '&:hover': { bgcolor: '#F4C14F' },
                  }}
                >
                  Book 1-on-1 Clarity Call
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<BookOpen size={17} />}
                  onClick={() => setOrderModalOpen(true)}
                  sx={{
                    borderColor: 'rgba(255,255,255,0.28)',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    borderRadius: '13px',
                    px: 2.4,
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', borderColor: '#FFFFFF' },
                  }}
                >
                  Pre-Order Book (₦9,999)
                </Button>
                <Button
                  variant="text"
                  startIcon={<Share2 size={16} />}
                  onClick={handleShareWhatsAppCard}
                  sx={{ color: '#34D399', fontWeight: 800, borderRadius: '13px' }}
                >
                  Share on WhatsApp
                </Button>
              </Stack>
            </Paper>

            {/* 5-Pillar Bars + Prescribed Chapters */}
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Paper elevation={0} sx={{ p: 3, borderRadius: '24px', bgcolor: '#FFFFFF', border: '1px solid #E6DDD0', height: '100%' }}>
                  <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: DP_COLORS.emerald, letterSpacing: '0.12em', mb: 1.5 }}>
                    5-PILLAR BREAKDOWN
                  </Typography>
                  <Stack spacing={1.8}>
                    {(Object.keys(PILLAR_LABELS) as Array<keyof typeof PILLAR_LABELS>).map((key) => {
                      const score = result.scores[key];
                      const barColor =
                        score >= 70 ? '#065F46' : score >= 52 ? '#C68B17' : '#DC2626';
                      return (
                        <Box key={key}>
                          <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.45 }}>
                            <Typography sx={{ fontSize: '0.86rem', fontWeight: 800, color: DP_COLORS.ink }}>
                              {PILLAR_LABELS[key]}
                            </Typography>
                            <Typography sx={{ fontSize: '0.86rem', fontWeight: 900, color: barColor }}>
                              {score}/100
                            </Typography>
                          </Stack>
                          <Box sx={{ height: 8, borderRadius: 99, bgcolor: '#F2ECE1', overflow: 'hidden' }}>
                            <Box sx={{ width: `${score}%`, height: '100%', bgcolor: barColor, borderRadius: 99 }} />
                          </Box>
                        </Box>
                      );
                    })}
                  </Stack>
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <Paper elevation={0} sx={{ p: 3, borderRadius: '24px', bgcolor: '#FFFFFF', border: '1px solid #E6DDD0', height: '100%' }}>
                  <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: '#8A5B06', letterSpacing: '0.12em', mb: 1.5 }}>
                    PRESCRIBED HANDBOOK CHAPTERS
                  </Typography>
                  <Stack spacing={1.6}>
                    {result.prescribedChapters.map((ch) => (
                      <Box key={ch.chapter} sx={{ p: 1.6, borderRadius: '14px', bgcolor: '#FAF7F0', border: '1px solid #EAE1D1' }}>
                        <Typography sx={{ fontSize: '0.7rem', fontWeight: 800, color: DP_COLORS.emerald }}>
                          {ch.chapter.toUpperCase()}
                        </Typography>
                        <Typography sx={{ fontWeight: 800, fontSize: '0.92rem', color: DP_COLORS.ink, mb: 0.35 }}>
                          {ch.title}
                        </Typography>
                        <Typography sx={{ fontSize: '0.8rem', color: DP_COLORS.inkMuted, lineHeight: 1.5 }}>
                          {ch.why}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </Paper>
              </Grid>
            </Grid>

            {/* Tailored 7-Day Action Plan Preview */}
            <Paper elevation={0} sx={{ p: { xs: 2.5, sm: 3.5 }, borderRadius: '24px', bgcolor: '#FFFFFF', border: '1px solid #E6DDD0' }}>
              <Typography sx={{ fontSize: '0.72rem', fontWeight: 800, color: DP_COLORS.emerald, letterSpacing: '0.12em', mb: 0.5 }}>
                YOUR 7-DAY PARENT–SON ACTION PLAN
              </Typography>
              <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: '1.4rem', color: DP_COLORS.ink, mb: 2 }}>
                Five calm moves to start tonight with {sonNickname}
              </Typography>
              <Stack spacing={1.4}>
                {result.actionPlan.map((act) => (
                  <Box
                    key={act.id}
                    sx={{
                      p: 2,
                      borderRadius: '16px',
                      bgcolor: '#FAF8F3',
                      border: '1px solid #EAE1D1',
                      display: 'flex',
                      gap: 1.8,
                      alignItems: 'flex-start',
                    }}
                  >
                    <Chip
                      label={act.dayLabel}
                      size="small"
                      sx={{ bgcolor: DP_COLORS.emeraldSoft, color: DP_COLORS.emerald, fontWeight: 800, flexShrink: 0 }}
                    />
                    <Box>
                      <Typography sx={{ fontWeight: 800, fontSize: '0.94rem', color: DP_COLORS.ink, mb: 0.3 }}>
                        {act.title}
                      </Typography>
                      <Typography sx={{ fontSize: '0.84rem', color: DP_COLORS.inkMuted, lineHeight: 1.55 }}>
                        {act.detail}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Stack>
            </Paper>

            {/* SAVE TO SINGLE "MY SON" PAGE */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2.8, sm: 3.8 },
                borderRadius: '26px',
                background: 'linear-gradient(145deg, #F2FCF6 0%, #E3F6EA 100%)',
                border: `2px solid ${DP_COLORS.emerald}`,
              }}
            >
              {savedCode ? (
                <Box sx={{ textAlign: 'center' }}>
                  <CheckCircle2 size={36} color={DP_COLORS.emerald} style={{ margin: '0 auto 10px' }} />
                  <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: '1.45rem', color: DP_COLORS.ink, mb: 0.6 }}>
                    Saved to {sonNickname}’s Private Page!
                  </Typography>
                  <Typography sx={{ color: DP_COLORS.inkMuted, fontSize: '0.9rem', mb: 2 }}>
                    Keep your private Family Access Code to reopen {sonNickname}’s tracker from any phone:
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', alignItems: 'center', mb: 2.5 }}>
                    <Box
                      sx={{
                        px: 2.5,
                        py: 1,
                        borderRadius: '14px',
                        bgcolor: '#FFFFFF',
                        border: `1.5px solid ${DP_COLORS.emerald}`,
                        fontWeight: 900,
                        fontSize: '1.25rem',
                        letterSpacing: '0.12em',
                        color: DP_COLORS.emerald,
                      }}
                    >
                      {savedCode}
                    </Box>
                    <IconButton
                      aria-label="Copy family access code"
                      onClick={() => {
                        navigator.clipboard?.writeText(savedCode);
                        setCopiedCode(true);
                        window.setTimeout(() => setCopiedCode(false), 1800);
                      }}
                      sx={{ bgcolor: '#FFFFFF', border: '1px solid #C6EBD5' }}
                    >
                      {copiedCode ? <Check size={18} color={DP_COLORS.emerald} /> : <Copy size={18} />}
                    </IconButton>
                  </Stack>

                  <Button
                    variant="contained"
                    endIcon={<ArrowRight size={17} />}
                    onClick={() => router.push(`/books/my-son?code=${savedCode}`)}
                    sx={{ ...primaryHaloButtonSx }}
                  >
                    Open My Son Page Now
                  </Button>
                </Box>
              ) : (
                <Box component="form" onSubmit={handleSaveToMySon}>
                  <Typography sx={{ fontSize: '0.74rem', fontWeight: 800, color: DP_COLORS.emerald, letterSpacing: '0.12em', mb: 0.5 }}>
                    KEEP THIS PLAN IN ONE CLEAN PLACE
                  </Typography>
                  <Typography sx={{ fontFamily: DP_SERIF_FONT, fontWeight: 700, fontSize: '1.45rem', color: DP_COLORS.ink, mb: 0.7 }}>
                    Save {sonNickname}’s Audit &amp; 7-Day Tracker to your My Son Page
                  </Typography>
                  <Typography sx={{ color: '#1A523B', fontSize: '0.88rem', mb: 2.4 }}>
                    No password needed—we generate a private Family Access Code (e.g., <strong>SON-4829</strong>) so you can check off daily habits, log wins, and update {sonNickname}’s info anytime.
                  </Typography>

                  {saveError && (
                    <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>
                      {saveError}
                    </Alert>
                  )}

                  <Grid container spacing={1.6}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Your Name"
                        required
                        fullWidth
                        size="small"
                        sx={{ bgcolor: '#FFFFFF', borderRadius: '10px' }}
                        value={saveParentName}
                        onChange={(e) => setSaveParentName(e.target.value)}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="WhatsApp Number (for reopening anytime)"
                        required
                        fullWidth
                        size="small"
                        placeholder="+234 803..."
                        sx={{ bgcolor: '#FFFFFF', borderRadius: '10px' }}
                        value={saveWhatsapp}
                        onChange={(e) => setSaveWhatsapp(e.target.value)}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Email (Optional)"
                        type="email"
                        fullWidth
                        size="small"
                        sx={{ bgcolor: '#FFFFFF', borderRadius: '10px' }}
                        value={saveEmail}
                        onChange={(e) => setSaveEmail(e.target.value)}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label={`${sonNickname}’s Top Strength (Optional)`}
                        placeholder="e.g., Kind heart, creative, loves football"
                        fullWidth
                        size="small"
                        sx={{ bgcolor: '#FFFFFF', borderRadius: '10px' }}
                        value={saveStrengths}
                        onChange={(e) => setSaveStrengths(e.target.value)}
                      />
                    </Grid>
                  </Grid>

                  <Button
                    type="submit"
                    variant="contained"
                    disabled={savingProfile}
                    endIcon={<ArrowRight size={17} />}
                    sx={{ ...primaryHaloButtonSx, mt: 2.4, width: { xs: '100%', sm: 'auto' } }}
                  >
                    {savingProfile ? (
                      <CircularProgress size={20} color="inherit" />
                    ) : (
                      `Save to ${sonNickname}’s My Son Page`
                    )}
                  </Button>
                </Box>
              )}
            </Paper>
          </Stack>
        )}
      </Container>

      {/* Modals linked directly with Audit Context */}
      <OneOnOneCallModal
        open={callModalOpen}
        onClose={() => setCallModalOpen(false)}
        defaultParentName={saveParentName}
        defaultEmail={saveEmail}
        defaultWhatsapp={saveWhatsapp}
        defaultSonAgeGroup={sonAgeGroup}
        attachedAuditCode={savedCode || undefined}
        attachedAuditSummary={
          result
            ? `Son: ${sonNickname} (${sonAgeGroup}) · Overall ${result.scores.overall}/100 · Weakest: ${result.weakestPillar} · ${result.mirrorSummary}`
            : undefined
        }
      />

      <PreorderAndRsvpModal
        open={orderModalOpen}
        initialTab="preorder"
        referralSource="parent_audit"
        onClose={() => setOrderModalOpen(false)}
      />
    </Box>
  );
}
