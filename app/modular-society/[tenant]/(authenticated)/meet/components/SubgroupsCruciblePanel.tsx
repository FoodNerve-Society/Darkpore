"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  alpha,
} from "@mui/material";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloseIcon from "@mui/icons-material/Close";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import GavelIcon from "@mui/icons-material/Gavel";
import GroupAddIcon from "@mui/icons-material/GroupAdd";
import GroupsIcon from "@mui/icons-material/Groups";
import LaunchIcon from "@mui/icons-material/Launch";
import LogoutIcon from "@mui/icons-material/Logout";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import ThumbDownOffAltIcon from "@mui/icons-material/ThumbDownOffAlt";
import ThumbUpOffAltIcon from "@mui/icons-material/ThumbUpOffAlt";
import VerifiedIcon from "@mui/icons-material/Verified";

import {
  CRUCIBLE_STAGES,
  CRUCIBLE_TIER_OPTIONS,
  type CrucibleTier,
} from "@/lib/meet/crucibleConstants";
import {
  castConsensusVote,
  joinOrLeaveSubgroup,
  proposeConsensusAnswer,
  ratePitchReviewHelpful,
  reviewInitiativePitch,
  submitInitiativePitch,
  toggleFollowSubgroup,
  type ConsensusQuestionItem,
  type CrucibleViewer,
  type GatekeeperQueueItem,
  type SubgroupInitiativeItem,
} from "@/lib/actions/crucible";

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
const INDIGO = "#4F46E5";

const OPAQUE_DIALOG_SLOT_PROPS = {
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
};

const OPAQUE_SELECT_SLOT_PROPS = {
  inputLabel: { shrink: true },
  select: {
    MenuProps: {
      slotProps: {
        paper: {
          sx: {
            bgcolor: "#FFFFFF",
            backgroundImage: "none",
          },
        },
      },
    },
  },
};

const STATUS_META: Record<
  SubgroupInitiativeItem["status"],
  { label: string; bg: string; color: string }
> = {
  ideation: { label: "Ideation", bg: "#F1F5F9", color: "#334155" },
  consensus: { label: "Ready to Pitch", bg: OCHRE_BG, color: OCHRE_TEXT },
  review: { label: "Gatekeeper Review", bg: "#E0E7FF", color: "#3730A3" },
  graduated: { label: "Graduated", bg: FOREST_WASH, color: FOREST_DEEP },
  failed: { label: "Closed", bg: "#FEE2E2", color: "#991B1B" },
};

function getTierMeta(tier: CrucibleTier) {
  return (
    CRUCIBLE_TIER_OPTIONS.find((item) => item.value === tier) ??
    CRUCIBLE_TIER_OPTIONS[1]
  );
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

export interface SubgroupsCruciblePanelProps {
  viewer: CrucibleViewer | null;
  subgroups: SubgroupInitiativeItem[];
  gatekeeperQueue: GatekeeperQueueItem[];
  selectedSubgroupId: string | null;
  onSelectSubgroup: (subgroupId: string) => void;
  getAuthCredentials: () => Promise<{
    idToken: string | null;
    fallbackUid: string | null;
  }>;
  onRefreshOverview: () => Promise<void>;
}

export default function SubgroupsCruciblePanel({
  viewer,
  subgroups,
  gatekeeperQueue,
  selectedSubgroupId,
  onSelectSubgroup,
  getAuthCredentials,
  onRefreshOverview,
}: SubgroupsCruciblePanelProps) {
  const [activeStage, setActiveStage] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null,
  );
  const [draftAnswerMap, setDraftAnswerMap] = useState<Record<string, string>>(
    {},
  );

  // Busy & feedback states
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Final Pitch Dialog
  const [pitchDialogOpen, setPitchDialogOpen] = useState(false);
  const [pitchTitle, setPitchTitle] = useState("");
  const [pitchSummary, setPitchSummary] = useState("");
  const [pitchTier, setPitchTier] = useState<CrucibleTier>("initiative");
  const [submittingPitch, setSubmittingPitch] = useState(false);

  // Gatekeeper Review Dialog
  const [reviewingItem, setReviewingItem] =
    useState<GatekeeperQueueItem | null>(null);
  const [reviewVote, setReviewVote] = useState<"approve" | "reject">("approve");
  const [reviewFeedback, setReviewFeedback] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [graduatedNotice, setGraduatedNotice] = useState<{
    campaignId: string;
    campaignSlug: string;
    tier: CrucibleTier;
    title: string;
  } | null>(null);

  const activeSubgroup = useMemo(() => {
    if (subgroups.length === 0) return null;
    if (selectedSubgroupId) {
      const found = subgroups.find((s) => s.id === selectedSubgroupId);
      if (found) return found;
    }
    return subgroups[0];
  }, [subgroups, selectedSubgroupId]);

  const stageQuestions = useMemo(() => {
    if (!activeSubgroup) return [];
    return activeSubgroup.questions.filter(
      (q) => q.stageNumber === activeStage,
    );
  }, [activeSubgroup, activeStage]);

  const activeStageMeta = useMemo(
    () =>
      CRUCIBLE_STAGES.find((s) => s.stageNumber === activeStage) ??
      CRUCIBLE_STAGES[0],
    [activeStage],
  );

  const stagePassCounts = useMemo(() => {
    const counts: Record<number, { passed: number; total: number }> = {
      1: { passed: 0, total: 5 },
      2: { passed: 0, total: 5 },
      3: { passed: 0, total: 5 },
      4: { passed: 0, total: 5 },
      5: { passed: 0, total: 5 },
    };
    if (!activeSubgroup) return counts;
    for (const stage of CRUCIBLE_STAGES) {
      const qs = activeSubgroup.questions.filter(
        (q) => q.stageNumber === stage.stageNumber,
      );
      counts[stage.stageNumber] = {
        passed: qs.filter((q) => q.status === "passed").length,
        total: qs.length || 5,
      };
    }
    return counts;
  }, [activeSubgroup]);

  const handleJoinOrLeave = async (
    subgroup: SubgroupInitiativeItem,
    action: "join" | "leave",
  ) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setBusyKey(`member-${subgroup.id}`);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await joinOrLeaveSubgroup(
        subgroup.id,
        action,
        idToken,
        fallbackUid,
      );
      if (!res.ok) {
        setErrorMessage(res.error || "Could not update Subgroup membership.");
        return;
      }
      setSuccessMessage(
        action === "join"
          ? "You joined this Subgroup. You can now draft answers and vote."
          : "You left this Subgroup.",
      );
      await onRefreshOverview();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not update membership.",
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleFollow = async (subgroup: SubgroupInitiativeItem) => {
    setErrorMessage(null);
    setBusyKey(`follow-${subgroup.id}`);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await toggleFollowSubgroup(subgroup.id, idToken, fallbackUid);
      if (!res.ok) {
        setErrorMessage(res.error || "Could not update follow status.");
        return;
      }
      await onRefreshOverview();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not update follow status.",
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveAnswer = async (question: ConsensusQuestionItem) => {
    const draft = (
      draftAnswerMap[question.id] ??
      question.proposedAnswer ??
      ""
    ).trim();
    setErrorMessage(null);
    setSuccessMessage(null);
    if (draft.length < 5) {
      setErrorMessage("Write an answer with at least 5 characters.");
      return;
    }

    setBusyKey(`answer-${question.id}`);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await proposeConsensusAnswer(
        question.id,
        draft,
        idToken,
        fallbackUid,
      );
      if (!res.ok) {
        setErrorMessage(res.error || "Could not save draft answer.");
        return;
      }
      setEditingQuestionId(null);
      setSuccessMessage(
        res.questionStatus === "passed"
          ? `Question ${question.orderIndex} saved and passed majority.`
          : `Question ${question.orderIndex} draft saved with your Agree vote.`,
      );
      await onRefreshOverview();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not save draft answer.",
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleVote = async (
    question: ConsensusQuestionItem,
    vote: "agree" | "disagree",
  ) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setBusyKey(`vote-${question.id}`);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await castConsensusVote(
        question.id,
        vote,
        idToken,
        fallbackUid,
      );
      if (!res.ok) {
        setErrorMessage(res.error || "Could not record your vote.");
        return;
      }
      if (res.questionStatus === "passed") {
        setSuccessMessage(`Question ${question.orderIndex} passed majority.`);
      }
      await onRefreshOverview();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not record vote.",
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleOpenPitchDialog = () => {
    if (!activeSubgroup) return;
    setPitchTitle(activeSubgroup.pitch?.title || activeSubgroup.title);
    setPitchSummary(activeSubgroup.pitch?.summary || activeSubgroup.summary);
    setPitchTier(
      activeSubgroup.pitch?.proposedTier || activeSubgroup.proposedTier,
    );
    setPitchDialogOpen(true);
  };

  const handleSubmitPitch = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeSubgroup) return;
    setErrorMessage(null);

    if (pitchTitle.trim().length < 3) {
      setErrorMessage("Pitch title must be at least 3 characters.");
      return;
    }
    if (pitchSummary.trim().length < 15) {
      setErrorMessage("Pitch summary must be at least 15 characters.");
      return;
    }

    setSubmittingPitch(true);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await submitInitiativePitch(
        {
          initiativeId: activeSubgroup.id,
          title: pitchTitle.trim(),
          summary: pitchSummary.trim(),
          proposedTier: pitchTier,
        },
        idToken,
        fallbackUid,
      );
      if (!res.ok) {
        setErrorMessage(res.error || "Could not submit final pitch.");
        return;
      }
      setPitchDialogOpen(false);
      setSuccessMessage(
        "Final pitch sent to the Gatekeeper Queue for review.",
      );
      await onRefreshOverview();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not submit final pitch.",
      );
    } finally {
      setSubmittingPitch(false);
    }
  };

  const handleSubmitGatekeeperReview = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!reviewingItem) return;
    setErrorMessage(null);

    if (reviewFeedback.trim().length < 10) {
      setErrorMessage(
        "Write clear, useful feedback with at least 10 characters.",
      );
      return;
    }

    setSubmittingReview(true);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await reviewInitiativePitch(
        {
          pitchId: reviewingItem.pitch.id,
          vote: reviewVote,
          feedback: reviewFeedback.trim(),
        },
        idToken,
        fallbackUid,
      );
      if (!res.ok) {
        setErrorMessage(res.error || "Could not submit review.");
        return;
      }

      if (res.graduated && res.campaignId && res.campaignSlug) {
        setGraduatedNotice({
          campaignId: res.campaignId,
          campaignSlug: res.campaignSlug,
          tier: reviewingItem.pitch.proposedTier,
          title: reviewingItem.pitch.title,
        });
      } else {
        setSuccessMessage("Your Gatekeeper review is saved.");
      }

      setReviewingItem(null);
      setReviewFeedback("");
      setReviewVote("approve");
      await onRefreshOverview();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not submit review.",
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleRateHelpful = async (reviewId: string, isHelpful: boolean) => {
    setErrorMessage(null);
    setBusyKey(`rate-${reviewId}`);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await ratePitchReviewHelpful(
        reviewId,
        isHelpful,
        idToken,
        fallbackUid,
      );
      if (!res.ok) {
        setErrorMessage(res.error || "Could not rate feedback.");
        return;
      }
      await onRefreshOverview();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not rate feedback.",
      );
    } finally {
      setBusyKey(null);
    }
  };

  const canEditActiveSubgroup = Boolean(
    activeSubgroup &&
      activeSubgroup.viewerIsParticipant &&
      (activeSubgroup.status === "ideation" ||
        activeSubgroup.status === "consensus"),
  );

  const allQuestionsPassed = Boolean(
    activeSubgroup &&
      activeSubgroup.totalQuestionCount >= 25 &&
      activeSubgroup.passedQuestionCount >= activeSubgroup.totalQuestionCount,
  );

  return (
    <Box
      sx={{
        p: { xs: 2, md: 3.5 },
        maxWidth: 1220,
        mx: "auto",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* Banners */}
      {errorMessage && (
        <Alert
          severity="error"
          onClose={() => setErrorMessage(null)}
          sx={{ mb: 2, borderRadius: "12px" }}
        >
          {errorMessage}
        </Alert>
      )}
      {successMessage && (
        <Alert
          severity="success"
          onClose={() => setSuccessMessage(null)}
          sx={{ mb: 2, borderRadius: "12px" }}
        >
          {successMessage}
        </Alert>
      )}
      {graduatedNotice && (
        <Alert
          severity="success"
          onClose={() => setGraduatedNotice(null)}
          sx={{ mb: 2.5, borderRadius: "14px" }}
          action={
            <Button
              component={Link}
              href={`/support/${graduatedNotice.campaignId}`}
              color="inherit"
              size="small"
              endIcon={<LaunchIcon fontSize="small" />}
              sx={{ fontWeight: 800, textTransform: "none" }}
            >
              Open in Books & Projects
            </Button>
          }
        >
          {graduatedNotice.title} graduated and is now live in Books & Projects.
        </Alert>
      )}

      {/* Gatekeeper Review Queue (Rank 4-5 & Admins) */}
      {viewer?.isGatekeeper && (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 2.5 },
            mb: 3,
            borderRadius: "18px",
            bgcolor: "#FFFFFF",
            border: `1.5px solid ${alpha(INDIGO, 0.28)}`,
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.2,
              mb: gatekeeperQueue.length > 0 ? 2 : 0,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
              <GavelIcon sx={{ color: INDIGO, fontSize: 22 }} />
              <Box>
                <Typography
                  sx={{ fontWeight: 800, fontSize: "1rem", color: SLATE_INK }}
                >
                  Gatekeeper Review Queue ({gatekeeperQueue.length})
                </Typography>
                <Typography sx={{ fontSize: "0.8rem", color: SLATE_SECONDARY }}>
                  Rank 4 to 5 members and Admins review finished pitches. 1 Admin
                  approval or 2 Rank 4 to 5 approvals launch it live into Books
                  & Projects.
                </Typography>
              </Box>
            </Box>
          </Box>

          {gatekeeperQueue.length === 0 ? (
            <Typography
              sx={{ fontSize: "0.84rem", color: SLATE_MUTED, mt: 1.2 }}
            >
              No pitches are waiting for review right now.
            </Typography>
          ) : (
            <Stack spacing={1.5}>
              {gatekeeperQueue.map((item) => {
                const tierMeta = getTierMeta(item.pitch.proposedTier);
                return (
                  <Box
                    key={item.pitch.id}
                    sx={{
                      p: 2,
                      borderRadius: "14px",
                      bgcolor: PAPER_GROUND,
                      border: "1px solid rgba(15,23,42,0.08)",
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.5,
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 220 }}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1,
                          flexWrap: "wrap",
                          mb: 0.5,
                        }}
                      >
                        <Typography
                          sx={{
                            fontWeight: 800,
                            fontSize: "0.96rem",
                            color: SLATE_INK,
                          }}
                        >
                          {item.pitch.title}
                        </Typography>
                        <Chip
                          label={tierMeta.singular}
                          size="small"
                          sx={{
                            height: 22,
                            fontWeight: 700,
                            fontSize: "0.7rem",
                            bgcolor: tierMeta.bgColor,
                            color: tierMeta.color,
                          }}
                        />
                        <Chip
                          label={`${item.passedQuestionCount}/25 passed`}
                          size="small"
                          sx={{
                            height: 22,
                            fontWeight: 700,
                            fontSize: "0.7rem",
                            bgcolor: FOREST_WASH,
                            color: FOREST_DEEP,
                          }}
                        />
                      </Box>
                      <Typography
                        sx={{
                          fontSize: "0.84rem",
                          color: SLATE_SECONDARY,
                          lineHeight: 1.5,
                          mb: 0.6,
                        }}
                      >
                        {item.pitch.summary}
                      </Typography>
                      <Typography sx={{ fontSize: "0.75rem", color: SLATE_MUTED }}>
                        Approvals so far: {item.pitch.adminApprovalCount} Admin
                        | {item.pitch.gatekeeperApprovalCount} Rank 4 to 5 |{" "}
                        {item.activeParticipantCount} active members
                      </Typography>
                    </Box>

                    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => onSelectSubgroup(item.subgroupId)}
                        sx={{
                          borderColor: "rgba(15,23,42,0.18)",
                          color: SLATE_INK,
                          textTransform: "none",
                          fontWeight: 700,
                          borderRadius: "10px",
                        }}
                      >
                        Inspect Answers
                      </Button>
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<GavelIcon sx={{ fontSize: 16 }} />}
                        onClick={() => {
                          setReviewingItem(item);
                          setReviewVote("approve");
                          setReviewFeedback("");
                        }}
                        sx={{
                          bgcolor: INDIGO,
                          color: "#FFFFFF",
                          textTransform: "none",
                          fontWeight: 700,
                          borderRadius: "10px",
                          "&:hover": { bgcolor: "#4338CA" },
                        }}
                      >
                        Review Pitch
                      </Button>
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Paper>
      )}

      {/* Main Master-Detail Crucible Workspace */}
      {subgroups.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 5,
            textAlign: "center",
            borderRadius: "20px",
            bgcolor: "#FFFFFF",
            border: "1px solid rgba(15,23,42,0.08)",
          }}
        >
          <GroupsIcon
            sx={{ fontSize: 48, color: alpha(FOREST, 0.4), mb: 1.2 }}
          />
          <Typography
            variant="h6"
            sx={{ fontWeight: 800, color: SLATE_INK, mb: 0.6 }}
          >
            No Crucible Subgroups yet
          </Typography>
          <Typography
            sx={{
              fontSize: "0.9rem",
              color: SLATE_SECONDARY,
              maxWidth: 460,
              mx: "auto",
            }}
          >
            Head to the Daily Spark tab, answer today&apos;s question, and get 3
            member likes to open the first Subgroup.
          </Typography>
        </Paper>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "320px minmax(0, 1fr)" },
            gap: 2.5,
            alignItems: "start",
          }}
        >
          {/* Left Column: Subgroup List */}
          <Stack spacing={1.5}>
            <Typography
              sx={{
                fontWeight: 800,
                fontSize: "0.95rem",
                color: SLATE_INK,
                px: 0.5,
              }}
            >
              Active Subgroups ({subgroups.length})
            </Typography>
            {subgroups.map((sg) => {
              const isSelected = activeSubgroup?.id === sg.id;
              const statusMeta = STATUS_META[sg.status];
              const tierMeta = getTierMeta(sg.proposedTier);
              const pct =
                sg.totalQuestionCount > 0
                  ? Math.round(
                      (sg.passedQuestionCount / sg.totalQuestionCount) * 100,
                    )
                  : 0;

              return (
                <Paper
                  key={sg.id}
                  elevation={0}
                  onClick={() => onSelectSubgroup(sg.id)}
                  sx={{
                    p: 2,
                    borderRadius: "16px",
                    cursor: "pointer",
                    bgcolor: isSelected ? FOREST_WASH : "#FFFFFF",
                    border: isSelected
                      ? `2px solid ${FOREST}`
                      : "1px solid rgba(15,23,42,0.08)",
                    transition: "border-color 0.15s ease",
                    "&:hover": {
                      borderColor: isSelected ? FOREST : alpha(FOREST, 0.4),
                    },
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      gap: 0.8,
                      flexWrap: "wrap",
                      mb: 1,
                    }}
                  >
                    <Chip
                      label={tierMeta.singular}
                      size="small"
                      sx={{
                        height: 22,
                        fontWeight: 700,
                        fontSize: "0.7rem",
                        bgcolor: tierMeta.bgColor,
                        color: tierMeta.color,
                      }}
                    />
                    <Chip
                      label={statusMeta.label}
                      size="small"
                      sx={{
                        height: 22,
                        fontWeight: 700,
                        fontSize: "0.7rem",
                        bgcolor: statusMeta.bg,
                        color: statusMeta.color,
                      }}
                    />
                  </Box>

                  <Typography
                    sx={{
                      fontWeight: 800,
                      fontSize: "0.95rem",
                      color: SLATE_INK,
                      lineHeight: 1.35,
                      mb: 0.8,
                    }}
                  >
                    {sg.title}
                  </Typography>

                  <Box sx={{ mb: 1 }}>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 0.4,
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          color: SLATE_SECONDARY,
                        }}
                      >
                        {sg.passedQuestionCount} / {sg.totalQuestionCount || 25}{" "}
                        passed
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: "0.74rem",
                          fontWeight: 800,
                          color: FOREST,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {pct}%
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={pct}
                      sx={{
                        height: 6,
                        borderRadius: 3,
                        bgcolor: "#E2E8F0",
                        "& .MuiLinearProgress-bar": {
                          borderRadius: 3,
                          bgcolor: FOREST,
                        },
                      }}
                    />
                  </Box>

                  <Typography sx={{ fontSize: "0.75rem", color: SLATE_MUTED }}>
                    {sg.activeParticipantCount}{" "}
                    {sg.activeParticipantCount === 1 ? "member" : "members"} |{" "}
                    {sg.followerCount}{" "}
                    {sg.followerCount === 1 ? "follower" : "followers"}
                  </Typography>
                </Paper>
              );
            })}
          </Stack>

          {/* Right Column: Selected Subgroup 25-Question Workspace */}
          {activeSubgroup && (
            <Stack spacing={2.5} sx={{ minWidth: 0 }}>
              {/* Subgroup Overview Card */}
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 2.2, md: 3 },
                  borderRadius: "20px",
                  bgcolor: "#FFFFFF",
                  border: "1px solid rgba(15,23,42,0.08)",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 2,
                    mb: 2,
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 220 }}>
                    <Box
                      sx={{
                        display: "flex",
                        gap: 0.8,
                        flexWrap: "wrap",
                        mb: 1,
                      }}
                    >
                      <Chip
                        label={getTierMeta(activeSubgroup.proposedTier).singular}
                        size="small"
                        sx={{
                          fontWeight: 800,
                          fontSize: "0.74rem",
                          bgcolor: getTierMeta(activeSubgroup.proposedTier)
                            .bgColor,
                          color: getTierMeta(activeSubgroup.proposedTier).color,
                        }}
                      />
                      <Chip
                        label={STATUS_META[activeSubgroup.status].label}
                        size="small"
                        sx={{
                          fontWeight: 800,
                          fontSize: "0.74rem",
                          bgcolor: STATUS_META[activeSubgroup.status].bg,
                          color: STATUS_META[activeSubgroup.status].color,
                        }}
                      />
                      <Chip
                        label={
                          activeSubgroup.sourceCardId
                            ? "From Daily Spark"
                            : "Admin Direct Subgroup"
                        }
                        size="small"
                        sx={{
                          fontWeight: 700,
                          fontSize: "0.72rem",
                          bgcolor: PAPER_GROUND,
                          color: SLATE_SECONDARY,
                          border: "1px solid rgba(15,23,42,0.1)",
                        }}
                      />
                    </Box>

                    <Typography
                      variant="h5"
                      sx={{
                        fontWeight: 900,
                        fontSize: { xs: "1.25rem", md: "1.55rem" },
                        color: SLATE_INK,
                        lineHeight: 1.25,
                        mb: 0.8,
                      }}
                    >
                      {activeSubgroup.title}
                    </Typography>

                    {activeSubgroup.summary && (
                      <Typography
                        sx={{
                          fontSize: "0.9rem",
                          color: SLATE_SECONDARY,
                          lineHeight: 1.6,
                        }}
                      >
                        {activeSubgroup.summary}
                      </Typography>
                    )}
                  </Box>

                  {/* Join / Leave & Follow Actions */}
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                    <Button
                      size="small"
                      variant={
                        activeSubgroup.viewerIsParticipant
                          ? "outlined"
                          : "contained"
                      }
                      disabled={busyKey === `member-${activeSubgroup.id}`}
                      startIcon={
                        activeSubgroup.viewerIsParticipant ? (
                          <LogoutIcon sx={{ fontSize: 16 }} />
                        ) : (
                          <GroupAddIcon sx={{ fontSize: 16 }} />
                        )
                      }
                      onClick={() =>
                        handleJoinOrLeave(
                          activeSubgroup,
                          activeSubgroup.viewerIsParticipant ? "leave" : "join",
                        )
                      }
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        borderRadius: "10px",
                        px: 2,
                        ...(activeSubgroup.viewerIsParticipant
                          ? {
                              borderColor: "rgba(15,23,42,0.2)",
                              color: SLATE_SECONDARY,
                            }
                          : {
                              bgcolor: FOREST,
                              color: "#FFFFFF",
                              "&:hover": { bgcolor: FOREST_DEEP },
                            }),
                      }}
                    >
                      {activeSubgroup.viewerIsParticipant
                        ? "Leave Subgroup"
                        : "Join Subgroup"}
                    </Button>

                    <Button
                      size="small"
                      variant="outlined"
                      disabled={busyKey === `follow-${activeSubgroup.id}`}
                      startIcon={
                        activeSubgroup.viewerIsFollowing ? (
                          <BookmarkIcon sx={{ fontSize: 16 }} />
                        ) : (
                          <BookmarkBorderIcon sx={{ fontSize: 16 }} />
                        )
                      }
                      onClick={() => handleToggleFollow(activeSubgroup)}
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        borderRadius: "10px",
                        px: 1.8,
                        borderColor: activeSubgroup.viewerIsFollowing
                          ? FOREST
                          : "rgba(15,23,42,0.18)",
                        color: activeSubgroup.viewerIsFollowing
                          ? FOREST
                          : SLATE_INK,
                        bgcolor: activeSubgroup.viewerIsFollowing
                          ? FOREST_WASH
                          : "#FFFFFF",
                      }}
                    >
                      {activeSubgroup.viewerIsFollowing
                        ? `Following (${activeSubgroup.followerCount})`
                        : `Follow (${activeSubgroup.followerCount})`}
                    </Button>
                  </Box>
                </Box>

                {/* Active Members Strip */}
                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 1,
                    py: 1.4,
                    px: 1.8,
                    borderRadius: "12px",
                    bgcolor: PAPER_GROUND,
                    border: "1px solid rgba(15,23,42,0.06)",
                    mb: 2,
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: "0.78rem",
                      fontWeight: 800,
                      color: SLATE_SECONDARY,
                      mr: 0.5,
                    }}
                  >
                    Active Team ({activeSubgroup.activeParticipantCount}):
                  </Typography>
                  {activeSubgroup.participants.length === 0 ? (
                    <Typography sx={{ fontSize: "0.78rem", color: SLATE_MUTED }}>
                      No active voting members yet. Join to start drafting.
                    </Typography>
                  ) : (
                    activeSubgroup.participants.map((p) => (
                      <Chip
                        key={p.id}
                        avatar={
                          <Avatar src={p.avatarUrl || undefined}>
                            {getInitials(p.name)}
                          </Avatar>
                        }
                        label={`${p.name} (R${p.rank})`}
                        size="small"
                        sx={{
                          bgcolor: "#FFFFFF",
                          border: "1px solid rgba(15,23,42,0.1)",
                          fontWeight: 600,
                          fontSize: "0.74rem",
                        }}
                      />
                    ))
                  )}
                </Box>

                {/* Overall 25-Question Progress */}
                <Box>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      mb: 0.6,
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: "0.84rem",
                        fontWeight: 800,
                        color: SLATE_INK,
                      }}
                    >
                      25-Question Crucible Progress
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: "0.84rem",
                        fontWeight: 800,
                        color: FOREST,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {activeSubgroup.passedQuestionCount} /{" "}
                      {activeSubgroup.totalQuestionCount || 25} passed
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={
                      activeSubgroup.totalQuestionCount > 0
                        ? Math.round(
                            (activeSubgroup.passedQuestionCount /
                              activeSubgroup.totalQuestionCount) *
                              100,
                          )
                        : 0
                    }
                    sx={{
                      height: 9,
                      borderRadius: 5,
                      bgcolor: "#E2E8F0",
                      "& .MuiLinearProgress-bar": {
                        borderRadius: 5,
                        bgcolor: FOREST,
                      },
                    }}
                  />
                </Box>
              </Paper>

              {/* Graduated Banner */}
              {activeSubgroup.status === "graduated" &&
                activeSubgroup.pitch?.campaign && (
                  <Paper
                    elevation={0}
                    sx={{
                      p: 2.5,
                      borderRadius: "18px",
                      background: `linear-gradient(135deg, ${FOREST_DEEP} 0%, ${FOREST} 100%)`,
                      color: "#FFFFFF",
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <VerifiedIcon sx={{ fontSize: 32, color: "#A7F3D0" }} />
                      <Box>
                        <Typography sx={{ fontWeight: 900, fontSize: "1.05rem" }}>
                          Graduated into Books & Projects
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: "0.86rem",
                            color: alpha("#FFFFFF", 0.9),
                          }}
                        >
                          {activeSubgroup.pitch.campaign.title} passed Gatekeeper
                          review and is live for community support.
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: "flex", gap: 1.2, flexWrap: "wrap" }}>
                      <Button
                        component={Link}
                        href={`/support/${activeSubgroup.pitch.campaign.id}`}
                        variant="contained"
                        endIcon={<LaunchIcon fontSize="small" />}
                        sx={{
                          bgcolor: "#FFFFFF",
                          color: FOREST_DEEP,
                          fontWeight: 800,
                          textTransform: "none",
                          borderRadius: "10px",
                          "&:hover": { bgcolor: FOREST_WASH },
                        }}
                      >
                        Open in Support
                      </Button>
                      <Button
                        component={Link}
                        href={
                          activeSubgroup.pitch.campaign.tier === "book"
                            ? `/books/${activeSubgroup.pitch.campaign.slug}`
                            : `/projects/${activeSubgroup.pitch.campaign.slug}`
                        }
                        variant="outlined"
                        endIcon={<LaunchIcon fontSize="small" />}
                        sx={{
                          borderColor: alpha("#FFFFFF", 0.5),
                          color: "#FFFFFF",
                          fontWeight: 700,
                          textTransform: "none",
                          borderRadius: "10px",
                          "&:hover": {
                            borderColor: "#FFFFFF",
                            bgcolor: alpha("#FFFFFF", 0.14),
                          },
                        }}
                      >
                        View Public Page
                      </Button>
                    </Box>
                  </Paper>
                )}

              {/* Submit Final Pitch Banner (Unlocked at 25/25) */}
              {allQuestionsPassed &&
                activeSubgroup.status !== "graduated" &&
                activeSubgroup.status !== "review" && (
                  <Paper
                    elevation={0}
                    sx={{
                      p: 2.5,
                      borderRadius: "18px",
                      bgcolor: OCHRE_BG,
                      border: `1.5px solid ${alpha("#D97706", 0.4)}`,
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                    }}
                  >
                    <Box>
                      <Typography
                        sx={{
                          fontWeight: 900,
                          fontSize: "1.02rem",
                          color: OCHRE_TEXT,
                        }}
                      >
                        All 25 Crucible questions passed
                      </Typography>
                      <Typography
                        sx={{ fontSize: "0.86rem", color: OCHRE_TEXT, mt: 0.3 }}
                      >
                        {activeSubgroup.viewerIsParticipant || viewer?.isAdmin
                          ? "Send your final pitch to the Gatekeeper Queue to launch into Books & Projects."
                          : "Join this Subgroup as a participant so you can help submit the final pitch."}
                      </Typography>
                    </Box>

                    {(activeSubgroup.viewerIsParticipant || viewer?.isAdmin) && (
                      <Button
                        variant="contained"
                        startIcon={<RocketLaunchIcon />}
                        onClick={handleOpenPitchDialog}
                        sx={{
                          bgcolor: FOREST,
                          color: "#FFFFFF",
                          fontWeight: 800,
                          textTransform: "none",
                          borderRadius: "10px",
                          px: 2.5,
                          "&:hover": { bgcolor: FOREST_DEEP },
                        }}
                      >
                        Submit Final Pitch
                      </Button>
                    )}
                  </Paper>
                )}

              {/* In Gatekeeper Review Status Banner */}
              {activeSubgroup.status === "review" && activeSubgroup.pitch && (
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.2,
                    borderRadius: "16px",
                    bgcolor: "#EEF2FF",
                    border: `1px solid ${alpha(INDIGO, 0.28)}`,
                  }}
                >
                  <Typography
                    sx={{ fontWeight: 800, fontSize: "0.96rem", color: "#312E81" }}
                  >
                    Pitch is in Gatekeeper Review: {activeSubgroup.pitch.title}
                  </Typography>
                  <Typography
                    sx={{ fontSize: "0.84rem", color: "#3730A3", mt: 0.4 }}
                  >
                    Approvals so far: {activeSubgroup.pitch.adminApprovalCount}{" "}
                    Admin (1 needed) or{" "}
                    {activeSubgroup.pitch.gatekeeperApprovalCount} Rank 4 to 5
                    (2 needed).
                  </Typography>
                </Paper>
              )}

              {/* 5-Stage Filter Pills */}
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 2, md: 2.5 },
                  borderRadius: "18px",
                  bgcolor: "#FFFFFF",
                  border: "1px solid rgba(15,23,42,0.08)",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    gap: 1,
                    flexWrap: "wrap",
                    mb: 2,
                  }}
                >
                  {CRUCIBLE_STAGES.map((stage) => {
                    const counts = stagePassCounts[stage.stageNumber];
                    const isSelected = activeStage === stage.stageNumber;
                    return (
                      <Chip
                        key={stage.key}
                        label={`${stage.stageNumber}. ${stage.shortLabel} (${counts.passed}/${counts.total})`}
                        onClick={() => setActiveStage(stage.stageNumber)}
                        sx={{
                          fontWeight: 700,
                          fontSize: "0.8rem",
                          height: 34,
                          borderRadius: "10px",
                          ...(isSelected
                            ? {
                                bgcolor: stage.color,
                                color: "#FFFFFF",
                                "&:hover": { bgcolor: stage.color },
                              }
                            : {
                                bgcolor: PAPER_GROUND,
                                color: SLATE_SECONDARY,
                                border: "1px solid rgba(15,23,42,0.12)",
                                "&:hover": {
                                  bgcolor: stage.bgColor,
                                  color: stage.color,
                                },
                              }),
                        }}
                      />
                    );
                  })}
                </Box>

                <Box
                  sx={{
                    p: 1.5,
                    mb: 2.2,
                    borderRadius: "12px",
                    bgcolor: activeStageMeta.bgColor,
                    color: activeStageMeta.color,
                  }}
                >
                  <Typography sx={{ fontWeight: 800, fontSize: "0.92rem" }}>
                    {activeStageMeta.label}
                  </Typography>
                  <Typography sx={{ fontSize: "0.82rem", mt: 0.2 }}>
                    {activeStageMeta.description}
                  </Typography>
                </Box>

                {/* Question Cards for Current Stage */}
                <Stack spacing={2}>
                  {stageQuestions.map((q) => {
                    const isEditing = editingQuestionId === q.id;
                    const draftText =
                      draftAnswerMap[q.id] ?? q.proposedAnswer ?? "";
                    const activeCount = activeSubgroup.activeParticipantCount;
                    const agreePct =
                      activeCount > 0
                        ? Math.min(
                            100,
                            Math.round((q.agreeCount / activeCount) * 100),
                          )
                        : 0;
                    const isSaving = busyKey === `answer-${q.id}`;
                    const isVoting = busyKey === `vote-${q.id}`;

                    return (
                      <Box
                        key={q.id}
                        sx={{
                          p: 2.2,
                          borderRadius: "16px",
                          bgcolor:
                            q.status === "passed" ? FOREST_WASH : PAPER_GROUND,
                          border:
                            q.status === "passed"
                              ? `1.5px solid ${FOREST_BORDER}`
                              : "1px solid rgba(15,23,42,0.08)",
                        }}
                      >
                        {/* Question Header */}
                        <Box
                          sx={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "flex-start",
                            justifyContent: "space-between",
                            gap: 1,
                            mb: 1.2,
                          }}
                        >
                          <Box sx={{ display: "flex", gap: 1.2, flex: 1 }}>
                            <Chip
                              label={`Q${q.orderIndex}`}
                              size="small"
                              sx={{
                                fontWeight: 800,
                                fontSize: "0.74rem",
                                height: 24,
                                bgcolor:
                                  q.status === "passed" ? FOREST : SLATE_INK,
                                color: "#FFFFFF",
                                flexShrink: 0,
                              }}
                            />
                            <Typography
                              sx={{
                                fontWeight: 800,
                                fontSize: "0.95rem",
                                color: SLATE_INK,
                                lineHeight: 1.4,
                              }}
                            >
                              {q.questionText}
                            </Typography>
                          </Box>

                          <Chip
                            icon={
                              q.status === "passed" ? (
                                <CheckCircleIcon sx={{ fontSize: 15 }} />
                              ) : undefined
                            }
                            label={q.status === "passed" ? "Passed" : "Open"}
                            size="small"
                            sx={{
                              height: 24,
                              fontWeight: 800,
                              fontSize: "0.72rem",
                              bgcolor:
                                q.status === "passed" ? "#FFFFFF" : "#E2E8F0",
                              color:
                                q.status === "passed"
                                  ? FOREST_DEEP
                                  : SLATE_SECONDARY,
                            }}
                          />
                        </Box>

                        {/* Draft Answer View / Editor */}
                        {isEditing ? (
                          <Box sx={{ mb: 1.5 }}>
                            <TextField
                              label="Draft Team Answer"
                              placeholder="Write a clear, honest answer your team can vote on."
                              value={draftText}
                              onChange={(e) =>
                                setDraftAnswerMap((prev) => ({
                                  ...prev,
                                  [q.id]: e.target.value,
                                }))
                              }
                              fullWidth
                              multiline
                              minRows={3}
                              sx={{ bgcolor: "#FFFFFF", mb: 1.2 }}
                              slotProps={{ inputLabel: { shrink: true } }}
                            />
                            <Box
                              sx={{
                                display: "flex",
                                flexWrap: "wrap",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 1,
                              }}
                            >
                              <Typography
                                sx={{ fontSize: "0.74rem", color: SLATE_MUTED }}
                              >
                                Saving an edited answer resets prior votes and
                                counts your Agree vote.
                              </Typography>
                              <Box sx={{ display: "flex", gap: 1 }}>
                                <Button
                                  size="small"
                                  disabled={isSaving}
                                  onClick={() => setEditingQuestionId(null)}
                                  sx={{
                                    color: SLATE_SECONDARY,
                                    textTransform: "none",
                                    fontWeight: 700,
                                  }}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  size="small"
                                  variant="contained"
                                  disabled={isSaving}
                                  onClick={() => handleSaveAnswer(q)}
                                  sx={{
                                    bgcolor: FOREST,
                                    color: "#FFFFFF",
                                    textTransform: "none",
                                    fontWeight: 700,
                                    borderRadius: "9px",
                                    "&:hover": { bgcolor: FOREST_DEEP },
                                  }}
                                >
                                  {isSaving ? "Saving..." : "Save Answer"}
                                </Button>
                              </Box>
                            </Box>
                          </Box>
                        ) : (
                          <Box
                            sx={{
                              p: 1.6,
                              mb: 1.5,
                              borderRadius: "12px",
                              bgcolor: "#FFFFFF",
                              border: "1px solid rgba(15,23,42,0.07)",
                            }}
                          >
                            {q.proposedAnswer ? (
                              <Typography
                                sx={{
                                  fontSize: "0.88rem",
                                  color: SLATE_INK,
                                  lineHeight: 1.6,
                                  whiteSpace: "pre-line",
                                }}
                              >
                                {q.proposedAnswer}
                              </Typography>
                            ) : (
                              <Typography
                                sx={{
                                  fontSize: "0.84rem",
                                  color: SLATE_MUTED,
                                  fontStyle: "italic",
                                }}
                              >
                                No answer drafted yet.
                              </Typography>
                            )}
                          </Box>
                        )}

                        {/* Simple-Majority Progress Bar */}
                        <Box sx={{ mb: 1.5 }}>
                          <Box
                            sx={{
                              display: "flex",
                              flexWrap: "wrap",
                              justifyContent: "space-between",
                              gap: 1,
                              mb: 0.5,
                            }}
                          >
                            <Typography
                              sx={{
                                fontSize: "0.76rem",
                                fontWeight: 700,
                                color: SLATE_SECONDARY,
                              }}
                            >
                              {q.agreeCount} of {activeCount} active{" "}
                              {activeCount === 1 ? "member" : "members"} agree
                              {q.disagreeCount > 0
                                ? ` | ${q.disagreeCount} disagree`
                                : ""}
                            </Typography>
                            <Typography
                              sx={{
                                fontSize: "0.74rem",
                                fontWeight: 700,
                                color:
                                  q.status === "passed"
                                    ? FOREST_DEEP
                                    : SLATE_MUTED,
                              }}
                            >
                              Passes at over 50% Agree ({agreePct}%)
                            </Typography>
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={agreePct}
                            sx={{
                              height: 7,
                              borderRadius: 4,
                              bgcolor: "#E2E8F0",
                              "& .MuiLinearProgress-bar": {
                                borderRadius: 4,
                                bgcolor:
                                  q.status === "passed" ? FOREST : "#2563EB",
                              },
                            }}
                          />
                        </Box>

                        {/* Action Buttons */}
                        <Box
                          sx={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 1,
                          }}
                        >
                          {canEditActiveSubgroup ? (
                            <>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<EditOutlinedIcon fontSize="small" />}
                                onClick={() => {
                                  setDraftAnswerMap((prev) => ({
                                    ...prev,
                                    [q.id]: q.proposedAnswer ?? "",
                                  }));
                                  setEditingQuestionId(q.id);
                                }}
                                sx={{
                                  borderColor: "rgba(15,23,42,0.18)",
                                  color: SLATE_INK,
                                  textTransform: "none",
                                  fontWeight: 700,
                                  borderRadius: "9px",
                                  bgcolor: "#FFFFFF",
                                }}
                              >
                                {q.proposedAnswer
                                  ? "Edit Answer"
                                  : "Draft Answer"}
                              </Button>

                              <Box sx={{ display: "flex", gap: 1 }}>
                                <Button
                                  size="small"
                                  variant={
                                    q.viewerVote === "agree"
                                      ? "contained"
                                      : "outlined"
                                  }
                                  disabled={!q.proposedAnswer || isVoting}
                                  startIcon={
                                    isVoting ? (
                                      <CircularProgress
                                        size={14}
                                        color="inherit"
                                      />
                                    ) : (
                                      <ThumbUpOffAltIcon fontSize="small" />
                                    )
                                  }
                                  onClick={() => handleVote(q, "agree")}
                                  sx={{
                                    textTransform: "none",
                                    fontWeight: 700,
                                    borderRadius: "9px",
                                    ...(q.viewerVote === "agree"
                                      ? {
                                          bgcolor: FOREST,
                                          color: "#FFFFFF",
                                          "&:hover": { bgcolor: FOREST_DEEP },
                                        }
                                      : {
                                          borderColor: FOREST,
                                          color: FOREST,
                                          bgcolor: "#FFFFFF",
                                          "&:hover": { bgcolor: FOREST_WASH },
                                        }),
                                  }}
                                >
                                  Agree ({q.agreeCount})
                                </Button>

                                <Button
                                  size="small"
                                  variant={
                                    q.viewerVote === "disagree"
                                      ? "contained"
                                      : "outlined"
                                  }
                                  disabled={!q.proposedAnswer || isVoting}
                                  startIcon={
                                    <ThumbDownOffAltIcon fontSize="small" />
                                  }
                                  onClick={() => handleVote(q, "disagree")}
                                  sx={{
                                    textTransform: "none",
                                    fontWeight: 700,
                                    borderRadius: "9px",
                                    ...(q.viewerVote === "disagree"
                                      ? {
                                          bgcolor: "#DC2626",
                                          color: "#FFFFFF",
                                          "&:hover": { bgcolor: "#B91C1C" },
                                        }
                                      : {
                                          borderColor: "rgba(185,28,28,0.35)",
                                          color: "#B91C1C",
                                          bgcolor: "#FFFFFF",
                                          "&:hover": { bgcolor: "#FEF2F2" },
                                        }),
                                  }}
                                >
                                  Disagree ({q.disagreeCount})
                                </Button>
                              </Box>
                            </>
                          ) : (
                            <Typography
                              sx={{ fontSize: "0.78rem", color: SLATE_MUTED }}
                            >
                              {activeSubgroup.status === "review" ||
                              activeSubgroup.status === "graduated"
                                ? "Answers are locked for this stage."
                                : "Join this Subgroup above to draft answers and vote."}
                            </Typography>
                          )}
                        </Box>
                      </Box>
                    );
                  })}
                </Stack>
              </Paper>

              {/* Received Gatekeeper Reviews (Transparency View + Helpful Rating) */}
              {activeSubgroup.pitch && (
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 2, md: 2.5 },
                    borderRadius: "18px",
                    bgcolor: "#FFFFFF",
                    border: "1px solid rgba(15,23,42,0.08)",
                  }}
                >
                  <Typography
                    sx={{
                      fontWeight: 800,
                      fontSize: "1rem",
                      color: SLATE_INK,
                      mb: 0.4,
                    }}
                  >
                    Gatekeeper Reviews ({activeSubgroup.pitch.reviews.length})
                  </Typography>
                  <Typography
                    sx={{ fontSize: "0.82rem", color: SLATE_SECONDARY, mb: 2 }}
                  >
                    Every review and note stays open here so the team can learn
                    and improve.
                  </Typography>

                  {activeSubgroup.pitch.reviews.length === 0 ? (
                    <Typography sx={{ fontSize: "0.84rem", color: SLATE_MUTED }}>
                      No Gatekeeper feedback yet.
                    </Typography>
                  ) : (
                    <Stack spacing={1.5}>
                      {activeSubgroup.pitch.reviews.map((review) => {
                        const canRate = Boolean(
                          activeSubgroup.viewerIsParticipant || viewer?.isAdmin,
                        );
                        const isRating = busyKey === `rate-${review.id}`;
                        return (
                          <Box
                            key={review.id}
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
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 1,
                                mb: 1,
                              }}
                            >
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 1,
                                  flexWrap: "wrap",
                                }}
                              >
                                <Typography
                                  sx={{
                                    fontWeight: 800,
                                    fontSize: "0.9rem",
                                    color: SLATE_INK,
                                  }}
                                >
                                  {review.reviewerName}
                                </Typography>
                                <Chip
                                  label={
                                    review.reviewerIsAdmin
                                      ? "Admin"
                                      : `Rank ${review.reviewerRank}`
                                  }
                                  size="small"
                                  sx={{
                                    height: 22,
                                    fontWeight: 700,
                                    fontSize: "0.7rem",
                                    bgcolor: "#FFFFFF",
                                    border: "1px solid rgba(15,23,42,0.12)",
                                  }}
                                />
                                <Chip
                                  label={
                                    review.vote === "approve"
                                      ? "Approved"
                                      : "Changes Requested"
                                  }
                                  size="small"
                                  sx={{
                                    height: 22,
                                    fontWeight: 800,
                                    fontSize: "0.7rem",
                                    bgcolor:
                                      review.vote === "approve"
                                        ? FOREST_WASH
                                        : "#FEE2E2",
                                    color:
                                      review.vote === "approve"
                                        ? FOREST_DEEP
                                        : "#991B1B",
                                  }}
                                />
                              </Box>

                              {canRate && (
                                <Box sx={{ display: "flex", gap: 0.8 }}>
                                  <Button
                                    size="small"
                                    disabled={isRating}
                                    variant={
                                      review.isHelpful === true
                                        ? "contained"
                                        : "outlined"
                                    }
                                    startIcon={
                                      <ThumbUpOffAltIcon sx={{ fontSize: 14 }} />
                                    }
                                    onClick={() =>
                                      handleRateHelpful(review.id, true)
                                    }
                                    sx={{
                                      textTransform: "none",
                                      fontWeight: 700,
                                      fontSize: "0.74rem",
                                      borderRadius: "8px",
                                      ...(review.isHelpful === true
                                        ? {
                                            bgcolor: FOREST,
                                            color: "#FFFFFF",
                                          }
                                        : {
                                            borderColor: "rgba(15,23,42,0.16)",
                                            color: SLATE_SECONDARY,
                                            bgcolor: "#FFFFFF",
                                          }),
                                    }}
                                  >
                                    Helpful
                                  </Button>
                                  <Button
                                    size="small"
                                    disabled={isRating}
                                    variant={
                                      review.isHelpful === false
                                        ? "contained"
                                        : "outlined"
                                    }
                                    startIcon={
                                      <ThumbDownOffAltIcon
                                        sx={{ fontSize: 14 }}
                                      />
                                    }
                                    onClick={() =>
                                      handleRateHelpful(review.id, false)
                                    }
                                    sx={{
                                      textTransform: "none",
                                      fontWeight: 700,
                                      fontSize: "0.74rem",
                                      borderRadius: "8px",
                                      ...(review.isHelpful === false
                                        ? {
                                            bgcolor: "#DC2626",
                                            color: "#FFFFFF",
                                          }
                                        : {
                                            borderColor: "rgba(15,23,42,0.16)",
                                            color: SLATE_SECONDARY,
                                            bgcolor: "#FFFFFF",
                                          }),
                                    }}
                                  >
                                    Not Helpful
                                  </Button>
                                </Box>
                              )}
                            </Box>

                            <Typography
                              sx={{
                                fontSize: "0.86rem",
                                color: SLATE_INK,
                                lineHeight: 1.55,
                              }}
                            >
                              {review.feedback}
                            </Typography>
                          </Box>
                        );
                      })}
                    </Stack>
                  )}
                </Paper>
              )}
            </Stack>
          )}
        </Box>
      )}

      {/* Dialog: Submit Final Initiative Pitch */}
      <Dialog
        open={pitchDialogOpen}
        onClose={() => !submittingPitch && setPitchDialogOpen(false)}
        fullWidth
        maxWidth="sm"
        slotProps={OPAQUE_DIALOG_SLOT_PROPS}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            pb: 1,
          }}
        >
          <Typography
            sx={{ fontWeight: 800, fontSize: "1.12rem", color: SLATE_INK }}
          >
            Submit Final Pitch
          </Typography>
          <IconButton
            onClick={() => !submittingPitch && setPitchDialogOpen(false)}
            aria-label="Close final pitch dialog"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Box component="form" onSubmit={handleSubmitPitch}>
          <DialogContent sx={{ pt: 1 }}>
            <Typography
              sx={{ fontSize: "0.86rem", color: SLATE_SECONDARY, mb: 2.2 }}
            >
              All 25 answers passed. Confirm the title, track, and short pitch
              for the Gatekeeper Queue.
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Book or Project Title"
                value={pitchTitle}
                onChange={(e) => setPitchTitle(e.target.value)}
                fullWidth
                required
                size="small"
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                select
                label="Track in Books & Projects"
                value={pitchTier}
                onChange={(e) => setPitchTier(e.target.value as CrucibleTier)}
                fullWidth
                size="small"
                slotProps={OPAQUE_SELECT_SLOT_PROPS}
              >
                {CRUCIBLE_TIER_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.singular} ({option.description})
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Pitch Summary"
                value={pitchSummary}
                onChange={(e) => setPitchSummary(e.target.value)}
                fullWidth
                required
                multiline
                minRows={4}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              onClick={() => setPitchDialogOpen(false)}
              disabled={submittingPitch}
              sx={{
                color: SLATE_SECONDARY,
                fontWeight: 700,
                textTransform: "none",
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={submittingPitch}
              sx={{
                bgcolor: FOREST,
                color: "#FFFFFF",
                fontWeight: 800,
                textTransform: "none",
                borderRadius: "10px",
                px: 2.6,
                "&:hover": { bgcolor: FOREST_DEEP },
              }}
            >
              {submittingPitch ? "Sending..." : "Send to Gatekeepers"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Dialog: Gatekeeper Review */}
      <Dialog
        open={Boolean(reviewingItem)}
        onClose={() => !submittingReview && setReviewingItem(null)}
        fullWidth
        maxWidth="sm"
        slotProps={OPAQUE_DIALOG_SLOT_PROPS}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            pb: 1,
          }}
        >
          <Typography
            sx={{ fontWeight: 800, fontSize: "1.12rem", color: SLATE_INK }}
          >
            Gatekeeper Pitch Review
          </Typography>
          <IconButton
            onClick={() => !submittingReview && setReviewingItem(null)}
            aria-label="Close Gatekeeper review dialog"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Box component="form" onSubmit={handleSubmitGatekeeperReview}>
          <DialogContent sx={{ pt: 1 }}>
            {reviewingItem && (
              <Box
                sx={{
                  p: 1.8,
                  mb: 2,
                  borderRadius: "12px",
                  bgcolor: PAPER_GROUND,
                  border: "1px solid rgba(15,23,42,0.08)",
                }}
              >
                <Typography
                  sx={{ fontWeight: 800, fontSize: "0.96rem", color: SLATE_INK }}
                >
                  {reviewingItem.pitch.title}
                </Typography>
                <Typography
                  sx={{ fontSize: "0.84rem", color: SLATE_SECONDARY, mt: 0.4 }}
                >
                  {reviewingItem.pitch.summary}
                </Typography>
              </Box>
            )}

            <Divider sx={{ mb: 2 }} />

            <Stack spacing={2}>
              <TextField
                select
                label="Decision"
                value={reviewVote}
                onChange={(e) =>
                  setReviewVote(e.target.value as "approve" | "reject")
                }
                fullWidth
                size="small"
                slotProps={OPAQUE_SELECT_SLOT_PROPS}
              >
                <MenuItem value="approve">
                  Approve (counts toward auto-graduation)
                </MenuItem>
                <MenuItem value="reject">
                  Reject (request clearer evidence or plan)
                </MenuItem>
              </TextField>

              <TextField
                label="Actionable Feedback"
                placeholder="Tell the team what is strong and what next step matters most."
                value={reviewFeedback}
                onChange={(e) => setReviewFeedback(e.target.value)}
                fullWidth
                required
                multiline
                minRows={4}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              onClick={() => setReviewingItem(null)}
              disabled={submittingReview}
              sx={{
                color: SLATE_SECONDARY,
                fontWeight: 700,
                textTransform: "none",
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={submittingReview}
              sx={{
                bgcolor: reviewVote === "approve" ? FOREST : "#DC2626",
                color: "#FFFFFF",
                fontWeight: 800,
                textTransform: "none",
                borderRadius: "10px",
                px: 2.6,
                "&:hover": {
                  bgcolor: reviewVote === "approve" ? FOREST_DEEP : "#B91C1C",
                },
              }}
            >
              {submittingReview
                ? "Submitting..."
                : reviewVote === "approve"
                  ? "Approve Pitch"
                  : "Submit Rejection"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
