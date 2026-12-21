"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  InputBase,
  Paper,
  Skeleton,
  Stack,
  Typography,
  alpha,
} from "@mui/material";
import BusinessIcon from "@mui/icons-material/Business";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import MessageIcon from "@mui/icons-material/Message";
import SearchIcon from "@mui/icons-material/Search";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import TuneIcon from "@mui/icons-material/Tune";
import VerifiedIcon from "@mui/icons-material/Verified";
import WhatshotOutlinedIcon from "@mui/icons-material/WhatshotOutlined";

import FlipContainer from "../components/shared/FlipContainer";
import { useSociety } from "@/context/SocietyContext";
import { auth } from "@/lib/firebase/client";
import { searchRolodex } from "@/lib/actions/meet";
import { initiateConversation } from "@/lib/actions/chat";
import {
  getMeetCrucibleOverview,
  type MeetCrucibleOverviewResult,
} from "@/lib/actions/crucible";

import RolodexSearchBarFront from "./components/RolodexSearchBar";
import ChatInterface from "./components/chat/ChatInterface";
import DailySparkCruciblePanel from "./components/DailySparkCruciblePanel";
import SubgroupsCruciblePanel from "./components/SubgroupsCruciblePanel";

type MeetTab = "crucible" | "subgroups" | "messages";

interface RolodexUserResult {
  id: string;
  firebaseUid?: string;
  name: string;
  role: string;
  avatarUrl?: string | null;
  rank: number;
  verified?: boolean | number;
  specialization?: string | null;
}

interface RolodexOrgResult {
  id: string;
  name: string;
  slug?: string;
  verified?: boolean | number;
  rank: number;
}

const PAPER_GROUND = "#FAFBF9";
const SLATE_INK = "#0F172A";
const SLATE_SECONDARY = "#475569";
const FOREST = "#1B5E20";
const FOREST_DEEP = "#064E3B";
const FOREST_WASH = "#ECFDF5";
const INDIGO = "#4F46E5";

const sharedPaperSx = {
  flex: 1,
  m: { xs: 1, md: 2 },
  minHeight: 0,
  height: { xs: "calc(100% - 16px)", md: "calc(100% - 32px)" },
  bgcolor: PAPER_GROUND,
  borderRadius: 4,
  border: "1px solid rgba(15,23,42,0.06)",
  boxShadow: {
    xs: "0 8px 32px rgba(0,0,0,0.06)",
    md: "0 10px 40px rgba(0,0,0,0.04)",
  },
  overflow: "hidden",
  boxSizing: "border-box",
  display: "flex",
  flexDirection: "column",
};

function parseMeetTab(raw: string | null): MeetTab {
  if (raw === "subgroups" || raw === "messages" || raw === "crucible") {
    return raw;
  }
  return "crucible";
}

// ============================================================
// THE BACK CANVAS (Rolodex Search Results)
// ============================================================
function SearchResultsCanvas({
  onClear,
  isActive,
  onStartChat,
}: {
  onClear: () => void;
  isActive: boolean;
  onStartChat: (targetUid: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [results, setResults] = useState<{
    users: RolodexUserResult[];
    orgs: RolodexOrgResult[];
  }>({ users: [], orgs: [] });
  const [loading, setLoading] = useState(false);

  const filterOptions = [
    "Verified",
    "Rank 4+",
    "Investors",
    "Local (Lagos)",
    "Online Now",
  ];

  useEffect(() => {
    if (!isActive) return;
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 350);
    return () => clearTimeout(focusTimer);
  }, [isActive]);

  useEffect(() => {
    if (!isActive) return;
    const trimmed = search.trim();
    if (!trimmed) return;

    let cancelled = false;
    const timeoutId = setTimeout(async () => {
      setLoading(true);
      try {
        const res = (await searchRolodex(trimmed, activeFilters)) as {
          users: RolodexUserResult[];
          orgs: RolodexOrgResult[];
        };
        if (!cancelled) {
          setResults({
            users: Array.isArray(res.users) ? res.users : [],
            orgs: Array.isArray(res.orgs) ? res.orgs : [],
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [search, activeFilters, isActive]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (!value.trim()) {
      setResults({ users: [], orgs: [] });
      setLoading(false);
    }
  };

  const toggleFilter = (filter: string) => {
    setActiveFilters((prev) =>
      prev.includes(filter)
        ? prev.filter((f) => f !== filter)
        : [...prev, filter],
    );
  };

  return (
    <Paper elevation={0} sx={{ ...sharedPaperSx, bgcolor: "#FFFFFF" }}>
      <Box
        sx={{
          p: { xs: 2.5, md: 3.5 },
          borderBottom: "1px solid rgba(15,23,42,0.06)",
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            mb: 2.5,
          }}
        >
          <Box>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 900,
                letterSpacing: -0.5,
                color: SLATE_INK,
                mb: 0.4,
              }}
            >
              Global Rolodex
            </Typography>
            <Typography
              sx={{
                color: SLATE_SECONDARY,
                fontSize: "0.88rem",
                fontWeight: 500,
              }}
            >
              Search the directory to find members and start a direct message.
            </Typography>
          </Box>
          <Button
            startIcon={<SearchOffIcon />}
            onClick={onClear}
            sx={{
              color: SLATE_SECONDARY,
              textTransform: "none",
              fontWeight: 700,
              bgcolor: "rgba(15,23,42,0.05)",
              borderRadius: "20px",
              px: 2,
              "&:hover": { bgcolor: "rgba(15,23,42,0.09)" },
            }}
          >
            Close
          </Button>
        </Box>

        <Box sx={{ width: "100%" }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              bgcolor: "rgba(15,23,42,0.03)",
              borderRadius: "14px",
              px: 2,
              py: 0.9,
              border: `1px solid ${alpha(INDIGO, 0.3)}`,
            }}
          >
            <SearchIcon sx={{ color: INDIGO, mr: 1.5 }} />
            <InputBase
              inputRef={inputRef}
              placeholder="Search the Rolodex (Names, Roles, Companies)..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              sx={{
                flex: 1,
                fontSize: "1rem",
                fontWeight: 500,
                "& input::placeholder": {
                  color: "text.secondary",
                  opacity: 0.75,
                },
              }}
            />
            {loading && <CircularProgress size={20} sx={{ color: INDIGO }} />}
            <IconButton
              aria-label="Rolodex filters"
              sx={{
                ml: 1,
                bgcolor: alpha(INDIGO, 0.1),
                color: INDIGO,
                "&:hover": { bgcolor: alpha(INDIGO, 0.2) },
              }}
            >
              <TuneIcon />
            </IconButton>
          </Box>

          <Box
            sx={{
              display: "flex",
              gap: 1,
              mt: 1.8,
              overflowX: "auto",
              pb: 0.5,
              "&::-webkit-scrollbar": { display: "none" },
            }}
          >
            {filterOptions.map((filter) => (
              <Chip
                key={filter}
                label={filter}
                onClick={() => toggleFilter(filter)}
                sx={{
                  flexShrink: 0,
                  fontWeight: 600,
                  fontSize: "0.8rem",
                  borderRadius: "8px",
                  bgcolor: activeFilters.includes(filter)
                    ? INDIGO
                    : "rgba(15,23,42,0.05)",
                  color: activeFilters.includes(filter)
                    ? "#FFFFFF"
                    : SLATE_SECONDARY,
                  border: "none",
                  "&:hover": {
                    bgcolor: activeFilters.includes(filter)
                      ? "#4338CA"
                      : "rgba(15,23,42,0.09)",
                  },
                }}
              />
            ))}
          </Box>
        </Box>
      </Box>

      {/* Results List */}
      <Box
        sx={{
          flex: 1,
          p: { xs: 2, md: 3.5 },
          display: "flex",
          flexDirection: "column",
          bgcolor: PAPER_GROUND,
          overflowY: "auto",
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        {search.trim().length > 0 ? (
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
              People ({results.users.length})
            </Typography>
            <Stack spacing={1.5} sx={{ mb: 4 }}>
              {results.users.map((u) => (
                <Box
                  key={u.id}
                  sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 2,
                    p: 2,
                    bgcolor: "#FFFFFF",
                    borderRadius: 3,
                    border: "1px solid rgba(15,23,42,0.07)",
                  }}
                >
                  <Avatar
                    src={u.avatarUrl || undefined}
                    sx={{
                      width: 44,
                      height: 44,
                      bgcolor: "#E2E8F0",
                      color: SLATE_INK,
                      fontWeight: 700,
                    }}
                  >
                    {u.name?.[0]}
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 160 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      {u.name}{" "}
                      {u.verified ? (
                        <VerifiedIcon
                          sx={{
                            fontSize: 16,
                            color: INDIGO,
                            verticalAlign: "middle",
                            ml: 0.4,
                          }}
                        />
                      ) : null}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {u.role} | Rank {u.rank}
                      {u.specialization ? ` | ${u.specialization}` : ""}
                    </Typography>
                  </Box>
                  <Button
                    variant="outlined"
                    startIcon={<MessageIcon />}
                    onClick={() => onStartChat(u.firebaseUid || u.id)}
                    sx={{
                      borderRadius: 2.5,
                      textTransform: "none",
                      fontWeight: 700,
                      borderColor: "rgba(15,23,42,0.16)",
                      color: SLATE_INK,
                    }}
                  >
                    Message (-100 NP)
                  </Button>
                </Box>
              ))}
              {results.users.length === 0 && !loading && (
                <Typography variant="body2" color="text.secondary">
                  No users found.
                </Typography>
              )}
            </Stack>

            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
              Organizations ({results.orgs.length})
            </Typography>
            <Stack spacing={1.5}>
              {results.orgs.map((org) => (
                <Box
                  key={org.id}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                    p: 2,
                    bgcolor: "#FFFFFF",
                    borderRadius: 3,
                    border: "1px solid rgba(15,23,42,0.07)",
                  }}
                >
                  <Avatar
                    sx={{
                      width: 44,
                      height: 44,
                      bgcolor: alpha(INDIGO, 0.1),
                      color: INDIGO,
                    }}
                  >
                    <BusinessIcon />
                  </Avatar>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      {org.name}{" "}
                      {org.verified ? (
                        <VerifiedIcon
                          sx={{
                            fontSize: 16,
                            color: INDIGO,
                            verticalAlign: "middle",
                            ml: 0.4,
                          }}
                        />
                      ) : null}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Organization | Rank {org.rank}
                    </Typography>
                  </Box>
                </Box>
              ))}
              {results.orgs.length === 0 && !loading && (
                <Typography variant="body2" color="text.secondary">
                  No organizations found.
                </Typography>
              )}
            </Stack>
          </Box>
        ) : (
          <Box sx={{ textAlign: "center", mt: 8 }}>
            <SearchIcon sx={{ fontSize: 58, color: "text.disabled", mb: 1.5 }} />
            <Typography
              variant="h6"
              sx={{ fontWeight: 800, color: SLATE_SECONDARY, mb: 0.8 }}
            >
              Start typing to search
            </Typography>
            <Typography variant="body2" color="text.disabled">
              Search by name, role, university, or organization to connect with
              fellows.
            </Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
}

// ============================================================
// INNER 3-TAB MEET & CRUCIBLE HUB
// ============================================================
function MeetHubContent() {
  const { user, profile, loading: authLoading } = useSociety();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<MeetTab>(() =>
    parseMeetTab(searchParams.get("tab")),
  );
  const [selectedSubgroupId, setSelectedSubgroupId] = useState<string | null>(
    null,
  );

  // Rolodex & Chat state
  const [isFlipped, setIsFlipped] = useState(false);
  const [activeChatId, setActiveChatId] = useState<string | undefined>(
    undefined,
  );
  const [isStartingChat, setIsStartingChat] = useState(false);

  // Crucible Overview Data
  const [overview, setOverview] = useState<MeetCrucibleOverviewResult | null>(
    null,
  );
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const fallbackUid = profile?.uid ?? user?.uid ?? null;

  const getAuthCredentials = useCallback(async () => {
    const idToken =
      (await auth.currentUser?.getIdToken()) ??
      (await user?.getIdToken()) ??
      null;
    return { idToken, fallbackUid };
  }, [fallbackUid, user]);

  const fetchOverview = useCallback(async () => {
    const { idToken, fallbackUid: uid } = await getAuthCredentials();
    return getMeetCrucibleOverview(idToken, uid);
  }, [getAuthCredentials]);

  const refreshOverview = useCallback(async () => {
    try {
      const res = await fetchOverview();
      if (!res.ok) {
        setOverviewError(res.error || "Could not load Crucible data.");
      } else {
        setOverview(res);
        setOverviewError(null);
      }
    } catch (err) {
      setOverviewError(
        err instanceof Error ? err.message : "Could not load Crucible data.",
      );
    }
  }, [fetchOverview]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    (async () => {
      try {
        const res = await fetchOverview();
        if (!active) return;
        if (!res.ok) {
          setOverviewError(res.error || "Could not load Crucible data.");
        } else {
          setOverview(res);
          setOverviewError(null);
        }
      } catch (err) {
        if (!active) return;
        setOverviewError(
          err instanceof Error ? err.message : "Could not load Crucible data.",
        );
      } finally {
        if (active) {
          setLoadingOverview(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [authLoading, fetchOverview]);

  const handleSelectTab = useCallback(
    (nextTab: MeetTab) => {
      setActiveTab(nextTab);
      router.replace(`/meet?tab=${nextTab}`, { scroll: false });
    },
    [router],
  );

  const handleOpenSubgroup = useCallback(
    (subgroupId: string) => {
      setSelectedSubgroupId(subgroupId);
      handleSelectTab("subgroups");
    },
    [handleSelectTab],
  );

  const handleStartChat = async (targetFirebaseUid: string) => {
    if (!user?.uid) return;
    setIsStartingChat(true);
    try {
      const res = await initiateConversation(user.uid, targetFirebaseUid);
      if (res.success) {
        setActiveChatId(res.conversationId);
        setIsFlipped(false);
        handleSelectTab("messages");
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not start conversation.";
      setOverviewError(message);
    } finally {
      setIsStartingChat(false);
    }
  };

  const dailySparks = overview?.dailySparks ?? [];
  const subgroups = overview?.subgroups ?? [];
  const gatekeeperQueue = overview?.gatekeeperQueue ?? [];
  const viewer = overview?.viewer ?? null;

  const latestSparkCardCount = dailySparks[0]?.cards.length ?? 0;

  const FrontContent = (
    <Paper elevation={0} sx={{ ...sharedPaperSx, position: "relative" }}>
      {/* Responsive Top Header + 3-Tab Switcher */}
      <Box
        sx={{
          flexShrink: 0,
          px: { xs: 2, md: 3 },
          pt: { xs: 1.5, md: 2 },
          pb: 1.5,
          bgcolor: "#FFFFFF",
          borderBottom: "1px solid rgba(15,23,42,0.08)",
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
        }}
      >
        {/* Top Row: Title + Rolodex Search */}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontFamily: "Dosis, sans-serif",
                fontSize: { xs: "1.35rem", sm: "1.55rem", md: "1.75rem" },
                fontWeight: 800,
                letterSpacing: -0.4,
                color: FOREST_DEEP,
                lineHeight: 1.1,
              }}
            >
              Meet &amp; Crucible
            </Typography>
            <Typography sx={{ fontSize: "0.8rem", color: SLATE_SECONDARY }}>
              Answer Daily Sparks, test ideas in 25 questions, and message
              fellows.
            </Typography>
          </Box>

          <Box sx={{ width: { xs: "100%", sm: 260, md: 280 } }}>
            <RolodexSearchBarFront onFocus={() => setIsFlipped(true)} />
          </Box>
        </Box>

        {/* 3-Tab Pill Switcher */}
        <Box
          role="tablist"
          aria-label="Meet and Crucible sections"
          sx={{
            display: "flex",
            gap: 1,
            overflowX: "auto",
            pb: 0.4,
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          <Button
            role="tab"
            aria-selected={activeTab === "crucible"}
            onClick={() => handleSelectTab("crucible")}
            startIcon={<WhatshotOutlinedIcon sx={{ fontSize: 18 }} />}
            sx={{
              flexShrink: 0,
              textTransform: "none",
              fontWeight: 700,
              fontSize: "0.84rem",
              borderRadius: "12px",
              px: 2,
              py: 0.85,
              ...(activeTab === "crucible"
                ? {
                    bgcolor: FOREST,
                    color: "#FFFFFF",
                    "&:hover": { bgcolor: FOREST_DEEP },
                  }
                : {
                    bgcolor: PAPER_GROUND,
                    color: SLATE_SECONDARY,
                    border: "1px solid rgba(15,23,42,0.1)",
                    "&:hover": { bgcolor: FOREST_WASH, color: FOREST_DEEP },
                  }),
            }}
          >
            Daily Spark &amp; Crucible
            {latestSparkCardCount > 0 && (
              <Box
                component="span"
                sx={{
                  ml: 1,
                  px: 0.8,
                  py: 0.1,
                  borderRadius: "8px",
                  fontSize: "0.72rem",
                  fontWeight: 800,
                  bgcolor:
                    activeTab === "crucible"
                      ? alpha("#FFFFFF", 0.22)
                      : alpha(FOREST, 0.12),
                  color: activeTab === "crucible" ? "#FFFFFF" : FOREST_DEEP,
                }}
              >
                {latestSparkCardCount}
              </Box>
            )}
          </Button>

          <Badge
            badgeContent={
              viewer?.isGatekeeper ? gatekeeperQueue.length : 0
            }
            color="warning"
            invisible={!viewer?.isGatekeeper || gatekeeperQueue.length === 0}
            sx={{ flexShrink: 0 }}
          >
            <Button
              role="tab"
              aria-selected={activeTab === "subgroups"}
              onClick={() => handleSelectTab("subgroups")}
              startIcon={<GroupsOutlinedIcon sx={{ fontSize: 18 }} />}
              sx={{
                flexShrink: 0,
                textTransform: "none",
                fontWeight: 700,
                fontSize: "0.84rem",
                borderRadius: "12px",
                px: 2,
                py: 0.85,
                ...(activeTab === "subgroups"
                  ? {
                      bgcolor: FOREST,
                      color: "#FFFFFF",
                      "&:hover": { bgcolor: FOREST_DEEP },
                    }
                  : {
                      bgcolor: PAPER_GROUND,
                      color: SLATE_SECONDARY,
                      border: "1px solid rgba(15,23,42,0.1)",
                      "&:hover": { bgcolor: FOREST_WASH, color: FOREST_DEEP },
                    }),
              }}
            >
              Subgroups &amp; Pitches
              {subgroups.length > 0 && (
                <Box
                  component="span"
                  sx={{
                    ml: 1,
                    px: 0.8,
                    py: 0.1,
                    borderRadius: "8px",
                    fontSize: "0.72rem",
                    fontWeight: 800,
                    bgcolor:
                      activeTab === "subgroups"
                        ? alpha("#FFFFFF", 0.22)
                        : alpha(FOREST, 0.12),
                    color: activeTab === "subgroups" ? "#FFFFFF" : FOREST_DEEP,
                  }}
                >
                  {subgroups.length}
                </Box>
              )}
            </Button>
          </Badge>

          <Button
            role="tab"
            aria-selected={activeTab === "messages"}
            onClick={() => handleSelectTab("messages")}
            startIcon={<ForumOutlinedIcon sx={{ fontSize: 18 }} />}
            sx={{
              flexShrink: 0,
              textTransform: "none",
              fontWeight: 700,
              fontSize: "0.84rem",
              borderRadius: "12px",
              px: 2,
              py: 0.85,
              ...(activeTab === "messages"
                ? {
                    bgcolor: INDIGO,
                    color: "#FFFFFF",
                    "&:hover": { bgcolor: "#4338CA" },
                  }
                : {
                    bgcolor: PAPER_GROUND,
                    color: SLATE_SECONDARY,
                    border: "1px solid rgba(15,23,42,0.1)",
                    "&:hover": {
                      bgcolor: alpha(INDIGO, 0.08),
                      color: INDIGO,
                    },
                  }),
            }}
          >
            Messages &amp; Rolodex
          </Button>
        </Box>
      </Box>

      {/* Main Content Area */}
      {activeTab === "messages" ? (
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            position: "relative",
            bgcolor: "#FFFFFF",
          }}
        >
          {isStartingChat && (
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                zIndex: 10,
                bgcolor: "rgba(255,255,255,0.75)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CircularProgress />
            </Box>
          )}
          <ChatInterface initialConversationId={activeChatId} />
        </Box>
      ) : (
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overflowX: "hidden",
          }}
        >
          {overviewError && (
            <Box sx={{ px: { xs: 2, md: 3.5 }, pt: 2 }}>
              <Alert
                severity="error"
                onClose={() => setOverviewError(null)}
                sx={{ borderRadius: "12px" }}
              >
                {overviewError}
              </Alert>
            </Box>
          )}

          {loadingOverview ? (
            <Box sx={{ p: { xs: 2, md: 3.5 }, maxWidth: 1180, mx: "auto" }}>
              <Skeleton
                variant="rounded"
                height={190}
                sx={{ borderRadius: "20px", mb: 3 }}
              />
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                  gap: 2.5,
                }}
              >
                <Skeleton
                  variant="rounded"
                  height={240}
                  sx={{ borderRadius: "18px" }}
                />
                <Skeleton
                  variant="rounded"
                  height={240}
                  sx={{ borderRadius: "18px" }}
                />
              </Box>
            </Box>
          ) : activeTab === "crucible" ? (
            <DailySparkCruciblePanel
              viewer={viewer}
              dailySparks={dailySparks}
              getAuthCredentials={getAuthCredentials}
              onRefreshOverview={refreshOverview}
              onOpenSubgroup={handleOpenSubgroup}
            />
          ) : (
            <SubgroupsCruciblePanel
              viewer={viewer}
              subgroups={subgroups}
              gatekeeperQueue={gatekeeperQueue}
              selectedSubgroupId={selectedSubgroupId}
              onSelectSubgroup={setSelectedSubgroupId}
              getAuthCredentials={getAuthCredentials}
              onRefreshOverview={refreshOverview}
            />
          )}
        </Box>
      )}
    </Paper>
  );

  return (
    <FlipContainer
      isFlipped={isFlipped}
      frontContent={FrontContent}
      backContent={
        <SearchResultsCanvas
          key={isFlipped ? "rolodex-open" : "rolodex-closed"}
          onClear={() => setIsFlipped(false)}
          isActive={isFlipped}
          onStartChat={handleStartChat}
        />
      }
    />
  );
}

// ============================================================
// MAIN MEET PAGE (Suspense Wrapper for useSearchParams)
// ============================================================
export default function MeetPage() {
  return (
    <Suspense
      fallback={
        <Paper elevation={0} sx={sharedPaperSx}>
          <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1180, mx: "auto", width: "100%" }}>
            <Skeleton
              variant="rounded"
              height={72}
              sx={{ borderRadius: "16px", mb: 3 }}
            />
            <Skeleton
              variant="rounded"
              height={220}
              sx={{ borderRadius: "20px" }}
            />
          </Box>
        </Paper>
      }
    >
      <MeetHubContent />
    </Suspense>
  );
}
