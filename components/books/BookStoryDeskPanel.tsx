"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
  alpha,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloseIcon from "@mui/icons-material/Close";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import DownloadIcon from "@mui/icons-material/Download";
import GroupAddIcon from "@mui/icons-material/GroupAdd";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import RefreshIcon from "@mui/icons-material/Refresh";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { useSociety } from "@/context/SocietyContext";
import { auth } from "@/lib/firebase/client";
import type { BookOrProjectDetailRecord } from "@/lib/actions/booksAndProjects";
import {
  assignStorySlotAdmin,
  getBookStoryDeskData,
  markGuestInviteWaSentAdmin,
  requestStorySlotClaim,
  reviewStoryDossierAdmin,
  rotateOrRevokeGuestTokenAdmin,
  saveAssignedStoryDossier,
  submitStoryForOutreachReview,
  type BookStoryDeskDataResult,
} from "@/lib/actions/bookStoryDesk";
import {
  CALL_CHANNEL_OPTIONS,
  CONSENT_TIER_OPTIONS,
  CONTINENT_OPTIONS,
  STORY_STATUS_META,
  buildGuestConsentReceiptText,
  buildVipGuestInterviewUrl,
  buildVipGuestInviteWhatsAppUrl,
  getSlotKindLabel,
  isInterviewRecordedStatus,
  isMappedStoryStatus,
  type AssignableContributorOption,
  type ContinentOption,
  type DeskPeerReferralRow,
  type FullBookStorySlotRecord,
  type MissingQuestionItem,
  type PublicFactItem,
  type RedactedStorySlotCard,
  type StorySlotKind,
  type StorySlotStatus,
} from "@/lib/books/storyDeskConstants";

// ── Daylight Editorial Tokens ────────────────────────────────
const PAPER_GROUND = "#FAFBF9";
const SLATE_INK = "#0F172A";
const SLATE_SECONDARY = "#475569";
const SLATE_MUTED = "#64748B";
const FOREST = "#1B5E20";
const FOREST_DEEP = "#064E3B";
const FOREST_WASH = "#ECFDF5";
const FOREST_BORDER = "#A7F3D0";
const HAIRLINE = "rgba(15,23,42,0.1)";

const DIALOG_PAPER_SX = {
  bgcolor: "#FFFFFF",
  backgroundImage: "none",
  opacity: 1,
  borderRadius: "20px",
  border: "1px solid rgba(15,23,42,0.12)",
  boxShadow: "0 24px 64px rgba(15,23,42,0.28)",
};
const DIALOG_BACKDROP_SX = {
  backgroundColor: "rgba(15, 23, 42, 0.52)",
  backdropFilter: "blur(3px)",
};

const ALL_CHAPTER_NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1);
const HTTPS_URL_PATTERN = /^https:\/\/[^\s/]+\.[^\s]+$/i;
const MAX_QUESTIONS = 6;
const MIN_QUESTIONS = 3;
const MIN_FACTS = 3;

// ── Helpers ──────────────────────────────────────────────────
async function getIdTokenSafe(): Promise<string | null> {
  try {
    return (await auth.currentUser?.getIdToken()) ?? null;
  } catch {
    return null;
  }
}

function newItemId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function slotLabel(kind: StorySlotKind, index: number): string {
  return `${getSlotKindLabel(kind)} ${index}`;
}

function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function errorText(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function isFactComplete(f: PublicFactItem): boolean {
  return (
    f.dateOrYear.trim().length > 0 &&
    f.statement.trim().length >= 5 &&
    HTTPS_URL_PATTERN.test(f.sourceUrl.trim())
  );
}

function isQuestionComplete(q: MissingQuestionItem): boolean {
  return q.question.trim().length >= 5;
}

function parseAge(raw: string): number | null | "invalid" {
  const clean = raw.trim();
  if (!clean) return null;
  const n = Number(clean);
  if (!Number.isInteger(n) || n < 12 || n > 39) return "invalid";
  return n;
}

interface BoardCard {
  id: string;
  chapterNumber: number;
  slotKind: StorySlotKind;
  slotIndex: 1 | 2;
  status: StorySlotStatus;
  continent: ContinentOption | "";
  full: FullBookStorySlotRecord | null;
  redacted: RedactedStorySlotCard | null;
}

type Notice = { severity: "success" | "error" | "info"; text: string } | null;

// ── Small shared pieces ──────────────────────────────────────
function StatusChip({ status }: { status: StorySlotStatus }) {
  const meta = STORY_STATUS_META[status];
  return (
    <Chip
      size="small"
      label={meta.label}
      sx={{
        bgcolor: meta.bgHex,
        color: meta.hex,
        border: `1px solid ${meta.borderHex}`,
        fontWeight: 800,
        fontSize: "0.7rem",
        height: 22,
      }}
    />
  );
}

function CountBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <Chip
      size="small"
      icon={ok ? <CheckCircleIcon sx={{ fontSize: 16 }} /> : undefined}
      label={label}
      sx={{
        fontWeight: 800,
        bgcolor: ok ? FOREST_WASH : "#FEF3C7",
        color: ok ? FOREST_DEEP : "#92400E",
        border: `1px solid ${ok ? FOREST_BORDER : "#FCD34D"}`,
        "& .MuiChip-icon": { color: FOREST },
      }}
    />
  );
}

function KpiTile({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <Box
      sx={{
        flex: "1 1 130px",
        minWidth: 120,
        p: 1.6,
        borderRadius: "14px",
        bgcolor: accent ? FOREST_WASH : "#FFFFFF",
        border: `1px solid ${accent ? FOREST_BORDER : HAIRLINE}`,
      }}
    >
      <Typography sx={{ fontWeight: 900, fontSize: "1.4rem", color: SLATE_INK, lineHeight: 1.1 }}>
        {value}
      </Typography>
      <Typography sx={{ fontSize: "0.74rem", fontWeight: 700, color: SLATE_SECONDARY, mt: 0.4 }}>
        {label}
      </Typography>
    </Box>
  );
}

const compactButtonSx = {
  textTransform: "none",
  fontWeight: 800,
  borderRadius: "10px",
  fontSize: "0.8rem",
} as const;

const primaryButtonSx = {
  ...compactButtonSx,
  bgcolor: FOREST,
  color: "#FFFFFF",
  "&:hover": { bgcolor: FOREST_DEEP },
  "&.Mui-disabled": { bgcolor: "rgba(15,23,42,0.12)", color: "rgba(15,23,42,0.4)" },
} as const;

// ════════════════════════════════════════════════════════════
// SLOT CARD
// ════════════════════════════════════════════════════════════
function SlotCard({
  card,
  adminView,
  contributors,
  busyKey,
  onOpen,
  onAssign,
  onClaim,
}: {
  card: BoardCard;
  adminView: boolean;
  contributors: AssignableContributorOption[];
  busyKey: string | null;
  onOpen: (slotId: string, tab: number) => void;
  onAssign: (slotId: string, userId: string | null) => void;
  onClaim: (slotId: string) => void;
}) {
  const label = slotLabel(card.slotKind, card.slotIndex);
  const meta = STORY_STATUS_META[card.status];
  const full = card.full;
  const redacted = card.redacted;
  const isClaimPending = card.status === "claim_pending";

  // Redacted cards: zero names, zero contact details.
  if (!full && redacted) {
    const canRequest =
      redacted.status === "empty" &&
      !redacted.isAssigned &&
      !redacted.isClaimedByMe &&
      !redacted.isClaimedByOther;
    const busy = busyKey === `claim:${redacted.id}`;
    return (
      <Box
        sx={{
          p: 1.6,
          borderRadius: "14px",
          bgcolor: "#FFFFFF",
          border: `1px solid ${HAIRLINE}`,
          display: "flex",
          flexDirection: "column",
          gap: 1,
        }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center" }}>
          <Typography sx={{ fontWeight: 800, fontSize: "0.82rem", color: SLATE_INK }}>{label}</Typography>
          <StatusChip status={redacted.status} />
        </Box>
        <Typography sx={{ fontWeight: 700, fontSize: "0.9rem", color: SLATE_SECONDARY }}>
          {redacted.isAssigned ? "Assigned to Desk" : "Open Slot"}
        </Typography>
        {redacted.continent && (
          <Box>
            <Chip size="small" label={redacted.continent} sx={{ fontWeight: 700, height: 22 }} />
          </Box>
        )}
        <Box sx={{ mt: "auto" }}>
          {canRequest ? (
            <Button
              size="small"
              variant="outlined"
              disabled={busy}
              onClick={() => onClaim(redacted.id)}
              sx={{ ...compactButtonSx, color: FOREST, borderColor: FOREST }}
            >
              {busy ? "Sending..." : "Request to Map Slot"}
            </Button>
          ) : redacted.isClaimedByMe ? (
            <Button size="small" disabled variant="outlined" sx={compactButtonSx}>
              Claim Requested
            </Button>
          ) : redacted.isClaimedByOther ? (
            <Typography sx={{ fontSize: "0.76rem", color: SLATE_MUTED }}>
              Another researcher asked for this slot.
            </Typography>
          ) : null}
        </Box>
      </Box>
    );
  }

  if (!full) return null;

  const hasSubject = full.subjectFullName.trim().length > 0;
  const assignedKnown = contributors.some((c) => c.id === full.assignedUserId);
  const actionLabel = adminView
    ? full.status === "ready_for_outreach"
      ? "Vet Dossier"
      : full.status === "guest_invited"
        ? "Send VIP Link"
        : full.status === "guest_responded" || full.status === "locked"
          ? "Inspect Guest Response"
          : "Edit Dossier"
    : ["mapping", "changes_requested", "ready_for_outreach"].includes(full.status)
      ? "Edit Dossier"
      : "View Dossier";
  const actionTab = adminView && ["ready_for_outreach", "guest_invited", "guest_responded", "locked"].includes(full.status) ? 3 : 0;

  return (
    <Box
      sx={{
        p: 1.6,
        borderRadius: "14px",
        bgcolor: isClaimPending ? "#FFF7ED" : "#FFFFFF",
        border: `${isClaimPending ? 2 : 1}px solid ${isClaimPending ? "#FB923C" : HAIRLINE}`,
        display: "flex",
        flexDirection: "column",
        gap: 1,
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
        <Typography sx={{ fontWeight: 800, fontSize: "0.82rem", color: SLATE_INK }}>{label}</Typography>
        <StatusChip status={full.status} />
      </Box>

      <Box sx={{ minHeight: 40 }}>
        <Typography sx={{ fontWeight: 800, fontSize: "0.94rem", color: hasSubject ? SLATE_INK : SLATE_MUTED, lineHeight: 1.3 }}>
          {hasSubject ? full.subjectFullName : "Open Slot"}
        </Typography>
        {full.subjectRoleOrHeadline && (
          <Typography sx={{ fontSize: "0.76rem", color: SLATE_SECONDARY, lineHeight: 1.35 }}>
            {full.subjectRoleOrHeadline}
          </Typography>
        )}
      </Box>

      <Box sx={{ display: "flex", gap: 0.6, flexWrap: "wrap" }}>
        {full.continent && <Chip size="small" label={full.continent} sx={{ fontWeight: 700, height: 22 }} />}
        {full.country && <Chip size="small" variant="outlined" label={full.country} sx={{ height: 22 }} />}
      </Box>

      {adminView ? (
        <TextField
          select
          size="small"
          label="Researcher"
          value={full.assignedUserId ?? ""}
          disabled={busyKey === `assign:${full.id}`}
          onChange={(e) => onAssign(full.id, e.target.value || null)}
          sx={{ "& .MuiInputBase-root": { fontSize: "0.82rem" } }}
        >
          <MenuItem value="">Unassigned</MenuItem>
          {!assignedKnown && full.assignedUserId && (
            <MenuItem value={full.assignedUserId}>{full.assignedUserName || "Assigned user"}</MenuItem>
          )}
          {contributors
            .filter((c) => c.isVerified)
            .map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.name || c.email}
              </MenuItem>
            ))}
        </TextField>
      ) : null}

      {adminView && isClaimPending && full.claimedByUserId && (
        <Box sx={{ p: 1, borderRadius: "10px", bgcolor: "#FFEDD5", border: "1px solid #FDBA74" }}>
          <Typography sx={{ fontSize: "0.78rem", fontWeight: 700, color: "#9A3412", mb: 0.8 }}>
            {full.claimedByUserName || "A researcher"} asked to map this slot.
          </Typography>
          <Button
            size="small"
            variant="contained"
            disabled={busyKey === `assign:${full.id}`}
            onClick={() => onAssign(full.id, full.claimedByUserId)}
            sx={{ ...primaryButtonSx, bgcolor: "#C2410C", "&:hover": { bgcolor: "#9A3412" } }}
          >
            Approve {(full.claimedByUserName || "Researcher").split(/\s+/)[0]}
          </Button>
        </Box>
      )}

      {!adminView && full.status === "changes_requested" && full.adminReviewNote && (
        <Typography sx={{ fontSize: "0.76rem", color: "#B91C1C", fontWeight: 600 }}>
          Fix needed: {full.adminReviewNote}
        </Typography>
      )}

      <Box sx={{ mt: "auto", pt: 0.4 }}>
        <Button
          size="small"
          variant={actionTab === 3 ? "contained" : "outlined"}
          onClick={() => onOpen(full.id, actionTab)}
          sx={
            actionTab === 3
              ? primaryButtonSx
              : { ...compactButtonSx, color: FOREST, borderColor: FOREST }
          }
        >
          {actionLabel}
        </Button>
      </Box>
      <Typography sx={{ fontSize: "0.68rem", color: SLATE_MUTED }} aria-hidden>
        {meta.description}
      </Typography>
    </Box>
  );
}

// ════════════════════════════════════════════════════════════
// PEER REFERRALS INBOX
// ════════════════════════════════════════════════════════════
function PeerReferralsDialog({
  open,
  onClose,
  referrals,
  onOpenSlot,
}: {
  open: boolean;
  onClose: () => void;
  referrals: DeskPeerReferralRow[];
  onOpenSlot: (slotId: string) => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      slotProps={{ paper: { sx: DIALOG_PAPER_SX }, backdrop: { sx: DIALOG_BACKDROP_SX } }}
    >
      <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", bgcolor: "#FFFFFF" }}>
        <Box>
          <Typography sx={{ fontWeight: 900, fontSize: "1.15rem", color: SLATE_INK }}>
            Peer Referrals Inbox ({referrals.length})
          </Typography>
          <Typography sx={{ fontSize: "0.82rem", color: SLATE_SECONDARY }}>
            Warm introductions that VIP guests suggested for the book.
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close referrals">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ bgcolor: "#FFFFFF" }}>
        {referrals.length === 0 ? (
          <Typography sx={{ color: SLATE_SECONDARY, py: 3, textAlign: "center" }}>
            No referrals yet. They appear here after a guest submits their page.
          </Typography>
        ) : (
          <Stack sx={{ gap: 1.4 }}>
            {referrals.map((ref) => (
              <Box key={`${ref.slotId}:${ref.id}`} sx={{ p: 1.8, borderRadius: "14px", border: `1px solid ${HAIRLINE}`, bgcolor: "#FFFFFF" }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, flexWrap: "wrap", mb: 0.8 }}>
                  <Chip
                    size="small"
                    label={`Chapter ${ref.chapterNumber}, ${slotLabel(ref.slotKind, ref.slotIndex)}`}
                    sx={{ fontWeight: 800, bgcolor: FOREST_WASH, color: FOREST_DEEP }}
                  />
                  <Typography sx={{ fontSize: "0.74rem", color: SLATE_MUTED }}>{formatWhen(ref.submittedAt)}</Typography>
                </Box>
                <Typography sx={{ fontSize: "0.8rem", color: SLATE_SECONDARY }}>
                  Suggested by <strong>{ref.nominatedBySubjectName}</strong>
                </Typography>
                <Typography sx={{ fontWeight: 900, fontSize: "1rem", color: SLATE_INK, mt: 0.4 }}>{ref.fullName}</Typography>
                <Typography sx={{ fontSize: "0.84rem", color: SLATE_SECONDARY }}>
                  {ref.roleOrContext}
                  {ref.countryOrRegion ? `, ${ref.countryOrRegion}` : ""}
                </Typography>
                {ref.note && (
                  <Typography sx={{ fontSize: "0.84rem", color: SLATE_INK, mt: 0.6, fontStyle: "italic" }}>
                    {ref.note}
                  </Typography>
                )}
                <Box sx={{ mt: 1, p: 1, borderRadius: "10px", bgcolor: PAPER_GROUND, border: `1px dashed ${HAIRLINE}` }}>
                  <Typography sx={{ fontSize: "0.72rem", fontWeight: 800, color: SLATE_MUTED, textTransform: "uppercase", letterSpacing: 0.6 }}>
                    How to reach them
                  </Typography>
                  <Typography sx={{ fontSize: "0.86rem", color: SLATE_INK, wordBreak: "break-word" }}>{ref.contactInfo}</Typography>
                </Box>
                <Button
                  size="small"
                  onClick={() => onOpenSlot(ref.slotId)}
                  sx={{ ...compactButtonSx, mt: 1, color: FOREST }}
                >
                  Open source story
                </Button>
              </Box>
            ))}
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ════════════════════════════════════════════════════════════
// GUEST RESPONSE VIEWER (admin)
// ════════════════════════════════════════════════════════════
function GuestResponseViewer({ slot, bookTitle }: { slot: FullBookStorySlotRecord; bookTitle: string }) {
  const hasAnyActivity = Boolean(
    slot.guestFirstOpenedAt ||
      slot.guestSavedAt ||
      slot.guestSubmittedAt ||
      slot.callBookedAt ||
      slot.mediaResponses.length ||
      Object.keys(slot.factChecks).length ||
      Object.values(slot.writtenAnswers).some((v) => v.trim()),
  );

  const stamps: Array<{ label: string; value: string | null }> = [
    { label: "Opened", value: slot.guestFirstOpenedAt },
    { label: "Saved", value: slot.guestSavedAt },
    { label: "Submitted", value: slot.guestSubmittedAt },
    { label: "Call Booked", value: slot.callBookedAt },
  ];

  const verdictMeta = {
    accurate: { label: "Accurate", bg: "#DCFCE7", color: "#166534", border: "#86EFAC" },
    needs_correction: { label: "Needs Correction", bg: "#FEF3C7", color: "#92400E", border: "#FCD34D" },
    add_context: { label: "Add Context", bg: "#DBEAFE", color: "#1E40AF", border: "#93C5FD" },
  } as const;

  const channel = CALL_CHANNEL_OPTIONS.find((c) => c.value === slot.callPreferenceChannel);
  const tier = CONSENT_TIER_OPTIONS.find((t) => t.value === slot.consentTier);

  const downloadReceipt = () => {
    const text = buildGuestConsentReceiptText({
      bookTitle,
      chapterNumber: slot.chapterNumber,
      subjectFullName: slot.subjectFullName,
      consentVersion: slot.consentVersion,
      consentTier: slot.consentTier,
      consentSignedName: slot.consentSignedName,
      consentSignedAt: slot.consentSignedAt,
      consentSignedIp: slot.consentSignedIp,
      callPreferenceChannel: slot.callPreferenceChannel,
      callPreferredWindow: slot.callPreferredWindow,
      callTimezone: slot.callTimezone,
      writtenAnswersCount: Object.values(slot.writtenAnswers).filter((v) => v.trim()).length,
      mediaResponsesCount: slot.mediaResponses.length,
      factChecksCount: Object.keys(slot.factChecks).length,
    });
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `consent-receipt-ch${slot.chapterNumber}-${slot.slotKind}-${slot.slotIndex}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const sectionTitleSx = {
    fontWeight: 900,
    fontSize: "0.78rem",
    textTransform: "uppercase",
    letterSpacing: 0.7,
    color: SLATE_MUTED,
    mb: 1,
  } as const;

  return (
    <Box sx={{ mt: 1 }}>
      <Typography sx={{ fontWeight: 900, fontSize: "1.02rem", color: SLATE_INK, mb: 1.2 }}>
        Live Guest Response
      </Typography>

      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2 }}>
        {stamps.map((s) => (
          <Box
            key={s.label}
            sx={{
              px: 1.4,
              py: 0.8,
              borderRadius: "10px",
              border: `1px solid ${s.value ? FOREST_BORDER : HAIRLINE}`,
              bgcolor: s.value ? FOREST_WASH : PAPER_GROUND,
              minWidth: 130,
            }}
          >
            <Typography sx={{ fontSize: "0.7rem", fontWeight: 800, color: SLATE_MUTED }}>{s.label}</Typography>
            <Typography sx={{ fontSize: "0.8rem", fontWeight: 700, color: s.value ? FOREST_DEEP : SLATE_MUTED }}>
              {s.value ? formatWhen(s.value) : "Not yet"}
            </Typography>
          </Box>
        ))}
      </Box>

      {!hasAnyActivity && (
        <Alert severity="info" sx={{ borderRadius: "12px" }}>
          The guest has not opened the private page yet.
        </Alert>
      )}

      {slot.publicFacts.length > 0 && Object.keys(slot.factChecks).length > 0 && (
        <Box sx={{ mb: 2.4 }}>
          <Typography sx={sectionTitleSx}>Fact check verdicts</Typography>
          <Stack sx={{ gap: 1 }}>
            {slot.publicFacts.map((fact) => {
              const check = slot.factChecks[fact.id];
              if (!check) return null;
              const vm = verdictMeta[check.verdict];
              return (
                <Box key={fact.id} sx={{ p: 1.4, borderRadius: "12px", border: `1px solid ${HAIRLINE}` }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "flex-start", flexWrap: "wrap" }}>
                    <Typography sx={{ fontSize: "0.86rem", color: SLATE_INK, flex: 1, minWidth: 200 }}>
                      <strong>{fact.dateOrYear}:</strong> {fact.statement}
                    </Typography>
                    <Chip
                      size="small"
                      label={vm.label}
                      sx={{ bgcolor: vm.bg, color: vm.color, border: `1px solid ${vm.border}`, fontWeight: 800 }}
                    />
                  </Box>
                  {check.note && (
                    <Typography sx={{ mt: 0.8, p: 1, borderRadius: "8px", bgcolor: vm.bg, color: vm.color, fontSize: "0.82rem" }}>
                      Guest note: {check.note}
                    </Typography>
                  )}
                </Box>
              );
            })}
          </Stack>
        </Box>
      )}

      {(slot.callPreferenceChannel || slot.callPreferredWindow) && (
        <Box sx={{ mb: 2.4 }}>
          <Typography sx={sectionTitleSx}>Call booking</Typography>
          <Box sx={{ p: 1.4, borderRadius: "12px", border: `1px solid ${HAIRLINE}` }}>
            <Typography sx={{ fontSize: "0.86rem", color: SLATE_INK }}>
              <strong>Channel:</strong> {channel?.label || "Not picked"}
            </Typography>
            <Typography sx={{ fontSize: "0.86rem", color: SLATE_INK }}>
              <strong>Preferred window:</strong> {slot.callPreferredWindow || "Not set"}
            </Typography>
            <Typography sx={{ fontSize: "0.86rem", color: SLATE_INK }}>
              <strong>Time zone:</strong> {slot.callTimezone || "Not set"}
            </Typography>
          </Box>
        </Box>
      )}

      {slot.mediaResponses.length > 0 && (
        <Box sx={{ mb: 2.4 }}>
          <Typography sx={sectionTitleSx}>Uploaded and recorded media ({slot.mediaResponses.length})</Typography>
          <Stack sx={{ gap: 1.4 }}>
            {slot.mediaResponses.map((m) => {
              const q = slot.missingQuestions.find((x) => x.id === m.questionId);
              return (
                <Box key={m.id} sx={{ p: 1.4, borderRadius: "12px", border: `1px solid ${HAIRLINE}` }}>
                  <Typography sx={{ fontSize: "0.82rem", fontWeight: 800, color: SLATE_INK }}>{m.fileName}</Typography>
                  {q && <Typography sx={{ fontSize: "0.78rem", color: SLATE_SECONDARY, mb: 0.8 }}>Answer to: {q.question}</Typography>}
                  {m.caption && <Typography sx={{ fontSize: "0.78rem", color: SLATE_SECONDARY, mb: 0.8 }}>{m.caption}</Typography>}
                  {m.mediaKind === "video" ? (
                    <Box component="video" controls preload="metadata" src={m.url} sx={{ width: "100%", maxHeight: 300, borderRadius: "10px", bgcolor: "#000" }} />
                  ) : m.mediaKind === "audio" ? (
                    <Box component="audio" controls preload="metadata" src={m.url} sx={{ width: "100%" }} />
                  ) : (
                    <Button
                      size="small"
                      variant="outlined"
                      component="a"
                      href={m.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      endIcon={<OpenInNewIcon />}
                      sx={{ ...compactButtonSx, color: FOREST, borderColor: FOREST }}
                    >
                      Open PDF
                    </Button>
                  )}
                </Box>
              );
            })}
          </Stack>
        </Box>
      )}

      {slot.missingQuestions.length > 0 && Object.values(slot.writtenAnswers).some((v) => v.trim()) && (
        <Box sx={{ mb: 2.4 }}>
          <Typography sx={sectionTitleSx}>Written answers</Typography>
          <Stack sx={{ gap: 1 }}>
            {slot.missingQuestions.map((q) => {
              const answer = (slot.writtenAnswers[q.id] || "").trim();
              if (!answer) return null;
              return (
                <Box key={q.id} sx={{ p: 1.4, borderRadius: "12px", border: `1px solid ${HAIRLINE}` }}>
                  <Typography sx={{ fontSize: "0.8rem", fontWeight: 800, color: SLATE_SECONDARY }}>{q.question}</Typography>
                  <Typography sx={{ fontSize: "0.88rem", color: SLATE_INK, mt: 0.5, whiteSpace: "pre-wrap" }}>{answer}</Typography>
                </Box>
              );
            })}
          </Stack>
        </Box>
      )}

      {(slot.consentTier || slot.consentSignedAt) && (
        <Box sx={{ mb: 2.4 }}>
          <Typography sx={sectionTitleSx}>Signed attribution consent</Typography>
          <Box sx={{ p: 1.4, borderRadius: "12px", border: `1px solid ${FOREST_BORDER}`, bgcolor: FOREST_WASH }}>
            <Typography sx={{ fontSize: "0.88rem", fontWeight: 800, color: FOREST_DEEP }}>
              {tier?.label || "No tier chosen"}
            </Typography>
            {tier && <Typography sx={{ fontSize: "0.82rem", color: SLATE_SECONDARY }}>{tier.summary}</Typography>}
            <Typography sx={{ fontSize: "0.8rem", color: SLATE_INK, mt: 0.6 }}>
              Signed by {slot.consentSignedName || "unknown"} on {formatWhen(slot.consentSignedAt) || "unknown date"} (version {slot.consentVersion || "n/a"})
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={<DownloadIcon />}
              onClick={downloadReceipt}
              sx={{ ...compactButtonSx, mt: 1, color: FOREST, borderColor: FOREST, bgcolor: "#FFFFFF" }}
            >
              Download Consent Receipt (.txt)
            </Button>
          </Box>
        </Box>
      )}

      {slot.complimentaryCopyRequested && (
        <Box sx={{ mb: 2.4 }}>
          <Typography sx={sectionTitleSx}>Complimentary copy</Typography>
          <Box sx={{ p: 1.4, borderRadius: "12px", border: `1px solid ${HAIRLINE}` }}>
            <Typography sx={{ fontSize: "0.86rem", color: SLATE_INK, whiteSpace: "pre-wrap" }}>
              {slot.complimentaryCopyAddress || "Guest asked for a copy but gave no address."}
            </Typography>
          </Box>
        </Box>
      )}

      {slot.peerReferrals.length > 0 && (
        <Box sx={{ mb: 1 }}>
          <Typography sx={sectionTitleSx}>Guest peer referrals ({slot.peerReferrals.length})</Typography>
          <Stack sx={{ gap: 1 }}>
            {slot.peerReferrals.map((r) => (
              <Box key={r.id} sx={{ p: 1.4, borderRadius: "12px", border: `1px solid ${HAIRLINE}` }}>
                <Typography sx={{ fontSize: "0.9rem", fontWeight: 800, color: SLATE_INK }}>{r.fullName}</Typography>
                <Typography sx={{ fontSize: "0.82rem", color: SLATE_SECONDARY }}>
                  {r.roleOrContext}
                  {r.countryOrRegion ? `, ${r.countryOrRegion}` : ""}
                </Typography>
                <Typography sx={{ fontSize: "0.82rem", color: SLATE_INK, wordBreak: "break-word" }}>Reach: {r.contactInfo}</Typography>
                {r.note && <Typography sx={{ fontSize: "0.8rem", color: SLATE_SECONDARY, fontStyle: "italic" }}>{r.note}</Typography>}
              </Box>
            ))}
          </Stack>
        </Box>
      )}
    </Box>
  );
}

// ════════════════════════════════════════════════════════════
// DOSSIER FORM (inside the dialog)
// ════════════════════════════════════════════════════════════
function DossierForm({
  slot,
  adminView,
  contributors,
  bookSlug,
  bookTitle,
  chapterTitle,
  chapterQuestion,
  initialTab,
  uid,
  onClose,
  onChanged,
}: {
  slot: FullBookStorySlotRecord;
  adminView: boolean;
  contributors: AssignableContributorOption[];
  bookSlug: string;
  bookTitle: string;
  chapterTitle: string;
  chapterQuestion: string;
  initialTab: number;
  uid: string | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [tab, setTab] = useState(adminView || initialTab < 3 ? initialTab : 0);
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Notice>(null);

  // Tab 1
  const [name, setName] = useState(slot.subjectFullName);
  const [roleLine, setRoleLine] = useState(slot.subjectRoleOrHeadline);
  const [ageText, setAgeText] = useState(slot.turningPointAge === null ? "" : String(slot.turningPointAge));
  const [isMinor, setIsMinor] = useState(slot.isCurrentMinor);
  const [continent, setContinent] = useState<ContinentOption | "">(slot.continent);
  const [country, setCountry] = useState(slot.country);
  const [killPassed, setKillPassed] = useState(slot.killSwitchPassed);
  const [vettingNotes, setVettingNotes] = useState(slot.vettingNotes ?? "");
  const [contactEmail, setContactEmail] = useState(slot.contactEmail);
  const [contactWhatsapp, setContactWhatsapp] = useState(slot.contactWhatsapp);
  const [contactSocial, setContactSocial] = useState(slot.contactSocialUrl);
  const [warmNotes, setWarmNotes] = useState(slot.warmIntroNotes ?? "");

  // Tabs 2 and 3
  const [facts, setFacts] = useState<PublicFactItem[]>(slot.publicFacts);
  const [questions, setQuestions] = useState<MissingQuestionItem[]>(slot.missingQuestions);

  // Tab 4 (admin)
  const [welcomeNote, setWelcomeNote] = useState(slot.editorialWelcomeNote ?? "");
  const [sendEmail, setSendEmail] = useState(Boolean(slot.contactEmail));
  const [reviewNote, setReviewNote] = useState(slot.adminReviewNote ?? "");
  const [unlockInfo, setUnlockInfo] = useState<Notice>(null);

  const contributorEditable = ["mapping", "changes_requested", "ready_for_outreach"].includes(slot.status);
  const canEdit = adminView || contributorEditable;

  const guestUrl = slot.guestToken ? buildVipGuestInterviewUrl(bookSlug, slot.guestToken) : null;
  const parsedAge = parseAge(ageText);
  const validFactCount = facts.filter(isFactComplete).length;
  const validQuestionCount = questions.filter(isQuestionComplete).length;

  const issues: string[] = [];
  if (name.trim().length < 2) issues.push("Add the subject's full name.");
  if (!continent) issues.push("Pick a continent.");
  if (parsedAge === null || parsedAge === "invalid") issues.push("Enter a turning-point age from 12 to 39.");
  if (isMinor) issues.push("A subject under 18 cannot move to outreach.");
  if (!killPassed) issues.push("Pass the kill-switch check.");
  if (validFactCount < MIN_FACTS) issues.push(`Add ${MIN_FACTS - validFactCount} more dated fact(s) with an https:// source.`);
  if (validQuestionCount < MIN_QUESTIONS || validQuestionCount > MAX_QUESTIONS) {
    issues.push("Write between 3 and 6 questions.");
  }

  const doSave = async (): Promise<boolean> => {
    if (parsedAge === "invalid") {
      setFeedback({ severity: "error", text: "Turning-point age must be a whole number from 12 to 39." });
      return false;
    }
    const token = await getIdTokenSafe();
    const res = await saveAssignedStoryDossier(
      {
        slotId: slot.id,
        subjectFullName: name,
        subjectRoleOrHeadline: roleLine,
        isCurrentMinor: isMinor,
        turningPointAge: parsedAge,
        continent,
        country,
        killSwitchPassed: isMinor ? false : killPassed,
        vettingNotes,
        contactEmail,
        contactWhatsapp,
        contactSocialUrl: contactSocial,
        warmIntroNotes: warmNotes,
        publicFacts: facts,
        missingQuestions: questions,
      },
      token,
      uid,
    );
    if (!res.success) {
      setFeedback({ severity: "error", text: res.error || "Could not save the draft." });
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    setBusy("save");
    setFeedback(null);
    try {
      if (await doSave()) {
        setFeedback({ severity: "success", text: "Draft saved." });
        onChanged();
      }
    } catch (err) {
      setFeedback({ severity: "error", text: errorText(err, "Could not save the draft.") });
    } finally {
      setBusy(null);
    }
  };

  const handleSubmit = async () => {
    setBusy("submit");
    setFeedback(null);
    try {
      if (!(await doSave())) return;
      const token = await getIdTokenSafe();
      const res = await submitStoryForOutreachReview({ slotId: slot.id }, token, uid);
      if (!res.success) {
        setFeedback({ severity: "error", text: res.error || "Could not submit for vetting." });
        onChanged();
        return;
      }
      setFeedback({ severity: "success", text: "Submitted. An admin will vet this dossier next." });
      onChanged();
    } catch (err) {
      setFeedback({ severity: "error", text: errorText(err, "Could not submit for vetting.") });
    } finally {
      setBusy(null);
    }
  };

  const handleAssign = async (userId: string | null) => {
    setBusy("assign");
    setFeedback(null);
    try {
      const token = await getIdTokenSafe();
      const res = await assignStorySlotAdmin({ slotId: slot.id, assignedUserId: userId }, token, uid);
      if (!res.success) {
        setFeedback({ severity: "error", text: res.error || "Could not assign this slot." });
      } else {
        setFeedback({ severity: "success", text: "Researcher updated." });
        onChanged();
      }
    } catch (err) {
      setFeedback({ severity: "error", text: errorText(err, "Could not assign this slot.") });
    } finally {
      setBusy(null);
    }
  };

  const handleUnlock = async () => {
    setBusy("unlock");
    setFeedback(null);
    setUnlockInfo(null);
    try {
      const token = await getIdTokenSafe();
      const res = await reviewStoryDossierAdmin(
        { slotId: slot.id, decision: "unlock_guest_link", editorialWelcomeNote: welcomeNote, sendEmail },
        token,
        uid,
      );
      if (!res.success) {
        setFeedback({ severity: "error", text: res.error || "Could not unlock the guest link." });
        return;
      }
      if (sendEmail) {
        setUnlockInfo(
          res.emailSent
            ? { severity: "success", text: "Email invite sent to the guest." }
            : { severity: "error", text: res.emailError || "The email could not be sent. Use WhatsApp or copy the link." },
        );
      }
      setFeedback({ severity: "success", text: "VIP guest link is live." });
      onChanged();
    } catch (err) {
      setFeedback({ severity: "error", text: errorText(err, "Could not unlock the guest link.") });
    } finally {
      setBusy(null);
    }
  };

  const handleCopy = async () => {
    if (!guestUrl) return;
    try {
      await navigator.clipboard.writeText(guestUrl);
      setFeedback({ severity: "success", text: "VIP link copied." });
    } catch {
      setFeedback({ severity: "error", text: "Copy failed. Select the link and copy it by hand." });
    }
  };

  const handleWhatsApp = async () => {
    if (!guestUrl) return;
    const url = buildVipGuestInviteWhatsAppUrl({
      contactWhatsapp: slot.contactWhatsapp,
      subjectFullName: slot.subjectFullName,
      bookTitle,
      chapterNumber: slot.chapterNumber,
      editorialWelcomeNote: slot.editorialWelcomeNote,
      guestUrl,
    });
    window.open(url, "_blank", "noopener,noreferrer");
    try {
      const token = await getIdTokenSafe();
      const res = await markGuestInviteWaSentAdmin({ slotId: slot.id }, token, uid);
      if (res.success) onChanged();
    } catch {
      // The invite already opened. Logging the send is best effort.
    }
  };

  const handleRotateRevoke = async (mode: "rotate" | "revoke") => {
    const warning =
      mode === "rotate"
        ? "Rotate the link? The old link stops working right away."
        : "Revoke the link? The guest will not be able to open the page.";
    if (!window.confirm(warning)) return;
    setBusy(mode);
    setFeedback(null);
    try {
      const token = await getIdTokenSafe();
      const res = await rotateOrRevokeGuestTokenAdmin({ slotId: slot.id, mode }, token, uid);
      if (!res.success) {
        setFeedback({ severity: "error", text: res.error || "Could not change the link." });
      } else {
        setFeedback({ severity: "success", text: mode === "rotate" ? "New link created." : "Link revoked." });
        onChanged();
      }
    } catch (err) {
      setFeedback({ severity: "error", text: errorText(err, "Could not change the link.") });
    } finally {
      setBusy(null);
    }
  };

  const handleDecision = async (decision: "changes_requested" | "lock_for_chapter") => {
    setBusy(decision);
    setFeedback(null);
    try {
      const token = await getIdTokenSafe();
      const res = await reviewStoryDossierAdmin({ slotId: slot.id, decision, adminReviewNote: reviewNote }, token, uid);
      if (!res.success) {
        setFeedback({ severity: "error", text: res.error || "Could not save this decision." });
      } else {
        setFeedback({
          severity: "success",
          text: decision === "lock_for_chapter" ? "Story locked for the chapter." : "Changes requested from the researcher.",
        });
        onChanged();
      }
    } catch (err) {
      setFeedback({ severity: "error", text: errorText(err, "Could not save this decision.") });
    } finally {
      setBusy(null);
    }
  };

  // ── Facts editor helpers ──
  const updateFact = (id: string, patch: Partial<PublicFactItem>) =>
    setFacts((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const moveFact = (index: number, dir: -1 | 1) =>
    setFacts((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const updateQuestion = (id: string, patch: Partial<MissingQuestionItem>) =>
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));

  const slotTitle = `Chapter ${slot.chapterNumber}, ${slotLabel(slot.slotKind, slot.slotIndex)}`;
  const showDraftActions = tab < 3;

  return (
    <>
      <DialogTitle sx={{ bgcolor: "#FFFFFF", pb: 0 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "flex-start" }}>
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
              <Typography sx={{ fontWeight: 900, fontSize: "1.15rem", color: SLATE_INK }}>{slotTitle}</Typography>
              <StatusChip status={slot.status} />
            </Box>
            <Typography sx={{ fontSize: "0.82rem", color: SLATE_SECONDARY, mt: 0.3 }}>
              {chapterTitle}
              {chapterQuestion ? `: ${chapterQuestion}` : ""}
            </Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Close dossier">
            <CloseIcon />
          </IconButton>
        </Box>
        <Tabs
          value={tab}
          onChange={(_, v: number) => setTab(v)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ mt: 1, "& .MuiTab-root": { textTransform: "none", fontWeight: 800, fontSize: "0.84rem" } }}
          textColor="inherit"
          slotProps={{ indicator: { sx: { bgcolor: FOREST } } }}
        >
          <Tab label="1. Subject and Safety" />
          <Tab label={`2. Public Facts (${validFactCount}/${MIN_FACTS})`} />
          <Tab label={`3. Missing Questions (${validQuestionCount})`} />
          {adminView && <Tab label="4. VIP Link and Responses" />}
        </Tabs>
      </DialogTitle>

      <DialogContent dividers sx={{ bgcolor: "#FFFFFF", minHeight: 360 }}>
        {slot.status === "changes_requested" && slot.adminReviewNote && (
          <Alert severity="warning" sx={{ mb: 2, borderRadius: "12px" }}>
            Admin note: {slot.adminReviewNote}
          </Alert>
        )}
        {!canEdit && (
          <Alert severity="info" sx={{ mb: 2, borderRadius: "12px" }}>
            This story is with the desk now, so it is read only.
          </Alert>
        )}
        {feedback && (
          <Alert severity={feedback.severity} onClose={() => setFeedback(null)} sx={{ mb: 2, borderRadius: "12px" }}>
            {feedback.text}
          </Alert>
        )}

        {/* TAB 1 */}
        {tab === 0 && (
          <Stack sx={{ gap: 2 }}>
            {adminView && (
              <TextField
                select
                size="small"
                label="Assigned researcher"
                value={slot.assignedUserId ?? ""}
                disabled={busy === "assign"}
                onChange={(e) => handleAssign(e.target.value || null)}
              >
                <MenuItem value="">Unassigned</MenuItem>
                {slot.assignedUserId && !contributors.some((c) => c.id === slot.assignedUserId) && (
                  <MenuItem value={slot.assignedUserId}>{slot.assignedUserName || "Assigned user"}</MenuItem>
                )}
                {contributors
                  .filter((c) => c.isVerified)
                  .map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name || c.email}
                    </MenuItem>
                  ))}
              </TextField>
            )}

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              <TextField label="Full name" size="small" value={name} disabled={!canEdit} onChange={(e) => setName(e.target.value)} />
              <TextField
                label="Role or headline"
                size="small"
                value={roleLine}
                disabled={!canEdit}
                onChange={(e) => setRoleLine(e.target.value)}
                placeholder="Example: Cassava farmer turned seed trader"
              />
              <TextField
                label="Turning-point age"
                size="small"
                type="number"
                value={ageText}
                disabled={!canEdit}
                onChange={(e) => setAgeText(e.target.value)}
                error={parsedAge === "invalid"}
                helperText={
                  parsedAge === "invalid"
                    ? "Use a whole number from 12 to 39."
                    : "How old were they when their life or work changed? Use 12 to 39."
                }
                slotProps={{ htmlInput: { min: 12, max: 39, step: 1 } }}
              />
              <TextField
                select
                label="Continent"
                size="small"
                value={continent}
                disabled={!canEdit}
                onChange={(e) => setContinent(e.target.value as ContinentOption | "")}
              >
                <MenuItem value="">Pick a continent</MenuItem>
                {CONTINENT_OPTIONS.map((c) => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </TextField>
              <TextField label="Country" size="small" value={country} disabled={!canEdit} onChange={(e) => setCountry(e.target.value)} />
            </Box>

            <Box sx={{ p: 1.6, borderRadius: "14px", border: `1px solid ${isMinor ? "#FCA5A5" : HAIRLINE}`, bgcolor: isMinor ? "#FEF2F2" : "#FFFFFF" }}>
              <Typography sx={{ fontWeight: 900, fontSize: "0.9rem", color: SLATE_INK, mb: 0.6 }}>Safeguarding and kill-switch</Typography>
              <FormControlLabel
                control={
                  <Switch
                    checked={isMinor}
                    disabled={!canEdit}
                    onChange={(e) => {
                      setIsMinor(e.target.checked);
                      if (e.target.checked) setKillPassed(false);
                    }}
                    color="error"
                  />
                }
                label={<Typography sx={{ fontSize: "0.86rem", fontWeight: 700 }}>Subject is currently under 18</Typography>}
              />
              {isMinor && (
                <Typography sx={{ fontSize: "0.8rem", color: "#B91C1C", mb: 0.8 }}>
                  A young person cannot pass the kill-switch or get a guest link without guardian clearance.
                </Typography>
              )}
              <FormControlLabel
                control={
                  <Checkbox
                    checked={killPassed && !isMinor}
                    disabled={!canEdit || isMinor}
                    onChange={(e) => setKillPassed(e.target.checked)}
                    sx={{ color: FOREST, "&.Mui-checked": { color: FOREST } }}
                  />
                }
                label={
                  <Typography sx={{ fontSize: "0.86rem", fontWeight: 700 }}>
                    Kill-switch passed (no safety, legal, or reputation risk found)
                  </Typography>
                }
              />
              <TextField
                label="Vetting notes"
                size="small"
                fullWidth
                multiline
                minRows={2}
                value={vettingNotes}
                disabled={!canEdit}
                onChange={(e) => setVettingNotes(e.target.value)}
                sx={{ mt: 1 }}
              />
            </Box>

            <Box sx={{ p: 1.6, borderRadius: "14px", border: `1px solid ${HAIRLINE}`, bgcolor: PAPER_GROUND }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.8, mb: 1.2 }}>
                <LockOutlinedIcon sx={{ fontSize: 18, color: SLATE_SECONDARY }} />
                <Typography sx={{ fontWeight: 900, fontSize: "0.9rem", color: SLATE_INK }}>Private contact vault</Typography>
              </Box>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                <TextField label="Email" size="small" value={contactEmail} disabled={!canEdit} onChange={(e) => setContactEmail(e.target.value)} sx={{ bgcolor: "#FFFFFF" }} />
                <TextField label="WhatsApp" size="small" value={contactWhatsapp} disabled={!canEdit} onChange={(e) => setContactWhatsapp(e.target.value)} sx={{ bgcolor: "#FFFFFF" }} />
                <TextField label="Social URL" size="small" value={contactSocial} disabled={!canEdit} onChange={(e) => setContactSocial(e.target.value)} sx={{ bgcolor: "#FFFFFF" }} />
              </Box>
              <TextField
                label="Warm intro notes"
                size="small"
                fullWidth
                multiline
                minRows={2}
                value={warmNotes}
                disabled={!canEdit}
                onChange={(e) => setWarmNotes(e.target.value)}
                sx={{ mt: 2, bgcolor: "#FFFFFF" }}
                helperText="Who can introduce us? Only the desk sees this."
              />
            </Box>
          </Stack>
        )}

        {/* TAB 2 */}
        {tab === 1 && (
          <Stack sx={{ gap: 1.6 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
              <Typography sx={{ fontSize: "0.86rem", color: SLATE_SECONDARY, maxWidth: 520 }}>
                Add dated facts from public sources. Each one needs a source link that starts with https://.
              </Typography>
              <CountBadge ok={validFactCount >= MIN_FACTS} label={`${validFactCount} / ${MIN_FACTS} minimum facts`} />
            </Box>
            {facts.map((fact, index) => {
              const urlBad = fact.sourceUrl.trim().length > 0 && !HTTPS_URL_PATTERN.test(fact.sourceUrl.trim());
              return (
                <Box key={fact.id} sx={{ p: 1.6, borderRadius: "14px", border: `1px solid ${HAIRLINE}`, bgcolor: "#FFFFFF" }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                    <Typography sx={{ fontWeight: 900, fontSize: "0.82rem", color: SLATE_MUTED }}>Fact {index + 1}</Typography>
                    {canEdit && (
                      <Box>
                        <IconButton size="small" aria-label="Move fact up" disabled={index === 0} onClick={() => moveFact(index, -1)}>
                          <ArrowUpwardIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" aria-label="Move fact down" disabled={index === facts.length - 1} onClick={() => moveFact(index, 1)}>
                          <ArrowDownwardIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" aria-label="Remove fact" onClick={() => setFacts((p) => p.filter((f) => f.id !== fact.id))}>
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    )}
                  </Box>
                  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "160px 1fr" }, gap: 1.4 }}>
                    <TextField label="Year or date" size="small" value={fact.dateOrYear} disabled={!canEdit} onChange={(e) => updateFact(fact.id, { dateOrYear: e.target.value })} placeholder="2019" />
                    <TextField label="What happened" size="small" multiline minRows={2} value={fact.statement} disabled={!canEdit} onChange={(e) => updateFact(fact.id, { statement: e.target.value })} />
                    <TextField label="Source title" size="small" value={fact.sourceTitle} disabled={!canEdit} onChange={(e) => updateFact(fact.id, { sourceTitle: e.target.value })} sx={{ gridColumn: { sm: "1 / span 2" } }} />
                    <TextField
                      label="Source link"
                      size="small"
                      value={fact.sourceUrl}
                      disabled={!canEdit}
                      onChange={(e) => updateFact(fact.id, { sourceUrl: e.target.value })}
                      error={urlBad}
                      helperText={urlBad ? "The link must start with https://" : undefined}
                      placeholder="https://"
                      sx={{ gridColumn: { sm: "1 / span 2" } }}
                    />
                  </Box>
                </Box>
              );
            })}
            {canEdit && (
              <Box>
                <Button
                  startIcon={<AddIcon />}
                  variant="outlined"
                  onClick={() =>
                    setFacts((p) => [...p, { id: newItemId("fact"), dateOrYear: "", statement: "", sourceTitle: "", sourceUrl: "" }])
                  }
                  sx={{ ...compactButtonSx, color: FOREST, borderColor: FOREST }}
                >
                  Add fact
                </Button>
              </Box>
            )}
          </Stack>
        )}

        {/* TAB 3 */}
        {tab === 2 && (
          <Stack sx={{ gap: 1.6 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
              <Typography sx={{ fontSize: "0.86rem", color: SLATE_SECONDARY, maxWidth: 520 }}>
                Write the questions public sources cannot answer. The guest answers these in their own words.
              </Typography>
              <CountBadge
                ok={validQuestionCount >= MIN_QUESTIONS && validQuestionCount <= MAX_QUESTIONS}
                label={`${validQuestionCount} / ${MIN_QUESTIONS}-${MAX_QUESTIONS} questions`}
              />
            </Box>
            {questions.map((q, index) => (
              <Box key={q.id} sx={{ p: 1.6, borderRadius: "14px", border: `1px solid ${HAIRLINE}`, bgcolor: "#FFFFFF" }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                  <Typography sx={{ fontWeight: 900, fontSize: "0.82rem", color: SLATE_MUTED }}>Question {index + 1}</Typography>
                  {canEdit && (
                    <IconButton size="small" aria-label="Remove question" onClick={() => setQuestions((p) => p.filter((x) => x.id !== q.id))}>
                      <DeleteOutlinedIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
                <Stack sx={{ gap: 1.4 }}>
                  <TextField label="Question" size="small" multiline minRows={2} value={q.question} disabled={!canEdit} onChange={(e) => updateQuestion(q.id, { question: e.target.value })} />
                  <TextField label="Why we need this" size="small" value={q.whyNeeded} disabled={!canEdit} onChange={(e) => updateQuestion(q.id, { whyNeeded: e.target.value })} />
                </Stack>
              </Box>
            ))}
            {canEdit && (
              <Box>
                <Button
                  startIcon={<AddIcon />}
                  variant="outlined"
                  disabled={questions.length >= MAX_QUESTIONS}
                  onClick={() => setQuestions((p) => [...p, { id: newItemId("q"), question: "", whyNeeded: "" }])}
                  sx={{ ...compactButtonSx, color: FOREST, borderColor: FOREST }}
                >
                  Add question
                </Button>
              </Box>
            )}
          </Stack>
        )}

        {/* TAB 4 (admin) */}
        {adminView && tab === 3 && (
          <Stack sx={{ gap: 2.4 }}>
            <Box sx={{ p: 1.8, borderRadius: "14px", border: `1px solid ${HAIRLINE}` }}>
              <Typography sx={{ fontWeight: 900, fontSize: "1rem", color: SLATE_INK, mb: 1 }}>VIP guest link</Typography>
              <TextField
                label="Welcome note shown on the guest page"
                size="small"
                fullWidth
                multiline
                minRows={3}
                value={welcomeNote}
                onChange={(e) => setWelcomeNote(e.target.value)}
                helperText="Write one warm, personal note. The guest reads this first."
              />
              <Box sx={{ display: "flex", gap: 1.4, alignItems: "center", flexWrap: "wrap", mt: 1.4 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={sendEmail}
                      onChange={(e) => setSendEmail(e.target.checked)}
                      sx={{ color: FOREST, "&.Mui-checked": { color: FOREST } }}
                    />
                  }
                  label={<Typography sx={{ fontSize: "0.86rem", fontWeight: 700 }}>Send email invite right now</Typography>}
                />
                <Button
                  variant="contained"
                  disabled={busy === "unlock" || slot.isCurrentMinor || name.trim().length < 2}
                  onClick={handleUnlock}
                  sx={primaryButtonSx}
                >
                  {busy === "unlock" ? "Unlocking..." : guestUrl ? "Save Note and Resend" : "Approve & Unlock VIP Guest Link"}
                </Button>
              </Box>
              {(!slot.killSwitchPassed || slot.status === "mapping") && !guestUrl && (
                <Typography sx={{ fontSize: "0.78rem", color: "#92400E", mt: 1 }}>
                  Heads up: this dossier has not cleared the kill-switch or is not submitted yet.
                </Typography>
              )}
              {unlockInfo && (
                <Alert severity={unlockInfo.severity} sx={{ mt: 1.4, borderRadius: "12px" }}>
                  {unlockInfo.text}
                </Alert>
              )}

              {guestUrl && (
                <Box sx={{ mt: 2, p: 1.4, borderRadius: "12px", bgcolor: FOREST_WASH, border: `1px solid ${FOREST_BORDER}` }}>
                  <Typography sx={{ fontSize: "0.74rem", fontWeight: 800, color: FOREST_DEEP, mb: 0.6 }}>
                    LIVE LINK (unlocked {formatWhen(slot.guestLinkUnlockedAt)})
                  </Typography>
                  <TextField
                    size="small"
                    fullWidth
                    value={guestUrl}
                    slotProps={{ htmlInput: { readOnly: true } }}
                    sx={{ bgcolor: "#FFFFFF" }}
                  />
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mt: 1.2 }}>
                    <Button size="small" variant="contained" startIcon={<ContentCopyIcon />} onClick={handleCopy} sx={primaryButtonSx}>
                      Copy VIP Link
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<WhatsAppIcon />}
                      onClick={handleWhatsApp}
                      sx={{ ...compactButtonSx, color: "#128C7E", borderColor: "#128C7E", bgcolor: "#FFFFFF" }}
                    >
                      Open WhatsApp Invite
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<RefreshIcon />}
                      disabled={busy === "rotate"}
                      onClick={() => handleRotateRevoke("rotate")}
                      sx={{ ...compactButtonSx, bgcolor: "#FFFFFF" }}
                    >
                      Rotate Link
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      startIcon={<LinkOffIcon />}
                      disabled={busy === "revoke"}
                      onClick={() => handleRotateRevoke("revoke")}
                      sx={{ ...compactButtonSx, bgcolor: "#FFFFFF" }}
                    >
                      Revoke Link
                    </Button>
                  </Box>
                  <Typography sx={{ fontSize: "0.76rem", color: SLATE_SECONDARY, mt: 1 }}>
                    Email sent: {slot.guestInviteEmailSentAt ? formatWhen(slot.guestInviteEmailSentAt) : "not yet"}. WhatsApp sent:{" "}
                    {slot.guestInviteWaSentAt ? formatWhen(slot.guestInviteWaSentAt) : "not yet"}.
                  </Typography>
                </Box>
              )}
            </Box>

            <Box sx={{ p: 1.8, borderRadius: "14px", border: `1px solid ${HAIRLINE}` }}>
              <Typography sx={{ fontWeight: 900, fontSize: "1rem", color: SLATE_INK, mb: 1 }}>Editorial decision</Typography>
              <TextField
                label="Note for the researcher"
                size="small"
                fullWidth
                multiline
                minRows={2}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                helperText="Required when you ask for changes. Say what to fix in plain words."
              />
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mt: 1.4 }}>
                <Button
                  variant="outlined"
                  color="warning"
                  disabled={busy === "changes_requested" || reviewNote.trim().length < 3}
                  onClick={() => handleDecision("changes_requested")}
                  sx={compactButtonSx}
                >
                  Request Changes From Researcher
                </Button>
                <Button
                  variant="contained"
                  startIcon={<LockOutlinedIcon />}
                  disabled={busy === "lock_for_chapter" || slot.status === "locked"}
                  onClick={() => handleDecision("lock_for_chapter")}
                  sx={primaryButtonSx}
                >
                  {slot.status === "locked" ? "Locked for Chapter" : "Lock Story for Chapter"}
                </Button>
              </Box>
            </Box>

            <GuestResponseViewer slot={slot} bookTitle={bookTitle} />
          </Stack>
        )}
      </DialogContent>

      {showDraftActions && (
        <DialogActions sx={{ bgcolor: "#FFFFFF", px: 3, py: 1.6, display: "flex", flexDirection: "column", alignItems: "stretch", gap: 1 }}>
          {canEdit && issues.length > 0 && (
            <Box sx={{ p: 1.2, borderRadius: "10px", bgcolor: "#FFFBEB", border: "1px solid #FCD34D" }}>
              <Typography sx={{ fontSize: "0.76rem", fontWeight: 800, color: "#92400E", mb: 0.4 }}>
                Before you can submit:
              </Typography>
              {issues.map((issue) => (
                <Typography key={issue} sx={{ fontSize: "0.78rem", color: "#92400E" }}>
                  {issue}
                </Typography>
              ))}
            </Box>
          )}
          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1, flexWrap: "wrap" }}>
            <Button onClick={onClose} sx={{ ...compactButtonSx, color: SLATE_SECONDARY }}>
              Close
            </Button>
            <Button
              variant="outlined"
              disabled={!canEdit || busy !== null}
              onClick={handleSave}
              sx={{ ...compactButtonSx, color: FOREST, borderColor: FOREST }}
            >
              {busy === "save" ? "Saving..." : "Save Draft"}
            </Button>
            <Button
              variant="contained"
              disabled={!canEdit || busy !== null || issues.length > 0}
              onClick={handleSubmit}
              sx={primaryButtonSx}
            >
              {busy === "submit" ? "Submitting..." : "Submit for Outreach Vetting"}
            </Button>
          </Box>
        </DialogActions>
      )}
    </>
  );
}

// ════════════════════════════════════════════════════════════
// MAIN PANEL
// ════════════════════════════════════════════════════════════
export default function BookStoryDeskPanel({
  campaign,
  isAdmin,
}: {
  campaign: BookOrProjectDetailRecord;
  isAdmin: boolean;
}) {
  const { profile } = useSociety();
  const uid = profile?.uid ?? null;

  const [data, setData] = useState<BookStoryDeskDataResult | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState<Notice>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [chapterFilter, setChapterFilter] = useState<number | "all">("all");
  const [kindFilter, setKindFilter] = useState<StorySlotKind | "all">("all");
  const [statusFilter, setStatusFilter] = useState<StorySlotStatus | "all">("all");
  const [researcherFilter, setResearcherFilter] = useState<string>("all");
  const [mineOnly, setMineOnly] = useState(false);

  const [selected, setSelected] = useState<{ id: string; tab: number } | null>(null);
  const [referralsOpen, setReferralsOpen] = useState(false);

  const campaignId = campaign.id;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const idToken = await getIdTokenSafe();
        const res = await getBookStoryDeskData(campaignId, idToken, uid);
        if (!active) return;
        if (!res.success) {
          setLoadError(res.error || "Could not load the story desk.");
        } else {
          setData(res);
          setLoadError(null);
        }
      } catch (err) {
        if (active) setLoadError(errorText(err, "Could not load the story desk."));
      }
    })();
    return () => {
      active = false;
    };
  }, [campaignId, uid, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const adminView = data ? data.role === "admin" : isAdmin;

  const cards = useMemo<BoardCard[]>(() => {
    if (!data) return [];
    const list: BoardCard[] = [
      ...data.fullSlots.map<BoardCard>((s) => ({
        id: s.id,
        chapterNumber: s.chapterNumber,
        slotKind: s.slotKind,
        slotIndex: s.slotIndex,
        status: s.status,
        continent: s.continent,
        full: s,
        redacted: null,
      })),
      ...data.redactedSlots.map<BoardCard>((s) => ({
        id: s.id,
        chapterNumber: s.chapterNumber,
        slotKind: s.slotKind,
        slotIndex: s.slotIndex,
        status: s.status,
        continent: s.continent,
        full: null,
        redacted: s,
      })),
    ];
    const kindRank = (k: StorySlotKind) => (k === "human_story" ? 0 : 1);
    return list.sort(
      (a, b) =>
        a.chapterNumber - b.chapterNumber ||
        kindRank(a.slotKind) - kindRank(b.slotKind) ||
        a.slotIndex - b.slotIndex,
    );
  }, [data]);

  const kpis = useMemo(() => {
    const continents: Record<string, number> = {};
    CONTINENT_OPTIONS.forEach((c) => {
      continents[c] = 0;
    });
    let mapped = 0;
    let ready = 0;
    let vip = 0;
    let responses = 0;
    let locked = 0;
    for (const c of cards) {
      if (isMappedStoryStatus(c.status)) {
        mapped += 1;
        if (c.continent) continents[c.continent] = (continents[c.continent] || 0) + 1;
      }
      if (c.status === "ready_for_outreach") ready += 1;
      if (c.status === "guest_invited") vip += 1;
      if (isInterviewRecordedStatus(c.status)) responses += 1;
      if (c.status === "locked") locked += 1;
    }
    return { mapped, ready, vip, responses, locked, continents };
  }, [cards]);

  const researcherOptions = useMemo(() => {
    const seen = new Map<string, string>();
    (data?.fullSlots ?? []).forEach((s) => {
      if (s.assignedUserId) seen.set(s.assignedUserId, s.assignedUserName || s.assignedUserEmail || "Researcher");
    });
    return Array.from(seen.entries());
  }, [data]);

  const filtered = useMemo(
    () =>
      cards.filter((c) => {
        if (chapterFilter !== "all" && c.chapterNumber !== chapterFilter) return false;
        if (kindFilter !== "all" && c.slotKind !== kindFilter) return false;
        if (statusFilter !== "all" && c.status !== statusFilter) return false;
        if (!adminView && mineOnly && !c.full) return false;
        if (adminView && researcherFilter !== "all") {
          if (researcherFilter === "unassigned") return !c.full?.assignedUserId;
          return c.full?.assignedUserId === researcherFilter;
        }
        return true;
      }),
    [cards, chapterFilter, kindFilter, statusFilter, researcherFilter, mineOnly, adminView],
  );

  const myCards = useMemo(() => cards.filter((c) => c.full), [cards]);

  const chapterMeta = useCallback(
    (n: number) => {
      const found = campaign.chapters.find((c) => c.number === n);
      return { title: found?.title || `Chapter ${n}`, question: found?.question || "" };
    },
    [campaign.chapters],
  );

  const runAction = async (
    key: string,
    fn: (token: string | null) => Promise<{ success: boolean; error?: string }>,
    okText: string,
  ) => {
    setBusyKey(key);
    setNotice(null);
    try {
      const token = await getIdTokenSafe();
      const res = await fn(token);
      if (!res.success) {
        setNotice({ severity: "error", text: res.error || "That did not work. Please try again." });
      } else {
        setNotice({ severity: "success", text: okText });
        reload();
      }
    } catch (err) {
      setNotice({ severity: "error", text: errorText(err, "That did not work. Please try again.") });
    } finally {
      setBusyKey(null);
    }
  };

  const handleAssign = (slotId: string, userId: string | null) =>
    runAction(
      `assign:${slotId}`,
      (token) => assignStorySlotAdmin({ slotId, assignedUserId: userId }, token, uid),
      userId ? "Researcher assigned." : "Slot is open again.",
    );

  const handleClaim = (slotId: string) =>
    runAction(`claim:${slotId}`, (token) => requestStorySlotClaim({ slotId }, token, uid), "Request sent. An admin will review it.");

  const openSlot = (slotId: string, tab: number) => setSelected({ id: slotId, tab });

  // ── Render states ──
  if (!data && !loadError) {
    return (
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5, py: 10 }}>
        <CircularProgress size={22} sx={{ color: FOREST }} />
        <Typography sx={{ color: SLATE_SECONDARY, fontWeight: 700 }}>Loading the story desk...</Typography>
      </Box>
    );
  }

  if (!data) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={reload}>
            Try again
          </Button>
        }
        sx={{ borderRadius: "14px" }}
      >
        {loadError}
      </Alert>
    );
  }

  const selectedFull = selected ? data.fullSlots.find((s) => s.id === selected.id) ?? null : null;
  const selectedMeta = selectedFull ? chapterMeta(selectedFull.chapterNumber) : { title: "", question: "" };
  const bookSlug = data.bookSlug || campaign.slug || campaign.id;
  const bookTitle = data.bookTitle || campaign.title;

  const chaptersToShow = chapterFilter === "all" ? ALL_CHAPTER_NUMBERS : [chapterFilter];

  const filterFieldSx = { minWidth: 150, bgcolor: "#FFFFFF", "& .MuiInputBase-root": { fontSize: "0.84rem" } };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.4 }}>
      {/* Progress and continent strip */}
      <Paper elevation={0} sx={{ p: { xs: 1.6, md: 2.2 }, borderRadius: "18px", border: `1px solid ${HAIRLINE}`, bgcolor: "#FFFFFF" }}>
        <Box sx={{ display: "flex", gap: 1.2, flexWrap: "wrap" }}>
          <KpiTile label="Mapped (of 48)" value={`${kpis.mapped}/48`} accent />
          <KpiTile label="Ready for Vetting" value={String(kpis.ready)} />
          <KpiTile label="VIP Links Active" value={String(kpis.vip)} />
          <KpiTile label="Responses In" value={String(kpis.responses)} />
          <KpiTile label="Locked for Print" value={String(kpis.locked)} />
        </Box>
        <LinearProgress
          variant="determinate"
          value={Math.min(100, (kpis.mapped / 48) * 100)}
          sx={{ mt: 1.8, height: 8, borderRadius: 4, bgcolor: alpha(FOREST, 0.12), "& .MuiLinearProgress-bar": { bgcolor: FOREST } }}
        />
        <Typography sx={{ fontSize: "0.72rem", fontWeight: 900, letterSpacing: 0.7, color: SLATE_MUTED, textTransform: "uppercase", mt: 1.8, mb: 0.8 }}>
          Continent coverage
        </Typography>
        <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap" }}>
          {CONTINENT_OPTIONS.map((c) => {
            const count = kpis.continents[c] || 0;
            return (
              <Chip
                key={c}
                label={`${c}: ${count}`}
                sx={{
                  fontWeight: 800,
                  bgcolor: count > 0 ? FOREST_WASH : PAPER_GROUND,
                  color: count > 0 ? FOREST_DEEP : SLATE_MUTED,
                  border: `1px solid ${count > 0 ? FOREST_BORDER : HAIRLINE}`,
                }}
              />
            );
          })}
        </Box>
      </Paper>

      {notice && (
        <Alert severity={notice.severity} onClose={() => setNotice(null)} sx={{ borderRadius: "12px" }}>
          {notice.text}
        </Alert>
      )}

      {/* Toolbar */}
      <Paper elevation={0} sx={{ p: 1.6, borderRadius: "16px", border: `1px solid ${HAIRLINE}`, bgcolor: "#FFFFFF" }}>
        <Box sx={{ display: "flex", gap: 1.2, flexWrap: "wrap", alignItems: "center" }}>
          <TextField
            select
            size="small"
            label="Chapter"
            value={chapterFilter}
            onChange={(e) => setChapterFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
            sx={filterFieldSx}
          >
            <MenuItem value="all">All Chapters 1-12</MenuItem>
            {ALL_CHAPTER_NUMBERS.map((n) => (
              <MenuItem key={n} value={n}>
                Ch {n}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Slot type"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as StorySlotKind | "all")}
            sx={filterFieldSx}
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="human_story">Human Stories</MenuItem>
            <MenuItem value="countercase">Countercases</MenuItem>
          </TextField>
          <TextField
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StorySlotStatus | "all")}
            sx={filterFieldSx}
          >
            <MenuItem value="all">All statuses</MenuItem>
            {(Object.keys(STORY_STATUS_META) as StorySlotStatus[]).map((s) => (
              <MenuItem key={s} value={s}>
                {STORY_STATUS_META[s].label}
              </MenuItem>
            ))}
          </TextField>

          {adminView ? (
            <>
              <TextField
                select
                size="small"
                label="Researcher"
                value={researcherFilter}
                onChange={(e) => setResearcherFilter(e.target.value)}
                sx={filterFieldSx}
              >
                <MenuItem value="all">All researchers</MenuItem>
                <MenuItem value="unassigned">Unassigned</MenuItem>
                {researcherOptions.map(([id, label]) => (
                  <MenuItem key={id} value={id}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
              <Box sx={{ flex: 1 }} />
              <Button
                variant="outlined"
                startIcon={<GroupAddIcon />}
                onClick={() => setReferralsOpen(true)}
                sx={{ ...compactButtonSx, color: FOREST, borderColor: FOREST }}
              >
                Peer Referrals Inbox ({data.peerReferrals.length})
              </Button>
            </>
          ) : (
            <FormControlLabel
              control={<Switch checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} />}
              label={<Typography sx={{ fontSize: "0.84rem", fontWeight: 700 }}>My Slots Only</Typography>}
            />
          )}
        </Box>
      </Paper>

      {/* Contributor: My Assigned Slots */}
      {!adminView && (
        <Box
          sx={{
            p: 2,
            borderRadius: "18px",
            bgcolor: FOREST_WASH,
            border: `2px solid ${FOREST_BORDER}`,
          }}
        >
          <Typography sx={{ fontWeight: 900, fontSize: "1.05rem", color: FOREST_DEEP, mb: 0.4 }}>
            My Assigned Slots ({myCards.length})
          </Typography>
          {myCards.length === 0 ? (
            <Typography sx={{ fontSize: "0.86rem", color: SLATE_SECONDARY }}>
              No slots are assigned to you yet. Pick an open slot below and ask to map it.
            </Typography>
          ) : (
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 1.4, mt: 1.2 }}>
              {myCards.map((card) => (
                <Box key={card.id}>
                  <Typography sx={{ fontSize: "0.72rem", fontWeight: 800, color: FOREST_DEEP, mb: 0.4 }}>
                    Chapter {card.chapterNumber}
                  </Typography>
                  <SlotCard
                    card={card}
                    adminView={false}
                    contributors={[]}
                    busyKey={busyKey}
                    onOpen={openSlot}
                    onAssign={handleAssign}
                    onClaim={handleClaim}
                  />
                </Box>
              ))}
            </Box>
          )}
        </Box>
      )}

      {/* 12 chapter board */}
      {chaptersToShow.map((n) => {
        const chapterCards = filtered.filter((c) => c.chapterNumber === n);
        const meta = chapterMeta(n);
        const mappedInChapter = cards.filter((c) => c.chapterNumber === n && isMappedStoryStatus(c.status)).length;
        if (chapterCards.length === 0 && chapterFilter === "all") return null;
        return (
          <Paper key={n} elevation={0} sx={{ p: { xs: 1.6, md: 2.2 }, borderRadius: "18px", border: `1px solid ${HAIRLINE}`, bgcolor: "#FFFFFF" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1.5, flexWrap: "wrap", mb: 1.4 }}>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography sx={{ fontSize: "0.72rem", fontWeight: 900, letterSpacing: 0.8, color: FOREST, textTransform: "uppercase" }}>
                  Chapter {n}
                </Typography>
                <Typography sx={{ fontWeight: 900, fontSize: "1.05rem", color: SLATE_INK }}>{meta.title}</Typography>
                {meta.question && (
                  <Typography sx={{ fontSize: "0.84rem", color: SLATE_SECONDARY, fontStyle: "italic", mt: 0.2 }}>
                    Central question: {meta.question}
                  </Typography>
                )}
              </Box>
              <Chip size="small" label={`${mappedInChapter}/4 mapped`} sx={{ fontWeight: 800, alignSelf: "flex-start" }} />
            </Box>
            <Divider sx={{ mb: 1.6 }} />
            {chapterCards.length === 0 ? (
              <Typography sx={{ fontSize: "0.86rem", color: SLATE_MUTED }}>No slots match these filters.</Typography>
            ) : (
              <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 1.4 }}>
                {chapterCards.map((card) => (
                  <SlotCard
                    key={card.id}
                    card={card}
                    adminView={adminView}
                    contributors={data.contributors}
                    busyKey={busyKey}
                    onOpen={openSlot}
                    onAssign={handleAssign}
                    onClaim={handleClaim}
                  />
                ))}
              </Box>
            )}
          </Paper>
        );
      })}

      {filtered.length === 0 && chapterFilter === "all" && (
        <Typography sx={{ textAlign: "center", color: SLATE_MUTED, py: 4 }}>No slots match these filters.</Typography>
      )}

      {/* Dossier dialog */}
      <Dialog
        open={Boolean(selected && selectedFull)}
        onClose={() => setSelected(null)}
        fullWidth
        maxWidth="md"
        scroll="paper"
        slotProps={{ paper: { sx: DIALOG_PAPER_SX }, backdrop: { sx: DIALOG_BACKDROP_SX } }}
      >
        {selected && selectedFull && (
          <DossierForm
            key={selectedFull.id}
            slot={selectedFull}
            adminView={adminView}
            contributors={data.contributors}
            bookSlug={bookSlug}
            bookTitle={bookTitle}
            chapterTitle={selectedMeta.title}
            chapterQuestion={selectedMeta.question}
            initialTab={selected.tab}
            uid={uid}
            onClose={() => setSelected(null)}
            onChanged={reload}
          />
        )}
      </Dialog>

      {adminView && (
        <PeerReferralsDialog
          open={referralsOpen}
          onClose={() => setReferralsOpen(false)}
          referrals={data.peerReferrals}
          onOpenSlot={(slotId) => {
            setReferralsOpen(false);
            setSelected({ id: slotId, tab: 3 });
          }}
        />
      )}
    </Box>
  );
}
