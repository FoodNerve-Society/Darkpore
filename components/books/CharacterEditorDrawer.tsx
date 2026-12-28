'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Drawer,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import {
  Camera,
  CheckCircle2,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { auth } from '@/lib/firebase/client';
import { plusJakartaSans } from '@/theme/fonts';
import {
  CONSENT_TIER_OPTIONS,
  CONTINENT_OPTIONS,
  type ContinentOption,
  type FactCheckEntry,
  type GuestConsentTier,
  type PublicFactItem,
  type StorySlotKind,
  type WorkerBookCharacterDraft,
} from '@/lib/books/storyDeskConstants';
import {
  createOrUpdateBookCharacter,
  getWorkerChapterCharacters,
  setCharacterPublicAndVerificationAdmin,
} from '@/lib/actions/bookStoryDesk';

const PAPER_GROUND = '#FAFBF9';
const SHEET_WHITE = '#FFFFFF';
const SLATE_INK = '#0F172A';
const SECONDARY_INK = '#475569';
const MUTED_INK = '#64748B';
const FOREST_DEEP = '#064E3B';
const FOREST_WASH = '#ECFDF5';
const HAIRLINE = '#E2E8F0';
const PARCHMENT_BG = '#FBF7EE';
const PARCHMENT_BORDER = 'rgba(180, 145, 95, 0.28)';

const SERIF_FONT = 'var(--font-source-serif), Georgia, serif';
const SANS_FONT = plusJakartaSans.style.fontFamily;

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

function makeEmptyFactRow(): PublicFactItem {
  return {
    id: `fact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    dateOrYear: '',
    statement: '',
    sourceTitle: '',
    sourceUrl: '',
  };
}

function areFactChecksEqual(
  a: Record<string, FactCheckEntry>,
  b: Record<string, FactCheckEntry>,
): boolean {
  const aKeys = Object.keys(a).sort();
  const bKeys = Object.keys(b).sort();
  if (aKeys.length !== bKeys.length) return false;
  for (let i = 0; i < aKeys.length; i++) {
    const key = aKeys[i];
    if (key !== bKeys[i]) return false;
    if (a[key]?.verdict !== b[key]?.verdict) return false;
  }
  return true;
}

export interface CharacterEditorDrawerProps {
  open: boolean;
  onClose: () => void;
  campaignId: string;
  isBook: boolean;
  chapters: Array<{ number: number; title: string }>;
  initialChapterNumber: number;
  editingCharacter: WorkerBookCharacterDraft | null;
  canPublish: boolean;
  onSaved: (updatedList: WorkerBookCharacterDraft[]) => void;
}

export default function CharacterEditorDrawer(props: CharacterEditorDrawerProps) {
  const { open, onClose, editingCharacter, initialChapterNumber, chapters } = props;
  const [saving, setSaving] = useState(false);

  const formKey = editingCharacter
    ? `edit-${editingCharacter.id}-${editingCharacter.updatedAt}`
    : `new-${initialChapterNumber}-${chapters.length}`;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={saving ? undefined : onClose}
      slotProps={{
        paper: {
          sx: {
            width: '100%',
            maxWidth: 520,
            bgcolor: PAPER_GROUND,
            backgroundImage:
              'linear-gradient(180deg, #FBF7EE 0%, #FAFBF9 32%, #FFFFFF 100%)',
            borderLeft: `1px solid ${PARCHMENT_BORDER}`,
            fontFamily: SANS_FONT,
            display: 'flex',
            flexDirection: 'column',
          },
        },
      }}
    >
      {open && (
        <CharacterEditorForm
          key={formKey}
          {...props}
          saving={saving}
          setSaving={setSaving}
        />
      )}
    </Drawer>
  );
}

function CharacterEditorForm({
  onClose,
  campaignId,
  isBook,
  chapters,
  initialChapterNumber,
  editingCharacter,
  canPublish,
  onSaved,
  saving,
  setSaving,
}: CharacterEditorDrawerProps & {
  saving: boolean;
  setSaving: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const isEditing = Boolean(editingCharacter);

  const defaultChapter = editingCharacter
    ? editingCharacter.chapterNumber
    : chapters.some((c) => c.number === initialChapterNumber)
      ? initialChapterNumber
      : chapters[0]?.number || 1;

  const [chapterNumber, setChapterNumber] = useState<number>(defaultChapter);
  const [slotKind, setSlotKind] = useState<StorySlotKind>(
    editingCharacter?.slotKind || 'human_story',
  );
  const [subjectFullName, setSubjectFullName] = useState(
    editingCharacter?.subjectFullName || '',
  );
  const [subjectRoleOrHeadline, setSubjectRoleOrHeadline] = useState(
    editingCharacter?.subjectRoleOrHeadline || '',
  );
  const [continent, setContinent] = useState<ContinentOption | ''>(
    editingCharacter?.continent || '',
  );
  const [country, setCountry] = useState(editingCharacter?.country || '');
  const [consentTier, setConsentTier] = useState<GuestConsentTier | ''>(
    editingCharacter ? editingCharacter.consentTier || '' : 'named_after_quote_review',
  );
  const [publicPhotoUrl, setPublicPhotoUrl] = useState<string | null>(
    editingCharacter?.publicPhotoUrl || null,
  );
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [publicResearchSummary, setPublicResearchSummary] = useState(
    editingCharacter?.publicResearchSummary || '',
  );
  const [publicFacts, setPublicFacts] = useState<PublicFactItem[]>(() =>
    editingCharacter && editingCharacter.publicFacts.length > 0
      ? editingCharacter.publicFacts.map((f) => ({ ...f }))
      : [],
  );
  const [factChecks, setFactChecks] = useState<Record<string, FactCheckEntry>>(() =>
    editingCharacter ? { ...(editingCharacter.factChecks || {}) } : {},
  );
  const [isPublicOnBook, setIsPublicOnBook] = useState(
    Boolean(editingCharacter?.isPublicOnBook),
  );
  const [profileVerified, setProfileVerified] = useState(
    editingCharacter?.status === 'locked',
  );

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const handleRemovePhoto = () => {
    if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoPreviewUrl(null);
    setPublicPhotoUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Pick an image file such as JPG, PNG, or WebP.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Keep portrait photos under 10 MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (photoPreviewUrl && photoPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    const localUrl = URL.createObjectURL(file);
    setPhotoPreviewUrl(localUrl);
    setUploadingPhoto(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'book_characters');

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = (await res.json()) as { secure_url?: string; error?: string };

      if (!res.ok || !data.secure_url) {
        URL.revokeObjectURL(localUrl);
        setPhotoPreviewUrl(null);
        setErrorMsg(data.error || 'Could not upload portrait photo. Try again.');
        return;
      }

      setPublicPhotoUrl(data.secure_url);
    } catch {
      URL.revokeObjectURL(localUrl);
      setPhotoPreviewUrl(null);
      setErrorMsg('A network error stopped the photo upload. Try again.');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddFact = () => {
    setPublicFacts((prev) => [...prev, makeEmptyFactRow()]);
  };

  const handleUpdateFact = (
    factId: string,
    field: keyof Omit<PublicFactItem, 'id'>,
    value: string,
  ) => {
    setPublicFacts((prev) =>
      prev.map((row) => (row.id === factId ? { ...row, [field]: value } : row)),
    );
  };

  const handleRemoveFact = (factId: string) => {
    setPublicFacts((prev) => prev.filter((row) => row.id !== factId));
    setFactChecks((prev) => {
      if (!(factId in prev)) return prev;
      const next = { ...prev };
      delete next[factId];
      return next;
    });
  };

  const handleToggleFactVerified = (factId: string) => {
    if (!canPublish) return;
    setFactChecks((prev) => {
      const current = prev[factId]?.verdict === 'accurate';
      const next = { ...prev };
      if (current) {
        delete next[factId];
      } else {
        next[factId] = {
          verdict: 'accurate',
          updatedAt: new Date().toISOString(),
        };
      }
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (uploadingPhoto) {
      setErrorMsg('Wait for the portrait photo to finish uploading.');
      return;
    }

    const cleanName = subjectFullName.trim();
    if (cleanName.length < 2) {
      setErrorMsg('Enter a name or pseudonym with at least 2 characters.');
      return;
    }

    const cleanedFacts = publicFacts
      .map((f) => ({
        id: f.id,
        dateOrYear: f.dateOrYear.trim(),
        statement: f.statement.trim(),
        sourceTitle: f.sourceTitle.trim(),
        sourceUrl: f.sourceUrl.trim(),
      }))
      .filter((f) => f.dateOrYear || f.statement || f.sourceTitle || f.sourceUrl);

    for (const fact of cleanedFacts) {
      if (fact.sourceUrl && !/^https?:\/\//i.test(fact.sourceUrl)) {
        setErrorMsg('Every source link must start with http:// or https://.');
        return;
      }
    }

    const user = auth.currentUser;
    if (!user) {
      setErrorMsg('Please sign in again to save character details.');
      return;
    }

    setSaving(true);
    try {
      const idToken = await user.getIdToken();
      const fallbackUid = user.uid;

      const saveRes = await createOrUpdateBookCharacter({
        campaignId,
        idToken,
        fallbackUid,
        slotId: editingCharacter?.id || null,
        chapterNumber,
        slotKind,
        subjectFullName: cleanName,
        subjectRoleOrHeadline: subjectRoleOrHeadline.trim(),
        continent,
        country: country.trim(),
        publicPhotoUrl: publicPhotoUrl || null,
        publicResearchSummary: publicResearchSummary.trim(),
        publicFacts: cleanedFacts,
        consentTier,
      });

      if (!saveRes.success || !saveRes.character) {
        setErrorMsg(saveRes.error || 'Could not save this character right now.');
        return;
      }

      if (canPublish) {
        const validFactIdSet = new Set(cleanedFacts.map((f) => f.id));
        const prunedChecks: Record<string, FactCheckEntry> = {};
        for (const [key, val] of Object.entries(factChecks)) {
          if (validFactIdSet.has(key) && val?.verdict) {
            prunedChecks[key] = val;
          }
        }

        const initialPublic = Boolean(editingCharacter?.isPublicOnBook);
        const initialVerified = editingCharacter?.status === 'locked';
        const initialChecks = editingCharacter?.factChecks || {};

        const publishChanged =
          isPublicOnBook !== initialPublic ||
          profileVerified !== initialVerified ||
          !areFactChecksEqual(prunedChecks, initialChecks);

        if (publishChanged) {
          const pubRes = await setCharacterPublicAndVerificationAdmin({
            campaignId,
            slotId: saveRes.character.id,
            idToken,
            fallbackUid,
            isPublicOnBook,
            factChecks: prunedChecks,
            ...(profileVerified !== initialVerified
              ? { status: profileVerified ? 'locked' : 'mapping' }
              : {}),
          });

          if (!pubRes.success) {
            const refreshedAfterDraft = await getWorkerChapterCharacters(
              campaignId,
              idToken,
              fallbackUid,
            );
            if (refreshedAfterDraft.allowed) {
              onSaved(refreshedAfterDraft.characters);
            }
            setErrorMsg(
              pubRes.error ||
                'Draft saved, but visibility and verification settings could not update.',
            );
            return;
          }
        }
      }

      const refreshed = await getWorkerChapterCharacters(campaignId, idToken, fallbackUid);
      if (refreshed.allowed) {
        onSaved(refreshed.characters);
      }
      onClose();
    } catch {
      setErrorMsg('A network error stopped your save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const displayedPhoto = publicPhotoUrl || photoPreviewUrl || undefined;

  return (
    <>
      {/* Sticky Drawer Header */}
      <Box
        sx={{
          px: { xs: 2.5, sm: 3.25 },
          py: 2.25,
          borderBottom: `1px solid ${PARCHMENT_BORDER}`,
          bgcolor: PARCHMENT_BG,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{
              fontFamily: SERIF_FONT,
              fontSize: '1.35rem',
              fontWeight: 600,
              color: SLATE_INK,
              lineHeight: 1.2,
            }}
          >
            {isEditing ? 'Edit chapter person' : 'Add person to chapter'}
          </Typography>
          <Typography sx={{ fontSize: '0.8rem', color: SECONDARY_INK, mt: 0.3 }}>
            {isBook
              ? 'Save research notes, public facts, and sources for this chapter.'
              : 'Save research notes and verified sources for this milestone.'}
          </Typography>
        </Box>

        <IconButton
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close character editor"
          sx={{
            color: SECONDARY_INK,
            border: `1px solid ${HAIRLINE}`,
            bgcolor: SHEET_WHITE,
            '&:hover': { bgcolor: '#F1F5F9', color: SLATE_INK },
          }}
        >
          <X size={18} />
        </IconButton>
      </Box>

      {/* Form Body */}
      <Box
        component="form"
        onSubmit={handleSave}
        noValidate
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
        }}
      >
        <Box
          sx={{
            flex: 1,
            overflowY: 'auto',
            px: { xs: 2.5, sm: 3.25 },
            py: 3,
          }}
        >
          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2.5, borderRadius: '12px', fontSize: '0.84rem' }}>
              {errorMsg}
            </Alert>
          )}

          <Stack spacing={2.5}>
            {/* Portrait Photo Upload */}
            <Box
              sx={{
                p: 2,
                borderRadius: '16px',
                bgcolor: SHEET_WHITE,
                border: `1px solid ${HAIRLINE}`,
                display: 'flex',
                alignItems: 'center',
                gap: 2,
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                style={{ display: 'none' }}
                aria-label="Upload portrait photo"
              />

              <Box
                component="button"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload portrait photo"
                sx={{
                  position: 'relative',
                  p: 0,
                  border: 0,
                  background: 'transparent',
                  cursor: 'pointer',
                  borderRadius: '999px',
                  flexShrink: 0,
                  '&:focus-visible': {
                    outline: `2px solid ${FOREST_DEEP}`,
                    outlineOffset: 3,
                  },
                }}
              >
                <Avatar
                  src={displayedPhoto}
                  alt={subjectFullName || 'Portrait preview'}
                  sx={{
                    width: 68,
                    height: 68,
                    bgcolor: '#3E1A14',
                    color: '#FDF4E3',
                    fontFamily: SERIF_FONT,
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    border: '2px solid #E9D3AA',
                    opacity: uploadingPhoto ? 0.55 : 1,
                  }}
                >
                  {subjectFullName.trim() ? getInitials(subjectFullName) : <Camera size={22} />}
                </Avatar>

                {uploadingPhoto && (
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: '999px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: 'rgba(15, 23, 42, 0.3)',
                    }}
                  >
                    <CircularProgress size={22} sx={{ color: SHEET_WHITE }} />
                  </Box>
                )}
              </Box>

              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography sx={{ fontSize: '0.88rem', fontWeight: 700, color: SLATE_INK }}>
                  Portrait photo
                </Typography>
                <Typography sx={{ fontSize: '0.78rem', color: MUTED_INK, mb: 1 }}>
                  Optional. Hidden automatically if this person uses a pseudonym.
                </Typography>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  <Button
                    type="button"
                    size="small"
                    variant="outlined"
                    startIcon={<Camera size={14} />}
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    sx={{
                      borderRadius: '999px',
                      textTransform: 'none',
                      fontFamily: SANS_FONT,
                      fontWeight: 600,
                      fontSize: '0.78rem',
                      borderColor: HAIRLINE,
                      color: SLATE_INK,
                      '&:hover': { borderColor: FOREST_DEEP, color: FOREST_DEEP },
                    }}
                  >
                    {displayedPhoto ? 'Change photo' : 'Upload photo'}
                  </Button>

                  {displayedPhoto && (
                    <Button
                      type="button"
                      size="small"
                      startIcon={<Trash2 size={14} />}
                      disabled={uploadingPhoto}
                      onClick={handleRemovePhoto}
                      sx={{
                        borderRadius: '999px',
                        textTransform: 'none',
                        fontFamily: SANS_FONT,
                        fontWeight: 600,
                        fontSize: '0.78rem',
                        color: '#B91C1C',
                        '&:hover': { bgcolor: '#FEF2F2' },
                      }}
                    >
                      Remove
                    </Button>
                  )}
                </Stack>
              </Box>
            </Box>

            {/* Chapter & Story Type */}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.75}>
              <TextField
                select
                label={isBook ? 'Chapter' : 'Milestone'}
                size="small"
                fullWidth
                disabled={isEditing}
                value={String(chapterNumber)}
                onChange={(e) => setChapterNumber(Number(e.target.value))}
              >
                {chapters.map((ch) => (
                  <MenuItem key={ch.number} value={String(ch.number)}>
                    {isBook ? `Ch. ${String(ch.number).padStart(2, '0')}` : `M${ch.number}`}:{' '}
                    {ch.title}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Story type"
                size="small"
                fullWidth
                disabled={isEditing}
                value={slotKind}
                onChange={(e) => setSlotKind(e.target.value as StorySlotKind)}
              >
                <MenuItem value="human_story">Human Story</MenuItem>
                <MenuItem value="countercase">Countercase</MenuItem>
              </TextField>
            </Stack>

            {/* Name & Role */}
            <TextField
              label="Name (or Pseudonym)"
              size="small"
              required
              fullWidth
              value={subjectFullName}
              onChange={(e) => setSubjectFullName(e.target.value)}
              placeholder="e.g. Samuel Okafor"
              slotProps={{ htmlInput: { maxLength: 160 } }}
            />

            <TextField
              label="Short role or headline"
              size="small"
              fullWidth
              value={subjectRoleOrHeadline}
              onChange={(e) => setSubjectRoleOrHeadline(e.target.value)}
              placeholder="e.g. High school principal and mentor in Lagos"
              slotProps={{ htmlInput: { maxLength: 220 } }}
            />

            {/* Continent & Country */}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.75}>
              <TextField
                select
                label="Continent"
                size="small"
                fullWidth
                value={continent}
                onChange={(e) => setContinent(e.target.value as ContinentOption | '')}
              >
                <MenuItem value="">Select continent</MenuItem>
                {CONTINENT_OPTIONS.map((opt) => (
                  <MenuItem key={opt} value={opt}>
                    {opt}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                label="Country"
                size="small"
                fullWidth
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. Nigeria"
                slotProps={{ htmlInput: { maxLength: 100 } }}
              />
            </Stack>

            {/* Consent / Naming Mode */}
            <TextField
              select
              label="Consent and naming mode"
              size="small"
              fullWidth
              value={consentTier}
              onChange={(e) => setConsentTier(e.target.value as GuestConsentTier | '')}
              helperText="Controls how this person's name and photo appear once published."
            >
              <MenuItem value="">Not chosen yet</MenuItem>
              {CONSENT_TIER_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </TextField>

            {/* Research Summary */}
            <TextField
              label="What we found so far"
              multiline
              minRows={4}
              fullWidth
              value={publicResearchSummary}
              onChange={(e) => setPublicResearchSummary(e.target.value)}
              placeholder="Write a plain, clear summary of this person's journey and why it matters to this chapter."
              slotProps={{ htmlInput: { maxLength: 4000 } }}
            />

            {/* Facts & Sources List */}
            <Box
              sx={{
                p: 2,
                borderRadius: '16px',
                bgcolor: SHEET_WHITE,
                border: `1px solid ${HAIRLINE}`,
              }}
            >
              <Stack
                direction="row"
                spacing={1}
                sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}
              >
                <Box>
                  <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, color: SLATE_INK }}>
                    Facts and sources
                  </Typography>
                  <Typography sx={{ fontSize: '0.76rem', color: MUTED_INK }}>
                    Add checked dates, short statements, and source links.
                  </Typography>
                </Box>

                <Button
                  type="button"
                  size="small"
                  variant="outlined"
                  startIcon={<Plus size={14} />}
                  onClick={handleAddFact}
                  sx={{
                    borderRadius: '999px',
                    textTransform: 'none',
                    fontFamily: SANS_FONT,
                    fontWeight: 600,
                    fontSize: '0.78rem',
                    borderColor: FOREST_DEEP,
                    color: FOREST_DEEP,
                    flexShrink: 0,
                    '&:hover': { bgcolor: FOREST_WASH, borderColor: FOREST_DEEP },
                  }}
                >
                  Add fact
                </Button>
              </Stack>

              {publicFacts.length === 0 ? (
                <Typography
                  sx={{
                    fontSize: '0.82rem',
                    color: MUTED_INK,
                    py: 1.5,
                    textAlign: 'center',
                    borderRadius: '12px',
                    border: `1px dashed ${HAIRLINE}`,
                    bgcolor: PAPER_GROUND,
                  }}
                >
                  No facts added yet. Click &ldquo;Add fact&rdquo; to list a dated fact and source.
                </Typography>
              ) : (
                <Stack spacing={1.75}>
                  {publicFacts.map((fact, idx) => {
                    const isFactVerified = factChecks[fact.id]?.verdict === 'accurate';
                    return (
                      <Box
                        key={fact.id}
                        sx={{
                          p: 1.75,
                          borderRadius: '14px',
                          bgcolor: PAPER_GROUND,
                          border: `1px solid ${isFactVerified ? '#A7F3D0' : HAIRLINE}`,
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.25 }}
                        >
                          <Typography
                            sx={{
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              color: MUTED_INK,
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                            }}
                          >
                            Fact {idx + 1}
                          </Typography>

                          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                            {canPublish && (
                              <Chip
                                size="small"
                                clickable
                                icon={<CheckCircle2 size={13} />}
                                label={isFactVerified ? 'Verified' : 'Mark verified'}
                                onClick={() => handleToggleFactVerified(fact.id)}
                                sx={{
                                  height: 24,
                                  fontFamily: SANS_FONT,
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  bgcolor: isFactVerified ? FOREST_WASH : SHEET_WHITE,
                                  color: isFactVerified ? FOREST_DEEP : SECONDARY_INK,
                                  border: `1px solid ${isFactVerified ? '#6EE7B7' : HAIRLINE}`,
                                  '& .MuiChip-icon': {
                                    color: isFactVerified ? '#059669' : MUTED_INK,
                                    ml: 0.75,
                                  },
                                }}
                              />
                            )}

                            <IconButton
                              type="button"
                              size="small"
                              onClick={() => handleRemoveFact(fact.id)}
                              aria-label={`Remove fact ${idx + 1}`}
                              sx={{
                                color: MUTED_INK,
                                '&:hover': { color: '#B91C1C', bgcolor: '#FEF2F2' },
                              }}
                            >
                              <Trash2 size={14} />
                            </IconButton>
                          </Stack>
                        </Stack>

                        <Stack spacing={1.25}>
                          <TextField
                            label="Year / Date"
                            size="small"
                            fullWidth
                            value={fact.dateOrYear}
                            onChange={(e) => handleUpdateFact(fact.id, 'dateOrYear', e.target.value)}
                            placeholder="e.g. 2019 or March 2022"
                          />
                          <TextField
                            label="Plain statement"
                            size="small"
                            multiline
                            minRows={2}
                            fullWidth
                            value={fact.statement}
                            onChange={(e) => handleUpdateFact(fact.id, 'statement', e.target.value)}
                            placeholder="Write one clear, checkable fact."
                          />
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                            <TextField
                              label="Source title"
                              size="small"
                              fullWidth
                              value={fact.sourceTitle}
                              onChange={(e) =>
                                handleUpdateFact(fact.id, 'sourceTitle', e.target.value)
                              }
                              placeholder="e.g. Guardian Nigeria interview"
                            />
                            <TextField
                              label="Source URL"
                              size="small"
                              type="url"
                              fullWidth
                              value={fact.sourceUrl}
                              onChange={(e) =>
                                handleUpdateFact(fact.id, 'sourceUrl', e.target.value)
                              }
                              placeholder="https://..."
                            />
                          </Stack>
                        </Stack>
                      </Box>
                    );
                  })}
                </Stack>
              )}
            </Box>

            {/* Publishing & Verification Controls (Admin / Co-Author ONLY) or Calm Draft Note */}
            {canPublish ? (
              <Box
                sx={{
                  p: 2.25,
                  borderRadius: '16px',
                  bgcolor: PARCHMENT_BG,
                  border: `1px solid ${PARCHMENT_BORDER}`,
                }}
              >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                  <ShieldCheck size={16} color={FOREST_DEEP} />
                  <Typography sx={{ fontSize: '0.88rem', fontWeight: 700, color: SLATE_INK }}>
                    Publishing and verification
                  </Typography>
                </Stack>

                <Stack spacing={1.25}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1.5,
                      p: 1.25,
                      borderRadius: '12px',
                      bgcolor: SHEET_WHITE,
                      border: `1px solid ${HAIRLINE}`,
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: SLATE_INK }}>
                        Show on book page
                      </Typography>
                      <Typography sx={{ fontSize: '0.75rem', color: MUTED_INK }}>
                        Make this person card and profile page live for readers.
                      </Typography>
                    </Box>
                    <Switch
                      checked={isPublicOnBook}
                      onChange={(e) => setIsPublicOnBook(e.target.checked)}
                      color="success"
                      slotProps={{ input: { 'aria-label': 'Show on book page' } }}
                    />
                  </Box>

                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1.5,
                      p: 1.25,
                      borderRadius: '12px',
                      bgcolor: SHEET_WHITE,
                      border: `1px solid ${HAIRLINE}`,
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: SLATE_INK }}>
                        Mark profile Verified
                      </Typography>
                      <Typography sx={{ fontSize: '0.75rem', color: MUTED_INK }}>
                        Show the green Verified badge on the card and story page.
                      </Typography>
                    </Box>
                    <Switch
                      checked={profileVerified}
                      onChange={(e) => setProfileVerified(e.target.checked)}
                      color="success"
                      slotProps={{ input: { 'aria-label': 'Mark profile Verified' } }}
                    />
                  </Box>
                </Stack>
              </Box>
            ) : (
              <Box
                sx={{
                  p: 2,
                  borderRadius: '14px',
                  bgcolor: PARCHMENT_BG,
                  border: `1px solid ${PARCHMENT_BORDER}`,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 1.25,
                }}
              >
                <Lock size={15} color="#78350F" style={{ marginTop: 2, flexShrink: 0 }} />
                <Typography sx={{ fontSize: '0.82rem', color: '#78350F', lineHeight: 1.55 }}>
                  Saved as draft. An Admin or Co-Author reviews and turns on live visibility and
                  Verified badges.
                </Typography>
              </Box>
            )}
          </Stack>
        </Box>

        {/* Sticky Footer Actions */}
        <Box
          sx={{
            px: { xs: 2.5, sm: 3.25 },
            py: 2,
            borderTop: `1px solid ${HAIRLINE}`,
            bgcolor: SHEET_WHITE,
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 1.25,
          }}
        >
          <Button
            type="button"
            onClick={onClose}
            disabled={saving}
            sx={{
              borderRadius: '999px',
              textTransform: 'none',
              fontFamily: SANS_FONT,
              fontWeight: 600,
              fontSize: '0.86rem',
              color: SECONDARY_INK,
              px: 2.25,
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disableElevation
            disabled={saving || uploadingPhoto}
            sx={{
              borderRadius: '999px',
              textTransform: 'none',
              fontFamily: SANS_FONT,
              fontWeight: 700,
              fontSize: '0.88rem',
              bgcolor: FOREST_DEEP,
              color: SHEET_WHITE,
              px: 3,
              py: 1,
              '&:hover': { bgcolor: '#04372A' },
              '&.Mui-disabled': { bgcolor: '#94A3B8', color: SHEET_WHITE },
            }}
          >
            {saving ? (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <CircularProgress size={14} color="inherit" />
                <span>Saving...</span>
              </Stack>
            ) : isEditing ? (
              'Save changes'
            ) : (
              'Save character'
            )}
          </Button>
        </Box>
      </Box>
    </>
  );
}
