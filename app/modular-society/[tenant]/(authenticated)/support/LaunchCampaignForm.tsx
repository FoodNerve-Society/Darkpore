"use client";

import React, { useState, useCallback } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Switch,
  TextField,
  Typography,
  alpha,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import SaveIcon from "@mui/icons-material/Save";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import GroupsIcon from "@mui/icons-material/Groups";
import VolunteerActivismIcon from "@mui/icons-material/VolunteerActivism";
import TuneIcon from "@mui/icons-material/Tune";
import { useSociety } from "@/context/SocietyContext";
import { auth } from "@/lib/firebase/client";
import {
  upsertCampaignAdmin,
  type BookOrProjectRecord,
  type BookOrProjectStatus,
  type BookOrProjectTier,
  type ChapterOrMilestoneEntry,
  type SupportContributionType,
  type TeamMemberEntry,
} from "@/lib/actions/booksAndProjects";
import type { SupportCampaign } from "@/lib/db/society";

// ── Daylight Editorial Tokens ────────────────────────────────
const PAPER_GROUND = "#FAFBF9";
const SLATE_INK = "#0F172A";
const SLATE_SECONDARY = "#475569";
const FOREST = "#1B5E20";
const FOREST_DEEP = "#064E3B";
const FOREST_WASH = "#ECFDF5";
const FOREST_BORDER = "#A7F3D0";
const OCHRE_TEXT = "#92400E";
const OCHRE_BG = "#FEF3C7";

const TIER_OPTIONS: Array<{ value: BookOrProjectTier; label: string; hint: string }> = [
  { value: "book", label: "Book", hint: "Primary-source flagship or community research book" },
  { value: "initiative", label: "Initiative", hint: "Grassroots community action or coalition work" },
  { value: "innovation", label: "Innovation", hint: "Applied R&D, open hardware, or new method" },
  { value: "venture", label: "Venture", hint: "Long-term infrastructure or operating venture" },
];

const STATUS_OPTIONS: Array<{ value: BookOrProjectStatus; label: string }> = [
  { value: "active_deployment", label: "Active" },
  { value: "funding", label: "Seeking Support" },
  { value: "completed", label: "Completed" },
];

const CONTRIBUTION_OPTIONS: Array<{
  type: SupportContributionType;
  label: string;
  description: string;
}> = [
  {
    type: "copies",
    label: "Copy Reservations & Campus Sponsorship",
    description: "Reserve personal copies or sponsor copies for schools and university halls.",
  },
  {
    type: "time",
    label: "Time & Research Skills",
    description: "Volunteer writing, editing, field interviews, or project execution time.",
  },
  {
    type: "data",
    label: "Primary Data & Archives",
    description: "Share verified reports, field datasets, historical records, or references.",
  },
  {
    type: "intro",
    label: "Story Leads & Warm Intros",
    description: "Connect the desk with interviewees, community elders, or institutional partners.",
  },
  {
    type: "land",
    label: "Land & Field Access",
    description: "Offer demonstration plots, testing locations, or storage space.",
  },
  {
    type: "equipment",
    label: "Equipment & Tools",
    description: "Lend or donate recording gear, cold-chain tools, or field hardware.",
  },
];

const STUDIO_SECTIONS = [
  { id: "basics", label: "1. Basics & Tier", icon: <TuneIcon fontSize="small" /> },
  { id: "support", label: "2. Support Types", icon: <VolunteerActivismIcon fontSize="small" /> },
  { id: "team", label: "3. Team & Alumni", icon: <GroupsIcon fontSize="small" /> },
  { id: "chapters", label: "4. Chapters / Milestones", icon: <MenuBookIcon fontSize="small" /> },
] as const;

type StudioSectionId = (typeof STUDIO_SECTIONS)[number]["id"];

function normalizeEditableTier(raw?: string | null): BookOrProjectTier {
  const lower = (raw || "").trim().toLowerCase();
  if (lower === "industry" || lower === "venture") return "venture";
  if (lower === "book" || lower === "initiative" || lower === "innovation") return lower;
  return "book";
}

function toDateInputValue(iso?: string | null): string {
  if (!iso) {
    const sixMonths = new Date(Date.now() + 180 * 86400000);
    return sixMonths.toISOString().slice(0, 10);
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

function slugifyTitle(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export interface LaunchCampaignFormProps {
  onCancel: () => void;
  onSaved?: (record: BookOrProjectRecord) => void;
  initialCampaign?: SupportCampaign | BookOrProjectRecord | null;
}

export default function LaunchCampaignForm({
  onCancel,
  onSaved,
  initialCampaign,
}: LaunchCampaignFormProps) {
  const { user, profile } = useSociety();
  const isEditMode = Boolean(initialCampaign?.id);

  const initialTier = normalizeEditableTier(initialCampaign?.tier ?? "book");

  const [activeSection, setActiveSection] = useState<StudioSectionId>("basics");
  const [tier, setTier] = useState<BookOrProjectTier>(initialTier);
  const [title, setTitle] = useState(initialCampaign?.title ?? "");
  const [subtitle, setSubtitle] = useState(initialCampaign?.subtitle ?? "");
  const [slug, setSlug] = useState(initialCampaign?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialCampaign?.slug));
  const [description, setDescription] = useState(initialCampaign?.description ?? "");
  const [status, setStatus] = useState<BookOrProjectStatus>(
    initialCampaign?.status ?? "active_deployment",
  );
  const [isFeatured, setIsFeatured] = useState(Boolean(initialCampaign?.isFeatured));
  const [originTag, setOriginTag] = useState(
    initialCampaign?.originTag ?? "FoodNerve Flagship",
  );
  const [tractionMetric, setTractionMetric] = useState(
    initialCampaign?.tractionMetric ?? "",
  );
  const [imageUrl, setImageUrl] = useState(initialCampaign?.imageUrl ?? "");
  const [category, setCategory] = useState(
    initialCampaign?.category ?? (initialTier === "book" ? "people" : ""),
  );
  const [subcategory, setSubcategory] = useState(
    initialCampaign?.subcategory ?? (initialTier === "book" ? "love-and-family" : ""),
  );
  const [deadline, setDeadline] = useState(toDateInputValue(initialCampaign?.deadline));
  const [lifecycleNote, setLifecycleNote] = useState(
    initialCampaign?.lifecycleNote ?? "",
  );

  const [contributionTypes, setContributionTypes] = useState<SupportContributionType[]>(
    initialCampaign?.contributionTypes?.length
      ? [...initialCampaign.contributionTypes]
      : ["copies", "time", "data", "intro"],
  );

  const [team, setTeam] = useState<TeamMemberEntry[]>(
    initialCampaign?.team?.length ? initialCampaign.team.map((m) => ({ ...m })) : [],
  );

  const [chapters, setChapters] = useState<ChapterOrMilestoneEntry[]>(
    initialCampaign?.chapters?.length
      ? initialCampaign.chapters.map((c) => ({ ...c }))
      : [],
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedRecord, setSavedRecord] = useState<BookOrProjectRecord | null>(null);

  const handleTierChange = useCallback(
    (nextTier: BookOrProjectTier) => {
      setTier(nextTier);
      if (nextTier === "book") {
        if (!category.trim()) setCategory("people");
        if (!subcategory.trim()) setSubcategory("love-and-family");
      }
    },
    [category, subcategory],
  );

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slugTouched && !isEditMode) {
      setSlug(slugifyTitle(value));
    }
  };

  const toggleContributionType = (type: SupportContributionType) => {
    setContributionTypes((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type],
    );
  };

  // ── Team Roster Builders ───────────────────────────────────
  const addTeamMember = () => {
    setTeam((prev) => [
      ...prev,
      { name: "", role: "", status: "active", scope: "", handle: "", avatarUrl: "" },
    ]);
  };

  const updateTeamMember = <K extends keyof TeamMemberEntry>(
    index: number,
    field: K,
    value: TeamMemberEntry[K],
  ) => {
    setTeam((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    );
  };

  const removeTeamMember = (index: number) => {
    setTeam((prev) => prev.filter((_, idx) => idx !== index));
  };

  // ── Chapter / Milestone Builders ───────────────────────────
  const addChapterRow = () => {
    const nextNumber =
      chapters.length > 0 ? Math.max(...chapters.map((c) => c.number || 0)) + 1 : 1;
    setChapters((prev) => [
      ...prev,
      {
        number: nextNumber,
        title: "",
        question: "",
        stageLabel: "In Research",
        componentsSummary: "",
        sourcesCount: undefined,
        regionsCount: undefined,
        completedComponents: undefined,
        totalComponents: tier === "book" ? 10 : undefined,
      },
    ]);
  };

  const updateChapterRow = <K extends keyof ChapterOrMilestoneEntry>(
    index: number,
    field: K,
    value: ChapterOrMilestoneEntry[K],
  ) => {
    setChapters((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    );
  };

  const removeChapterRow = (index: number) => {
    setChapters((prev) => prev.filter((_, idx) => idx !== index));
  };

  const canSave = title.trim().length >= 2 && description.trim().length >= 10 && !saving;

  const handleSave = async () => {
    setError(null);
    if (title.trim().length < 2) {
      setError("Enter a title with at least 2 characters.");
      setActiveSection("basics");
      return;
    }
    if (description.trim().length < 10) {
      setError("Enter a description with at least 10 characters.");
      setActiveSection("basics");
      return;
    }
    if (contributionTypes.length === 0) {
      setError("Pick at least one accepted support type.");
      setActiveSection("support");
      return;
    }

    setSaving(true);
    try {
      const idToken =
        (await auth.currentUser?.getIdToken()) ??
        (await user?.getIdToken()) ??
        null;

      const cleanedTeam = team
        .filter((m) => m.name.trim() && m.role.trim())
        .map((m) => ({
          name: m.name.trim(),
          role: m.role.trim(),
          status: m.status === "alumni" ? ("alumni" as const) : ("active" as const),
          scope: m.scope?.trim() || undefined,
          handle: m.handle?.trim() || undefined,
          avatarUrl: m.avatarUrl?.trim() || undefined,
        }));

      const cleanedChapters = chapters
        .filter((c) => c.title.trim())
        .map((c, idx) => ({
          number: Number(c.number) > 0 ? Math.floor(Number(c.number)) : idx + 1,
          title: c.title.trim(),
          question: c.question.trim(),
          stageLabel: c.stageLabel.trim() || "In Research",
          componentsSummary: c.componentsSummary.trim(),
          sourcesCount:
            c.sourcesCount !== undefined && Number.isFinite(Number(c.sourcesCount))
              ? Math.max(0, Math.floor(Number(c.sourcesCount)))
              : undefined,
          regionsCount:
            c.regionsCount !== undefined && Number.isFinite(Number(c.regionsCount))
              ? Math.max(0, Math.floor(Number(c.regionsCount)))
              : undefined,
          completedComponents:
            c.completedComponents !== undefined && Number.isFinite(Number(c.completedComponents))
              ? Math.max(0, Math.floor(Number(c.completedComponents)))
              : undefined,
          totalComponents:
            c.totalComponents !== undefined && Number.isFinite(Number(c.totalComponents)) && Number(c.totalComponents) > 0
              ? Math.floor(Number(c.totalComponents))
              : undefined,
        }));

      const result = await upsertCampaignAdmin(
        { idToken, uid: profile?.uid ?? user?.uid ?? null },
        {
          id: initialCampaign?.id,
          slug: slug.trim() || undefined,
          tier,
          title: title.trim(),
          subtitle: subtitle.trim() || null,
          description: description.trim(),
          imageUrl: imageUrl.trim() || null,
          deadline: deadline ? new Date(`${deadline}T00:00:00.000Z`).toISOString() : undefined,
          status,
          isFeatured,
          originTag: originTag.trim() || null,
          tractionMetric: tractionMetric.trim() || null,
          category: category.trim() || null,
          subcategory: subcategory.trim() || null,
          contributionTypes,
          team: cleanedTeam,
          chapters: cleanedChapters,
          lifecycleNote: lifecycleNote.trim() || null,
        },
      );

      if (!result.success || !result.record) {
        setError(result.error || "Could not save right now. Check your admin access and try again.");
        setSaving(false);
        return;
      }

      setSavedRecord(result.record);
      if (onSaved) {
        onSaved(result.record);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  if (savedRecord) {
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
          border: "1px solid rgba(15,23,42,0.08)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          p: 4,
          textAlign: "center",
        }}
      >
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
            mb: 2,
          }}
        >
          <CheckCircleIcon sx={{ fontSize: 38, color: FOREST }} />
        </Box>
        <Typography variant="h5" sx={{ fontWeight: 800, color: SLATE_INK, mb: 1 }}>
          {isEditMode ? "Changes saved" : "Book or project published"}
        </Typography>
        <Typography sx={{ color: SLATE_SECONDARY, maxWidth: 420, mb: 3 }}>
          &ldquo;{savedRecord.title}&rdquo; is now live across Society and foodnerve.com.
        </Typography>
        <Button
          variant="contained"
          onClick={onCancel}
          sx={{
            bgcolor: FOREST,
            color: "#ffffff",
            fontWeight: 700,
            textTransform: "none",
            borderRadius: "12px",
            px: 3,
            py: 1.1,
            "&:hover": { bgcolor: FOREST_DEEP },
          }}
        >
          Back to Books &amp; Projects
        </Button>
      </Paper>
    );
  }

  const chapterNoun = tier === "book" ? "Chapter" : "Milestone";
  const chapterPlural = tier === "book" ? "Chapters" : "Milestones";
  const sectionIdx = STUDIO_SECTIONS.findIndex((s) => s.id === activeSection);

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
        border: "1px solid rgba(15,23,42,0.08)",
        overflowY: "auto",
        overflowX: "hidden",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 920, mx: "auto", width: "100%" }}>
        {/* Top bar */}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            mb: 3,
          }}
        >
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={onCancel}
            sx={{
              color: SLATE_SECONDARY,
              fontWeight: 700,
              textTransform: "none",
              px: 1.5,
              borderRadius: "10px",
              "&:hover": { bgcolor: alpha(SLATE_INK, 0.05) },
            }}
          >
            Back to Books &amp; Projects
          </Button>

          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
            disabled={!canSave}
            onClick={handleSave}
            sx={{
              bgcolor: FOREST,
              color: "#ffffff",
              fontWeight: 700,
              textTransform: "none",
              borderRadius: "12px",
              px: 3,
              py: 1,
              "&:hover": { bgcolor: FOREST_DEEP },
              "&:disabled": { bgcolor: alpha(FOREST, 0.35), color: "#ffffff" },
            }}
          >
            {saving ? "Saving..." : isEditMode ? "Save changes" : "Publish"}
          </Button>
        </Box>

        {/* Header */}
        <Box sx={{ mb: 3 }}>
          <Chip
            label={isEditMode ? "Admin Studio — Editing record" : "Admin Studio — New record"}
            size="small"
            sx={{
              bgcolor: FOREST_WASH,
              color: FOREST_DEEP,
              border: `1px solid ${FOREST_BORDER}`,
              fontWeight: 700,
              mb: 1.2,
            }}
          />
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              color: SLATE_INK,
              fontSize: { xs: "1.55rem", md: "2rem" },
              letterSpacing: "-0.02em",
              mb: 0.5,
            }}
          >
            {isEditMode ? `Edit ${initialCampaign?.title}` : "Add a Book or Project"}
          </Typography>
          <Typography sx={{ color: SLATE_SECONDARY, fontSize: "0.92rem", maxWidth: "64ch" }}>
            Manage non-monetary support options, active desk team, and spoiler-free progress. Changes sync live to Society and foodnerve.com.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: "12px" }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Section Tabs */}
        <Box
          sx={{
            display: "flex",
            gap: 1,
            flexWrap: "wrap",
            mb: 3,
          }}
        >
          {STUDIO_SECTIONS.map((sec) => {
            const active = sec.id === activeSection;
            const countBadge =
              sec.id === "team"
                ? ` (${team.length})`
                : sec.id === "chapters"
                  ? ` (${chapters.length})`
                  : sec.id === "support"
                    ? ` (${contributionTypes.length})`
                    : "";
            return (
              <Chip
                key={sec.id}
                icon={sec.icon}
                label={`${sec.label}${countBadge}`}
                onClick={() => setActiveSection(sec.id)}
                sx={{
                  height: 38,
                  px: 1,
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  borderRadius: "12px",
                  cursor: "pointer",
                  ...(active
                    ? {
                        bgcolor: FOREST,
                        color: "#ffffff",
                        "& .MuiChip-icon": { color: "#ffffff" },
                        "&:hover": { bgcolor: FOREST_DEEP },
                      }
                    : {
                        bgcolor: "#ffffff",
                        color: SLATE_SECONDARY,
                        border: "1px solid rgba(15,23,42,0.12)",
                        "& .MuiChip-icon": { color: SLATE_SECONDARY },
                        "&:hover": { bgcolor: FOREST_WASH, color: FOREST_DEEP },
                      }),
                }}
              />
            );
          })}
        </Box>

        {/* SECTION 1: BASICS & TIER */}
        {activeSection === "basics" && (
          <Paper
            elevation={0}
            sx={{
              bgcolor: "#ffffff",
              borderRadius: "18px",
              border: "1px solid rgba(15,23,42,0.08)",
              p: { xs: 2.5, md: 3.5 },
            }}
          >
            <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: SLATE_INK, mb: 2 }}>
              Choose tier
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 1.5,
                mb: 3,
              }}
            >
              {TIER_OPTIONS.map((opt) => {
                const selected = tier === opt.value;
                return (
                  <Box
                    key={opt.value}
                    onClick={() => handleTierChange(opt.value)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleTierChange(opt.value);
                      }
                    }}
                    sx={{
                      p: 2,
                      borderRadius: "14px",
                      cursor: "pointer",
                      border: selected
                        ? `2px solid ${FOREST}`
                        : "1px solid rgba(15,23,42,0.12)",
                      bgcolor: selected ? FOREST_WASH : "#ffffff",
                      transition: "border-color 0.15s ease, background-color 0.15s ease",
                    }}
                  >
                    <Typography sx={{ fontWeight: 800, color: SLATE_INK, fontSize: "0.95rem" }}>
                      {opt.label}
                    </Typography>
                    <Typography sx={{ fontSize: "0.8rem", color: SLATE_SECONDARY, mt: 0.3 }}>
                      {opt.hint}
                    </Typography>
                  </Box>
                );
              })}
            </Box>

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2.5 }}>
              <TextField
                label="Title"
                required
                fullWidth
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="These Sons Shall Rise"
              />
              <TextField
                label="URL slug"
                fullWidth
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugTouched(true);
                }}
                placeholder="these-sons-shall-rise"
                helperText="Used for foodnerve.com/books/[slug] or /projects/[slug]"
              />
            </Box>

            <TextField
              label="Subtitle / plain-English promise"
              fullWidth
              sx={{ mt: 2.5 }}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="A primary-source field book on raising resilient African sons."
            />

            <TextField
              label="Description"
              required
              fullWidth
              multiline
              rows={4}
              sx={{ mt: 2.5 }}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain why this book or project exists and what the community is building together."
            />

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" },
                gap: 2.5,
                mt: 2.5,
              }}
            >
              <FormControl fullWidth>
                <InputLabel id="studio-status-label">Status</InputLabel>
                <Select
                  labelId="studio-status-label"
                  label="Status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as BookOrProjectStatus)}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="Origin tag"
                fullWidth
                value={originTag}
                onChange={(e) => setOriginTag(e.target.value)}
                placeholder="FoodNerve Flagship"
              />

              <TextField
                label="Target date"
                type="date"
                fullWidth
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                gap: 2.5,
                mt: 2.5,
              }}
            >
              <TextField
                label="Traction metric"
                fullWidth
                value={tractionMetric}
                onChange={(e) => setTractionMetric(e.target.value)}
                placeholder="13 Chapters | 48 Real Stories in Research"
              />
              <TextField
                label="Cover image URL"
                fullWidth
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
              />
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                gap: 2.5,
                mt: 2.5,
              }}
            >
              <TextField
                label="Category"
                fullWidth
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={tier === "book" ? "people" : "food-systems"}
              />
              <TextField
                label="Subcategory"
                fullWidth
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                placeholder={tier === "book" ? "love-and-family" : "cold-chain"}
              />
            </Box>

            <TextField
              label="Lifecycle note (optional)"
              fullWidth
              multiline
              rows={2}
              sx={{ mt: 2.5 }}
              value={lifecycleNote}
              onChange={(e) => setLifecycleNote(e.target.value)}
              placeholder="Explain how research turns into a book, sponsored copies, masterclasses, and films."
            />

            <Box
              sx={{
                mt: 2.5,
                p: 2,
                borderRadius: "14px",
                bgcolor: isFeatured ? OCHRE_BG : PAPER_GROUND,
                border: `1px solid ${isFeatured ? "#FCD34D" : "rgba(15,23,42,0.08)"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
              }}
            >
              <Box>
                <Typography sx={{ fontWeight: 700, color: isFeatured ? OCHRE_TEXT : SLATE_INK, fontSize: "0.92rem" }}>
                  Feature at top of Books &amp; Projects
                </Typography>
                <Typography sx={{ fontSize: "0.8rem", color: SLATE_SECONDARY }}>
                  Featured works anchor the top shelf on foodnerve.com/books and /projects.
                </Typography>
              </Box>
              <Switch
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                color="success"
              />
            </Box>
          </Paper>
        )}

        {/* SECTION 2: ACCEPTED SUPPORT TYPES */}
        {activeSection === "support" && (
          <Paper
            elevation={0}
            sx={{
              bgcolor: "#ffffff",
              borderRadius: "18px",
              border: "1px solid rgba(15,23,42,0.08)",
              p: { xs: 2.5, md: 3.5 },
            }}
          >
            <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: SLATE_INK, mb: 0.5 }}>
              How can people support this {tier}?
            </Typography>
            <Typography sx={{ color: SLATE_SECONDARY, fontSize: "0.88rem", mb: 2.5 }}>
              Select every non-monetary support path visitors and Society members can pledge. Financial payments stay off until Paystack is live.
            </Typography>

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 1.5 }}>
              {CONTRIBUTION_OPTIONS.map((opt) => {
                const checked = contributionTypes.includes(opt.type);
                return (
                  <Box
                    key={opt.type}
                    onClick={() => toggleContributionType(opt.type)}
                    sx={{
                      p: 2,
                      borderRadius: "14px",
                      border: checked
                        ? `1.5px solid ${FOREST}`
                        : "1px solid rgba(15,23,42,0.12)",
                      bgcolor: checked ? FOREST_WASH : "#ffffff",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 1,
                    }}
                  >
                    <FormControlLabel
                      sx={{ m: 0, alignItems: "flex-start", width: "100%" }}
                      control={
                        <Checkbox
                          checked={checked}
                          onChange={() => toggleContributionType(opt.type)}
                          onClick={(e) => e.stopPropagation()}
                          sx={{ p: 0.5, mr: 1, color: FOREST, "&.Mui-checked": { color: FOREST } }}
                        />
                      }
                      label={
                        <Box>
                          <Typography sx={{ fontWeight: 700, fontSize: "0.9rem", color: SLATE_INK }}>
                            {opt.label}
                          </Typography>
                          <Typography sx={{ fontSize: "0.78rem", color: SLATE_SECONDARY, mt: 0.3 }}>
                            {opt.description}
                          </Typography>
                        </Box>
                      }
                    />
                  </Box>
                );
              })}
            </Box>
          </Paper>
        )}

        {/* SECTION 3: TEAM & ALUMNI BUILDER */}
        {activeSection === "team" && (
          <Paper
            elevation={0}
            sx={{
              bgcolor: "#ffffff",
              borderRadius: "18px",
              border: "1px solid rgba(15,23,42,0.08)",
              p: { xs: 2.5, md: 3.5 },
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
                mb: 2.5,
              }}
            >
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: SLATE_INK }}>
                  Working on this &amp; sprint alumni
                </Typography>
                <Typography sx={{ color: SLATE_SECONDARY, fontSize: "0.86rem" }}>
                  Credit the active editorial/research desk and past contributors.
                </Typography>
              </Box>
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={addTeamMember}
                sx={{
                  borderColor: FOREST,
                  color: FOREST,
                  fontWeight: 700,
                  textTransform: "none",
                  borderRadius: "10px",
                  "&:hover": { bgcolor: FOREST_WASH, borderColor: FOREST_DEEP },
                }}
              >
                Add team member
              </Button>
            </Box>

            {team.length === 0 ? (
              <Box
                sx={{
                  p: 4,
                  textAlign: "center",
                  borderRadius: "14px",
                  border: "1px dashed rgba(15,23,42,0.2)",
                  bgcolor: PAPER_GROUND,
                }}
              >
                <Typography sx={{ fontWeight: 700, color: SLATE_INK, mb: 0.5 }}>
                  No team members added yet
                </Typography>
                <Typography sx={{ fontSize: "0.85rem", color: SLATE_SECONDARY, mb: 2 }}>
                  Add researchers, writers, editors, or project leads working on this record.
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={addTeamMember}
                  sx={{
                    bgcolor: FOREST,
                    textTransform: "none",
                    fontWeight: 700,
                    borderRadius: "10px",
                    "&:hover": { bgcolor: FOREST_DEEP },
                  }}
                >
                  Add first member
                </Button>
              </Box>
            ) : (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {team.map((member, index) => (
                  <Box
                    key={`team-${index}`}
                    sx={{
                      p: 2.5,
                      borderRadius: "14px",
                      bgcolor: PAPER_GROUND,
                      border: "1px solid rgba(15,23,42,0.08)",
                    }}
                  >
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: "0.85rem", color: SLATE_SECONDARY }}>
                        Member #{index + 1}
                      </Typography>
                      <IconButton
                        size="small"
                        aria-label={`Remove member ${index + 1}`}
                        onClick={() => removeTeamMember(index)}
                        sx={{ color: "#b91c1c" }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Box>

                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 180px" },
                        gap: 2,
                      }}
                    >
                      <TextField
                        label="Full name"
                        size="small"
                        value={member.name}
                        onChange={(e) => updateTeamMember(index, "name", e.target.value)}
                        placeholder="Dr. Adefolami Agunbiade"
                      />
                      <TextField
                        label="Role"
                        size="small"
                        value={member.role}
                        onChange={(e) => updateTeamMember(index, "role", e.target.value)}
                        placeholder="Author & Lead Investigator"
                      />
                      <FormControl size="small" fullWidth>
                        <InputLabel id={`team-status-${index}`}>Status</InputLabel>
                        <Select
                          labelId={`team-status-${index}`}
                          label="Status"
                          value={member.status}
                          onChange={(e) =>
                            updateTeamMember(index, "status", e.target.value as "active" | "alumni")
                          }
                        >
                          <MenuItem value="active">Active Desk</MenuItem>
                          <MenuItem value="alumni">Sprint Alumni</MenuItem>
                        </Select>
                      </FormControl>
                    </Box>

                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                        gap: 2,
                        mt: 2,
                      }}
                    >
                      <TextField
                        label="Scope / Chapters (optional)"
                        size="small"
                        value={member.scope ?? ""}
                        onChange={(e) => updateTeamMember(index, "scope", e.target.value)}
                        placeholder="Primary interviews & synthesis"
                      />
                      <TextField
                        label="Handle (optional)"
                        size="small"
                        value={member.handle ?? ""}
                        onChange={(e) => updateTeamMember(index, "handle", e.target.value)}
                        placeholder="@adefolami"
                      />
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Paper>
        )}

        {/* SECTION 4: CHAPTERS / MILESTONES BUILDER */}
        {activeSection === "chapters" && (
          <Paper
            elevation={0}
            sx={{
              bgcolor: "#ffffff",
              borderRadius: "18px",
              border: "1px solid rgba(15,23,42,0.08)",
              p: { xs: 2.5, md: 3.5 },
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
                mb: 2.5,
              }}
            >
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: "1.05rem", color: SLATE_INK }}>
                  {chapterPlural} progress ledger
                </Typography>
                <Typography sx={{ color: SLATE_SECONDARY, fontSize: "0.86rem" }}>
                  Keep summaries spoiler-free. Never publish private names of living interviewees.
                </Typography>
              </Box>
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={addChapterRow}
                sx={{
                  borderColor: FOREST,
                  color: FOREST,
                  fontWeight: 700,
                  textTransform: "none",
                  borderRadius: "10px",
                  "&:hover": { bgcolor: FOREST_WASH, borderColor: FOREST_DEEP },
                }}
              >
                Add {chapterNoun.toLowerCase()}
              </Button>
            </Box>

            {chapters.length === 0 ? (
              <Box
                sx={{
                  p: 4,
                  textAlign: "center",
                  borderRadius: "14px",
                  border: "1px dashed rgba(15,23,42,0.2)",
                  bgcolor: PAPER_GROUND,
                }}
              >
                <Typography sx={{ fontWeight: 700, color: SLATE_INK, mb: 0.5 }}>
                  No {chapterPlural.toLowerCase()} added yet
                </Typography>
                <Typography sx={{ fontSize: "0.85rem", color: SLATE_SECONDARY, mb: 2 }}>
                  Add {chapterPlural.toLowerCase()} so readers and members can follow real progress.
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={addChapterRow}
                  sx={{
                    bgcolor: FOREST,
                    textTransform: "none",
                    fontWeight: 700,
                    borderRadius: "10px",
                    "&:hover": { bgcolor: FOREST_DEEP },
                  }}
                >
                  Add first {chapterNoun.toLowerCase()}
                </Button>
              </Box>
            ) : (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {chapters.map((row, index) => (
                  <Box
                    key={`chapter-${index}`}
                    sx={{
                      p: 2.5,
                      borderRadius: "14px",
                      bgcolor: PAPER_GROUND,
                      border: "1px solid rgba(15,23,42,0.08)",
                    }}
                  >
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: "0.85rem", color: FOREST_DEEP }}>
                        {chapterNoun} #{row.number || index + 1}
                      </Typography>
                      <IconButton
                        size="small"
                        aria-label={`Remove ${chapterNoun.toLowerCase()} ${index + 1}`}
                        onClick={() => removeChapterRow(index)}
                        sx={{ color: "#b91c1c" }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Box>

                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr", sm: "100px 1fr 200px" },
                        gap: 2,
                      }}
                    >
                      <TextField
                        label="#"
                        type="number"
                        size="small"
                        value={row.number}
                        onChange={(e) =>
                          updateChapterRow(index, "number", Math.max(1, Number(e.target.value) || 1))
                        }
                      />
                      <TextField
                        label={`${chapterNoun} title`}
                        size="small"
                        value={row.title}
                        onChange={(e) => updateChapterRow(index, "title", e.target.value)}
                        placeholder={tier === "book" ? "The Weight of a Name" : "Phase 1 Field Pilot"}
                      />
                      <TextField
                        label="Stage label"
                        size="small"
                        value={row.stageLabel}
                        onChange={(e) => updateChapterRow(index, "stageLabel", e.target.value)}
                        placeholder="In Research"
                      />
                    </Box>

                    <TextField
                      label={tier === "book" ? "Central question" : "Core goal"}
                      size="small"
                      fullWidth
                      sx={{ mt: 2 }}
                      value={row.question}
                      onChange={(e) => updateChapterRow(index, "question", e.target.value)}
                      placeholder="What central question does this chapter answer?"
                    />

                    <TextField
                      label="Spoiler-free progress summary"
                      size="small"
                      fullWidth
                      multiline
                      rows={2}
                      sx={{ mt: 2 }}
                      value={row.componentsSummary}
                      onChange={(e) => updateChapterRow(index, "componentsSummary", e.target.value)}
                      placeholder="Primary interviews mapped; cross-checking regional sources."
                    />

                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr 1fr", sm: "1fr 1fr 1fr 1fr" },
                        gap: 2,
                        mt: 2,
                      }}
                    >
                      <TextField
                        label="Sources count"
                        type="number"
                        size="small"
                        value={row.sourcesCount ?? ""}
                        onChange={(e) =>
                          updateChapterRow(
                            index,
                            "sourcesCount",
                            e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)),
                          )
                        }
                      />
                      <TextField
                        label="Regions count"
                        type="number"
                        size="small"
                        value={row.regionsCount ?? ""}
                        onChange={(e) =>
                          updateChapterRow(
                            index,
                            "regionsCount",
                            e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)),
                          )
                        }
                      />
                      <TextField
                        label="Done parts"
                        type="number"
                        size="small"
                        value={row.completedComponents ?? ""}
                        onChange={(e) =>
                          updateChapterRow(
                            index,
                            "completedComponents",
                            e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)),
                          )
                        }
                      />
                      <TextField
                        label="Total parts"
                        type="number"
                        size="small"
                        value={row.totalComponents ?? ""}
                        onChange={(e) =>
                          updateChapterRow(
                            index,
                            "totalComponents",
                            e.target.value === "" ? undefined : Math.max(1, Number(e.target.value)),
                          )
                        }
                      />
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Paper>
        )}

        {/* Footer nav */}
        <Divider sx={{ my: 3 }} />
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
          <Button
            disabled={sectionIdx <= 0}
            onClick={() => setActiveSection(STUDIO_SECTIONS[sectionIdx - 1].id)}
            sx={{ color: SLATE_SECONDARY, fontWeight: 700, textTransform: "none" }}
          >
            Previous section
          </Button>
          <Box sx={{ display: "flex", gap: 1.5 }}>
            {sectionIdx < STUDIO_SECTIONS.length - 1 && (
              <Button
                variant="outlined"
                onClick={() => setActiveSection(STUDIO_SECTIONS[sectionIdx + 1].id)}
                sx={{
                  borderColor: "rgba(15,23,42,0.2)",
                  color: SLATE_INK,
                  fontWeight: 700,
                  textTransform: "none",
                  borderRadius: "10px",
                }}
              >
                Next section
              </Button>
            )}
            <Button
              variant="contained"
              startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
              disabled={!canSave}
              onClick={handleSave}
              sx={{
                bgcolor: FOREST,
                color: "#ffffff",
                fontWeight: 700,
                textTransform: "none",
                borderRadius: "10px",
                px: 3,
                "&:hover": { bgcolor: FOREST_DEEP },
                "&:disabled": { bgcolor: alpha(FOREST, 0.35), color: "#ffffff" },
              }}
            >
              {saving ? "Saving..." : isEditMode ? "Save changes" : "Publish"}
            </Button>
          </Box>
        </Box>
      </Box>
    </Paper>
  );
}
