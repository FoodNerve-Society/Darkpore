'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Collapse,
  Container,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  Gift,
  Mic,
  PenLine,
  Plus,
  School,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { plusJakartaSans } from '@/theme/fonts';
import InlineVideoRecorder from '@/app/innovations/writers/InlineVideoRecorder';
import {
  saveGuestInterviewDraftByToken,
  submitGuestInnerCircleByToken,
  submitGuestInterviewByToken,
} from '@/lib/actions/bookStoryDesk';
import {
  CALL_CHANNEL_OPTIONS,
  CONSENT_TIER_OPTIONS,
  buildGuestConsentReceiptText,
  type CallChannelOption,
  type FactCheckEntry,
  type FactCheckVerdict,
  type GuestConsentTier,
  type GuestMediaEntry,
  type VipGuestDossierPayload,
} from '@/lib/books/storyDeskConstants';

// Daylight Editorial Prestige palette tokens
const PAPER_GROUND = '#FAFBF9';
const SHEET_WHITE = '#FFFFFF';
const HAIRLINE = '#E2E8F0';
const HAIRLINE_STRONG = '#CBD5E1';
const SLATE_INK = '#0F172A';
const SECONDARY_INK = '#475569';
const MUTED_INK = '#64748B';
const FOREST = '#1B5E20';
const FOREST_DEEP = '#064E3B';
const FOREST_WASH = '#ECFDF5';
const FOREST_BORDER = '#A7F3D0';
const AMBER_INK = '#92400E';
const AMBER_WASH = '#FEF3C7';
const INDIGO_INK = '#3730A3';
const INDIGO_WASH = '#EEF2FF';
const DANGER_INK = '#B91C1C';
const DANGER_WASH = '#FEF2F2';

const SERIF_FONT = 'var(--font-source-serif), Georgia, serif';
const SANS_FONT = plusJakartaSans.style.fontFamily;

const DEFAULT_TIMEZONE = 'Africa/Lagos';
const TIMEZONE_OPTIONS = [
  'Africa/Lagos',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/Paris',
  'Asia/Dubai',
  'Asia/Singapore',
  'UTC',
];

const SPONSOR_PRESETS = [1, 5, 10, 25, 50];
const MAX_MEDIA_ITEMS = 15;
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;

const ALLOWED_MEDIA_TYPES = new Set([
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-m4v',
  'audio/mpeg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/wav',
  'audio/webm',
  'audio/ogg',
  'application/pdf',
]);

const EXTENSION_TO_MIME: Record<string, string> = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  m4v: 'video/x-m4v',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  pdf: 'application/pdf',
};

type AnswerTab = 'call' | 'media' | 'write';
type SaveState = 'saved' | 'saving' | 'error';

interface GuestDraft {
  factChecks: Record<string, FactCheckEntry>;
  writtenAnswers: Record<string, string>;
  mediaResponses: GuestMediaEntry[];
  callPreferenceChannel: CallChannelOption | '';
  callPreferredWindow: string;
  callTimezone: string;
  consentTier: GuestConsentTier | '';
  consentSignedName: string;
}

interface ReferralFormRow {
  key: string;
  fullName: string;
  why: string;
  reach: string;
}

export interface VipGuestInterviewViewProps {
  initialDossier: VipGuestDossierPayload;
  bookSlug: string;
  guestToken: string;
}

// ── Upload helpers (Cloudinary POST FormData and R2 PUT presigned URL) ──

function putWithProgress(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error('Network problem during upload.'));
    xhr.onabort = () => reject(new Error('Upload was cancelled.'));
    xhr.send(file);
  });
}

function postToCloudinary(
  uploadUrl: string,
  file: File,
  params: { apiKey: string; timestamp: number; signature: string; folder: string },
  onProgress: (pct: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', params.apiKey);
    formData.append('timestamp', String(params.timestamp));
    formData.append('signature', params.signature);
    formData.append('folder', params.folder);

    xhr.open('POST', uploadUrl, true);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as { secure_url?: string };
          if (!parsed.secure_url) {
            reject(new Error('The upload service did not return a file link.'));
            return;
          }
          onProgress(100);
          resolve(parsed.secure_url);
        } catch {
          reject(new Error('The upload service sent an unreadable reply.'));
        }
      } else {
        let message = `Upload failed (${xhr.status})`;
        try {
          const parsedErr = JSON.parse(xhr.responseText) as {
            error?: { message?: string };
          };
          if (parsedErr?.error?.message) message = parsedErr.error.message;
        } catch {
          // keep the generic message
        }
        reject(new Error(message));
      }
    };
    xhr.onerror = () => reject(new Error('Network problem during upload.'));
    xhr.onabort = () => reject(new Error('Upload was cancelled.'));
    xhr.send(formData);
  });
}

function makeMediaId(): string {
  return `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function resolveMediaContentType(file: File): string | null {
  const base = (file.type || '').split(';')[0].trim().toLowerCase();
  if (base && ALLOWED_MEDIA_TYPES.has(base)) return base;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return EXTENSION_TO_MIME[ext] || null;
}

function formatSubmittedDate(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function isSafeHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test((value || '').trim());
}

// ── Shared styling ──

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: SHEET_WHITE,
    borderRadius: '10px',
    fontFamily: SANS_FONT,
    fontSize: '0.95rem',
    color: SLATE_INK,
    '& fieldset': { borderColor: HAIRLINE_STRONG },
    '&:hover fieldset': { borderColor: MUTED_INK },
    '&.Mui-focused fieldset': { borderColor: FOREST, borderWidth: '1.5px' },
  },
  '& .MuiInputLabel-root': { fontFamily: SANS_FONT, color: MUTED_INK },
  '& .MuiInputLabel-root.Mui-focused': { color: FOREST },
  '& .MuiFormHelperText-root': { fontFamily: SANS_FONT, marginLeft: 0 },
};

const cardSx = {
  bgcolor: SHEET_WHITE,
  border: `1px solid ${HAIRLINE}`,
  borderRadius: '16px',
  p: { xs: 2.25, sm: 3.5 },
};

const primaryButtonSx = {
  bgcolor: FOREST,
  color: '#FFFFFF',
  fontFamily: SANS_FONT,
  fontWeight: 700,
  fontSize: '0.92rem',
  textTransform: 'none' as const,
  borderRadius: '10px',
  px: 2.75,
  py: 1.2,
  boxShadow: 'none',
  '&:hover': { bgcolor: FOREST_DEEP, boxShadow: 'none' },
  '&.Mui-disabled': { bgcolor: '#CBD5E1', color: '#FFFFFF' },
};

const secondaryButtonSx = {
  color: FOREST,
  borderColor: FOREST,
  bgcolor: SHEET_WHITE,
  fontFamily: SANS_FONT,
  fontWeight: 700,
  fontSize: '0.9rem',
  textTransform: 'none' as const,
  borderRadius: '10px',
  px: 2.5,
  py: 1.1,
  '&:hover': { bgcolor: FOREST_WASH, borderColor: FOREST_DEEP },
};

function SectionHeading({
  step,
  title,
  subtitle,
}: {
  step: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <Box sx={{ mb: 2.5 }}>
      <Typography
        sx={{
          fontFamily: SANS_FONT,
          fontSize: '0.72rem',
          fontWeight: 800,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: FOREST,
          mb: 0.75,
        }}
      >
        {step}
      </Typography>
      <Typography
        component="h2"
        sx={{
          fontFamily: SERIF_FONT,
          fontWeight: 700,
          fontSize: { xs: '1.5rem', sm: '1.85rem' },
          lineHeight: 1.2,
          color: SLATE_INK,
        }}
      >
        {title}
      </Typography>
      {subtitle ? (
        <Typography
          sx={{
            fontFamily: SANS_FONT,
            fontSize: '0.98rem',
            lineHeight: 1.65,
            color: SECONDARY_INK,
            mt: 1,
            maxWidth: 680,
          }}
        >
          {subtitle}
        </Typography>
      ) : null}
    </Box>
  );
}

function Pill({
  label,
  active,
  onClick,
  disabled,
  ink = FOREST,
  wash = FOREST_WASH,
  ariaLabel,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  ink?: string;
  wash?: string;
  ariaLabel?: string;
}) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      aria-label={ariaLabel}
      sx={{
        fontFamily: SANS_FONT,
        fontSize: '0.86rem',
        fontWeight: 700,
        px: 2,
        py: 0.9,
        minHeight: 40,
        borderRadius: '999px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        border: `1.5px solid ${active ? ink : HAIRLINE_STRONG}`,
        bgcolor: active ? wash : SHEET_WHITE,
        color: active ? ink : SECONDARY_INK,
        transition: 'background-color 0.15s, border-color 0.15s',
        opacity: disabled ? 0.6 : 1,
        '&:hover': disabled
          ? undefined
          : { borderColor: ink, bgcolor: active ? wash : '#F8FAFC' },
        '&:focus-visible': { outline: `2px solid ${ink}`, outlineOffset: 2 },
      }}
    >
      {active ? '✓ ' : ''}
      {label}
    </Box>
  );
}

export default function VipGuestInterviewView({
  initialDossier,
  bookSlug,
  guestToken,
}: VipGuestInterviewViewProps) {
  const [dossier, setDossier] = useState<VipGuestDossierPayload>(initialDossier);

  const initialDraft: GuestDraft = {
    factChecks: initialDossier.factChecks || {},
    writtenAnswers: initialDossier.writtenAnswers || {},
    mediaResponses: initialDossier.mediaResponses || [],
    callPreferenceChannel: initialDossier.callPreferenceChannel || '',
    callPreferredWindow: initialDossier.callPreferredWindow || '',
    callTimezone: initialDossier.callTimezone || DEFAULT_TIMEZONE,
    consentTier: initialDossier.consentTier || '',
    consentSignedName: initialDossier.consentSignedName || '',
  };

  const [draft, setDraft] = useState<GuestDraft>(initialDraft);
  const draftRef = useRef<GuestDraft>(initialDraft);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [manualSaving, setManualSaving] = useState(false);

  const [activeTab, setActiveTab] = useState<AnswerTab>('call');

  // Media state
  const [mediaQuestionId, setMediaQuestionId] = useState('');
  const [mediaUploading, setMediaUploading] = useState(false);
  const [mediaProgress, setMediaProgress] = useState(0);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Inner circle state
  const [compRequested, setCompRequested] = useState(
    initialDossier.complimentaryCopyRequested
  );
  const [compAddress, setCompAddress] = useState(
    initialDossier.complimentaryCopyAddress || ''
  );
  const [referralRows, setReferralRows] = useState<ReferralFormRow[]>([
    { key: 'ref-1', fullName: '', why: '', reach: '' },
  ]);
  const [sponsorOpen, setSponsorOpen] = useState(false);
  const [sponsorCopies, setSponsorCopies] = useState<number | null>(null);
  const [sponsorGroup, setSponsorGroup] = useState('');
  const [sponsorContact, setSponsorContact] = useState('');
  const [circleSaving, setCircleSaving] = useState(false);
  const [circleNotice, setCircleNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const isSubmitted = Boolean(dossier.guestSubmittedAt);
  const isLocked = dossier.isLocked;
  const questions = dossier.missingQuestions;
  const questionNumberById = new Map<string, number>(
    questions.map((q, idx) => [q.id, idx + 1])
  );

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  // ── Autosave plumbing ──

  async function persistDraft(next: GuestDraft): Promise<boolean> {
    setSaveState('saving');
    try {
      const res = await saveGuestInterviewDraftByToken({
        bookSlug,
        guestToken,
        factChecks: next.factChecks,
        writtenAnswers: next.writtenAnswers,
        mediaResponses: next.mediaResponses,
        callPreferenceChannel: next.callPreferenceChannel,
        callPreferredWindow: next.callPreferredWindow,
        callTimezone: next.callTimezone,
        consentTier: next.consentTier,
        consentSignedName: next.consentSignedName,
      });
      if (!res.success) {
        setSaveState('error');
        setNotice({
          type: 'error',
          text: res.error || 'We could not save your draft. Please try again.',
        });
        return false;
      }
      if (saveTimerRef.current === null) setSaveState('saved');
      return true;
    } catch {
      setSaveState('error');
      setNotice({
        type: 'error',
        text: 'We could not save your draft. Please check your connection and try again.',
      });
      return false;
    }
  }

  function updateDraft(patch: Partial<GuestDraft>) {
    if (isLocked) return;
    const next = { ...draftRef.current, ...patch };
    draftRef.current = next;
    setDraft(next);
    setNotice(null);
    setSaveState('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      void persistDraft(draftRef.current);
    }, 1400);
  }

  function cancelPendingSave() {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }

  async function handleSaveProgress() {
    cancelPendingSave();
    setManualSaving(true);
    setNotice(null);
    const ok = await persistDraft(draftRef.current);
    setManualSaving(false);
    if (ok) {
      setNotice({
        type: 'success',
        text: 'Your progress is saved. You can close this page and return with the same link.',
      });
    }
  }

  // ── Fact-check handlers ──

  function setVerdict(factId: string, verdict: FactCheckVerdict) {
    const current = draftRef.current.factChecks;
    const nextChecks = { ...current };
    if (current[factId]?.verdict === verdict) {
      delete nextChecks[factId];
    } else {
      nextChecks[factId] = {
        verdict,
        note: verdict === 'accurate' ? undefined : current[factId]?.note,
        updatedAt: new Date().toISOString(),
      };
    }
    updateDraft({ factChecks: nextChecks });
  }

  function setVerdictNote(factId: string, note: string) {
    const current = draftRef.current.factChecks[factId];
    if (!current) return;
    updateDraft({
      factChecks: {
        ...draftRef.current.factChecks,
        [factId]: { ...current, note, updatedAt: new Date().toISOString() },
      },
    });
  }

  // ── Media upload ──

  async function uploadGuestFile(file: File): Promise<boolean> {
    setMediaError(null);
    if (isLocked) return false;
    if (draftRef.current.mediaResponses.length >= MAX_MEDIA_ITEMS) {
      setMediaError(
        `You can keep up to ${MAX_MEDIA_ITEMS} recordings or files. Please remove one first.`
      );
      return false;
    }
    const contentType = resolveMediaContentType(file);
    if (!contentType) {
      setMediaError(
        'That file type is not supported. Please use MP4, MOV, WebM, MP3, M4A, WAV, OGG, or PDF.'
      );
      return false;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setMediaError('That file is larger than 100 MB. Please choose a smaller one.');
      return false;
    }

    setMediaUploading(true);
    setMediaProgress(6);
    try {
      const res = await fetch('/api/writers/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          contentType,
          fileSize: file.size,
          kind: 'guest_interview_media',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.uploadUrl) {
        throw new Error(data.error || 'We could not start the upload.');
      }

      let uploadedUrl = '';
      if (data.provider === 'cloudinary') {
        uploadedUrl = await postToCloudinary(
          data.uploadUrl,
          file,
          {
            apiKey: data.apiKey,
            timestamp: data.timestamp,
            signature: data.signature,
            folder: data.folder,
          },
          setMediaProgress
        );
      } else {
        if (!data.publicUrl) {
          throw new Error('We could not start the upload.');
        }
        await putWithProgress(data.uploadUrl, file, contentType, setMediaProgress);
        uploadedUrl = data.publicUrl;
      }

      const mediaKind: GuestMediaEntry['mediaKind'] = contentType.startsWith(
        'video/'
      )
        ? 'video'
        : contentType.startsWith('audio/')
          ? 'audio'
          : 'pdf';

      const entry: GuestMediaEntry = {
        id: makeMediaId(),
        url: uploadedUrl,
        fileName: file.name,
        contentType,
        mediaKind,
        durationSeconds: null,
        questionId: mediaQuestionId || null,
        uploadedAt: new Date().toISOString(),
      };
      updateDraft({
        mediaResponses: [...draftRef.current.mediaResponses, entry],
      });
      return true;
    } catch (err) {
      setMediaError(
        `${err instanceof Error ? err.message : 'The upload did not finish.'} Please try again.`
      );
      return false;
    } finally {
      setMediaUploading(false);
    }
  }

  async function handleFilesChosen(files: FileList | File[] | null) {
    if (!files) return;
    for (const file of Array.from(files)) {
      const ok = await uploadGuestFile(file);
      if (!ok) break;
    }
  }

  function removeMedia(id: string) {
    updateDraft({
      mediaResponses: draftRef.current.mediaResponses.filter((m) => m.id !== id),
    });
  }

  // ── Submit ──

  async function handleSubmit() {
    setNotice(null);
    const current = draftRef.current;
    if (!current.consentTier) {
      setNotice({
        type: 'error',
        text: 'Please choose one of the three name-credit options before you submit.',
      });
      return;
    }
    if (current.consentSignedName.trim().length < 2) {
      setNotice({
        type: 'error',
        text: 'Please type your full name to confirm your choice.',
      });
      return;
    }
    cancelPendingSave();
    setSubmitting(true);
    try {
      const res = await submitGuestInterviewByToken({
        bookSlug,
        guestToken,
        factChecks: current.factChecks,
        writtenAnswers: current.writtenAnswers,
        mediaResponses: current.mediaResponses,
        callPreferenceChannel: current.callPreferenceChannel,
        callPreferredWindow: current.callPreferredWindow,
        callTimezone: current.callTimezone,
        consentTier: current.consentTier,
        consentSignedName: current.consentSignedName,
      });
      if (!res.success || !res.dossier) {
        setSaveState('error');
        setNotice({
          type: 'error',
          text: res.error || 'We could not submit your interview. Please try again.',
        });
        return;
      }
      setDossier(res.dossier);
      setSaveState('saved');
      setNotice({
        type: 'success',
        text: 'Thank you. Your interview and name choice were received.',
      });
      window.setTimeout(() => {
        document
          .getElementById('inner-circle')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    } catch {
      setSaveState('error');
      setNotice({
        type: 'error',
        text: 'We could not submit your interview. Please check your connection and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  function handleDownloadReceipt() {
    const text = buildGuestConsentReceiptText({
      bookTitle: dossier.bookTitle,
      chapterNumber: dossier.chapterNumber,
      subjectFullName: dossier.subjectFullName,
      consentVersion: dossier.consentVersion,
      consentTier: dossier.consentTier,
      consentSignedName: dossier.consentSignedName,
      consentSignedAt: dossier.consentSignedAt,
      consentSignedIp: dossier.consentSignedIp,
      callPreferenceChannel: dossier.callPreferenceChannel,
      callPreferredWindow: dossier.callPreferredWindow,
      callTimezone: dossier.callTimezone,
      writtenAnswersCount: Object.values(dossier.writtenAnswers).filter(
        (v) => v.trim().length > 0
      ).length,
      mediaResponsesCount: dossier.mediaResponses.length,
      factChecksCount: Object.keys(dossier.factChecks).length,
    });
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `foodnerve-guest-consent-chapter-${dossier.chapterNumber}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ── Inner circle ──

  function updateReferralRow(key: string, patch: Partial<ReferralFormRow>) {
    setReferralRows((rows) =>
      rows.map((row) => (row.key === key ? { ...row, ...patch } : row))
    );
  }

  async function handleSaveInnerCircle() {
    setCircleNotice(null);

    if (compRequested && compAddress.trim().length < 4) {
      setCircleNotice({
        type: 'error',
        text: 'Please add your city and address, or an email for a digital copy.',
      });
      return;
    }

    const filledRows = referralRows.filter(
      (r) => r.fullName.trim() || r.why.trim() || r.reach.trim()
    );
    for (const row of filledRows) {
      if (!row.fullName.trim() || !row.reach.trim()) {
        setCircleNotice({
          type: 'error',
          text: 'For each person you nominate, please add a name and the best way to reach them.',
        });
        return;
      }
    }

    const wantsSponsor = sponsorCopies !== null && sponsorCopies > 0;
    if (wantsSponsor && !sponsorGroup.trim()) {
      setCircleNotice({
        type: 'error',
        text: 'Please tell us which school, campus, or community should get the copies.',
      });
      return;
    }

    setCircleSaving(true);
    try {
      const contact = sponsorContact.trim();
      const contactIsEmail = contact.includes('@');
      const res = await submitGuestInnerCircleByToken({
        bookSlug,
        guestToken,
        complimentaryCopyRequested: compRequested,
        complimentaryCopyAddress: compAddress,
        newPeerReferrals: filledRows.slice(0, 2).map((row) => ({
          fullName: row.fullName,
          roleOrContext: '',
          contactInfo: row.reach,
          note: row.why,
        })),
        ...(wantsSponsor && !dossier.guestSponsoredContributionId
          ? {
              sponsorCopiesCount: sponsorCopies,
              sponsorRecipientGroup: sponsorGroup,
              sponsorEmail: contactIsEmail ? contact : undefined,
              sponsorDetails: contact && !contactIsEmail ? `Contact: ${contact}` : undefined,
            }
          : {}),
      });
      if (!res.success || !res.dossier) {
        setCircleNotice({
          type: 'error',
          text: res.error || 'We could not save this just now. Please try again.',
        });
        return;
      }
      setDossier(res.dossier);
      setReferralRows([{ key: `ref-${Date.now()}`, fullName: '', why: '', reach: '' }]);
      setSponsorCopies(null);
      setSponsorGroup('');
      setSponsorContact('');
      setCircleNotice({
        type: 'success',
        text: 'Saved. Thank you for being part of our inner circle.',
      });
    } catch {
      setCircleNotice({
        type: 'error',
        text: 'We could not save this just now. Please check your connection and try again.',
      });
    } finally {
      setCircleSaving(false);
    }
  }

  // ── Derived display values ──

  const tzOptions = TIMEZONE_OPTIONS.includes(draft.callTimezone)
    ? TIMEZONE_OPTIONS
    : [draft.callTimezone, ...TIMEZONE_OPTIONS];

  const writtenCount = Object.values(draft.writtenAnswers).filter(
    (v) => v.trim().length > 0
  ).length;
  const callReady =
    Boolean(draft.callPreferenceChannel) &&
    draft.callPreferredWindow.trim().length >= 3;

  const saveLabel =
    saveState === 'saving'
      ? 'Saving draft...'
      : saveState === 'error'
        ? 'Not saved yet'
        : 'All changes saved';
  const saveInk =
    saveState === 'error' ? DANGER_INK : saveState === 'saving' ? AMBER_INK : FOREST;
  const saveWash =
    saveState === 'error'
      ? DANGER_WASH
      : saveState === 'saving'
        ? AMBER_WASH
        : FOREST_WASH;

  const tabs: Array<{ id: AnswerTab; label: string; hint: string; done: boolean; icon: React.ReactNode }> = [
    {
      id: 'call',
      label: 'Book a 25-minute conversation',
      hint: 'Talk with our editor',
      done: callReady,
      icon: <CalendarClock size={18} />,
    },
    {
      id: 'media',
      label: 'Record or upload video or voice',
      hint: 'Up to 5 minutes per recording',
      done: draft.mediaResponses.length > 0,
      icon: <Mic size={18} />,
    },
    {
      id: 'write',
      label: 'Write your answers',
      hint: 'Type at your own pace',
      done: writtenCount > 0,
      icon: <PenLine size={18} />,
    },
  ];

  const welcomeNote =
    dossier.editorialWelcomeNote?.trim() ||
    'We chose your real story because it can help readers see this chapter through a true life. We found a few public facts and want you to check them first. Nothing is printed without respecting your name choice below.';

  const mediaQuestionLabel = (qid: string | null | undefined) => {
    if (!qid) return 'General response';
    const n = questionNumberById.get(qid);
    return n ? `Question ${n}` : 'General response';
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: PAPER_GROUND,
        fontFamily: SANS_FONT,
        color: SLATE_INK,
        pt: { xs: 12, md: 15 },
        pb: { xs: 6, md: 8 },
      }}
    >
      <Container maxWidth="md" sx={{ px: { xs: 2, sm: 3 } }}>
        <Stack spacing={{ xs: 3, md: 4 }}>
          {/* ───────── Section 1: Editorial invitation header ───────── */}
          <Box component="header" sx={{ ...cardSx, p: { xs: 2.5, sm: 4.5 } }}>
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
                mb: 3,
              }}
            >
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 1,
                  px: 1.75,
                  py: 0.75,
                  borderRadius: '999px',
                  bgcolor: FOREST_WASH,
                  border: `1px solid ${FOREST_BORDER}`,
                  color: FOREST_DEEP,
                }}
              >
                <BookOpen size={15} />
                <Typography
                  sx={{
                    fontFamily: SANS_FONT,
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                  }}
                >
                  FoodNerve Books · Private Guest Dossier
                </Typography>
              </Box>

              <Box
                role="status"
                aria-live="polite"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.9,
                  px: 1.5,
                  py: 0.55,
                  borderRadius: '999px',
                  bgcolor: saveWash,
                  color: saveInk,
                }}
              >
                {saveState === 'saving' ? (
                  <CircularProgress size={12} sx={{ color: saveInk }} />
                ) : (
                  <CheckCircle2 size={14} />
                )}
                <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.78rem', fontWeight: 700 }}>
                  {saveLabel}
                </Typography>
              </Box>
            </Box>

            <Typography
              component="h1"
              sx={{
                fontFamily: SERIF_FONT,
                fontWeight: 700,
                fontSize: { xs: '2rem', sm: '2.75rem' },
                lineHeight: 1.12,
                letterSpacing: '-0.01em',
                color: SLATE_INK,
              }}
            >
              {dossier.bookTitle}
            </Typography>
            {dossier.bookSubtitle ? (
              <Typography
                sx={{
                  fontFamily: SERIF_FONT,
                  fontStyle: 'italic',
                  fontSize: { xs: '1.05rem', sm: '1.2rem' },
                  color: SECONDARY_INK,
                  mt: 1,
                }}
              >
                {dossier.bookSubtitle}
              </Typography>
            ) : null}
            <Typography
              sx={{
                fontFamily: SANS_FONT,
                fontSize: '0.92rem',
                color: MUTED_INK,
                mt: 1.5,
              }}
            >
              A book by {dossier.authorName}
            </Typography>

            <Box
              sx={{
                mt: 3,
                pl: 2.25,
                py: 0.5,
                borderLeft: `3px solid ${FOREST}`,
              }}
            >
              <Typography
                sx={{
                  fontFamily: SANS_FONT,
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: FOREST,
                  mb: 0.5,
                }}
              >
                Chapter {dossier.chapterNumber}
                {dossier.chapterTitle ? `: ${dossier.chapterTitle}` : ''}
              </Typography>
              {dossier.chapterQuestion ? (
                <Typography
                  sx={{
                    fontFamily: SERIF_FONT,
                    fontSize: { xs: '1.1rem', sm: '1.25rem' },
                    lineHeight: 1.45,
                    color: SLATE_INK,
                  }}
                >
                  {dossier.chapterQuestion}
                </Typography>
              ) : null}
            </Box>

            <Box sx={{ mt: 4, pt: 3, borderTop: `1px solid ${HAIRLINE}` }}>
              <Typography
                component="p"
                sx={{
                  fontFamily: SERIF_FONT,
                  fontWeight: 700,
                  fontSize: { xs: '1.45rem', sm: '1.75rem' },
                  color: FOREST_DEEP,
                }}
              >
                Welcome, {dossier.subjectFullName}
              </Typography>
              {dossier.subjectRoleOrHeadline ? (
                <Typography
                  sx={{
                    fontFamily: SANS_FONT,
                    fontSize: '0.98rem',
                    color: SECONDARY_INK,
                    mt: 0.5,
                  }}
                >
                  {dossier.subjectRoleOrHeadline}
                </Typography>
              ) : null}
              <Typography
                sx={{
                  fontFamily: SANS_FONT,
                  fontSize: '1rem',
                  lineHeight: 1.75,
                  color: SECONDARY_INK,
                  mt: 2,
                  maxWidth: 720,
                  whiteSpace: 'pre-line',
                }}
              >
                {welcomeNote}
              </Typography>
              <Typography
                sx={{
                  fontFamily: SANS_FONT,
                  fontSize: '0.9rem',
                  lineHeight: 1.65,
                  color: MUTED_INK,
                  mt: 1.5,
                }}
              >
                No login is needed. This page is private to you. Your work saves as you go, and you can come back to this same link any time.
              </Typography>
            </Box>

            {isLocked ? (
              <Alert
                severity="info"
                sx={{ mt: 3, fontFamily: SANS_FONT, borderRadius: '10px' }}
              >
                This story is now locked for print. Please reply to our editorial team if you need a change.
              </Alert>
            ) : null}

            {isSubmitted ? (
              <Box
                sx={{
                  mt: 3,
                  p: 2,
                  borderRadius: '12px',
                  bgcolor: FOREST_WASH,
                  border: `1px solid ${FOREST_BORDER}`,
                  display: 'flex',
                  gap: 1.5,
                  alignItems: 'flex-start',
                }}
              >
                <CheckCircle2 size={20} color={FOREST} style={{ flexShrink: 0, marginTop: 2 }} />
                <Typography
                  sx={{
                    fontFamily: SANS_FONT,
                    fontSize: '0.95rem',
                    lineHeight: 1.6,
                    color: FOREST_DEEP,
                  }}
                >
                  <strong>Your interview was received on {formatSubmittedDate(dossier.guestSubmittedAt)}.</strong>{' '}
                  You may still change any answer below and press Update My Submission.
                </Typography>
              </Box>
            ) : null}
          </Box>

          {/* ───────── Section 2: Public timeline fact-check ───────── */}
          <Box component="section" sx={cardSx}>
            <SectionHeading
              step="Part 1"
              title="Verify what we found publicly"
              subtitle="These facts come from public sources. Tap one choice for each. If something is wrong or missing, tell us in your own words."
            />
            {dossier.publicFacts.length === 0 ? (
              <Typography sx={{ fontFamily: SANS_FONT, color: MUTED_INK }}>
                We have no public facts to check with you. You can go straight to the questions below.
              </Typography>
            ) : (
              <Stack spacing={2}>
                {dossier.publicFacts.map((fact, idx) => {
                  const entry = draft.factChecks[fact.id];
                  const verdict = entry?.verdict;
                  const needsNote =
                    verdict === 'needs_correction' || verdict === 'add_context';
                  return (
                    <Box
                      key={fact.id}
                      sx={{
                        border: `1px solid ${HAIRLINE}`,
                        borderRadius: '14px',
                        p: { xs: 2, sm: 2.5 },
                        bgcolor: SHEET_WHITE,
                      }}
                    >
                      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                        <Box
                          sx={{
                            width: 34,
                            height: 34,
                            flexShrink: 0,
                            borderRadius: '50%',
                            bgcolor: FOREST_WASH,
                            color: FOREST_DEEP,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: SERIF_FONT,
                            fontWeight: 700,
                            fontSize: '0.95rem',
                          }}
                        >
                          {idx + 1}
                        </Box>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          {fact.dateOrYear ? (
                            <Typography
                              sx={{
                                fontFamily: SANS_FONT,
                                fontSize: '0.78rem',
                                fontWeight: 800,
                                letterSpacing: '0.08em',
                                textTransform: 'uppercase',
                                color: FOREST,
                              }}
                            >
                              {fact.dateOrYear}
                            </Typography>
                          ) : null}
                          <Typography
                            sx={{
                              fontFamily: SERIF_FONT,
                              fontSize: { xs: '1.05rem', sm: '1.15rem' },
                              lineHeight: 1.55,
                              color: SLATE_INK,
                              mt: 0.5,
                            }}
                          >
                            {fact.statement}
                          </Typography>
                          {fact.sourceTitle ? (
                            isSafeHttpUrl(fact.sourceUrl) ? (
                              <Box
                                component="a"
                                href={fact.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                sx={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 0.6,
                                  mt: 1,
                                  fontFamily: SANS_FONT,
                                  fontSize: '0.86rem',
                                  fontWeight: 600,
                                  color: FOREST,
                                  textDecoration: 'underline',
                                  textUnderlineOffset: 3,
                                  wordBreak: 'break-word',
                                }}
                              >
                                Source: {fact.sourceTitle}
                                <ExternalLink size={13} />
                              </Box>
                            ) : (
                              <Typography
                                sx={{
                                  fontFamily: SANS_FONT,
                                  fontSize: '0.86rem',
                                  color: MUTED_INK,
                                  mt: 1,
                                }}
                              >
                                Source: {fact.sourceTitle}
                              </Typography>
                            )
                          ) : null}
                        </Box>
                      </Box>

                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2, pl: { sm: 6.5 } }}>
                        <Pill
                          label="Accurate"
                          active={verdict === 'accurate'}
                          disabled={isLocked}
                          onClick={() => setVerdict(fact.id, 'accurate')}
                          ariaLabel={`Mark fact ${idx + 1} as accurate`}
                        />
                        <Pill
                          label="Correct This"
                          active={verdict === 'needs_correction'}
                          disabled={isLocked}
                          ink={AMBER_INK}
                          wash={AMBER_WASH}
                          onClick={() => setVerdict(fact.id, 'needs_correction')}
                          ariaLabel={`Correct fact ${idx + 1}`}
                        />
                        <Pill
                          label="Add Context"
                          active={verdict === 'add_context'}
                          disabled={isLocked}
                          ink={INDIGO_INK}
                          wash={INDIGO_WASH}
                          onClick={() => setVerdict(fact.id, 'add_context')}
                          ariaLabel={`Add context to fact ${idx + 1}`}
                        />
                      </Box>

                      <Collapse in={needsNote} unmountOnExit>
                        <Box sx={{ mt: 2, pl: { sm: 6.5 } }}>
                          <TextField
                            fullWidth
                            multiline
                            minRows={3}
                            disabled={isLocked}
                            label={
                              verdict === 'needs_correction'
                                ? 'What is the correct detail?'
                                : 'What should readers know?'
                            }
                            placeholder={
                              verdict === 'needs_correction'
                                ? 'Tell us exactly what should change.'
                                : 'Share the part of the story this fact leaves out.'
                            }
                            value={entry?.note || ''}
                            onChange={(e) => setVerdictNote(fact.id, e.target.value)}
                            slotProps={{ htmlInput: { maxLength: 1500 } }}
                            sx={fieldSx}
                          />
                        </Box>
                      </Collapse>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Box>

          {/* ───────── Section 3: Missing questions and ways to answer ───────── */}
          <Box component="section" sx={cardSx}>
            <SectionHeading
              step="Part 2"
              title="The questions only you can answer"
              subtitle="Public sources cannot tell this part of the story. Pick any way to answer that feels easy. You may also use all three."
            />

            <Stack spacing={1.5} sx={{ mb: 3 }}>
              {questions.map((q, idx) => (
                <Box
                  key={q.id}
                  sx={{
                    display: 'flex',
                    gap: 1.75,
                    alignItems: 'flex-start',
                    p: 2,
                    borderRadius: '12px',
                    bgcolor: PAPER_GROUND,
                    border: `1px solid ${HAIRLINE}`,
                  }}
                >
                  <Typography
                    sx={{
                      fontFamily: SERIF_FONT,
                      fontWeight: 700,
                      fontSize: '1.3rem',
                      color: FOREST,
                      minWidth: 22,
                      lineHeight: 1.3,
                    }}
                  >
                    {idx + 1}
                  </Typography>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      sx={{
                        fontFamily: SERIF_FONT,
                        fontSize: '1.08rem',
                        lineHeight: 1.5,
                        color: SLATE_INK,
                      }}
                    >
                      {q.question}
                    </Typography>
                    {q.whyNeeded ? (
                      <Typography
                        sx={{
                          fontFamily: SANS_FONT,
                          fontSize: '0.86rem',
                          lineHeight: 1.6,
                          color: MUTED_INK,
                          mt: 0.5,
                        }}
                      >
                        Why we ask: {q.whyNeeded}
                      </Typography>
                    ) : null}
                  </Box>
                </Box>
              ))}
            </Stack>

            <Box
              role="tablist"
              aria-label="Ways to answer"
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
                gap: 1.25,
                mb: 3,
              }}
            >
              {tabs.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <Box
                    key={tab.id}
                    component="button"
                    type="button"
                    role="tab"
                    id={`answer-tab-${tab.id}`}
                    aria-selected={selected}
                    aria-controls={`answer-panel-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    sx={{
                      textAlign: 'left',
                      cursor: 'pointer',
                      p: 1.75,
                      borderRadius: '12px',
                      border: `1.5px solid ${selected ? FOREST : HAIRLINE_STRONG}`,
                      bgcolor: selected ? FOREST_WASH : SHEET_WHITE,
                      color: selected ? FOREST_DEEP : SECONDARY_INK,
                      display: 'flex',
                      gap: 1.25,
                      alignItems: 'flex-start',
                      fontFamily: SANS_FONT,
                      '&:hover': { borderColor: FOREST },
                      '&:focus-visible': { outline: `2px solid ${FOREST}`, outlineOffset: 2 },
                    }}
                  >
                    <Box sx={{ mt: '2px', flexShrink: 0 }}>{tab.icon}</Box>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography sx={{ fontFamily: SANS_FONT, fontWeight: 700, fontSize: '0.9rem', lineHeight: 1.35 }}>
                        {tab.label}
                      </Typography>
                      <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.78rem', color: MUTED_INK, mt: 0.25 }}>
                        {tab.hint}
                      </Typography>
                    </Box>
                    {tab.done ? <CheckCircle2 size={18} color={FOREST} style={{ flexShrink: 0 }} /> : null}
                  </Box>
                );
              })}
            </Box>

            {/* Tab A: call */}
            {activeTab === 'call' ? (
              <Box
                role="tabpanel"
                id="answer-panel-call"
                aria-labelledby="answer-tab-call"
                sx={{ display: 'grid', gap: 3 }}
              >
                <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.96rem', lineHeight: 1.7, color: SECONDARY_INK }}>
                  Prefer to talk? Pick how you would like to meet and when you are free. We will confirm a time by email or WhatsApp.
                </Typography>

                <Box>
                  <Typography sx={{ fontFamily: SANS_FONT, fontWeight: 700, fontSize: '0.88rem', mb: 1.25 }}>
                    How should we meet?
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {CALL_CHANNEL_OPTIONS.map((opt) => (
                      <Pill
                        key={opt.value}
                        label={opt.label}
                        active={draft.callPreferenceChannel === opt.value}
                        disabled={isLocked}
                        onClick={() =>
                          updateDraft({
                            callPreferenceChannel:
                              draft.callPreferenceChannel === opt.value ? '' : opt.value,
                          })
                        }
                      />
                    ))}
                  </Box>
                  {draft.callPreferenceChannel ? (
                    <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.84rem', color: MUTED_INK, mt: 1.25 }}>
                      {
                        CALL_CHANNEL_OPTIONS.find(
                          (o) => o.value === draft.callPreferenceChannel
                        )?.hint
                      }
                    </Typography>
                  ) : null}
                </Box>

                <TextField
                  select
                  fullWidth
                  disabled={isLocked}
                  label="Your timezone"
                  value={draft.callTimezone}
                  onChange={(e) => updateDraft({ callTimezone: e.target.value })}
                  slotProps={{
                    inputLabel: { shrink: true },
                    select: {
                      MenuProps: {
                        slotProps: {
                          paper: {
                            sx: {
                              bgcolor: '#FFFFFF',
                              backgroundImage: 'none',
                              border: `1px solid ${HAIRLINE}`,
                              boxShadow: '0 14px 36px -14px rgba(15, 23, 42, 0.2)',
                            },
                          },
                        },
                      },
                    },
                  }}
                  sx={fieldSx}
                >
                  {tzOptions.map((tz) => (
                    <MenuItem key={tz} value={tz}>
                      {tz.replace(/_/g, ' ')}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  fullWidth
                  multiline
                  minRows={3}
                  disabled={isLocked}
                  label="Dates and times that work for you"
                  placeholder="Example: Tuesday or Thursday after 4pm, or any weekday morning next week."
                  value={draft.callPreferredWindow}
                  onChange={(e) => updateDraft({ callPreferredWindow: e.target.value })}
                  slotProps={{ htmlInput: { maxLength: 300 } }}
                  sx={fieldSx}
                />
              </Box>
            ) : null}

            {/* Tab B: media */}
            {activeTab === 'media' ? (
              <Box
                role="tabpanel"
                id="answer-panel-media"
                aria-labelledby="answer-tab-media"
                sx={{ display: 'grid', gap: 3 }}
              >
                <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.96rem', lineHeight: 1.7, color: SECONDARY_INK }}>
                  Speak your answer in your own voice. Record right here, or upload something you already have. You can add more than one.
                </Typography>

                <TextField
                  select
                  fullWidth
                  disabled={isLocked}
                  label="This recording answers"
                  value={mediaQuestionId}
                  onChange={(e) => setMediaQuestionId(e.target.value)}
                  slotProps={{
                    inputLabel: { shrink: true },
                    select: {
                      displayEmpty: true,
                      MenuProps: {
                        slotProps: {
                          paper: {
                            sx: {
                              bgcolor: '#FFFFFF',
                              backgroundImage: 'none',
                              border: `1px solid ${HAIRLINE}`,
                              boxShadow: '0 14px 36px -14px rgba(15, 23, 42, 0.2)',
                            },
                          },
                        },
                      },
                    },
                  }}
                  sx={fieldSx}
                >
                  <MenuItem value="">General response</MenuItem>
                  {questions.map((q, idx) => (
                    <MenuItem key={q.id} value={q.id}>
                      {`Question ${idx + 1}: ${q.question.length > 70 ? `${q.question.slice(0, 70)}...` : q.question}`}
                    </MenuItem>
                  ))}
                </TextField>

                <InlineVideoRecorder
                  brandColor={FOREST}
                  uploading={mediaUploading}
                  uploadProgress={mediaProgress}
                  uploadedUrl=""
                  uploadedFileName=""
                  uploadError={mediaError}
                  onVideoReady={(file) => uploadGuestFile(file)}
                  onClearVideo={() => setMediaError(null)}
                  maxRecordSeconds={300}
                />

                <Box
                  onDragOver={(e: React.DragEvent) => {
                    e.preventDefault();
                    if (!isLocked) setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e: React.DragEvent) => {
                    e.preventDefault();
                    setDragActive(false);
                    if (!isLocked) void handleFilesChosen(e.dataTransfer.files);
                  }}
                  sx={{
                    p: { xs: 2.5, sm: 3 },
                    borderRadius: '14px',
                    border: `1.5px dashed ${dragActive ? FOREST : HAIRLINE_STRONG}`,
                    bgcolor: dragActive ? FOREST_WASH : PAPER_GROUND,
                    textAlign: 'center',
                  }}
                >
                  <Upload size={26} color={FOREST} />
                  <Typography sx={{ fontFamily: SANS_FONT, fontWeight: 700, fontSize: '0.98rem', mt: 1 }}>
                    Upload a video, voice note, or document
                  </Typography>
                  <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.84rem', color: MUTED_INK, mt: 0.5 }}>
                    MP4, MOV, WebM, MP3, M4A, WAV, OGG, or PDF. Up to 100 MB each.
                  </Typography>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    hidden
                    accept=".mp4,.mov,.webm,.m4v,.mp3,.m4a,.wav,.ogg,.pdf,video/*,audio/*,application/pdf"
                    onChange={(e) => {
                      void handleFilesChosen(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <Button
                    variant="outlined"
                    disabled={isLocked || mediaUploading}
                    onClick={() => fileInputRef.current?.click()}
                    sx={{ ...secondaryButtonSx, mt: 2 }}
                  >
                    Choose a file
                  </Button>
                  {mediaUploading ? (
                    <Box sx={{ mt: 2 }}>
                      <LinearProgress
                        variant="determinate"
                        value={mediaProgress}
                        sx={{
                          height: 5,
                          borderRadius: 99,
                          bgcolor: HAIRLINE,
                          '& .MuiLinearProgress-bar': { bgcolor: FOREST },
                        }}
                      />
                      <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.8rem', color: MUTED_INK, mt: 0.75 }}>
                        Uploading {mediaProgress}%
                      </Typography>
                    </Box>
                  ) : null}
                </Box>

                {mediaError && !mediaUploading ? (
                  <Alert severity="error" sx={{ fontFamily: SANS_FONT, borderRadius: '10px' }}>
                    {mediaError}
                  </Alert>
                ) : null}

                {draft.mediaResponses.length > 0 ? (
                  <Box>
                    <Typography sx={{ fontFamily: SANS_FONT, fontWeight: 700, fontSize: '0.88rem', mb: 1.25 }}>
                      Your saved recordings and files ({draft.mediaResponses.length})
                    </Typography>
                    <Stack spacing={1.5}>
                      {draft.mediaResponses.map((m) => (
                        <Box
                          key={m.id}
                          sx={{
                            p: 2,
                            border: `1px solid ${HAIRLINE}`,
                            borderRadius: '12px',
                            bgcolor: SHEET_WHITE,
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 1,
                              mb: 1.25,
                            }}
                          >
                            <Box sx={{ minWidth: 0 }}>
                              <Typography
                                noWrap
                                sx={{ fontFamily: SANS_FONT, fontWeight: 700, fontSize: '0.9rem' }}
                              >
                                {m.fileName}
                              </Typography>
                              <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.78rem', color: MUTED_INK }}>
                                {mediaQuestionLabel(m.questionId)}
                              </Typography>
                            </Box>
                            <Button
                              size="small"
                              disabled={isLocked}
                              onClick={() => removeMedia(m.id)}
                              startIcon={<Trash2 size={15} />}
                              sx={{
                                color: DANGER_INK,
                                fontFamily: SANS_FONT,
                                fontWeight: 700,
                                textTransform: 'none',
                                flexShrink: 0,
                                '&:hover': { bgcolor: DANGER_WASH },
                              }}
                            >
                              Remove
                            </Button>
                          </Box>
                          {m.mediaKind === 'video' ? (
                            <Box
                              component="video"
                              controls
                              playsInline
                              preload="metadata"
                              src={m.url}
                              sx={{
                                width: '100%',
                                maxHeight: 280,
                                borderRadius: '10px',
                                bgcolor: SLATE_INK,
                              }}
                            />
                          ) : m.mediaKind === 'audio' ? (
                            <Box
                              component="audio"
                              controls
                              preload="metadata"
                              src={m.url}
                              sx={{ width: '100%' }}
                            />
                          ) : (
                            <Box
                              component="a"
                              href={m.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.75,
                                fontFamily: SANS_FONT,
                                fontWeight: 600,
                                fontSize: '0.88rem',
                                color: FOREST,
                              }}
                            >
                              <FileText size={16} /> Open document
                            </Box>
                          )}
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                ) : null}
              </Box>
            ) : null}

            {/* Tab C: write */}
            {activeTab === 'write' ? (
              <Box
                role="tabpanel"
                id="answer-panel-write"
                aria-labelledby="answer-tab-write"
                sx={{ display: 'grid', gap: 3 }}
              >
                <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.96rem', lineHeight: 1.7, color: SECONDARY_INK }}>
                  Write as much or as little as you like. Short and honest is perfect. You can skip any question.
                </Typography>
                {questions.map((q, idx) => (
                  <TextField
                    key={q.id}
                    fullWidth
                    multiline
                    minRows={5}
                    disabled={isLocked}
                    label={`Question ${idx + 1}`}
                    placeholder="Type your answer here."
                    value={draft.writtenAnswers[q.id] || ''}
                    onChange={(e) =>
                      updateDraft({
                        writtenAnswers: {
                          ...draftRef.current.writtenAnswers,
                          [q.id]: e.target.value,
                        },
                      })
                    }
                    helperText={`${q.question}${q.whyNeeded ? ` (Why we ask: ${q.whyNeeded})` : ''}`}
                    slotProps={{ htmlInput: { maxLength: 6000 } }}
                    sx={fieldSx}
                  />
                ))}
              </Box>
            ) : null}
          </Box>

          {/* ───────── Section 4: Attribution and consent ───────── */}
          <Box component="section" sx={cardSx}>
            <SectionHeading
              step="Part 3"
              title="How should we credit you?"
              subtitle="This is your choice. Nothing about your story is printed until you pick how your name may be used."
            />

            <Box role="radiogroup" aria-label="Attribution choice" sx={{ display: 'grid', gap: 1.5 }}>
              {CONSENT_TIER_OPTIONS.map((opt) => {
                const selected = draft.consentTier === opt.value;
                return (
                  <Box
                    key={opt.value}
                    component="button"
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={isLocked}
                    onClick={() => updateDraft({ consentTier: opt.value })}
                    sx={{
                      textAlign: 'left',
                      cursor: isLocked ? 'not-allowed' : 'pointer',
                      p: { xs: 2, sm: 2.5 },
                      borderRadius: '14px',
                      border: `1.5px solid ${selected ? FOREST : HAIRLINE_STRONG}`,
                      bgcolor: selected ? FOREST_WASH : SHEET_WHITE,
                      display: 'flex',
                      gap: 1.75,
                      alignItems: 'flex-start',
                      fontFamily: SANS_FONT,
                      '&:hover': { borderColor: FOREST },
                      '&:focus-visible': { outline: `2px solid ${FOREST}`, outlineOffset: 2 },
                    }}
                  >
                    <Box
                      sx={{
                        width: 22,
                        height: 22,
                        flexShrink: 0,
                        mt: '2px',
                        borderRadius: '50%',
                        border: `2px solid ${selected ? FOREST : HAIRLINE_STRONG}`,
                        bgcolor: SHEET_WHITE,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {selected ? (
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: FOREST }} />
                      ) : null}
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontFamily: SANS_FONT, fontWeight: 800, fontSize: '1rem', color: SLATE_INK }}>
                        {opt.label}
                      </Typography>
                      <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.92rem', lineHeight: 1.6, color: SECONDARY_INK, mt: 0.5 }}>
                        {opt.summary}
                      </Typography>
                      <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.82rem', lineHeight: 1.6, color: MUTED_INK, mt: 0.75 }}>
                        {opt.detail}
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Box>

            <Box sx={{ mt: 3 }}>
              <TextField
                fullWidth
                disabled={isLocked}
                label="Type your full name to confirm"
                value={draft.consentSignedName}
                onChange={(e) => updateDraft({ consentSignedName: e.target.value })}
                helperText="Typing your name works like a signature for the choice above."
                autoComplete="name"
                slotProps={{ htmlInput: { maxLength: 160 } }}
                sx={fieldSx}
              />
            </Box>

            {notice ? (
              <Alert
                severity={notice.type}
                sx={{ mt: 3, fontFamily: SANS_FONT, borderRadius: '10px' }}
              >
                {notice.text}
              </Alert>
            ) : null}

            <Box
              sx={{
                mt: 3,
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                flexWrap: 'wrap',
                gap: 1.5,
              }}
            >
              <Button
                variant="outlined"
                disabled={isLocked || manualSaving || submitting}
                onClick={() => void handleSaveProgress()}
                startIcon={manualSaving ? <CircularProgress size={16} /> : <ShieldCheck size={17} />}
                sx={secondaryButtonSx}
              >
                Save Progress
              </Button>
              <Button
                variant="contained"
                disabled={isLocked || submitting || manualSaving}
                onClick={() => void handleSubmit()}
                startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <CheckCircle2 size={17} />}
                sx={primaryButtonSx}
              >
                {isSubmitted ? 'Update My Submission' : 'Submit Interview & Consent'}
              </Button>
              {isSubmitted ? (
                <Button
                  variant="text"
                  onClick={handleDownloadReceipt}
                  startIcon={<Download size={17} />}
                  sx={{
                    color: FOREST_DEEP,
                    fontFamily: SANS_FONT,
                    fontWeight: 700,
                    textTransform: 'none',
                    fontSize: '0.9rem',
                  }}
                >
                  Download Signed Copy (.txt)
                </Button>
              ) : null}
            </Box>
          </Box>

          {/* ───────── Section 5: Thank you and inner circle (after submission only) ───────── */}
          {isSubmitted ? (
            <Box
              component="section"
              id="inner-circle"
              sx={{ ...cardSx, borderColor: FOREST_BORDER, scrollMarginTop: 24 }}
            >
              <SectionHeading
                step="Thank you"
                title="We received your story"
                subtitle={`Thank you, ${dossier.subjectFullName.split(/\s+/)[0] || 'friend'}. Your time and trust mean a great deal to us. Our editor will read everything with care and will not print anything that goes against your name choice. The extras below are optional.`}
              />

              <Stack spacing={3.5}>
                {/* Complimentary edition */}
                <Box sx={{ p: { xs: 2, sm: 2.5 }, border: `1px solid ${HAIRLINE}`, borderRadius: '14px' }}>
                  <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'center', mb: 1.5 }}>
                    <Gift size={20} color={FOREST} />
                    <Typography sx={{ fontFamily: SERIF_FONT, fontWeight: 700, fontSize: '1.2rem' }}>
                      Your complimentary edition
                    </Typography>
                  </Box>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={compRequested}
                        onChange={(e) => setCompRequested(e.target.checked)}
                        sx={{ color: HAIRLINE_STRONG, '&.Mui-checked': { color: FOREST } }}
                      />
                    }
                    label={
                      <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.95rem' }}>
                        Please send me a free copy of the book when it prints.
                      </Typography>
                    }
                  />
                  <Collapse in={compRequested} unmountOnExit>
                    <TextField
                      fullWidth
                      multiline
                      minRows={2}
                      label="Delivery city and address, or email for a digital copy"
                      value={compAddress}
                      onChange={(e) => setCompAddress(e.target.value)}
                      slotProps={{ htmlInput: { maxLength: 500 } }}
                      sx={{ ...fieldSx, mt: 1.5 }}
                    />
                  </Collapse>
                </Box>

                {/* Peer nominations */}
                <Box sx={{ p: { xs: 2, sm: 2.5 }, border: `1px solid ${HAIRLINE}`, borderRadius: '14px' }}>
                  <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'center', mb: 0.75 }}>
                    <UserPlus size={20} color={FOREST} />
                    <Typography sx={{ fontFamily: SERIF_FONT, fontWeight: 700, fontSize: '1.2rem' }}>
                      Nominate one or two peers or mentors
                    </Typography>
                  </Box>
                  <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.9rem', lineHeight: 1.65, color: SECONDARY_INK, mb: 2 }}>
                    Who else has a true story that readers should hear? We will ask for their permission before we write.
                  </Typography>

                  {dossier.peerReferrals.length > 0 ? (
                    <Stack spacing={1} sx={{ mb: 2.5 }}>
                      {dossier.peerReferrals.map((ref) => (
                        <Box
                          key={ref.id}
                          sx={{
                            p: 1.5,
                            borderRadius: '10px',
                            bgcolor: FOREST_WASH,
                            border: `1px solid ${FOREST_BORDER}`,
                            display: 'flex',
                            gap: 1,
                            alignItems: 'flex-start',
                          }}
                        >
                          <CheckCircle2 size={16} color={FOREST} style={{ flexShrink: 0, marginTop: 3 }} />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontFamily: SANS_FONT, fontWeight: 700, fontSize: '0.9rem', color: FOREST_DEEP }}>
                              {ref.fullName} (saved)
                            </Typography>
                            {ref.note ? (
                              <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.82rem', color: SECONDARY_INK }}>
                                {ref.note}
                              </Typography>
                            ) : null}
                          </Box>
                        </Box>
                      ))}
                    </Stack>
                  ) : null}

                  <Stack spacing={2.5}>
                    {referralRows.map((row, idx) => (
                      <Box
                        key={row.key}
                        sx={{
                          display: 'grid',
                          gap: 1.5,
                          p: 2,
                          borderRadius: '12px',
                          bgcolor: PAPER_GROUND,
                          border: `1px solid ${HAIRLINE}`,
                        }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography sx={{ fontFamily: SANS_FONT, fontWeight: 800, fontSize: '0.78rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: FOREST }}>
                            Nomination {idx + 1}
                          </Typography>
                          {referralRows.length > 1 ? (
                            <Button
                              size="small"
                              onClick={() =>
                                setReferralRows((rows) => rows.filter((r) => r.key !== row.key))
                              }
                              sx={{ color: MUTED_INK, textTransform: 'none', fontFamily: SANS_FONT }}
                            >
                              Remove
                            </Button>
                          ) : null}
                        </Box>
                        <TextField
                          fullWidth
                          label="Name"
                          value={row.fullName}
                          onChange={(e) => updateReferralRow(row.key, { fullName: e.target.value })}
                          slotProps={{ htmlInput: { maxLength: 140 } }}
                          sx={fieldSx}
                        />
                        <TextField
                          fullWidth
                          multiline
                          minRows={2}
                          label="Why their story matters"
                          value={row.why}
                          onChange={(e) => updateReferralRow(row.key, { why: e.target.value })}
                          slotProps={{ htmlInput: { maxLength: 600 } }}
                          sx={fieldSx}
                        />
                        <TextField
                          fullWidth
                          label="Best way to introduce or reach them"
                          placeholder="An email, a WhatsApp number, or how you would like to introduce us"
                          value={row.reach}
                          onChange={(e) => updateReferralRow(row.key, { reach: e.target.value })}
                          slotProps={{ htmlInput: { maxLength: 240 } }}
                          sx={fieldSx}
                        />
                      </Box>
                    ))}
                  </Stack>
                  {referralRows.length < 2 && dossier.peerReferrals.length + referralRows.length < 10 ? (
                    <Button
                      onClick={() =>
                        setReferralRows((rows) => [
                          ...rows,
                          { key: `ref-${Date.now()}`, fullName: '', why: '', reach: '' },
                        ])
                      }
                      startIcon={<Plus size={16} />}
                      sx={{ mt: 1.5, color: FOREST, textTransform: 'none', fontFamily: SANS_FONT, fontWeight: 700 }}
                    >
                      Add a second person
                    </Button>
                  ) : null}
                </Box>

                {/* Sponsorship */}
                <Box sx={{ border: `1px solid ${HAIRLINE}`, borderRadius: '14px', overflow: 'hidden' }}>
                  <Box
                    component="button"
                    type="button"
                    onClick={() => setSponsorOpen((open) => !open)}
                    aria-expanded={sponsorOpen}
                    sx={{
                      width: '100%',
                      textAlign: 'left',
                      cursor: 'pointer',
                      p: { xs: 2, sm: 2.5 },
                      border: 0,
                      bgcolor: SHEET_WHITE,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.25,
                      fontFamily: SANS_FONT,
                      '&:focus-visible': { outline: `2px solid ${FOREST}`, outlineOffset: -2 },
                    }}
                  >
                    <School size={20} color={FOREST} style={{ flexShrink: 0 }} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontFamily: SERIF_FONT, fontWeight: 700, fontSize: '1.2rem' }}>
                        Optional: give copies to a school or community
                      </Typography>
                      <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.84rem', color: MUTED_INK, mt: 0.25 }}>
                        Only if you wish. There is no pressure.
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        transform: sponsorOpen ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s',
                        color: MUTED_INK,
                      }}
                    >
                      <ChevronDown size={20} />
                    </Box>
                  </Box>
                  <Collapse in={sponsorOpen} unmountOnExit>
                    <Box sx={{ p: { xs: 2, sm: 2.5 }, pt: 0, display: 'grid', gap: 2 }}>
                      {dossier.guestSponsoredContributionId ? (
                        <Box
                          sx={{
                            p: 2,
                            borderRadius: '12px',
                            bgcolor: FOREST_WASH,
                            border: `1px solid ${FOREST_BORDER}`,
                          }}
                        >
                          <Typography sx={{ fontFamily: SANS_FONT, fontWeight: 700, color: FOREST_DEEP, fontSize: '0.95rem' }}>
                            Your copy sponsorship is recorded. Thank you.
                          </Typography>
                          <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.84rem', color: SECONDARY_INK, mt: 0.5, wordBreak: 'break-all' }}>
                            Reference: {dossier.guestSponsoredContributionId}
                          </Typography>
                        </Box>
                      ) : (
                        <>
                          <Box>
                            <Typography sx={{ fontFamily: SANS_FONT, fontWeight: 700, fontSize: '0.88rem', mb: 1.25 }}>
                              How many copies?
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                              {SPONSOR_PRESETS.map((n) => (
                                <Pill
                                  key={n}
                                  label={String(n)}
                                  active={sponsorCopies === n}
                                  onClick={() => setSponsorCopies(sponsorCopies === n ? null : n)}
                                  ariaLabel={`${n} ${n === 1 ? 'copy' : 'copies'}`}
                                />
                              ))}
                            </Box>
                          </Box>
                          <TextField
                            fullWidth
                            label="School, campus, or community name"
                            value={sponsorGroup}
                            onChange={(e) => setSponsorGroup(e.target.value)}
                            slotProps={{ htmlInput: { maxLength: 160 } }}
                            sx={fieldSx}
                          />
                          <TextField
                            fullWidth
                            label="Your email or phone, if we do not have it yet"
                            value={sponsorContact}
                            onChange={(e) => setSponsorContact(e.target.value)}
                            slotProps={{ htmlInput: { maxLength: 160 } }}
                            sx={fieldSx}
                          />
                          <Typography sx={{ fontFamily: SANS_FONT, fontSize: '0.82rem', color: MUTED_INK }}>
                            Our team will contact you to arrange this. You are not charged on this page.
                          </Typography>
                        </>
                      )}
                    </Box>
                  </Collapse>
                </Box>

                {circleNotice ? (
                  <Alert severity={circleNotice.type} sx={{ fontFamily: SANS_FONT, borderRadius: '10px' }}>
                    {circleNotice.text}
                  </Alert>
                ) : null}

                <Box>
                  <Button
                    variant="contained"
                    disabled={circleSaving}
                    onClick={() => void handleSaveInnerCircle()}
                    startIcon={circleSaving ? <CircularProgress size={16} color="inherit" /> : <CheckCircle2 size={17} />}
                    sx={primaryButtonSx}
                  >
                    Save Inner Circle Details
                  </Button>
                </Box>
              </Stack>
            </Box>
          ) : null}

          <Typography
            sx={{
              fontFamily: SANS_FONT,
              fontSize: '0.8rem',
              color: MUTED_INK,
              textAlign: 'center',
              pb: 2,
            }}
          >
            Prepared by the FoodNerve Research Desk. This private page is only for you.
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
