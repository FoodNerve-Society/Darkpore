"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Paper,
  Skeleton,
  TextField,
  Tooltip,
  Typography,
  alpha,
} from "@mui/material";
import { useRouter } from "next/navigation";
import { useSociety } from "@/context/SocietyContext";
import { auth } from "@/lib/firebase/client";
import {
  getCampaigns,
  type CampaignStatus,
  type CampaignTier,
  type ContributionType,
  type SupportCampaign,
} from "@/lib/db/society";
import {
  getCampaignContributionsAdmin,
  updateContributionStatusAdmin,
  type CampaignContributionRecord,
  type ContributionStatus,
} from "@/lib/actions/booksAndProjects";
import FlipContainer from "../components/shared/FlipContainer";
import LaunchCampaignForm from "./LaunchCampaignForm";

import AddIcon from "@mui/icons-material/Add";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import AutoStoriesIcon from "@mui/icons-material/AutoStories";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloseIcon from "@mui/icons-material/Close";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import GroupsIcon from "@mui/icons-material/Groups";
import HelpOutlineIcon from "@mui/icons-material/HelpOutlined";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";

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

const TIER_ORDER: CampaignTier[] = ["book", "initiative", "innovation", "venture"];

const TIER_CONFIG: Record<
  CampaignTier,
  { label: string; singular: string; color: string; description: string }
> = {
  book: {
    label: "Books",
    singular: "Book",
    color: FOREST,
    description: "Primary-source research books built with the community",
  },
  initiative: {
    label: "Initiatives",
    singular: "Initiative",
    color: "#047857",
    description: "Grassroots action and shared community stewardship",
  },
  innovation: {
    label: "Innovations",
    singular: "Innovation",
    color: AMBER,
    description: "Applied R&D, open hardware, and field experiments",
  },
  venture: {
    label: "Ventures",
    singular: "Venture",
    color: INDIGO,
    description: "Long-term food and energy infrastructure ventures",
  },
};

const STATUS_FILTERS: Array<{ value: "all" | CampaignStatus; label: string }> = [
  { value: "all", label: "All" },
  { value: "active_deployment", label: "Active" },
  { value: "funding", label: "Seeking Support" },
  { value: "completed", label: "Completed" },
];

const STATUS_LABELS: Record<CampaignStatus, { label: string; bg: string; color: string }> = {
  active_deployment: { label: "Active", bg: FOREST_WASH, color: FOREST_DEEP },
  funding: { label: "Seeking Support", bg: OCHRE_BG, color: OCHRE_TEXT },
  completed: { label: "Completed", bg: "#E0E7FF", color: "#3730A3" },
};

const CONTRIBUTION_LABELS: Record<ContributionType, string> = {
  copies: "Copies",
  time: "Time & Skills",
  data: "Data & Archives",
  intro: "Warm Intros",
  land: "Land",
  equipment: "Equipment",
};

function normalizeTier(raw: string): CampaignTier {
  const lower = (raw || "").trim().toLowerCase();
  if (lower === "industry" || lower === "venture") return "venture";
  if (lower === "book" || lower === "initiative" || lower === "innovation") return lower;
  return "initiative";
}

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
// ANIMATED IMPACT COUNTER — Non-monetary stats only
// ════════════════════════════════════════════════════════════
function ImpactCounter({
  target,
  label,
  icon,
  delay = 0,
}: {
  target: number;
  label: string;
  icon: React.ReactNode;
  delay?: number;
}) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (target <= 0) return;

    const duration = 900;
    const startTime = Date.now() + delay;
    const steps = 36;
    const interval = duration / steps;

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      if (elapsed < 0) return;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(Math.floor(eased * target));

      if (progress >= 1) {
        setCurrent(target);
        clearInterval(timer);
      }
    }, interval);

    return () => clearInterval(timer);
  }, [target, delay]);

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        bgcolor: alpha("#ffffff", 0.14),
        borderRadius: "14px",
        px: { xs: 2, md: 2.5 },
        py: 1.4,
        border: `1px solid ${alpha("#ffffff", 0.22)}`,
      }}
    >
      <Box
        sx={{
          width: 38,
          height: 38,
          borderRadius: "50%",
          bgcolor: alpha("#ffffff", 0.18),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography
          sx={{
            fontWeight: 900,
            fontSize: { xs: "1.25rem", md: "1.55rem" },
            lineHeight: 1.05,
            fontVariantNumeric: "tabular-nums",
            color: "#ffffff",
          }}
        >
          {(target <= 0 ? 0 : current).toLocaleString()}
        </Typography>
        <Typography sx={{ fontSize: "0.75rem", color: alpha("#ffffff", 0.88), mt: 0.2 }}>
          {label}
        </Typography>
      </Box>
    </Box>
  );
}

// ════════════════════════════════════════════════════════════
// ADMIN PLEDGES REVIEW MODAL
// ════════════════════════════════════════════════════════════
function AdminPledgesModal({
  open,
  onClose,
  pledges,
  loading,
  error,
  onRefresh,
  onStatusUpdated,
}: {
  open: boolean;
  onClose: () => void;
  pledges: CampaignContributionRecord[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onStatusUpdated: (updated: CampaignContributionRecord) => void;
}) {
  const { user, profile } = useSociety();
  const [filterStatus, setFilterStatus] = useState<"all" | ContributionStatus>("pending");
  const [npMap, setNpMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const visiblePledges = useMemo(() => {
    if (filterStatus === "all") return pledges;
    return pledges.filter((p) => p.status === filterStatus);
  }, [pledges, filterStatus]);

  const handleUpdate = async (pledge: CampaignContributionRecord, nextStatus: ContributionStatus) => {
    setActionError(null);
    setBusyId(pledge.id);
    try {
      const idToken =
        (await auth.currentUser?.getIdToken()) ??
        (await user?.getIdToken()) ??
        null;
      const rawNp = npMap[pledge.id];
      const awardNp =
        nextStatus === "verified" && pledge.userId && pledge.npAwarded === 0
          ? Math.max(0, Math.floor(Number(rawNp ?? "50") || 0))
          : 0;

      const res = await updateContributionStatusAdmin(
        { idToken, uid: profile?.uid ?? user?.uid ?? null },
        pledge.id,
        nextStatus,
        awardNp,
      );
      if (!res.success || !res.contribution) {
        setActionError(res.error || "Could not update pledge status.");
      } else {
        onStatusUpdated(res.contribution);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update pledge.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      slotProps={{
        paper: {
          sx: { borderRadius: "20px", bgcolor: PAPER_GROUND },
        },
      }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          bgcolor: "#ffffff",
          borderBottom: "1px solid rgba(15,23,42,0.08)",
          py: 2,
          px: 3,
        }}
      >
        <Box>
          <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: SLATE_INK }}>
            Manage incoming pledges
          </Typography>
          <Typography sx={{ fontSize: "0.82rem", color: SLATE_SECONDARY }}>
            Review copy reservations, research volunteers, archives, and story leads.
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close pledges drawer">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        {/* Filter chips + refresh */}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
            mb: 2.5,
          }}
        >
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            {(["pending", "verified", "archived", "all"] as const).map((st) => {
              const count =
                st === "all" ? pledges.length : pledges.filter((p) => p.status === st).length;
              const active = filterStatus === st;
              return (
                <Chip
                  key={st}
                  label={`${st.charAt(0).toUpperCase() + st.slice(1)} (${count})`}
                  onClick={() => setFilterStatus(st)}
                  sx={{
                    fontWeight: 700,
                    fontSize: "0.8rem",
                    borderRadius: "10px",
                    ...(active
                      ? { bgcolor: FOREST, color: "#ffffff" }
                      : {
                          bgcolor: "#ffffff",
                          color: SLATE_SECONDARY,
                          border: "1px solid rgba(15,23,42,0.12)",
                        }),
                  }}
                />
              );
            })}
          </Box>
          <Button
            size="small"
            onClick={onRefresh}
            disabled={loading}
            sx={{ textTransform: "none", fontWeight: 700, color: FOREST }}
          >
            Refresh list
          </Button>
        </Box>

        {(error || actionError) && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: "12px" }}>
            {error || actionError}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ py: 5, textAlign: "center" }}>
            <CircularProgress size={28} sx={{ color: FOREST }} />
          </Box>
        ) : visiblePledges.length === 0 ? (
          <Paper
            elevation={0}
            sx={{
              p: 4,
              textAlign: "center",
              borderRadius: "16px",
              bgcolor: "#ffffff",
              border: "1px solid rgba(15,23,42,0.08)",
            }}
          >
            <Typography sx={{ fontWeight: 700, color: SLATE_INK, mb: 0.5 }}>
              No pledges in this view
            </Typography>
            <Typography sx={{ fontSize: "0.86rem", color: SLATE_SECONDARY }}>
              New copy reservations and support offers from foodnerve.com and Society will appear here.
            </Typography>
          </Paper>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {visiblePledges.map((pledge) => {
              const isBusy = busyId === pledge.id;
              const npValue = npMap[pledge.id] ?? "50";
              return (
                <Paper
                  key={pledge.id}
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: "16px",
                    bgcolor: "#ffffff",
                    border: "1px solid rgba(15,23,42,0.08)",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 1.5,
                      mb: 1.5,
                    }}
                  >
                    <Box>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                        <Typography sx={{ fontWeight: 800, color: SLATE_INK, fontSize: "0.96rem" }}>
                          {pledge.contributorName}
                        </Typography>
                        <Chip
                          label={CONTRIBUTION_LABELS[pledge.contributionType] || pledge.contributionType}
                          size="small"
                          sx={{
                            height: 22,
                            fontWeight: 700,
                            fontSize: "0.72rem",
                            bgcolor: FOREST_WASH,
                            color: FOREST_DEEP,
                            border: `1px solid ${FOREST_BORDER}`,
                          }}
                        />
                        <Chip
                          label={pledge.status}
                          size="small"
                          sx={{
                            height: 22,
                            fontWeight: 700,
                            fontSize: "0.72rem",
                            bgcolor:
                              pledge.status === "verified"
                                ? FOREST_WASH
                                : pledge.status === "archived"
                                  ? "#F1F5F9"
                                  : OCHRE_BG,
                            color:
                              pledge.status === "verified"
                                ? FOREST_DEEP
                                : pledge.status === "archived"
                                  ? SLATE_MUTED
                                  : OCHRE_TEXT,
                          }}
                        />
                      </Box>
                      <Typography sx={{ fontSize: "0.8rem", color: SLATE_SECONDARY, mt: 0.4 }}>
                        {pledge.campaignTitle || "Book or Project"} | {pledge.contributorEmail}
                        {pledge.contributorPhone ? ` | ${pledge.contributorPhone}` : ""}
                      </Typography>
                    </Box>

                    <Typography sx={{ fontSize: "0.75rem", color: SLATE_MUTED }}>
                      {new Date(pledge.createdAt).toLocaleDateString()}
                    </Typography>
                  </Box>

                  {pledge.contributionType === "copies" && (
                    <Box
                      sx={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 1,
                        px: 1.5,
                        py: 0.6,
                        mb: 1.2,
                        borderRadius: "8px",
                        bgcolor: OCHRE_BG,
                        color: OCHRE_TEXT,
                        fontSize: "0.8rem",
                        fontWeight: 700,
                      }}
                    >
                      {pledge.copiesCount ?? 1} {(pledge.copiesCount ?? 1) === 1 ? "copy" : "copies"}
                      {pledge.recipientGroup ? ` — ${pledge.recipientGroup}` : ""}
                    </Box>
                  )}

                  <Typography sx={{ fontSize: "0.88rem", color: SLATE_INK, lineHeight: 1.55, mb: 1.5 }}>
                    {pledge.details}
                  </Typography>

                  <Box
                    sx={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.5,
                      pt: 1.5,
                      borderTop: "1px solid rgba(15,23,42,0.06)",
                    }}
                  >
                    <Typography sx={{ fontSize: "0.76rem", color: SLATE_MUTED }}>
                      Public credit: {pledge.isPublicCreditOk ? "Allowed" : "Private"}
                      {pledge.npAwarded > 0 ? ` | Awarded +${pledge.npAwarded} NP` : ""}
                    </Typography>

                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                      {pledge.status !== "verified" && pledge.userId && pledge.npAwarded === 0 && (
                        <TextField
                          size="small"
                          type="number"
                          label="Award NP"
                          value={npValue}
                          onChange={(e) =>
                            setNpMap((prev) => ({ ...prev, [pledge.id]: e.target.value }))
                          }
                          sx={{ width: 105 }}
                        />
                      )}
                      {pledge.status !== "verified" && (
                        <Button
                          size="small"
                          variant="contained"
                          disabled={isBusy}
                          startIcon={<VerifiedOutlinedIcon fontSize="small" />}
                          onClick={() => handleUpdate(pledge, "verified")}
                          sx={{
                            bgcolor: FOREST,
                            color: "#ffffff",
                            textTransform: "none",
                            fontWeight: 700,
                            borderRadius: "10px",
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
                          onClick={() => handleUpdate(pledge, "archived")}
                          sx={{
                            borderColor: "rgba(15,23,42,0.18)",
                            color: SLATE_SECONDARY,
                            textTransform: "none",
                            fontWeight: 700,
                            borderRadius: "10px",
                          }}
                        >
                          Archive
                        </Button>
                      )}
                    </Box>
                  </Box>
                </Paper>
              );
            })}
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ════════════════════════════════════════════════════════════
// MEMBER PATHWAY MODAL (Non-Admin)
// ════════════════════════════════════════════════════════════
function ProposePathwayModal({
  open,
  onClose,
  onGoToMeet,
}: {
  open: boolean;
  onClose: () => void;
  onGoToMeet: () => void;
}) {
  const steps = [
    {
      num: "1",
      title: "Answer Today's Daily Spark",
      body: "Post your core take under the Daily Spark in Meet. When 3 members like your card, or an Admin picks it, a Subgroup opens.",
    },
    {
      num: "2",
      title: "Pass the 25-Question Crucible",
      body: "Work with your Subgroup to answer 25 plain questions across 5 stages. Each answer passes when over half of active members agree.",
    },
    {
      num: "3",
      title: "Graduate Through Gatekeepers",
      body: "Submit your final pitch to the Gatekeeper Queue. Once 2 Rank 4 to 5 members or 1 Admin approve, it launches live in Books & Projects.",
    },
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      slotProps={{
        paper: {
          sx: {
            bgcolor: "#FFFFFF",
            backgroundImage: "none",
            opacity: 1,
            borderRadius: 3,
          },
        },
        backdrop: {
          sx: {
            backgroundColor: "rgba(15, 23, 42, 0.52)",
            backdropFilter: "blur(3px)",
          },
        },
      }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          pb: 1,
        }}
      >
        <Typography sx={{ fontWeight: 800, fontSize: "1.15rem", color: SLATE_INK }}>
          How to propose a Book or Project
        </Typography>
        <IconButton onClick={onClose} aria-label="Close modal">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ pt: 1, pb: 3 }}>
        <Typography sx={{ color: SLATE_SECONDARY, fontSize: "0.9rem", mb: 2.5, lineHeight: 1.6 }}>
          Every community Book or Project starts with peer testing in Meet before opening for shared support.
        </Typography>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.8, mb: 3 }}>
          {steps.map((step) => (
            <Box
              key={step.num}
              sx={{
                display: "flex",
                gap: 1.8,
                p: 2,
                borderRadius: "14px",
                bgcolor: PAPER_GROUND,
                border: "1px solid rgba(15,23,42,0.08)",
              }}
            >
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  bgcolor: FOREST,
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: "0.85rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  mt: 0.2,
                }}
              >
                {step.num}
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: "0.94rem", color: SLATE_INK }}>
                  {step.title}
                </Typography>
                <Typography sx={{ fontSize: "0.84rem", color: SLATE_SECONDARY, mt: 0.3, lineHeight: 1.5 }}>
                  {step.body}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>

        <Divider sx={{ mb: 2.5 }} />

        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.5 }}>
          <Button
            onClick={onClose}
            sx={{ color: SLATE_SECONDARY, fontWeight: 700, textTransform: "none" }}
          >
            Close
          </Button>
          <Button
            variant="contained"
            onClick={onGoToMeet}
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
            Go to Meet
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
}

// ════════════════════════════════════════════════════════════
// MAIN PAGE: BOOKS & PROJECTS
// ════════════════════════════════════════════════════════════
export default function SupportPage() {
  const { user, profile } = useSociety();
  const router = useRouter();
  const isAdmin = Boolean(profile?.isAdmin);

  const [campaigns, setCampaigns] = useState<SupportCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [tierFilter, setTierFilter] = useState<"all" | CampaignTier>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | CampaignStatus>("all");

  // Studio FlipContainer state (Admin only)
  const [isFlipped, setIsFlipped] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<SupportCampaign | null>(null);

  // Modals
  const [proposeModalOpen, setProposeModalOpen] = useState(false);
  const [pledgesOpen, setPledgesOpen] = useState(false);
  const [pledges, setPledges] = useState<CampaignContributionRecord[]>([]);
  const [pledgesLoading, setPledgesLoading] = useState(false);
  const [pledgesError, setPledgesError] = useState<string | null>(null);

  const loadCampaigns = useCallback(async () => {
    const data = await getCampaigns();
    const normalized = data.map((c) => ({
      ...c,
      tier: normalizeTier(c.tier),
    }));
    setCampaigns(normalized);
    setLoading(false);
  }, []);

  const adminUid = profile?.uid ?? user?.uid ?? null;

  const fetchAdminPledges = useCallback(async () => {
    const idToken =
      (await auth.currentUser?.getIdToken()) ??
      (await user?.getIdToken()) ??
      null;
    return getCampaignContributionsAdmin({
      idToken,
      uid: adminUid,
    });
  }, [adminUid, user]);

  const loadAdminPledges = useCallback(async () => {
    if (!isAdmin) return;
    setPledgesLoading(true);
    setPledgesError(null);
    try {
      const res = await fetchAdminPledges();
      if (!res.success) {
        setPledgesError(res.error || "Could not load pledges.");
      } else {
        setPledges(res.contributions);
      }
    } catch (err) {
      setPledgesError(err instanceof Error ? err.message : "Could not load pledges.");
    } finally {
      setPledgesLoading(false);
    }
  }, [isAdmin, fetchAdminPledges]);

  useEffect(() => {
    let active = true;
    (async () => {
      const data = await getCampaigns();
      if (!active) return;
      setCampaigns(data.map((c) => ({ ...c, tier: normalizeTier(c.tier) })));
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    (async () => {
      try {
        const res = await fetchAdminPledges();
        if (!active) return;
        if (!res.success) {
          setPledgesError(res.error || "Could not load pledges.");
        } else {
          setPledges(res.contributions);
        }
      } catch (err) {
        if (!active) return;
        setPledgesError(err instanceof Error ? err.message : "Could not load pledges.");
      }
    })();
    return () => {
      active = false;
    };
  }, [isAdmin, fetchAdminPledges]);

  // ── Non-monetary Impact Metrics ────────────────────────────
  const activeCount = useMemo(
    () =>
      campaigns.filter(
        (c) => c.status === "active_deployment" || c.status === "funding",
      ).length,
    [campaigns],
  );

  const totalSupporters = useMemo(
    () =>
      campaigns.reduce(
        (sum, c) => sum + Math.max(c.backers || 0, c.totalPledges || 0),
        0,
      ),
    [campaigns],
  );

  const booksInResearchCount = useMemo(
    () =>
      campaigns.filter((c) => c.tier === "book" && c.status !== "completed").length,
    [campaigns],
  );

  const pendingPledgesCount = useMemo(
    () => pledges.filter((p) => p.status === "pending").length,
    [pledges],
  );

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (tierFilter !== "all" && c.tier !== tierFilter) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      return true;
    });
  }, [campaigns, tierFilter, statusFilter]);

  const showSwimlanes = tierFilter === "all";

  const handleOpenCreate = () => {
    setEditingCampaign(null);
    setIsFlipped(true);
  };

  const handleOpenEdit = (campaign: SupportCampaign) => {
    setEditingCampaign(campaign);
    setIsFlipped(true);
  };

  const handleSaved = () => {
    loadCampaigns();
  };

  const handlePledgeUpdated = (updated: CampaignContributionRecord) => {
    setPledges((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    loadCampaigns();
  };

  // ── Loading Skeleton ───────────────────────────────────────
  let frontContent: React.ReactNode;

  if (loading) {
    frontContent = (
      <Paper
        elevation={0}
        sx={{
          flex: 1,
          m: { xs: 1, md: 2 },
          minHeight: 0,
          height: { xs: "calc(100% - 16px)", md: "calc(100% - 32px)" },
          bgcolor: PAPER_GROUND,
          borderRadius: 4,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: "auto", width: "100%" }}>
          <Skeleton variant="rounded" height={220} sx={{ borderRadius: "20px", mb: 3 }} />
          <Box sx={{ display: "flex", gap: 1, mb: 3 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} variant="rounded" width={110} height={36} sx={{ borderRadius: "18px" }} />
            ))}
          </Box>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2.5 }}>
            {[1, 2].map((i) => (
              <Skeleton key={i} variant="rounded" height={340} sx={{ borderRadius: "20px" }} />
            ))}
          </Box>
        </Box>
      </Paper>
    );
  } else {
    frontContent = (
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
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: "auto", width: "100%" }}>
          {/* 1. HERO HEADER */}
          <Box
            sx={{
              position: "relative",
              borderRadius: "24px",
              overflow: "hidden",
              background: `linear-gradient(135deg, ${FOREST_DEEP} 0%, ${FOREST} 65%, #2E7D32 100%)`,
              color: "#ffffff",
              p: { xs: 3, md: 4.5 },
              mb: 3.5,
            }}
          >
            <Box sx={{ position: "relative", zIndex: 1 }}>
              {/* Top icon + role-aware action controls */}
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 1.5,
                  mb: 2.5,
                }}
              >
                <Avatar
                  sx={{
                    width: 48,
                    height: 48,
                    bgcolor: alpha("#ffffff", 0.16),
                    border: `1px solid ${alpha("#ffffff", 0.25)}`,
                  }}
                >
                  <AutoStoriesIcon sx={{ fontSize: 26, color: "#ffffff" }} />
                </Avatar>

                <Box sx={{ display: "flex", gap: 1.2, flexWrap: "wrap" }}>
                  {isAdmin ? (
                    <>
                      <Badge
                        badgeContent={pendingPledgesCount}
                        color="warning"
                        invisible={pendingPledgesCount === 0}
                      >
                        <Button
                          onClick={() => {
                            setPledgesOpen(true);
                            loadAdminPledges();
                          }}
                          startIcon={<InboxOutlinedIcon />}
                          sx={{
                            bgcolor: alpha("#ffffff", 0.16),
                            color: "#ffffff",
                            fontWeight: 700,
                            fontSize: "0.84rem",
                            textTransform: "none",
                            borderRadius: "12px",
                            px: 2.2,
                            py: 1,
                            border: `1px solid ${alpha("#ffffff", 0.28)}`,
                            "&:hover": { bgcolor: alpha("#ffffff", 0.26) },
                          }}
                        >
                          Manage Pledges
                        </Button>
                      </Badge>
                      <Button
                        onClick={handleOpenCreate}
                        startIcon={<AddIcon />}
                        sx={{
                          bgcolor: "#ffffff",
                          color: FOREST_DEEP,
                          fontWeight: 800,
                          fontSize: "0.84rem",
                          textTransform: "none",
                          borderRadius: "12px",
                          px: 2.4,
                          py: 1,
                          "&:hover": { bgcolor: FOREST_WASH },
                        }}
                      >
                        Add Book or Project
                      </Button>
                    </>
                  ) : (
                    <Button
                      onClick={() => setProposeModalOpen(true)}
                      startIcon={<HelpOutlineIcon />}
                      sx={{
                        bgcolor: alpha("#ffffff", 0.16),
                        color: "#ffffff",
                        fontWeight: 700,
                        fontSize: "0.84rem",
                        textTransform: "none",
                        borderRadius: "12px",
                        px: 2.2,
                        py: 1,
                        border: `1px solid ${alpha("#ffffff", 0.3)}`,
                        "&:hover": { bgcolor: alpha("#ffffff", 0.26) },
                      }}
                    >
                      How to Propose a Book or Project
                    </Button>
                  )}
                </Box>
              </Box>

              <Typography
                variant="h4"
                sx={{
                  fontWeight: 900,
                  fontSize: { xs: "1.7rem", md: "2.25rem" },
                  letterSpacing: "-0.025em",
                  mb: 1,
                }}
              >
                Books &amp; Projects
              </Typography>
              <Typography
                variant="body1"
                sx={{
                  color: alpha("#ffffff", 0.9),
                  maxWidth: "62ch",
                  mb: 3,
                  fontSize: { xs: "0.9rem", md: "0.98rem" },
                  lineHeight: 1.6,
                }}
              >
                Back FoodNerve Books, community Initiatives, applied Innovations, and Ventures with reserved copies, research time, primary archives, warm intros, land, and tools.
              </Typography>

              {/* Real Non-Monetary Impact Stats */}
              <Box sx={{ display: "flex", gap: { xs: 1.5, md: 2 }, flexWrap: "wrap" }}>
                <ImpactCounter
                  target={activeCount}
                  label="Active Books & Projects"
                  icon={<RocketLaunchIcon sx={{ fontSize: 20, color: "#ffffff" }} />}
                  delay={100}
                />
                <ImpactCounter
                  target={totalSupporters}
                  label="Supporters & Contributors"
                  icon={<GroupsIcon sx={{ fontSize: 20, color: "#ffffff" }} />}
                  delay={250}
                />
                <ImpactCounter
                  target={booksInResearchCount}
                  label="Books in Research"
                  icon={<MenuBookIcon sx={{ fontSize: 20, color: "#ffffff" }} />}
                  delay={400}
                />
              </Box>
            </Box>
          </Box>

          {/* 2. FILTER BAR (Tiers + Statuses) */}
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", md: "center" },
              gap: 2,
              mb: 3.5,
            }}
          >
            {/* 4-Tier Pills */}
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
              <Chip
                label="All"
                onClick={() => setTierFilter("all")}
                sx={{
                  fontWeight: 700,
                  fontSize: "0.84rem",
                  height: 36,
                  px: 1,
                  borderRadius: "18px",
                  ...(tierFilter === "all"
                    ? { bgcolor: SLATE_INK, color: "#ffffff", "&:hover": { bgcolor: "#1E293B" } }
                    : {
                        bgcolor: "#ffffff",
                        color: SLATE_SECONDARY,
                        border: "1px solid rgba(15,23,42,0.12)",
                        "&:hover": { bgcolor: "#F1F5F9" },
                      }),
                }}
              />
              {TIER_ORDER.map((tier) => {
                const cfg = TIER_CONFIG[tier];
                const isActive = tierFilter === tier;
                return (
                  <Chip
                    key={tier}
                    label={cfg.label}
                    onClick={() => setTierFilter(tier)}
                    sx={{
                      fontWeight: 700,
                      fontSize: "0.84rem",
                      height: 36,
                      px: 1,
                      borderRadius: "18px",
                      ...(isActive
                        ? { bgcolor: cfg.color, color: "#ffffff", "&:hover": { bgcolor: cfg.color } }
                        : {
                            bgcolor: "#ffffff",
                            color: SLATE_SECONDARY,
                            border: "1px solid rgba(15,23,42,0.12)",
                            "&:hover": { bgcolor: alpha(cfg.color, 0.08), color: cfg.color },
                          }),
                    }}
                  />
                );
              })}
            </Box>

            {/* Status Filter Pills */}
            <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap" }}>
              {STATUS_FILTERS.map((st) => {
                const isActive = statusFilter === st.value;
                return (
                  <Chip
                    key={st.value}
                    label={st.label}
                    size="small"
                    onClick={() => setStatusFilter(st.value)}
                    sx={{
                      fontWeight: 700,
                      fontSize: "0.78rem",
                      height: 32,
                      px: 0.8,
                      borderRadius: "16px",
                      ...(isActive
                        ? { bgcolor: FOREST, color: "#ffffff", "&:hover": { bgcolor: FOREST_DEEP } }
                        : {
                            bgcolor: "#ffffff",
                            color: SLATE_SECONDARY,
                            border: "1px solid rgba(15,23,42,0.12)",
                            "&:hover": { bgcolor: FOREST_WASH, color: FOREST_DEEP },
                          }),
                    }}
                  />
                );
              })}
            </Box>
          </Box>

          {/* 3. SWIMLANES / FLAT GRID */}
          {filteredCampaigns.length === 0 ? (
            <Paper
              elevation={0}
              sx={{
                bgcolor: "#ffffff",
                borderRadius: "20px",
                border: "1px solid rgba(15,23,42,0.08)",
                p: { xs: 4, md: 7 },
                textAlign: "center",
              }}
            >
              <SearchOffIcon sx={{ fontSize: 48, color: alpha(FOREST, 0.4), mb: 1.5 }} />
              <Typography variant="h6" sx={{ fontWeight: 800, color: SLATE_INK, mb: 0.8 }}>
                No Books or Projects match this filter
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: SLATE_SECONDARY, maxWidth: 420, mx: "auto", mb: 2.5 }}
              >
                Try another tier or status filter to explore what the community is researching and building.
              </Typography>
              <Button
                onClick={() => {
                  setTierFilter("all");
                  setStatusFilter("all");
                }}
                sx={{
                  textTransform: "none",
                  fontWeight: 700,
                  color: FOREST,
                  border: `1.5px solid ${FOREST_BORDER}`,
                  bgcolor: FOREST_WASH,
                  borderRadius: "10px",
                  px: 3,
                  "&:hover": { bgcolor: "#D1FAE5" },
                }}
              >
                Reset filters
              </Button>
            </Paper>
          ) : showSwimlanes ? (
            TIER_ORDER.map((tier) => {
              const items = filteredCampaigns.filter((c) => c.tier === tier);
              if (items.length === 0) return null;
              return (
                <SwimlaneSection
                  key={tier}
                  tier={tier}
                  campaigns={items}
                  isAdmin={isAdmin}
                  onEdit={handleOpenEdit}
                />
              );
            })
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                gap: 2.5,
              }}
            >
              {filteredCampaigns.map((campaign) => (
                <CampaignCard
                  key={campaign.id}
                  campaign={campaign}
                  isAdmin={isAdmin}
                  onEdit={handleOpenEdit}
                />
              ))}
            </Box>
          )}

          <Box sx={{ height: 24 }} />
        </Box>
      </Paper>
    );
  }

  const backContent = (
    <LaunchCampaignForm
      key={editingCampaign?.id ?? "new-campaign"}
      initialCampaign={editingCampaign}
      onCancel={() => {
        setIsFlipped(false);
        setEditingCampaign(null);
      }}
      onSaved={handleSaved}
    />
  );

  return (
    <>
      <FlipContainer
        isFlipped={isFlipped}
        frontContent={frontContent}
        backContent={backContent}
      />

      {isAdmin && (
        <AdminPledgesModal
          open={pledgesOpen}
          onClose={() => setPledgesOpen(false)}
          pledges={pledges}
          loading={pledgesLoading}
          error={pledgesError}
          onRefresh={loadAdminPledges}
          onStatusUpdated={handlePledgeUpdated}
        />
      )}

      {!isAdmin && (
        <ProposePathwayModal
          open={proposeModalOpen}
          onClose={() => setProposeModalOpen(false)}
          onGoToMeet={() => {
            setProposeModalOpen(false);
            router.push("/meet?tab=crucible");
          }}
        />
      )}
    </>
  );
}

// ════════════════════════════════════════════════════════════
// SWIMLANE SECTION
// ════════════════════════════════════════════════════════════
function SwimlaneSection({
  tier,
  campaigns,
  isAdmin,
  onEdit,
}: {
  tier: CampaignTier;
  campaigns: SupportCampaign[];
  isAdmin: boolean;
  onEdit: (campaign: SupportCampaign) => void;
}) {
  const cfg = TIER_CONFIG[tier];

  return (
    <Box sx={{ mb: 4.5 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2, px: 0.5 }}>
        <Box
          sx={{
            width: 4,
            height: 28,
            borderRadius: 2,
            bgcolor: cfg.color,
          }}
        />
        <Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 800,
                fontSize: "1.1rem",
                color: SLATE_INK,
                letterSpacing: "-0.015em",
              }}
            >
              {cfg.label}
            </Typography>
            <Chip
              label={campaigns.length}
              size="small"
              sx={{
                height: 22,
                fontWeight: 800,
                fontSize: "0.72rem",
                bgcolor: alpha(cfg.color, 0.12),
                color: cfg.color,
              }}
            />
          </Box>
          <Typography sx={{ fontSize: "0.8rem", color: SLATE_SECONDARY }}>
            {cfg.description}
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: 2.5,
        }}
      >
        {campaigns.map((campaign) => (
          <CampaignCard
            key={campaign.id}
            campaign={campaign}
            isAdmin={isAdmin}
            onEdit={onEdit}
          />
        ))}
      </Box>
    </Box>
  );
}

// ════════════════════════════════════════════════════════════
// BOOK / PROJECT CARD (Zero Naira bars, Active Team & Chips)
// ════════════════════════════════════════════════════════════
function CampaignCard({
  campaign,
  isAdmin,
  onEdit,
}: {
  campaign: SupportCampaign;
  isAdmin: boolean;
  onEdit: (campaign: SupportCampaign) => void;
}) {
  const router = useRouter();
  const tierCfg = TIER_CONFIG[normalizeTier(campaign.tier)];
  const statusCfg = STATUS_LABELS[campaign.status] || STATUS_LABELS.active_deployment;
  const activeTeam = useMemo(
    () => (campaign.team || []).filter((m) => m.status === "active"),
    [campaign.team],
  );
  const targetSlugOrId = campaign.slug || campaign.id;

  const handleOpen = useCallback(() => {
    router.push(`/support/${targetSlugOrId}`);
  }, [router, targetSlugOrId]);

  return (
    <Paper
      elevation={0}
      onClick={handleOpen}
      sx={{
        bgcolor: "#ffffff",
        borderRadius: "20px",
        border: "1px solid rgba(15,23,42,0.08)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        cursor: "pointer",
        transition: "box-shadow 0.2s ease, border-color 0.2s ease",
        "&:hover": {
          borderColor: alpha(tierCfg.color, 0.4),
          boxShadow: "0 10px 28px rgba(15, 23, 42, 0.08)",
        },
      }}
    >
      {/* Cover */}
      <Box
        sx={{
          position: "relative",
          height: 176,
          overflow: "hidden",
          background: `linear-gradient(135deg, ${FOREST_DEEP} 0%, ${tierCfg.color} 100%)`,
        }}
      >
        {campaign.imageUrl && (
          <Box
            component="img"
            src={campaign.imageUrl}
            alt={campaign.title}
            sx={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        )}
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0.78) 100%)",
          }}
        />

        {/* Top badges */}
        <Box
          sx={{
            position: "absolute",
            top: 12,
            left: 12,
            right: 12,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 1,
          }}
        >
          <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap" }}>
            <Chip
              label={tierCfg.singular}
              size="small"
              sx={{
                bgcolor: tierCfg.color,
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "0.72rem",
                height: 24,
              }}
            />
            {campaign.originTag && (
              <Chip
                label={campaign.originTag}
                size="small"
                sx={{
                  bgcolor: alpha("#0F172A", 0.7),
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: "0.7rem",
                  height: 24,
                }}
              />
            )}
            {campaign.isFeatured && (
              <Chip
                label="Featured"
                size="small"
                sx={{
                  bgcolor: OCHRE_BG,
                  color: OCHRE_TEXT,
                  fontWeight: 800,
                  fontSize: "0.68rem",
                  height: 24,
                }}
              />
            )}
          </Box>

          <Chip
            label={statusCfg.label}
            size="small"
            sx={{
              bgcolor: statusCfg.bg,
              color: statusCfg.color,
              fontWeight: 700,
              fontSize: "0.7rem",
              height: 24,
              flexShrink: 0,
            }}
          />
        </Box>

        {/* Title overlay */}
        <Box sx={{ position: "absolute", bottom: 14, left: 16, right: 16 }}>
          <Typography
            sx={{
              color: "#ffffff",
              fontWeight: 800,
              fontSize: "1.15rem",
              lineHeight: 1.25,
              textShadow: "0 1px 4px rgba(0,0,0,0.35)",
            }}
          >
            {campaign.title}
          </Typography>
        </Box>
      </Box>

      {/* Body */}
      <Box sx={{ p: 2.5, flex: 1, display: "flex", flexDirection: "column" }}>
        <Typography
          variant="body2"
          sx={{
            color: SLATE_SECONDARY,
            fontSize: "0.86rem",
            lineHeight: 1.55,
            mb: 1.8,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {campaign.subtitle || campaign.description}
        </Typography>

        {/* Traction metric pill */}
        {campaign.tractionMetric && (
          <Box
            sx={{
              px: 1.5,
              py: 0.9,
              mb: 1.8,
              borderRadius: "10px",
              bgcolor: FOREST_WASH,
              border: `1px solid ${FOREST_BORDER}`,
              color: FOREST_DEEP,
              fontSize: "0.78rem",
              fontWeight: 700,
            }}
          >
            {campaign.tractionMetric}
          </Box>
        )}

        {/* Accepted Support Types */}
        <Box sx={{ display: "flex", gap: 0.6, flexWrap: "wrap", mb: 2 }}>
          {campaign.contributionTypes.map((type) => (
            <Chip
              key={type}
              label={CONTRIBUTION_LABELS[type] || type}
              size="small"
              sx={{
                height: 24,
                fontSize: "0.7rem",
                fontWeight: 700,
                bgcolor: PAPER_GROUND,
                color: SLATE_INK,
                border: "1px solid rgba(15,23,42,0.1)",
              }}
            />
          ))}
        </Box>

        {/* Working on this — Active Team Avatars */}
        {activeTeam.length > 0 && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.5,
              mb: 2,
              py: 1,
              px: 1.4,
              borderRadius: "12px",
              bgcolor: PAPER_GROUND,
              border: "1px solid rgba(15,23,42,0.06)",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, minWidth: 0 }}>
              <AvatarGroup
                max={4}
                sx={{
                  "& .MuiAvatar-root": {
                    width: 28,
                    height: 28,
                    fontSize: "0.7rem",
                    fontWeight: 800,
                    bgcolor: FOREST,
                    color: "#ffffff",
                    border: "2px solid #ffffff",
                  },
                }}
              >
                {activeTeam.map((member) => (
                  <Tooltip key={member.name} title={`${member.name} — ${member.role}`}>
                    <Avatar src={member.avatarUrl || undefined}>
                      {getInitials(member.name)}
                    </Avatar>
                  </Tooltip>
                ))}
              </AvatarGroup>
              <Typography
                sx={{
                  fontSize: "0.76rem",
                  fontWeight: 700,
                  color: SLATE_SECONDARY,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                Working on this ({activeTeam.length})
              </Typography>
            </Box>
          </Box>
        )}

        {/* Footer */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
            pt: 1.8,
            mt: "auto",
            borderTop: "1px solid rgba(15,23,42,0.06)",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
            <Typography
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.4,
                fontSize: "0.76rem",
                fontWeight: 700,
                color: SLATE_SECONDARY,
              }}
            >
              <PeopleAltIcon sx={{ fontSize: 15, color: FOREST }} />
              {Math.max(campaign.backers, campaign.totalPledges)} supporters
            </Typography>
            {campaign.chapters.length > 0 && (
              <Typography
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.4,
                  fontSize: "0.76rem",
                  fontWeight: 700,
                  color: SLATE_MUTED,
                }}
              >
                <MenuBookIcon sx={{ fontSize: 15 }} />
                {campaign.chapters.length}{" "}
                {campaign.tier === "book" ? "chapters" : "milestones"}
              </Typography>
            )}
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {isAdmin && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<EditOutlinedIcon fontSize="small" />}
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(campaign);
                }}
                sx={{
                  borderColor: "rgba(15,23,42,0.18)",
                  color: SLATE_INK,
                  fontWeight: 700,
                  fontSize: "0.78rem",
                  textTransform: "none",
                  borderRadius: "10px",
                  px: 1.5,
                  "&:hover": { bgcolor: PAPER_GROUND, borderColor: SLATE_INK },
                }}
              >
                Edit
              </Button>
            )}

            {campaign.status === "completed" ? (
              <Chip
                icon={<CheckCircleIcon sx={{ fontSize: "15px !important", color: `${FOREST} !important` }} />}
                label="Completed"
                size="small"
                sx={{
                  bgcolor: FOREST_WASH,
                  color: FOREST_DEEP,
                  fontWeight: 800,
                  fontSize: "0.76rem",
                  height: 32,
                }}
              />
            ) : (
              <Button
                size="small"
                variant="contained"
                onClick={(e) => {
                  e.stopPropagation();
                  router.push(`/support/${targetSlugOrId}`);
                }}
                sx={{
                  bgcolor: FOREST,
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "0.8rem",
                  textTransform: "none",
                  borderRadius: "10px",
                  px: 2,
                  py: 0.75,
                  "&:hover": { bgcolor: FOREST_DEEP },
                }}
              >
                Open &amp; Support
              </Button>
            )}
          </Box>
        </Box>
      </Box>
    </Paper>
  );
}
