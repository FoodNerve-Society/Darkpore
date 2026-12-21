"use client";

import React, { useMemo, useState } from "react";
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
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  alpha,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import CloseIcon from "@mui/icons-material/Close";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import GroupsIcon from "@mui/icons-material/Groups";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import SendIcon from "@mui/icons-material/Send";
import VerifiedIcon from "@mui/icons-material/Verified";
import WhatshotIcon from "@mui/icons-material/Whatshot";

import {
  CRUCIBLE_LIKE_THRESHOLD,
  CRUCIBLE_TIER_OPTIONS,
  type CrucibleTier,
} from "@/lib/meet/crucibleConstants";
import {
  createDailySparkAdmin,
  createDirectSubgroupAdmin,
  promoteCardToSubgroupAdmin,
  submitDailySparkCard,
  toggleDailySparkCardLike,
  type CrucibleViewer,
  type DailySparkCardItem,
  type DailySparkItem,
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

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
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

export interface DailySparkCruciblePanelProps {
  viewer: CrucibleViewer | null;
  dailySparks: DailySparkItem[];
  getAuthCredentials: () => Promise<{
    idToken: string | null;
    fallbackUid: string | null;
  }>;
  onRefreshOverview: () => Promise<void>;
  onOpenSubgroup: (subgroupId: string) => void;
}

export default function DailySparkCruciblePanel({
  viewer,
  dailySparks,
  getAuthCredentials,
  onRefreshOverview,
  onOpenSubgroup,
}: DailySparkCruciblePanelProps) {
  const [selectedSparkId, setSelectedSparkId] = useState<string | null>(null);

  // Inline response composer state
  const [headline, setHeadline] = useState("");
  const [thesis, setThesis] = useState("");
  const [evidenceNote, setEvidenceNote] = useState("");
  const [submittingCard, setSubmittingCard] = useState(false);

  // Feedback banners
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<{
    text: string;
    subgroupId?: string | null;
  } | null>(null);

  // Like & promote busy tracking
  const [likingCardId, setLikingCardId] = useState<string | null>(null);
  const [promotingCard, setPromotingCard] = useState<DailySparkCardItem | null>(
    null,
  );
  const [promoteTier, setPromoteTier] = useState<CrucibleTier>("initiative");
  const [promotingBusy, setPromotingBusy] = useState(false);

  // Admin: Post Daily Spark modal state
  const [sparkDialogOpen, setSparkDialogOpen] = useState(false);
  const [newSparkQuestion, setNewSparkQuestion] = useState("");
  const [newSparkCategory, setNewSparkCategory] = useState("Food Systems");
  const [newSparkSubcategory, setNewSparkSubcategory] =
    useState("Field Research");
  const [newSparkEra, setNewSparkEra] = useState("Now");
  const [creatingSpark, setCreatingSpark] = useState(false);

  // Admin: Direct Book / Project Subgroup modal state
  const [directSubgroupOpen, setDirectSubgroupOpen] = useState(false);
  const [directTitle, setDirectTitle] = useState("");
  const [directSummary, setDirectSummary] = useState("");
  const [directTier, setDirectTier] = useState<CrucibleTier>("book");
  const [creatingSubgroup, setCreatingSubgroup] = useState(false);

  const activeSpark = useMemo(() => {
    if (dailySparks.length === 0) return null;
    if (selectedSparkId) {
      const match = dailySparks.find((s) => s.id === selectedSparkId);
      if (match) return match;
    }
    return dailySparks[0];
  }, [dailySparks, selectedSparkId]);

  const handleSubmitCard = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeSpark) return;

    setErrorMessage(null);
    setSuccessBanner(null);

    if (headline.trim().length < 3) {
      setErrorMessage("Write a short headline with at least 3 characters.");
      return;
    }
    if (thesis.trim().length < 10) {
      setErrorMessage("Share your core take with at least 10 characters.");
      return;
    }

    setSubmittingCard(true);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await submitDailySparkCard(
        {
          dailySparkId: activeSpark.id,
          headline: headline.trim(),
          thesis: thesis.trim(),
          evidenceNote: evidenceNote.trim() || undefined,
        },
        idToken,
        fallbackUid,
      );

      if (!res.ok) {
        setErrorMessage(res.error || "Could not post your response card.");
        return;
      }

      setHeadline("");
      setThesis("");
      setEvidenceNote("");
      setSuccessBanner({
        text: "Your response is live. At 3 member likes, it opens a Subgroup automatically.",
      });
      await onRefreshOverview();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not post your response.",
      );
    } finally {
      setSubmittingCard(false);
    }
  };

  const handleToggleLike = async (card: DailySparkCardItem) => {
    setErrorMessage(null);
    setSuccessBanner(null);
    setLikingCardId(card.id);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await toggleDailySparkCardLike(card.id, idToken, fallbackUid);
      if (!res.ok) {
        setErrorMessage(res.error || "Could not update your like.");
        return;
      }

      if (res.spawnedSubgroupId && !card.hasSpawnedSubgroup) {
        setSuccessBanner({
          text: `This card hit ${CRUCIBLE_LIKE_THRESHOLD} likes and opened a new Crucible Subgroup.`,
          subgroupId: res.spawnedSubgroupId,
        });
      }
      await onRefreshOverview();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not update like.",
      );
    } finally {
      setLikingCardId(null);
    }
  };

  const handleCreateSpark = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    if (newSparkQuestion.trim().length < 10) {
      setErrorMessage("Write a clear question of at least 10 characters.");
      return;
    }

    setCreatingSpark(true);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await createDailySparkAdmin(
        {
          questionText: newSparkQuestion.trim(),
          category: newSparkCategory.trim() || "Food Systems",
          subcategory: newSparkSubcategory.trim() || "Field Research",
          era: newSparkEra.trim() || undefined,
        },
        idToken,
        fallbackUid,
      );

      if (!res.ok) {
        setErrorMessage(res.error || "Could not post Daily Spark.");
        return;
      }

      setSparkDialogOpen(false);
      setNewSparkQuestion("");
      if (res.spark?.id) {
        setSelectedSparkId(res.spark.id);
      }
      setSuccessBanner({ text: "New Daily Spark question posted." });
      await onRefreshOverview();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not post Daily Spark.",
      );
    } finally {
      setCreatingSpark(false);
    }
  };

  const handleCreateDirectSubgroup = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    if (directTitle.trim().length < 3) {
      setErrorMessage("Add a Subgroup title with at least 3 characters.");
      return;
    }
    if (directSummary.trim().length < 10) {
      setErrorMessage("Add a short summary with at least 10 characters.");
      return;
    }

    setCreatingSubgroup(true);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await createDirectSubgroupAdmin(
        {
          title: directTitle.trim(),
          summary: directSummary.trim(),
          proposedTier: directTier,
        },
        idToken,
        fallbackUid,
      );

      if (!res.ok || !res.subgroupId) {
        setErrorMessage(res.error || "Could not create Subgroup.");
        return;
      }

      setDirectSubgroupOpen(false);
      setDirectTitle("");
      setDirectSummary("");
      setDirectTier("book");
      await onRefreshOverview();
      onOpenSubgroup(res.subgroupId);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not create Subgroup.",
      );
    } finally {
      setCreatingSubgroup(false);
    }
  };

  const handleConfirmPromote = async () => {
    if (!promotingCard) return;
    setErrorMessage(null);
    setPromotingBusy(true);
    try {
      const { idToken, fallbackUid } = await getAuthCredentials();
      const res = await promoteCardToSubgroupAdmin(
        promotingCard.id,
        promoteTier,
        idToken,
        fallbackUid,
      );
      if (!res.ok || !res.subgroupId) {
        setErrorMessage(res.error || "Could not promote this card.");
        return;
      }

      const targetId = res.subgroupId;
      setPromotingCard(null);
      await onRefreshOverview();
      onOpenSubgroup(targetId);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not promote this card.",
      );
    } finally {
      setPromotingBusy(false);
    }
  };

  return (
    <Box
      sx={{
        p: { xs: 2, md: 3.5 },
        maxWidth: 1180,
        mx: "auto",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* Admin Toolbar (Strictly Admin Only) */}
      {viewer?.isAdmin && (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2.5,
            borderRadius: "16px",
            bgcolor: "#FFFFFF",
            border: `1px solid ${FOREST_BORDER}`,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
            <VerifiedIcon sx={{ color: FOREST, fontSize: 20 }} />
            <Box>
              <Typography
                sx={{ fontWeight: 800, fontSize: "0.9rem", color: SLATE_INK }}
              >
                Society Admin Controls
              </Typography>
              <Typography sx={{ fontSize: "0.78rem", color: SLATE_SECONDARY }}>
                Post a new Daily Spark question or open a Book or Project
                Subgroup right away.
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: "flex", gap: 1.2, flexWrap: "wrap" }}>
            <Button
              variant="outlined"
              startIcon={<AutoAwesomeIcon />}
              onClick={() => setSparkDialogOpen(true)}
              sx={{
                borderColor: FOREST,
                color: FOREST,
                fontWeight: 700,
                textTransform: "none",
                borderRadius: "10px",
                px: 2,
                "&:hover": { bgcolor: FOREST_WASH, borderColor: FOREST_DEEP },
              }}
            >
              Post Daily Spark
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setDirectSubgroupOpen(true)}
              sx={{
                bgcolor: FOREST,
                color: "#FFFFFF",
                fontWeight: 700,
                textTransform: "none",
                borderRadius: "10px",
                px: 2,
                "&:hover": { bgcolor: FOREST_DEEP },
              }}
            >
              Start Book / Project Subgroup
            </Button>
          </Box>
        </Paper>
      )}

      {/* Alerts */}
      {errorMessage && (
        <Alert
          severity="error"
          onClose={() => setErrorMessage(null)}
          sx={{ mb: 2, borderRadius: "12px" }}
        >
          {errorMessage}
        </Alert>
      )}

      {successBanner && (
        <Alert
          severity="success"
          onClose={() => setSuccessBanner(null)}
          action={
            successBanner.subgroupId ? (
              <Button
                color="inherit"
                size="small"
                endIcon={<ArrowForwardIcon />}
                onClick={() => {
                  const id = successBanner.subgroupId;
                  if (id) onOpenSubgroup(id);
                }}
                sx={{ fontWeight: 800, textTransform: "none" }}
              >
                Open Subgroup
              </Button>
            ) : undefined
          }
          sx={{ mb: 2, borderRadius: "12px" }}
        >
          {successBanner.text}
        </Alert>
      )}

      {/* Today's Daily Spark Hero Card */}
      {activeSpark ? (
        <Box
          sx={{
            borderRadius: "22px",
            background: `linear-gradient(135deg, ${FOREST_DEEP} 0%, ${FOREST} 68%, #2E7D32 100%)`,
            color: "#FFFFFF",
            p: { xs: 2.5, md: 4 },
            mb: 3,
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.5,
              mb: 2,
            }}
          >
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
              <Chip
                icon={<WhatshotIcon sx={{ color: "#FDE68A !important" }} />}
                label="Today's Daily Spark"
                size="small"
                sx={{
                  bgcolor: alpha("#FFFFFF", 0.16),
                  color: "#FFFFFF",
                  fontWeight: 800,
                  fontSize: "0.75rem",
                  border: `1px solid ${alpha("#FFFFFF", 0.25)}`,
                }}
              />
              <Chip
                label={activeSpark.category}
                size="small"
                sx={{
                  bgcolor: alpha("#FFFFFF", 0.12),
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: "0.74rem",
                }}
              />
              {activeSpark.subcategory && (
                <Chip
                  label={activeSpark.subcategory}
                  size="small"
                  sx={{
                    bgcolor: alpha("#FFFFFF", 0.12),
                    color: "#FFFFFF",
                    fontWeight: 600,
                    fontSize: "0.74rem",
                  }}
                />
              )}
            </Box>

            <Typography
              sx={{
                fontSize: "0.8rem",
                fontWeight: 700,
                color: alpha("#FFFFFF", 0.85),
              }}
            >
              {formatShortDate(activeSpark.scheduledDate)} |{" "}
              {activeSpark.cards.length}{" "}
              {activeSpark.cards.length === 1 ? "response" : "responses"}
            </Typography>
          </Box>

          <Typography
            variant="h5"
            sx={{
              fontWeight: 900,
              fontSize: { xs: "1.3rem", md: "1.75rem" },
              lineHeight: 1.32,
              letterSpacing: "-0.02em",
              maxWidth: "52ch",
              mb: 1.5,
            }}
          >
            {activeSpark.questionText}
          </Typography>

          <Typography
            sx={{
              fontSize: "0.9rem",
              color: alpha("#FFFFFF", 0.9),
              maxWidth: "64ch",
              lineHeight: 1.55,
            }}
          >
            Share your answer below. When {CRUCIBLE_LIKE_THRESHOLD} members like
            a card, it turns into a Subgroup for the 25-Question Crucible.
          </Typography>

          {/* Recent Daily Sparks Switcher */}
          {dailySparks.length > 1 && (
            <Box
              sx={{
                mt: 2.5,
                pt: 2,
                borderTop: `1px solid ${alpha("#FFFFFF", 0.18)}`,
              }}
            >
              <Typography
                sx={{
                  fontSize: "0.76rem",
                  fontWeight: 700,
                  color: alpha("#FFFFFF", 0.8),
                  mb: 1,
                }}
              >
                Recent Daily Sparks
              </Typography>
              <Box
                sx={{
                  display: "flex",
                  gap: 1,
                  overflowX: "auto",
                  pb: 0.5,
                  "&::-webkit-scrollbar": { display: "none" },
                }}
              >
                {dailySparks.map((spark, index) => {
                  const isSelected = spark.id === activeSpark.id;
                  return (
                    <Chip
                      key={spark.id}
                      label={`${index === 0 ? "Latest" : formatShortDate(spark.scheduledDate)}: ${spark.category} (${spark.cards.length})`}
                      onClick={() => setSelectedSparkId(spark.id)}
                      sx={{
                        flexShrink: 0,
                        fontWeight: 700,
                        fontSize: "0.76rem",
                        borderRadius: "10px",
                        ...(isSelected
                          ? {
                              bgcolor: "#FFFFFF",
                              color: FOREST_DEEP,
                            }
                          : {
                              bgcolor: alpha("#FFFFFF", 0.14),
                              color: "#FFFFFF",
                              border: `1px solid ${alpha("#FFFFFF", 0.24)}`,
                              "&:hover": { bgcolor: alpha("#FFFFFF", 0.24) },
                            }),
                      }}
                    />
                  );
                })}
              </Box>
            </Box>
          )}
        </Box>
      ) : (
        <Paper
          elevation={0}
          sx={{
            p: 4,
            mb: 3,
            textAlign: "center",
            borderRadius: "18px",
            bgcolor: "#FFFFFF",
            border: "1px solid rgba(15,23,42,0.08)",
          }}
        >
          <Typography sx={{ fontWeight: 800, color: SLATE_INK, mb: 0.6 }}>
            No Daily Spark posted yet
          </Typography>
          <Typography sx={{ fontSize: "0.88rem", color: SLATE_SECONDARY }}>
            Check back soon for the next fellowship question.
          </Typography>
        </Paper>
      )}

      {/* Inline Response Card Composer */}
      {activeSpark && (
        <Paper
          component="form"
          onSubmit={handleSubmitCard}
          elevation={0}
          sx={{
            p: { xs: 2.2, md: 3 },
            mb: 3.5,
            borderRadius: "18px",
            bgcolor: "#FFFFFF",
            border: "1px solid rgba(15,23,42,0.08)",
          }}
        >
          <Typography
            sx={{
              fontWeight: 800,
              fontSize: "1.05rem",
              color: SLATE_INK,
              mb: 0.4,
            }}
          >
            Add your response card
          </Typography>
          <Typography
            sx={{ fontSize: "0.84rem", color: SLATE_SECONDARY, mb: 2 }}
          >
            Keep it clear and grounded in real life. Other members can like it
            to start a Subgroup with you.
          </Typography>

          <Stack spacing={2}>
            <TextField
              label="Headline"
              placeholder="Example: Cold-room sharing cuts tomato loss at Mile 12"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              fullWidth
              required
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
              label="Your Core Take"
              placeholder="Explain what happens today and the simple fix our fellowship should test."
              value={thesis}
              onChange={(e) => setThesis(e.target.value)}
              fullWidth
              required
              multiline
              minRows={3}
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
              label="Field Proof or Source (optional)"
              placeholder="Add a real place, number, farm visit, or source that backs up your take."
              value={evidenceNote}
              onChange={(e) => setEvidenceNote(e.target.value)}
              fullWidth
              multiline
              minRows={2}
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1.5,
              }}
            >
              <Typography sx={{ fontSize: "0.78rem", color: SLATE_MUTED }}>
                {CRUCIBLE_LIKE_THRESHOLD} unique member likes open a 25-Question
                Crucible Subgroup.
              </Typography>
              <Button
                type="submit"
                variant="contained"
                disabled={submittingCard}
                startIcon={
                  submittingCard ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <SendIcon />
                  )
                }
                sx={{
                  bgcolor: FOREST,
                  color: "#FFFFFF",
                  fontWeight: 700,
                  textTransform: "none",
                  borderRadius: "10px",
                  px: 2.8,
                  py: 1,
                  "&:hover": { bgcolor: FOREST_DEEP },
                }}
              >
                {submittingCard ? "Posting..." : "Post Response Card"}
              </Button>
            </Box>
          </Stack>
        </Paper>
      )}

      {/* Response Cards Section */}
      {activeSpark && (
        <Box>
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
              mb: 2,
            }}
          >
            <Typography
              variant="h6"
              sx={{ fontWeight: 800, fontSize: "1.08rem", color: SLATE_INK }}
            >
              Fellowship Responses ({activeSpark.cards.length})
            </Typography>
            <Typography sx={{ fontSize: "0.8rem", color: SLATE_MUTED }}>
              Sorted by most likes first
            </Typography>
          </Box>

          {activeSpark.cards.length === 0 ? (
            <Paper
              elevation={0}
              sx={{
                p: 4,
                textAlign: "center",
                borderRadius: "18px",
                bgcolor: "#FFFFFF",
                border: "1px solid rgba(15,23,42,0.08)",
              }}
            >
              <Typography sx={{ fontWeight: 800, color: SLATE_INK, mb: 0.5 }}>
                Be the first to answer today
              </Typography>
              <Typography sx={{ fontSize: "0.86rem", color: SLATE_SECONDARY }}>
                Post your core take above so members can react and form the
                first Subgroup.
              </Typography>
            </Paper>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                gap: 2.5,
              }}
            >
              {activeSpark.cards.map((card) => {
                const progressPercent = Math.min(
                  100,
                  Math.round((card.likes / CRUCIBLE_LIKE_THRESHOLD) * 100),
                );
                const isLiking = likingCardId === card.id;

                return (
                  <Paper
                    key={card.id}
                    elevation={0}
                    sx={{
                      p: 2.5,
                      borderRadius: "18px",
                      bgcolor: "#FFFFFF",
                      border: card.hasSpawnedSubgroup
                        ? `1.5px solid ${FOREST_BORDER}`
                        : "1px solid rgba(15,23,42,0.08)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 1.5,
                    }}
                  >
                    {/* Author Row */}
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1.2,
                          minWidth: 0,
                        }}
                      >
                        <Avatar
                          src={card.authorAvatarUrl || undefined}
                          sx={{
                            width: 36,
                            height: 36,
                            bgcolor: FOREST_WASH,
                            color: FOREST_DEEP,
                            fontWeight: 800,
                            fontSize: "0.8rem",
                          }}
                        >
                          {getInitials(card.authorName)}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            sx={{
                              fontWeight: 700,
                              fontSize: "0.88rem",
                              color: SLATE_INK,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {card.authorName}
                          </Typography>
                          <Typography
                            sx={{ fontSize: "0.74rem", color: SLATE_MUTED }}
                          >
                            Rank {card.authorRank} |{" "}
                            {formatShortDate(card.createdAt)}
                          </Typography>
                        </Box>
                      </Box>

                      {card.hasSpawnedSubgroup && (
                        <Chip
                          icon={<GroupsIcon sx={{ fontSize: 15 }} />}
                          label="Subgroup Active"
                          size="small"
                          sx={{
                            bgcolor: FOREST_WASH,
                            color: FOREST_DEEP,
                            border: `1px solid ${FOREST_BORDER}`,
                            fontWeight: 800,
                            fontSize: "0.7rem",
                            height: 24,
                          }}
                        />
                      )}
                    </Box>

                    {/* Content */}
                    <Box sx={{ flex: 1 }}>
                      <Typography
                        sx={{
                          fontWeight: 800,
                          fontSize: "1.02rem",
                          color: SLATE_INK,
                          lineHeight: 1.35,
                          mb: 0.8,
                        }}
                      >
                        {card.headline}
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: "0.88rem",
                          color: SLATE_SECONDARY,
                          lineHeight: 1.6,
                          whiteSpace: "pre-line",
                        }}
                      >
                        {card.thesis}
                      </Typography>

                      {card.evidenceNote && (
                        <Box
                          sx={{
                            mt: 1.5,
                            p: 1.4,
                            borderRadius: "10px",
                            bgcolor: PAPER_GROUND,
                            border: "1px solid rgba(15,23,42,0.07)",
                          }}
                        >
                          <Typography
                            sx={{
                              fontSize: "0.72rem",
                              fontWeight: 800,
                              color: SLATE_MUTED,
                              mb: 0.3,
                            }}
                          >
                            Field proof or source
                          </Typography>
                          <Typography
                            sx={{
                              fontSize: "0.82rem",
                              color: SLATE_INK,
                              lineHeight: 1.5,
                            }}
                          >
                            {card.evidenceNote}
                          </Typography>
                        </Box>
                      )}
                    </Box>

                    {/* Threshold Progress */}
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
                            fontSize: "0.76rem",
                            fontWeight: 700,
                            color: card.hasSpawnedSubgroup
                              ? FOREST_DEEP
                              : SLATE_SECONDARY,
                          }}
                        >
                          {card.hasSpawnedSubgroup
                            ? "Ready in 25-Question Crucible"
                            : `${card.likes} / ${CRUCIBLE_LIKE_THRESHOLD} likes to start a Subgroup`}
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: "0.74rem",
                            fontWeight: 800,
                            color: FOREST,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {card.hasSpawnedSubgroup
                            ? "100%"
                            : `${progressPercent}%`}
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={card.hasSpawnedSubgroup ? 100 : progressPercent}
                        sx={{
                          height: 7,
                          borderRadius: 4,
                          bgcolor: "#E2E8F0",
                          "& .MuiLinearProgress-bar": {
                            borderRadius: 4,
                            bgcolor: card.hasSpawnedSubgroup
                              ? FOREST
                              : "#16A34A",
                          },
                        }}
                      />
                    </Box>

                    {/* Actions Row */}
                    <Box
                      sx={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                        pt: 1.2,
                        borderTop: "1px solid rgba(15,23,42,0.06)",
                      }}
                    >
                      <Button
                        size="small"
                        variant={card.viewerHasLiked ? "contained" : "outlined"}
                        disabled={isLiking}
                        startIcon={
                          card.viewerHasLiked ? (
                            <FavoriteIcon sx={{ fontSize: 16 }} />
                          ) : (
                            <FavoriteBorderIcon sx={{ fontSize: 16 }} />
                          )
                        }
                        onClick={() => handleToggleLike(card)}
                        sx={{
                          textTransform: "none",
                          fontWeight: 700,
                          borderRadius: "10px",
                          px: 1.8,
                          ...(card.viewerHasLiked
                            ? {
                                bgcolor: "#DC2626",
                                color: "#FFFFFF",
                                "&:hover": { bgcolor: "#B91C1C" },
                              }
                            : {
                                borderColor: "rgba(15,23,42,0.16)",
                                color: SLATE_INK,
                                "&:hover": {
                                  borderColor: "#DC2626",
                                  color: "#DC2626",
                                  bgcolor: "#FEF2F2",
                                },
                              }),
                        }}
                      >
                        {card.viewerHasLiked ? "Liked" : "Like"} ({card.likes})
                      </Button>

                      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                        {card.hasSpawnedSubgroup && card.subgroupId && (
                          <Button
                            size="small"
                            variant="contained"
                            endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
                            onClick={() => {
                              if (card.subgroupId) {
                                onOpenSubgroup(card.subgroupId);
                              }
                            }}
                            sx={{
                              bgcolor: FOREST,
                              color: "#FFFFFF",
                              fontWeight: 700,
                              textTransform: "none",
                              borderRadius: "10px",
                              px: 1.8,
                              "&:hover": { bgcolor: FOREST_DEEP },
                            }}
                          >
                            Open Subgroup
                          </Button>
                        )}

                        {viewer?.isAdmin && !card.hasSpawnedSubgroup && (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<RocketLaunchIcon sx={{ fontSize: 15 }} />}
                            onClick={() => {
                              setPromotingCard(card);
                              setPromoteTier("initiative");
                            }}
                            sx={{
                              borderColor: FOREST,
                              color: FOREST,
                              fontWeight: 700,
                              textTransform: "none",
                              borderRadius: "10px",
                              px: 1.6,
                              "&:hover": { bgcolor: FOREST_WASH },
                            }}
                          >
                            Promote to Subgroup
                          </Button>
                        )}
                      </Box>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          )}
        </Box>
      )}

      {/* Admin Dialog 1: Post Daily Spark */}
      <Dialog
        open={sparkDialogOpen}
        onClose={() => !creatingSpark && setSparkDialogOpen(false)}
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
          <Typography sx={{ fontWeight: 800, fontSize: "1.12rem", color: SLATE_INK }}>
            Post a Daily Spark question
          </Typography>
          <IconButton
            onClick={() => !creatingSpark && setSparkDialogOpen(false)}
            aria-label="Close Daily Spark dialog"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Box component="form" onSubmit={handleCreateSpark}>
          <DialogContent sx={{ pt: 1 }}>
            <Typography sx={{ fontSize: "0.86rem", color: SLATE_SECONDARY, mb: 2.2 }}>
              Ask one clear question about food, farming, or local work. Members
              will post answers and vote to start Subgroups.
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Daily Spark Question"
                placeholder="Which local storage gap wastes the most food each month, and what small pilot should we test?"
                value={newSparkQuestion}
                onChange={(e) => setNewSparkQuestion(e.target.value)}
                fullWidth
                required
                multiline
                minRows={3}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  gap: 2,
                }}
              >
                <TextField
                  label="Category"
                  value={newSparkCategory}
                  onChange={(e) => setNewSparkCategory(e.target.value)}
                  fullWidth
                  size="small"
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <TextField
                  label="Subcategory"
                  value={newSparkSubcategory}
                  onChange={(e) => setNewSparkSubcategory(e.target.value)}
                  fullWidth
                  size="small"
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Box>
              <TextField
                label="Focus Timeframe (optional)"
                placeholder="Now, Next 90 Days, or Historical"
                value={newSparkEra}
                onChange={(e) => setNewSparkEra(e.target.value)}
                fullWidth
                size="small"
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              onClick={() => setSparkDialogOpen(false)}
              disabled={creatingSpark}
              sx={{ color: SLATE_SECONDARY, fontWeight: 700, textTransform: "none" }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={creatingSpark}
              sx={{
                bgcolor: FOREST,
                color: "#FFFFFF",
                fontWeight: 700,
                textTransform: "none",
                borderRadius: "10px",
                px: 2.5,
                "&:hover": { bgcolor: FOREST_DEEP },
              }}
            >
              {creatingSpark ? "Posting..." : "Publish Daily Spark"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Admin Dialog 2: Start Direct Book / Project Subgroup */}
      <Dialog
        open={directSubgroupOpen}
        onClose={() => !creatingSubgroup && setDirectSubgroupOpen(false)}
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
          <Typography sx={{ fontWeight: 800, fontSize: "1.12rem", color: SLATE_INK }}>
            Start a Book or Project Subgroup
          </Typography>
          <IconButton
            onClick={() => !creatingSubgroup && setDirectSubgroupOpen(false)}
            aria-label="Close direct subgroup dialog"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Box component="form" onSubmit={handleCreateDirectSubgroup}>
          <DialogContent sx={{ pt: 1 }}>
            <Typography sx={{ fontSize: "0.86rem", color: SLATE_SECONDARY, mb: 2.2 }}>
              Open a Subgroup directly with all 25 Crucible questions ready for
              members to join and test.
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Subgroup Title"
                placeholder="Example: Cassava Flour Mill Field Guide"
                value={directTitle}
                onChange={(e) => setDirectTitle(e.target.value)}
                fullWidth
                required
                size="small"
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                select
                label="Target Track"
                value={directTier}
                onChange={(e) => setDirectTier(e.target.value as CrucibleTier)}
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
                label="Short Summary"
                placeholder="Explain what this book or project aims to prove or build."
                value={directSummary}
                onChange={(e) => setDirectSummary(e.target.value)}
                fullWidth
                required
                multiline
                minRows={3}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              onClick={() => setDirectSubgroupOpen(false)}
              disabled={creatingSubgroup}
              sx={{ color: SLATE_SECONDARY, fontWeight: 700, textTransform: "none" }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={creatingSubgroup}
              sx={{
                bgcolor: FOREST,
                color: "#FFFFFF",
                fontWeight: 700,
                textTransform: "none",
                borderRadius: "10px",
                px: 2.5,
                "&:hover": { bgcolor: FOREST_DEEP },
              }}
            >
              {creatingSubgroup ? "Creating..." : "Create Subgroup"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Admin Dialog 3: Promote Card to Subgroup */}
      <Dialog
        open={Boolean(promotingCard)}
        onClose={() => !promotingBusy && setPromotingCard(null)}
        fullWidth
        maxWidth="xs"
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
          <Typography sx={{ fontWeight: 800, fontSize: "1.08rem", color: SLATE_INK }}>
            Promote card to Subgroup
          </Typography>
          <IconButton
            onClick={() => !promotingBusy && setPromotingCard(null)}
            aria-label="Close promote dialog"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          {promotingCard && (
            <Box
              sx={{
                p: 1.6,
                mb: 2,
                borderRadius: "12px",
                bgcolor: OCHRE_BG,
                color: OCHRE_TEXT,
              }}
            >
              <Typography sx={{ fontWeight: 800, fontSize: "0.9rem" }}>
                {promotingCard.headline}
              </Typography>
              <Typography sx={{ fontSize: "0.78rem", mt: 0.4 }}>
                By {promotingCard.authorName}
              </Typography>
            </Box>
          )}
          <TextField
            select
            label="Target Track"
            value={promoteTier}
            onChange={(e) => setPromoteTier(e.target.value as CrucibleTier)}
            fullWidth
            size="small"
            slotProps={OPAQUE_SELECT_SLOT_PROPS}
          >
            {CRUCIBLE_TIER_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.singular}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setPromotingCard(null)}
            disabled={promotingBusy}
            sx={{ color: SLATE_SECONDARY, fontWeight: 700, textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={promotingBusy}
            onClick={handleConfirmPromote}
            sx={{
              bgcolor: FOREST,
              color: "#FFFFFF",
              fontWeight: 700,
              textTransform: "none",
              borderRadius: "10px",
              px: 2.4,
              "&:hover": { bgcolor: FOREST_DEEP },
            }}
          >
            {promotingBusy ? "Promoting..." : "Promote Now"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
