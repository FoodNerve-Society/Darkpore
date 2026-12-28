"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  Paper,
  Skeleton,
  TextField,
  Typography,
  alpha,
} from "@mui/material";
import { useParams, useRouter } from "next/navigation";
import { useSociety } from "@/context/SocietyContext";
import { auth } from "@/lib/firebase/client";
import { checkBookStoryDeskAccess } from "@/lib/actions/bookStoryDesk";
import BookStoryDeskPanel from "@/components/books/BookStoryDeskPanel";
import BookSpinoffsShelf from "@/components/books/BookSpinoffsShelf";
import {
  getBookOrProjectBySlugOrId,
  getCampaignContributionsAdmin,
  submitCampaignContribution,
  updateContributionStatusAdmin,
  type BookOrProjectDetailRecord,
  type BookOrProjectStatus,
  type BookOrProjectTier,
  type CampaignContributionRecord,
  type ContributionStatus,
  type SupportContributionType,
} from "@/lib/actions/booksAndProjects";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloseIcon from "@mui/icons-material/Close";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import GroupsIcon from "@mui/icons-material/Groups";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import ShareIcon from "@mui/icons-material/Share";
import VerifiedIcon from "@mui/icons-material/Verified";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";

// ── Daylight Editorial Tokens ────────────────────────────────
const PAPER_GROUND = "#FAFBF9";
const SLATE_INK = "#0F172A";
const SLATE_SECONDARY = "#475569";
const SLATE_MUTED = "#64748B";
const FOREST = "#1B5E20";
const FOREST_DEEP = "#064E3B";
const FOREST_WASH = "#ECFDF5";
const FOREST_BORDER = "#A7F3D0";
const OCHRE_TEXT = "#92400E";
const OCHRE_BG = "#FEF3C7";
const AMBER = "#D97706";
const INDIGO = "#4F46E5";

const TIER_META: Record<BookOrProjectTier, { label: string; color: string }> = {
  book: { label: "Book", color: FOREST },
  initiative: { label: "Initiative", color: "#047857" },
  innovation: { label: "Innovation", color: AMBER },
  venture: { label: "Venture", color: INDIGO },
};

const STATUS_META: Record<BookOrProjectStatus, { label: string; bg: string; color: string }> = {
  planning: { label: "In Planning", bg: "#F1F5F9", color: SLATE_SECONDARY },
  active_deployment: { label: "Active", bg: FOREST_WASH, color: FOREST_DEEP },
  funding: { label: "Seeking Support", bg: OCHRE_BG, color: OCHRE_TEXT },
  completed: { label: "Completed", bg: "#E0E7FF", color: "#3730A3" },
};

const CONTRIBUTION_META: Record<
  SupportContributionType,
  { label: string; placeholder: string }
> = {
  copies: {
    label: "Reserve / Sponsor Copies",
    placeholder: "Share delivery city, campus hall, or school sponsorship notes...",
  },
  time: {
    label: "Time & Research Skills",
    placeholder: "Tell us your skill (editing, field interviews, design) and hours you can give...",
  },
  data: {
    label: "Primary Data & Archives",
    placeholder: "Describe the archive, dataset, report, or primary source you can share...",
  },
  intro: {
    label: "Story Lead / Warm Intro",
    placeholder: "Describe who you can introduce (no private info needed yet) and how they connect...",
  },
  land: {
    label: "Land & Field Access",
    placeholder: "Share the location, size, and availability of the land or space...",
  },
  equipment: {
    label: "Equipment & Tools",
    placeholder: "Describe the gear, hardware, or tools you can lend or contribute...",
  },
};

const COPY_PRESETS = [1, 5, 10, 25, 50];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

// ════════════════════════════════════════════════════════════
// CONTRIBUTE / RESERVE COPIES MODAL
// ════════════════════════════════════════════════════════════
function SupportContributionModal({
  open,
  onClose,
  campaign,
  defaultName,
  defaultEmail,
  userId,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  campaign: BookOrProjectDetailRecord;
  defaultName: string;
  defaultEmail: string;
  userId?: string | null;
  onSubmitted: () => void;
}) {
  const availableTypes = useMemo<SupportContributionType[]>(
    () =>
      campaign.contributionTypes.length > 0
        ? campaign.contributionTypes
        : ["copies", "time", "data", "intro"],
    [campaign.contributionTypes],
  );

  const [selectedType, setSelectedType] = useState<SupportContributionType>(availableTypes[0]);
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState("");
  const [copiesCount, setCopiesCount] = useState<number>(1);
  const [recipientGroup, setRecipientGroup] = useState("Personal copy");
  const [details, setDetails] = useState("");
  const [isPublicCreditOk, setIsPublicCreditOk] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const noteText =
        details.trim() ||
        (selectedType === "copies"
          ? `Reserving ${copiesCount} ${copiesCount === 1 ? "copy" : "copies"} (${recipientGroup.trim() || "Personal copy"}).`
          : "");

      const res = await submitCampaignContribution({
        campaignId: campaign.id,
        userId: userId || null,
        contributionType: selectedType,
        contributorName: name.trim(),
        contributorEmail: email.trim(),
        contributorPhone: phone.trim(),
        copiesCount: selectedType === "copies" ? copiesCount : null,
        recipientGroup: selectedType === "copies" ? recipientGroup.trim() || "Personal copy" : null,
        details: noteText,
        isPublicCreditOk,
      });

      if (!res.success) {
        setError(res.error || "Could not record your pledge. Please check the fields and try again.");
      } else {
        setDone(true);
        setDetails("");
        onSubmitted();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record your pledge.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      slotProps={{ paper: { sx: { borderRadius: "20px", bgcolor: "#ffffff" } } }}
    >
      <DialogTitle
        sx={{
          bgcolor: FOREST_DEEP,
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          py: 2.2,
          px: 3,
        }}
      >
        <Box>
          <Typography sx={{ fontWeight: 800, fontSize: "1.12rem" }}>
            {done ? "Pledge recorded" : "Contribute or Reserve Copies"}
          </Typography>
          <Typography sx={{ fontSize: "0.8rem", color: alpha("#ffffff", 0.85) }}>
            {campaign.title}
          </Typography>
        </Box>
        <IconButton onClick={onClose} sx={{ color: "#ffffff" }} aria-label="Close modal">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        {done ? (
          <Box sx={{ textAlign: "center", py: 3 }}>
            <Box
              sx={{
                width: 68,
                height: 68,
                borderRadius: "50%",
                bgcolor: FOREST_WASH,
                border: `1px solid ${FOREST_BORDER}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                mx: "auto",
                mb: 2,
              }}
            >
              <CheckCircleIcon sx={{ fontSize: 38, color: FOREST }} />
            </Box>
            <Typography sx={{ fontWeight: 800, fontSize: "1.2rem", color: SLATE_INK, mb: 0.8 }}>
              Thank you for stepping in
            </Typography>
            <Typography sx={{ color: SLATE_SECONDARY, fontSize: "0.9rem", mb: 3, maxWidth: 380, mx: "auto" }}>
              Your {CONTRIBUTION_META[selectedType].label.toLowerCase()} pledge is saved. The desk will review and verify it shortly.
            </Typography>
            <Button
              fullWidth
              variant="contained"
              onClick={onClose}
              sx={{
                bgcolor: FOREST,
                color: "#ffffff",
                fontWeight: 700,
                textTransform: "none",
                borderRadius: "12px",
                py: 1.2,
                "&:hover": { bgcolor: FOREST_DEEP },
              }}
            >
              Done
            </Button>
          </Box>
        ) : (
          <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", gap: 2.2, pt: 1 }}>
            {error && <Alert severity="error" sx={{ borderRadius: "12px" }}>{error}</Alert>}

            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: "0.84rem", color: SLATE_INK, mb: 1 }}>
                How would you like to help?
              </Typography>
              <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap" }}>
                {availableTypes.map((type) => {
                  const active = selectedType === type;
                  return (
                    <Chip
                      key={type}
                      label={CONTRIBUTION_META[type].label}
                      onClick={() => setSelectedType(type)}
                      sx={{
                        fontWeight: 700,
                        fontSize: "0.78rem",
                        borderRadius: "10px",
                        ...(active
                          ? { bgcolor: FOREST, color: "#ffffff", "&:hover": { bgcolor: FOREST_DEEP } }
                          : {
                              bgcolor: PAPER_GROUND,
                              color: SLATE_SECONDARY,
                              border: "1px solid rgba(15,23,42,0.12)",
                            }),
                      }}
                    />
                  );
                })}
              </Box>
            </Box>

            {selectedType === "copies" && (
              <Box
                sx={{
                  p: 2,
                  borderRadius: "14px",
                  bgcolor: PAPER_GROUND,
                  border: "1px solid rgba(15,23,42,0.08)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.8,
                }}
              >
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: "0.82rem", color: SLATE_INK, mb: 1 }}>
                    Number of copies
                  </Typography>
                  <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap", mb: 1.2 }}>
                    {COPY_PRESETS.map((preset) => (
                      <Chip
                        key={preset}
                        label={`${preset}`}
                        onClick={() => setCopiesCount(preset)}
                        size="small"
                        sx={{
                          fontWeight: 800,
                          borderRadius: "8px",
                          ...(copiesCount === preset
                            ? { bgcolor: FOREST, color: "#ffffff" }
                            : { bgcolor: "#ffffff", border: "1px solid rgba(15,23,42,0.14)", color: SLATE_INK }),
                        }}
                      />
                    ))}
                  </Box>
                  <TextField
                    size="small"
                    type="number"
                    fullWidth
                    label="Custom copy count"
                    value={copiesCount}
                    onChange={(e) => setCopiesCount(Math.max(1, Math.min(10000, Number(e.target.value) || 1)))}
                    slotProps={{ htmlInput: { min: 1, max: 10000 } }}
                  />
                </Box>

                <TextField
                  size="small"
                  fullWidth
                  label="Who are these copies for?"
                  value={recipientGroup}
                  onChange={(e) => setRecipientGroup(e.target.value)}
                  placeholder="Personal copy, UNILAG Hall Sponsorship, Secondary School..."
                />
              </Box>
            )}

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              <TextField
                label="Your name"
                required
                size="small"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <TextField
                label="Email address"
                type="email"
                required
                size="small"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Box>

            <TextField
              label="WhatsApp or phone (optional)"
              size="small"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+234..."
            />

            <TextField
              label={selectedType === "copies" ? "Notes (optional)" : "Details of how you want to help"}
              required={selectedType !== "copies"}
              multiline
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={CONTRIBUTION_META[selectedType].placeholder}
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={isPublicCreditOk}
                  onChange={(e) => setIsPublicCreditOk(e.target.checked)}
                  sx={{ color: FOREST, "&.Mui-checked": { color: FOREST } }}
                />
              }
              label={
                <Typography sx={{ fontSize: "0.82rem", color: SLATE_SECONDARY }}>
                  List my name publicly on the Supporters Roll once verified
                </Typography>
              }
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={submitting}
              startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <VolunteerActivismIcon />}
              sx={{
                bgcolor: FOREST,
                color: "#ffffff",
                fontWeight: 800,
                textTransform: "none",
                borderRadius: "12px",
                py: 1.35,
                "&:hover": { bgcolor: FOREST_DEEP },
              }}
            >
              {submitting ? "Saving pledge..." : "Submit pledge"}
            </Button>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ════════════════════════════════════════════════════════════
// DETAIL PAGE
// ════════════════════════════════════════════════════════════
export default function CampaignDetailPage() {
  const { user, profile } = useSociety();
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const isAdmin = Boolean(profile?.isAdmin);

  const [campaign, setCampaign] = useState<BookOrProjectDetailRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalKey, setModalKey] = useState(0);
  const [expandedChapter, setExpandedChapter] = useState<number | null>(1);
  const [copiedLink, setCopiedLink] = useState(false);

  // Admin incoming pledges for this record
  const [adminPledges, setAdminPledges] = useState<CampaignContributionRecord[]>([]);
  const [adminPledgesLoading, setAdminPledgesLoading] = useState(false);
  const [adminPledgesError, setAdminPledgesError] = useState<string | null>(null);
  const [npMap, setNpMap] = useState<Record<string, string>>({});
  const [busyPledgeId, setBusyPledgeId] = useState<string | null>(null);

  const adminUid = profile?.uid ?? user?.uid ?? null;

  // Story Desk access (books only). Admins always have access.
  const [deskAccessGranted, setDeskAccessGranted] = useState(false);
  const [activeView, setActiveView] = useState<"overview" | "story_desk">("overview");
  const isBookCampaign = campaign?.tier === "book";

  useEffect(() => {
    if (!isBookCampaign || isAdmin) return;
    let active = true;
    (async () => {
      try {
        const idToken =
          (await auth.currentUser?.getIdToken()) ??
          (await user?.getIdToken()) ??
          null;
        const res = await checkBookStoryDeskAccess(idToken, adminUid);
        if (active) setDeskAccessGranted(Boolean(res.hasAccess));
      } catch {
        if (active) setDeskAccessGranted(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isBookCampaign, isAdmin, user, adminUid]);

  const canAccessStoryDesk = isBookCampaign && (isAdmin || deskAccessGranted);
  const showStoryDesk = canAccessStoryDesk && activeView === "story_desk";

  const refreshRecord = useCallback(async () => {
    if (!id) return;
    const data = await getBookOrProjectBySlugOrId(id);
    setCampaign(data);
    if (data?.chapters?.length) {
      setExpandedChapter((prev) => prev ?? data.chapters[0].number);
    }
    setLoading(false);
  }, [id]);

  const fetchCampaignPledges = useCallback(
    async (campaignId: string) => {
      const idToken =
        (await auth.currentUser?.getIdToken()) ??
        (await user?.getIdToken()) ??
        null;
      return getCampaignContributionsAdmin({ idToken, uid: adminUid }, campaignId);
    },
    [adminUid, user],
  );

  const loadCampaignPledges = useCallback(
    async (campaignId: string) => {
      if (!isAdmin) return;
      setAdminPledgesLoading(true);
      setAdminPledgesError(null);
      try {
        const res = await fetchCampaignPledges(campaignId);
        if (!res.success) {
          setAdminPledgesError(res.error || "Could not load pledges.");
        } else {
          setAdminPledges(res.contributions);
        }
      } catch (err) {
        setAdminPledgesError(err instanceof Error ? err.message : "Could not load pledges.");
      } finally {
        setAdminPledgesLoading(false);
      }
    },
    [isAdmin, fetchCampaignPledges],
  );

  useEffect(() => {
    let active = true;
    (async () => {
      if (!id) {
        if (active) setLoading(false);
        return;
      }
      const data = await getBookOrProjectBySlugOrId(id);
      if (!active) return;
      setCampaign(data);
      if (data?.chapters?.length) {
        setExpandedChapter((prev) => prev ?? data.chapters[0].number);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const campaignId = campaign?.id ?? null;

  useEffect(() => {
    if (!isAdmin || !campaignId) return;
    let active = true;
    (async () => {
      try {
        const res = await fetchCampaignPledges(campaignId);
        if (!active) return;
        if (!res.success) {
          setAdminPledgesError(res.error || "Could not load pledges.");
        } else {
          setAdminPledges(res.contributions);
        }
      } catch (err) {
        if (!active) return;
        setAdminPledgesError(err instanceof Error ? err.message : "Could not load pledges.");
      }
    })();
    return () => {
      active = false;
    };
  }, [isAdmin, campaignId, fetchCampaignPledges]);

  const handleShare = async () => {
    if (!campaign) return;
    const shareUrl = window.location.href;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
    } catch {
      // Ignore clipboard failures on restricted environments
    }
  };

  const handleAdminUpdatePledge = async (
    pledge: CampaignContributionRecord,
    nextStatus: ContributionStatus,
  ) => {
    setBusyPledgeId(pledge.id);
    setAdminPledgesError(null);
    try {
      const idToken =
        (await auth.currentUser?.getIdToken()) ??
        (await user?.getIdToken()) ??
        null;
      const awardNp =
        nextStatus === "verified" && pledge.userId && pledge.npAwarded === 0
          ? Math.max(0, Math.floor(Number(npMap[pledge.id] ?? "50") || 0))
          : 0;

      const res = await updateContributionStatusAdmin(
        { idToken, uid: profile?.uid ?? user?.uid ?? null },
        pledge.id,
        nextStatus,
        awardNp,
      );
      if (!res.success || !res.contribution) {
        setAdminPledgesError(res.error || "Could not update pledge.");
      } else {
        setAdminPledges((prev) =>
          prev.map((item) => (item.id === res.contribution!.id ? res.contribution! : item)),
        );
        refreshRecord();
      }
    } catch (err) {
      setAdminPledgesError(err instanceof Error ? err.message : "Could not update pledge.");
    } finally {
      setBusyPledgeId(null);
    }
  };

  if (loading) {
    return (
      <Paper
        elevation={0}
        sx={{
          flex: 1,
          m: { xs: 1, md: 2 },
          bgcolor: PAPER_GROUND,
          borderRadius: 4,
          overflowY: "auto",
        }}
      >
        <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1080, mx: "auto" }}>
          <Skeleton variant="rounded" height={320} sx={{ borderRadius: "24px", mb: 3 }} />
          <Skeleton variant="rounded" height={140} sx={{ borderRadius: "18px", mb: 2 }} />
          <Skeleton variant="rounded" height={240} sx={{ borderRadius: "18px" }} />
        </Box>
      </Paper>
    );
  }

  if (!campaign) {
    return (
      <Paper
        elevation={0}
        sx={{
          flex: 1,
          m: { xs: 1, md: 2 },
          bgcolor: PAPER_GROUND,
          borderRadius: 4,
          p: { xs: 3, md: 6 },
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Typography variant="h5" sx={{ fontWeight: 800, color: SLATE_INK, mb: 1 }}>
          Book or Project not found
        </Typography>
        <Typography sx={{ color: SLATE_SECONDARY, mb: 3, maxWidth: 420 }}>
          This record may have been moved or does not exist yet.
        </Typography>
        <Button
          variant="contained"
          onClick={() => router.push("/support")}
          sx={{
            bgcolor: FOREST,
            color: "#ffffff",
            fontWeight: 700,
            textTransform: "none",
            borderRadius: "12px",
            px: 3,
            "&:hover": { bgcolor: FOREST_DEEP },
          }}
        >
          Back to Books &amp; Projects
        </Button>
      </Paper>
    );
  }

  const tierCfg = TIER_META[campaign.tier] || TIER_META.initiative;
  const statusCfg = STATUS_META[campaign.status] || STATUS_META.active_deployment;
  const activeTeam = campaign.team.filter((m) => m.status === "active");
  const alumniTeam = campaign.team.filter((m) => m.status === "alumni");
  const isBook = campaign.tier === "book";
  const defaultMemberName =
    profile?.displayName ||
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    user?.displayName ||
    "";

  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        m: { xs: 1, md: 2 },
        minHeight: 0,
        height: { xs: "calc(100% - 16px)", md: "calc(100% - 32px)" },
        bgcolor: PAPER_GROUND,
        borderRadius: 4,
        border: "1px solid rgba(15,23,42,0.06)",
        overflowY: "auto",
        overflowX: "hidden",
      }}
    >
      <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: showStoryDesk ? 1360 : 1080, mx: "auto", pb: 8 }}>
        {/* Back Nav */}
        <Box sx={{ mb: 2 }}>
          <Button
            onClick={() => router.push("/support")}
            startIcon={<ArrowBackIcon />}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              color: SLATE_SECONDARY,
              borderRadius: "10px",
              "&:hover": { bgcolor: alpha(SLATE_INK, 0.05) },
            }}
          >
            All Books &amp; Projects
          </Button>
        </Box>

        {/* Hero Banner */}
        <Box
          sx={{
            position: "relative",
            borderRadius: "24px",
            overflow: "hidden",
            minHeight: { xs: 240, md: 320 },
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            background: `linear-gradient(135deg, ${FOREST_DEEP} 0%, ${tierCfg.color} 100%)`,
            mb: 3,
          }}
        >
          {campaign.imageUrl && (
            <Box
              component="img"
              src={campaign.imageUrl}
              alt={campaign.title}
              sx={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          )}
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(15,23,42,0.25) 0%, rgba(15,23,42,0.82) 100%)",
            }}
          />

          <Box sx={{ position: "relative", zIndex: 1, p: { xs: 2.5, md: 4 } }}>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 1.5 }}>
              <Chip
                label={tierCfg.label}
                size="small"
                sx={{ bgcolor: tierCfg.color, color: "#ffffff", fontWeight: 700 }}
              />
              {campaign.originTag && (
                <Chip
                  label={campaign.originTag}
                  size="small"
                  sx={{ bgcolor: alpha("#0F172A", 0.7), color: "#ffffff", fontWeight: 600 }}
                />
              )}
              <Chip
                label={statusCfg.label}
                size="small"
                sx={{ bgcolor: statusCfg.bg, color: statusCfg.color, fontWeight: 700 }}
              />
            </Box>

            <Typography
              variant="h4"
              sx={{
                color: "#ffffff",
                fontWeight: 900,
                fontSize: { xs: "1.6rem", md: "2.2rem" },
                lineHeight: 1.18,
                maxWidth: "28ch",
                mb: 0.8,
              }}
            >
              {campaign.title}
            </Typography>

            {campaign.subtitle && (
              <Typography
                sx={{
                  color: alpha("#ffffff", 0.9),
                  fontSize: { xs: "0.92rem", md: "1.02rem" },
                  maxWidth: "62ch",
                  lineHeight: 1.55,
                }}
              >
                {campaign.subtitle}
              </Typography>
            )}
          </Box>
        </Box>

        {canAccessStoryDesk && (
          <Box
            role="tablist"
            aria-label="Book view"
            sx={{
              display: "flex",
              gap: 0.6,
              p: 0.6,
              mb: 3,
              bgcolor: "#ffffff",
              border: "1px solid rgba(15,23,42,0.1)",
              borderRadius: "14px",
              width: "fit-content",
              maxWidth: "100%",
              flexWrap: "wrap",
            }}
          >
            {(
              [
                { key: "overview", label: "Book Overview & Pledges" },
                { key: "story_desk", label: "48-Story & Interview Desk" },
              ] as const
            ).map((tab) => {
              const selected = activeView === tab.key;
              return (
                <Button
                  key={tab.key}
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveView(tab.key)}
                  sx={{
                    textTransform: "none",
                    fontWeight: 800,
                    fontSize: "0.86rem",
                    borderRadius: "10px",
                    px: 2.2,
                    py: 0.9,
                    color: selected ? "#ffffff" : SLATE_SECONDARY,
                    bgcolor: selected ? FOREST : "transparent",
                    "&:hover": { bgcolor: selected ? FOREST_DEEP : alpha(SLATE_INK, 0.05) },
                  }}
                >
                  {tab.label}
                </Button>
              );
            })}
          </Box>
        )}

        {showStoryDesk ? (
          <BookStoryDeskPanel campaign={campaign} isAdmin={isAdmin} />
        ) : (
        <>
        {/* Non-monetary Trust / Stats Strip */}
        <Paper
          elevation={0}
          sx={{
            bgcolor: "#ffffff",
            borderRadius: "18px",
            border: "1px solid rgba(15,23,42,0.08)",
            p: { xs: 2, md: 2.5 },
            mb: 3,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 2.5, md: 4 } }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <PeopleAltIcon sx={{ color: FOREST, fontSize: 20 }} />
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: SLATE_INK, lineHeight: 1 }}>
                  {Math.max(campaign.backerCount, campaign.totalPledges)}
                </Typography>
                <Typography sx={{ fontSize: "0.74rem", color: SLATE_SECONDARY }}>
                  Supporters &amp; pledges
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <MenuBookIcon sx={{ color: FOREST, fontSize: 20 }} />
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: SLATE_INK, lineHeight: 1 }}>
                  {campaign.chapters.length}
                </Typography>
                <Typography sx={{ fontSize: "0.74rem", color: SLATE_SECONDARY }}>
                  {isBook ? "Chapters tracked" : "Milestones tracked"}
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <GroupsIcon sx={{ color: FOREST, fontSize: 20 }} />
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: SLATE_INK, lineHeight: 1 }}>
                  {activeTeam.length}
                </Typography>
                <Typography sx={{ fontSize: "0.74rem", color: SLATE_SECONDARY }}>
                  Active desk
                </Typography>
              </Box>
            </Box>
          </Box>

          {campaign.tractionMetric && (
            <Chip
              label={campaign.tractionMetric}
              sx={{
                bgcolor: FOREST_WASH,
                color: FOREST_DEEP,
                border: `1px solid ${FOREST_BORDER}`,
                fontWeight: 700,
                fontSize: "0.78rem",
              }}
            />
          )}
        </Paper>

        {/* Two-Column Content */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 350px" },
            gap: 3,
            alignItems: "start",
          }}
        >
          {/* LEFT COLUMN */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {/* About */}
            <Paper
              elevation={0}
              sx={{
                bgcolor: "#ffffff",
                borderRadius: "18px",
                border: "1px solid rgba(15,23,42,0.08)",
                p: { xs: 2.5, md: 3.5 },
              }}
            >
              <Typography sx={{ fontWeight: 800, fontSize: "1.08rem", color: SLATE_INK, mb: 1.2 }}>
                About this {tierCfg.label.toLowerCase()}
              </Typography>
              <Typography
                sx={{
                  color: SLATE_SECONDARY,
                  fontSize: "0.94rem",
                  lineHeight: 1.7,
                  whiteSpace: "pre-line",
                  maxWidth: "68ch",
                  mb: 2.5,
                }}
              >
                {campaign.description}
              </Typography>

              {campaign.lifecycleNote && (
                <Box
                  sx={{
                    p: 2,
                    mb: 2.5,
                    borderRadius: "12px",
                    bgcolor: PAPER_GROUND,
                    border: "1px solid rgba(15,23,42,0.08)",
                  }}
                >
                  <Typography sx={{ fontWeight: 700, fontSize: "0.82rem", color: FOREST_DEEP, mb: 0.4 }}>
                    Lifecycle &amp; next steps
                  </Typography>
                  <Typography sx={{ fontSize: "0.86rem", color: SLATE_SECONDARY, lineHeight: 1.6 }}>
                    {campaign.lifecycleNote}
                  </Typography>
                </Box>
              )}

              <Typography sx={{ fontWeight: 700, fontSize: "0.8rem", color: SLATE_MUTED, mb: 1 }}>
                Accepted support paths
              </Typography>
              <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap" }}>
                {campaign.contributionTypes.map((type) => (
                  <Chip
                    key={type}
                    label={CONTRIBUTION_META[type]?.label || type}
                    size="small"
                    sx={{
                      bgcolor: FOREST_WASH,
                      color: FOREST_DEEP,
                      border: `1px solid ${FOREST_BORDER}`,
                      fontWeight: 700,
                      fontSize: "0.76rem",
                    }}
                  />
                ))}
              </Box>
            </Paper>

            {/* Interactive Expandable Chapters / Milestones */}
            <Paper
              elevation={0}
              sx={{
                bgcolor: "#ffffff",
                borderRadius: "18px",
                border: "1px solid rgba(15,23,42,0.08)",
                p: { xs: 2.5, md: 3.5 },
              }}
            >
              <Typography sx={{ fontWeight: 800, fontSize: "1.08rem", color: SLATE_INK, mb: 0.5 }}>
                {isBook ? "Chapter progress ledger" : "Milestone progress"}
              </Typography>
              <Typography sx={{ fontSize: "0.84rem", color: SLATE_SECONDARY, mb: 2.5 }}>
                Tap any row to view the central question and spoiler-free progress.
              </Typography>

              {campaign.chapters.length === 0 ? (
                <Typography sx={{ fontSize: "0.88rem", color: SLATE_MUTED }}>
                  No {isBook ? "chapters" : "milestones"} published yet.
                </Typography>
              ) : (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1.2 }}>
                  {campaign.chapters.map((ch) => {
                    const isOpen = expandedChapter === ch.number;
                    return (
                      <Box
                        key={`${ch.number}-${ch.title}`}
                        sx={{
                          borderRadius: "14px",
                          border: isOpen
                            ? `1.5px solid ${FOREST}`
                            : "1px solid rgba(15,23,42,0.1)",
                          bgcolor: isOpen ? PAPER_GROUND : "#ffffff",
                          overflow: "hidden",
                        }}
                      >
                        <Box
                          role="button"
                          tabIndex={0}
                          onClick={() => setExpandedChapter(isOpen ? null : ch.number)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setExpandedChapter(isOpen ? null : ch.number);
                            }
                          }}
                          sx={{
                            p: 2,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 1.5,
                            cursor: "pointer",
                          }}
                        >
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
                            <Box
                              sx={{
                                width: 32,
                                height: 32,
                                borderRadius: "10px",
                                bgcolor: isOpen ? FOREST : FOREST_WASH,
                                color: isOpen ? "#ffffff" : FOREST_DEEP,
                                fontWeight: 800,
                                fontSize: "0.82rem",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                              }}
                            >
                              {ch.number}
                            </Box>
                            <Typography
                              sx={{
                                fontWeight: 700,
                                fontSize: "0.94rem",
                                color: SLATE_INK,
                              }}
                            >
                              {ch.title}
                            </Typography>
                          </Box>

                          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0 }}>
                            <Chip
                              label={ch.stageLabel || "In Research"}
                              size="small"
                              sx={{
                                height: 24,
                                fontWeight: 700,
                                fontSize: "0.7rem",
                                bgcolor: OCHRE_BG,
                                color: OCHRE_TEXT,
                              }}
                            />
                            {isOpen ? (
                              <ExpandLessIcon sx={{ color: SLATE_SECONDARY }} />
                            ) : (
                              <ExpandMoreIcon sx={{ color: SLATE_SECONDARY }} />
                            )}
                          </Box>
                        </Box>

                        <Collapse in={isOpen}>
                          <Box
                            sx={{
                              px: 2.5,
                              pb: 2.5,
                              pt: 0.5,
                              borderTop: "1px solid rgba(15,23,42,0.06)",
                            }}
                          >
                            {ch.question && (
                              <Box sx={{ mb: 1.5, mt: 1 }}>
                                <Typography sx={{ fontSize: "0.75rem", fontWeight: 700, color: SLATE_MUTED }}>
                                  Central question
                                </Typography>
                                <Typography sx={{ fontSize: "0.9rem", fontWeight: 600, color: SLATE_INK, mt: 0.3 }}>
                                  {ch.question}
                                </Typography>
                              </Box>
                            )}

                            {ch.componentsSummary && (
                              <Typography sx={{ fontSize: "0.86rem", color: SLATE_SECONDARY, lineHeight: 1.6, mb: 1.5 }}>
                                {ch.componentsSummary}
                              </Typography>
                            )}

                            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                              {ch.completedComponents !== undefined && ch.totalComponents !== undefined && (
                                <Chip
                                  size="small"
                                  label={`${ch.completedComponents}/${ch.totalComponents} parts ready`}
                                  sx={{
                                    bgcolor: FOREST_WASH,
                                    color: FOREST_DEEP,
                                    fontWeight: 700,
                                    fontSize: "0.72rem",
                                  }}
                                />
                              )}
                              {ch.sourcesCount !== undefined && (
                                <Chip
                                  size="small"
                                  label={`${ch.sourcesCount} sources`}
                                  sx={{
                                    bgcolor: "#ffffff",
                                    border: "1px solid rgba(15,23,42,0.12)",
                                    color: SLATE_SECONDARY,
                                    fontWeight: 600,
                                    fontSize: "0.72rem",
                                  }}
                                />
                              )}
                              {ch.regionsCount !== undefined && (
                                <Chip
                                  size="small"
                                  label={`${ch.regionsCount} regions`}
                                  sx={{
                                    bgcolor: "#ffffff",
                                    border: "1px solid rgba(15,23,42,0.12)",
                                    color: SLATE_SECONDARY,
                                    fontWeight: 600,
                                    fontSize: "0.72rem",
                                  }}
                                />
                              )}
                            </Box>
                          </Box>
                        </Collapse>
                      </Box>
                    );
                  })}
                </Box>
              )}
            </Paper>

            {/* Learning Library & Spin-Offs Shelf */}
            <BookSpinoffsShelf
              bookId={campaign.id}
              bookSlug={campaign.slug}
              bookTitle={campaign.title}
              isBook={isBook}
              chapters={campaign.chapters.map((ch) => ({
                number: ch.number,
                title: ch.title,
              }))}
              materials={campaign.spinoffMaterials || []}
              mode="society"
              canPublish={canAccessStoryDesk || isAdmin}
            />

            {/* ADMIN-ONLY INCOMING PLEDGES LEDGER */}
            {isAdmin && (
              <Paper
                elevation={0}
                sx={{
                  bgcolor: "#ffffff",
                  borderRadius: "18px",
                  border: `1.5px solid ${FOREST_BORDER}`,
                  p: { xs: 2.5, md: 3.5 },
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1.5,
                    mb: 2,
                  }}
                >
                  <Box>
                    <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: SLATE_INK }}>
                      Admin: Incoming pledges ({adminPledges.length})
                    </Typography>
                    <Typography sx={{ fontSize: "0.82rem", color: SLATE_SECONDARY }}>
                      Verify genuine pledges (and optionally award NP to linked Society members) or archive spam.
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    onClick={() => loadCampaignPledges(campaign.id)}
                    disabled={adminPledgesLoading}
                    sx={{ textTransform: "none", fontWeight: 700, color: FOREST }}
                  >
                    Refresh
                  </Button>
                </Box>

                {adminPledgesError && (
                  <Alert severity="error" sx={{ mb: 2, borderRadius: "12px" }}>
                    {adminPledgesError}
                  </Alert>
                )}

                {adminPledgesLoading ? (
                  <Box sx={{ py: 3, textAlign: "center" }}>
                    <CircularProgress size={24} sx={{ color: FOREST }} />
                  </Box>
                ) : adminPledges.length === 0 ? (
                  <Typography sx={{ fontSize: "0.88rem", color: SLATE_MUTED }}>
                    No incoming pledges yet for this record.
                  </Typography>
                ) : (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 1.8 }}>
                    {adminPledges.map((pledge) => {
                      const isBusy = busyPledgeId === pledge.id;
                      return (
                        <Box
                          key={pledge.id}
                          sx={{
                            p: 2,
                            borderRadius: "14px",
                            bgcolor: PAPER_GROUND,
                            border: "1px solid rgba(15,23,42,0.08)",
                          }}
                        >
                          <Box
                            sx={{
                              display: "flex",
                              flexWrap: "wrap",
                              justifyContent: "space-between",
                              gap: 1,
                              mb: 0.8,
                            }}
                          >
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                              <Typography sx={{ fontWeight: 800, fontSize: "0.92rem", color: SLATE_INK }}>
                                {pledge.contributorName}
                              </Typography>
                              <Chip
                                label={CONTRIBUTION_META[pledge.contributionType]?.label || pledge.contributionType}
                                size="small"
                                sx={{ height: 22, fontSize: "0.7rem", fontWeight: 700, bgcolor: FOREST_WASH, color: FOREST_DEEP }}
                              />
                              <Chip
                                label={pledge.status}
                                size="small"
                                sx={{
                                  height: 22,
                                  fontSize: "0.7rem",
                                  fontWeight: 700,
                                  bgcolor: pledge.status === "verified" ? FOREST_WASH : OCHRE_BG,
                                  color: pledge.status === "verified" ? FOREST_DEEP : OCHRE_TEXT,
                                }}
                              />
                            </Box>
                            <Typography sx={{ fontSize: "0.74rem", color: SLATE_MUTED }}>
                              {new Date(pledge.createdAt).toLocaleDateString()}
                            </Typography>
                          </Box>

                          <Typography sx={{ fontSize: "0.8rem", color: SLATE_SECONDARY, mb: 0.8 }}>
                            {pledge.contributorEmail}
                            {pledge.contributorPhone ? ` | ${pledge.contributorPhone}` : ""}
                            {pledge.contributionType === "copies"
                              ? ` | ${pledge.copiesCount ?? 1} copies (${pledge.recipientGroup || "Personal copy"})`
                              : ""}
                          </Typography>

                          <Typography sx={{ fontSize: "0.86rem", color: SLATE_INK, mb: 1.5 }}>
                            {pledge.details}
                          </Typography>

                          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
                            <Typography sx={{ fontSize: "0.75rem", color: SLATE_MUTED }}>
                              {pledge.isPublicCreditOk ? "Public credit OK" : "Private pledge"}
                              {pledge.npAwarded > 0 ? ` | +${pledge.npAwarded} NP awarded` : ""}
                            </Typography>

                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                              {pledge.status !== "verified" && pledge.userId && pledge.npAwarded === 0 && (
                                <TextField
                                  size="small"
                                  type="number"
                                  label="NP"
                                  value={npMap[pledge.id] ?? "50"}
                                  onChange={(e) =>
                                    setNpMap((prev) => ({ ...prev, [pledge.id]: e.target.value }))
                                  }
                                  sx={{ width: 88 }}
                                />
                              )}
                              {pledge.status !== "verified" && (
                                <Button
                                  size="small"
                                  variant="contained"
                                  disabled={isBusy}
                                  startIcon={<VerifiedOutlinedIcon fontSize="small" />}
                                  onClick={() => handleAdminUpdatePledge(pledge, "verified")}
                                  sx={{
                                    bgcolor: FOREST,
                                    textTransform: "none",
                                    fontWeight: 700,
                                    borderRadius: "9px",
                                    "&:hover": { bgcolor: FOREST_DEEP },
                                  }}
                                >
                                  Verify
                                </Button>
                              )}
                              {pledge.status !== "archived" && (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  disabled={isBusy}
                                  startIcon={<ArchiveOutlinedIcon fontSize="small" />}
                                  onClick={() => handleAdminUpdatePledge(pledge, "archived")}
                                  sx={{
                                    borderColor: "rgba(15,23,42,0.18)",
                                    color: SLATE_SECONDARY,
                                    textTransform: "none",
                                    fontWeight: 700,
                                    borderRadius: "9px",
                                  }}
                                >
                                  Archive
                                </Button>
                              )}
                            </Box>
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                )}
              </Paper>
            )}
          </Box>

          {/* RIGHT COLUMN */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {/* Action Card */}
            <Paper
              elevation={0}
              sx={{
                bgcolor: "#ffffff",
                borderRadius: "18px",
                border: "1px solid rgba(15,23,42,0.08)",
                p: 2.5,
              }}
            >
              <Typography sx={{ fontWeight: 800, fontSize: "1rem", color: SLATE_INK, mb: 0.6 }}>
                Back this {tierCfg.label.toLowerCase()}
              </Typography>
              <Typography sx={{ fontSize: "0.84rem", color: SLATE_SECONDARY, mb: 2, lineHeight: 1.55 }}>
                Reserve copies, volunteer research skills, share primary data, or connect us with a story lead.
              </Typography>

              <Button
                fullWidth
                variant="contained"
                startIcon={<VolunteerActivismIcon />}
                onClick={() => {
                  setModalKey((k) => k + 1);
                  setModalOpen(true);
                }}
                sx={{
                  bgcolor: FOREST,
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: "0.94rem",
                  textTransform: "none",
                  borderRadius: "12px",
                  py: 1.35,
                  mb: 1.2,
                  "&:hover": { bgcolor: FOREST_DEEP },
                }}
              >
                Contribute / Reserve Copies
              </Button>

              <Button
                fullWidth
                variant="outlined"
                startIcon={<ShareIcon />}
                onClick={handleShare}
                sx={{
                  borderColor: "rgba(15,23,42,0.16)",
                  color: SLATE_INK,
                  fontWeight: 700,
                  textTransform: "none",
                  borderRadius: "12px",
                  py: 1,
                }}
              >
                {copiedLink ? "Link copied" : "Copy link"}
              </Button>
            </Paper>

            {/* Working On This — Active Team & Alumni */}
            <Paper
              elevation={0}
              sx={{
                bgcolor: "#ffffff",
                borderRadius: "18px",
                border: "1px solid rgba(15,23,42,0.08)",
                p: 2.5,
              }}
            >
              <Typography sx={{ fontWeight: 800, fontSize: "0.98rem", color: SLATE_INK, mb: 1.5 }}>
                Working on this ({activeTeam.length})
              </Typography>

              {activeTeam.length === 0 ? (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <Avatar sx={{ bgcolor: FOREST_WASH, color: FOREST_DEEP, fontWeight: 800 }}>
                    {getInitials(campaign.organizerName)}
                  </Avatar>
                  <Box>
                    <Typography sx={{ fontWeight: 700, fontSize: "0.9rem", color: SLATE_INK, display: "flex", alignItems: "center", gap: 0.5 }}>
                      {campaign.organizerName}
                      <VerifiedIcon sx={{ fontSize: 15, color: FOREST }} />
                    </Typography>
                    <Typography sx={{ fontSize: "0.78rem", color: SLATE_SECONDARY }}>
                      Lead Desk
                    </Typography>
                  </Box>
                </Box>
              ) : (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                  {activeTeam.map((member) => (
                    <Box key={`${member.name}-${member.role}`} sx={{ display: "flex", alignItems: "flex-start", gap: 1.4 }}>
                      <Avatar
                        src={member.avatarUrl || undefined}
                        sx={{
                          width: 38,
                          height: 38,
                          bgcolor: FOREST_WASH,
                          color: FOREST_DEEP,
                          fontWeight: 800,
                          fontSize: "0.78rem",
                          border: `1px solid ${FOREST_BORDER}`,
                        }}
                      >
                        {getInitials(member.name)}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: "0.88rem", color: SLATE_INK }}>
                          {member.name}
                        </Typography>
                        <Typography sx={{ fontSize: "0.78rem", color: SLATE_SECONDARY }}>
                          {member.role}
                        </Typography>
                        {member.scope && (
                          <Typography sx={{ fontSize: "0.74rem", color: SLATE_MUTED, mt: 0.2 }}>
                            {member.scope}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}

              {alumniTeam.length > 0 && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography sx={{ fontWeight: 800, fontSize: "0.86rem", color: SLATE_SECONDARY, mb: 1.2 }}>
                    Sprint alumni ({alumniTeam.length})
                  </Typography>
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 1.2 }}>
                    {alumniTeam.map((member) => (
                      <Box key={`alumni-${member.name}`} sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
                        <Avatar
                          src={member.avatarUrl || undefined}
                          sx={{ width: 30, height: 30, bgcolor: "#F1F5F9", color: SLATE_SECONDARY, fontSize: "0.72rem", fontWeight: 700 }}
                        >
                          {getInitials(member.name)}
                        </Avatar>
                        <Box>
                          <Typography sx={{ fontWeight: 700, fontSize: "0.82rem", color: SLATE_INK }}>
                            {member.name}
                          </Typography>
                          <Typography sx={{ fontSize: "0.74rem", color: SLATE_MUTED }}>
                            {member.role}
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </>
              )}
            </Paper>

            {/* Verified Public Supporters Roll */}
            <Paper
              elevation={0}
              sx={{
                bgcolor: "#ffffff",
                borderRadius: "18px",
                border: "1px solid rgba(15,23,42,0.08)",
                p: 2.5,
              }}
            >
              <Typography sx={{ fontWeight: 800, fontSize: "0.98rem", color: SLATE_INK, mb: 1.5 }}>
                Verified supporters ({campaign.publicSupporters.length})
              </Typography>

              {campaign.publicSupporters.length === 0 ? (
                <Typography sx={{ fontSize: "0.84rem", color: SLATE_SECONDARY, lineHeight: 1.55 }}>
                  Verified supporters who opt in to public credit will be listed here. Be one of the first to pledge.
                </Typography>
              ) : (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1.4 }}>
                  {campaign.publicSupporters.map((supporter) => (
                    <Box
                      key={supporter.id}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1.2,
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, minWidth: 0 }}>
                        <Avatar
                          sx={{
                            width: 34,
                            height: 34,
                            bgcolor: FOREST_WASH,
                            color: FOREST_DEEP,
                            fontSize: "0.72rem",
                            fontWeight: 800,
                          }}
                        >
                          {getInitials(supporter.name)}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            sx={{
                              fontWeight: 700,
                              fontSize: "0.84rem",
                              color: SLATE_INK,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {supporter.name}
                          </Typography>
                          <Typography sx={{ fontSize: "0.74rem", color: SLATE_MUTED }}>
                            {supporter.contributionType === "copies"
                              ? `${supporter.copiesCount ?? 1} ${(supporter.copiesCount ?? 1) === 1 ? "copy" : "copies"}${supporter.recipientGroup ? ` — ${supporter.recipientGroup}` : ""}`
                              : CONTRIBUTION_META[supporter.contributionType]?.label || supporter.contributionType}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </Paper>
          </Box>
        </Box>
        </>
        )}
      </Box>

      {/* Contribute / Reserve Copies Modal */}
      <SupportContributionModal
        key={modalKey}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        campaign={campaign}
        defaultName={defaultMemberName}
        defaultEmail={user?.email ?? ""}
        userId={profile?.uid ?? user?.uid ?? null}
        onSubmitted={() => {
          refreshRecord();
          if (isAdmin) {
            loadCampaignPledges(campaign.id);
          }
        }}
      />
    </Paper>
  );
}
