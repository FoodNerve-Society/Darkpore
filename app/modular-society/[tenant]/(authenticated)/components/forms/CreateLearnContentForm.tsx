'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { format } from 'date-fns';
import { 
  Popover, Menu, MenuItem, 
  Box, Typography, TextField, Button, Chip, 
  CircularProgress, alpha, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, DialogContentText, Alert,
  Divider, Avatar, Paper, Autocomplete, Switch, FormControlLabel, Stack
} from '@mui/material';
import {
  Article as ArticleIcon,
  VideoLibrary as VideoIcon,
  School as ClassIcon,
  LiveTv as LivestreamIcon,
  PictureAsPdf as ReportIcon,
  CloudUpload as UploadIcon,
  AutoAwesome as SparkleIcon,
  ArrowForward as ArrowForwardIcon,
  ArrowBack as ArrowBackIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  RadioButtonChecked as RadioButtonCheckedIcon,
  RadioButtonUnchecked as RadioButtonUncheckedIcon,
  SwapHoriz as SwapHorizIcon,
  SwapVert as SwapVertIcon,
  AccountCircle as AccountCircleIcon,
  Business as BusinessIcon,
  Lock as LockIcon,
  LockOpen as LockOpenIcon,
  KeyboardArrowUp as ArrowUpIcon,
  KeyboardArrowDown as ArrowDownIcon,
  Check as CheckIcon,
  DragIndicator as DragIndicatorIcon,
  Link as LinkIcon,
  Replay as ReplayIcon,
  Close as CloseIcon,
  AccessTime as AccessTimeIcon,
  CalendarMonth as CalendarIcon,
  Verified as VerifiedIcon,
  FavoriteBorder as FavoriteBorderIcon,
  BookmarkBorder as BookmarkBorderIcon,
  Share as ShareIcon,
  Image as ImageIcon,
  Build as BuildIcon,
  Edit as EditIcon,
  AutoAwesome as AutoAwesomeIcon,
  InfoOutlined as InfoOutlinedIcon,
  People as PeopleIcon,
  MenuBook as MenuBookIcon,
  Public as PublicIcon,
  Description as DescriptionIcon,
} from '@mui/icons-material';
import { keyframes } from '@mui/system';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { createLearnContent, CreateLearnContentPayload, ArticleBlockPayload, findMatchingDraft, getCollaborationDraft, getSelectableBooksAndProjectsForLearn } from '@/lib/actions/learn';
import {
  LEARN_SCOPE_OPTIONS,
  SPINOFF_FORMAT_OPTIONS,
  isCropFreeTaxonomy,
  normalizeLearnScope,
  normalizeSpinoffFormat,
  getSpinoffFormatLabel,
  type LearnContentScope,
  type BookSpinoffFormat,
  type SelectableBookOrProjectOption,
} from '@/lib/learn/learnScopeConstants';
import { useSociety } from '@/context/SocietyContext';
import PremiumCard from '@/components/PremiumCard';
import { useParams } from 'next/navigation';
import { getTenantConfig } from '@/lib/cms';
import { MICRO_CTAS, MACRO_CTAS } from '@/lib/cms/ctas';
import { commoditiesList, formatCommoditySelectionTitle, findMatchingBasket } from '@/lib/cms/commodities';
import { useStorageUpload } from '@/hooks/useStorageUpload';
import { ArticleBlockRenderer } from '@/components/learn/ArticleBlockRenderer';
import { ArticleTypographyScope } from '@/components/learn/ArticleTypographyBar';
import PremiumTextField from '@/components/PremiumTextField';
import PremiumAutocomplete from '@/components/PremiumAutocomplete';
import PremiumButton from '@/components/PremiumButton';
import PremiumMarkdownEditor from '@/components/PremiumMarkdownEditor';
import PremiumVideoPlayer from '@/components/learn/blocks/PremiumVideoPlayer';
import PremiumDropdown from '@/components/PremiumDropdown';
import EcosystemJobPicker from '@/components/learn/EcosystemJobPicker';
import { useClipNotes } from '@/context/ClipNoteContext';
import { ClipNoteDrawer } from '../clips/ClipNoteDrawer';
import { BlockClipAttachmentPill } from '../clips/BlockClipAttachmentPill';
import { ArticleActionHub } from './ArticleActionHub';
import { PipelineGenerationModal } from './PipelineGenerationModal';
import { StreamDraftingModal } from './StreamDraftingModal';
import { ScratchpadModal } from './ScratchpadModal';
import { BlockScratchpadModal } from './BlockScratchpadModal';
import { EditorialPromptSidePane } from './EditorialPromptSidePane';
import { GeneratedBlockResult } from '@/lib/actions/articleDraftPipeline';
import { ParsedStreamBlock } from '@/lib/utils/articleStreamParser';
import { usePromptAssistant } from '@/context/PromptAssistantContext';
import { AddCustomBlockGrid, RICH_BLOCK_OPTIONS } from './AddCustomBlockGrid';
import { CoAuthorModal, CollaboratorItem } from './CoAuthorModal';
import { PublishConfigModal } from './PublishConfigModal';
import { parsePollOptions } from '@/components/learn/blocks/QuickPollBlock';

// ----------------------------------------------------------------------
// POLL OPTIONS EDITOR
// ----------------------------------------------------------------------
function PollOptionsEditor({ initialOptions, onChange, color }: { initialOptions: any, onChange: (opts: string) => void, color: string }) {
  const [options, setOptions] = useState<string[]>(() => parsePollOptions(initialOptions));
  const [newOption, setNewOption] = useState('');

  const handleAdd = () => {
    if (newOption.trim() && !options.includes(newOption.trim())) {
      const newOpts = [...options, newOption.trim()];
      setOptions(newOpts);
      onChange(JSON.stringify(newOpts));
      setNewOption('');
    }
  };

  const handleRemove = (idx: number) => {
    const newOpts = options.filter((_, i) => i !== idx);
    setOptions(newOpts);
    onChange(JSON.stringify(newOpts));
  };

  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', mb: 1.5, display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Poll Options
      </Typography>

      {options.length > 0 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
          {options.map((opt, i) => (
            <Box key={i} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: '#fff', p: 1.5, px: 2, borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <DragIndicatorIcon sx={{ color: 'rgba(0,0,0,0.2)', fontSize: 18 }} />
                <Typography sx={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>{opt}</Typography>
              </Box>
              <IconButton size="small" onClick={() => handleRemove(i)} color="error" sx={{ '&:hover': { bgcolor: 'rgba(239,68,68,0.1)' } }}>
                <DeleteIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Box>
          ))}
        </Box>
      )}

      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <PremiumTextField
          fullWidth size="small" placeholder="Add an option..."
          value={newOption} onChange={e => setNewOption(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleAdd()}
          colorTheme={color}
        />
        <PremiumButton baseColor={color} onClick={handleAdd}>
          Add
        </PremiumButton>
      </Box>
    </Box>
  );
}

const AIImagePromptDisplay = ({ promptText, color }: { promptText: string, color: string }) => {
  const [copied, setCopied] = useState(false);
  if (!promptText) return null;
  return (
    <Box sx={{ mt: 1, mb: 1, p: 2, borderRadius: '12px', bgcolor: alpha(color, 0.05), border: `1px dashed ${alpha(color, 0.3)}`, display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography sx={{ fontSize: '0.75rem', fontWeight: 800, color: color, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <SparkleIcon sx={{ fontSize: 14 }} /> AI Image Prompt
        </Typography>
        <Button 
          size="small" 
          onClick={() => { navigator.clipboard.writeText(promptText); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
          sx={{ minWidth: 'auto', p: '4px 8px', fontSize: '0.7rem', fontWeight: 700, borderRadius: '6px', color: copied ? '#10b981' : color, bgcolor: copied ? 'rgba(16,185,129,0.1)' : alpha(color, 0.1) }}
        >
          {copied ? 'Copied!' : 'Copy'}
        </Button>
      </Box>
      <Typography sx={{ fontSize: '0.85rem', color: '#475569', fontStyle: 'italic', lineHeight: 1.5 }}>
        "{promptText}"
      </Typography>
    </Box>
  );
};

// ----------------------------------------------------------------------
// EVIDENCE GALLERY EDITOR
// ----------------------------------------------------------------------
function EvidenceGalleryEditor({ initialItems, onChange, color, blockId, uploadFn, uploading }: { initialItems: any[], onChange: (items: any[]) => void, color: string, blockId: string, uploadFn: any, uploading: boolean }) {
  const [items, setItems] = useState<any[]>(initialItems && initialItems.length > 0 ? initialItems : [{ url: '', caption: '', sourceName: '', sourceUrl: '' }]);

  const updateItem = (index: number, field: string, value: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
    onChange(newItems);
  };

  const updateItemFields = (index: number, fields: Record<string, string>) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], ...fields };
    setItems(newItems);
    onChange(newItems);
  };

  const addItem = () => {
    const newItems = [...items, { url: '', caption: '', sourceName: '', sourceUrl: '' }];
    setItems(newItems);
    onChange(newItems);
  };

  const removeItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    if (newItems.length === 0) newItems.push({ url: '', caption: '', sourceName: '', sourceUrl: '' });
    setItems(newItems);
    onChange(newItems);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {items.map((item, i) => (
        <Box key={i} sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3, p: 2, border: '1px solid rgba(0,0,0,0.05)', borderRadius: 3, bgcolor: '#f8fafc', position: 'relative' }}>
          {items.length > 1 && (
            <IconButton onClick={() => removeItem(i)} size="small" sx={{ position: 'absolute', top: 8, right: 8, color: '#ef4444' }}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          )}
          <Box sx={{ flex: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
              <PremiumTextField
                fullWidth label={`Media/Embed URL`} size="small" colorTheme={color}
                placeholder="https://... or paste Twitter URL" value={item.url || ''} onChange={e => updateItem(i, 'url', e.target.value)}
              />
            </Box>
            <PremiumTextField
              fullWidth label="Caption" size="small" colorTheme={color}
              placeholder="Describe this visual..." value={item.caption || ''} onChange={e => updateItem(i, 'caption', e.target.value)}
            />
            {item.imagePrompt && <AIImagePromptDisplay promptText={item.imagePrompt} color={color} />}

            <Box sx={{ display: 'flex', gap: 2 }}>
              <PremiumTextField
                fullWidth label="Source Name (Optional)" size="small" colorTheme={color}
                placeholder="e.g. World Bank" value={item.sourceName || ''} onChange={e => updateItem(i, 'sourceName', e.target.value)}
              />
              <PremiumTextField
                fullWidth label="Source URL (Optional)" size="small" colorTheme={color}
                placeholder="https://..." value={item.sourceUrl || ''} onChange={e => updateItem(i, 'sourceUrl', e.target.value)}
              />
            </Box>
          </Box>
          <Box component="label" sx={{ flex: 1, borderRadius: '16px', overflow: 'hidden', bgcolor: 'rgba(0,0,0,0.02)', border: '2px dashed', borderColor: item.url ? 'transparent' : 'rgba(0,0,0,0.15)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 180, cursor: 'pointer', position: 'relative', '&:hover': { bgcolor: 'rgba(0,0,0,0.04)' } }}>
            <input type="file" hidden accept="image/*,video/*" onChange={(e) => {
              if (e.target.files?.[0]) {
                const file = e.target.files[0];
                const objUrl = uploadFn(blockId, file);
                const isVideo = file.type.startsWith('video/');
                updateItemFields(i, { url: objUrl, mediaType: isVideo ? 'video' : 'image' });
              }
            }} />
            {item.url ? (
              item.mediaType === 'video' || (item.url.match(/\.(mp4|webm|ogg)$/i) !== null) ? (
                <Box sx={{ width: '100%', height: '100%' }}>
                  <PremiumVideoPlayer src={item.url} autoPlay={false} />
                </Box>
              ) : (
                <img src={item.url} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              )
            ) : (
              <>
                <ImageIcon sx={{ fontSize: 40, color: 'rgba(0,0,0,0.2)', mb: 1 }} />
                <Typography sx={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 600 }}>Click to upload media</Typography>
                <Typography sx={{ color: '#94a3b8', fontSize: '0.75rem', mt: 0.5 }}>or paste an Embed URL</Typography>
              </>
            )}
          </Box>
        </Box>
      ))}
      <Button variant="outlined" onClick={addItem} startIcon={<AddIcon />} sx={{ alignSelf: 'flex-start', borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
        Add Another Image
      </Button>
    </Box>
  );
}

// ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ
// CONSTANTS & TYPES
// ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ

const ACCENT = '#f59e0b';
const ACCENT_DARK = '#d97706';

const CONTENT_TYPES = [
  { value: 'article', label: 'Article', color: '#3b82f6', icon: <Box sx={{ p: 1, borderRadius: 2, background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', color: '#fff', display: 'flex', boxShadow: '0 4px 10px rgba(59,130,246,0.3)' }}><ArticleIcon sx={{ fontSize: 24 }} /></Box>, desc: 'Interactive Block Builder' },
  { value: 'video', label: 'Video', color: '#ef4444', icon: <Box sx={{ p: 1, borderRadius: 2, background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)', color: '#fff', display: 'flex', boxShadow: '0 4px 10px rgba(239,68,68,0.3)' }}><VideoIcon sx={{ fontSize: 24 }} /></Box>, desc: 'Recorded tutorial' },
  { value: 'class', label: 'Masterclass', color: '#8b5cf6', icon: <Box sx={{ p: 1, borderRadius: 2, background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)', color: '#fff', display: 'flex', boxShadow: '0 4px 10px rgba(139,92,246,0.3)' }}><ClassIcon sx={{ fontSize: 24 }} /></Box>, desc: 'Multi-module course' },
  { value: 'livestream', label: 'Livestream', color: '#10b981', icon: <Box sx={{ p: 1, borderRadius: 2, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#fff', display: 'flex', boxShadow: '0 4px 10px rgba(16,185,129,0.3)' }}><LivestreamIcon sx={{ fontSize: 24 }} /></Box>, desc: 'Live broadcast event' },
  { value: 'report', label: 'Report', color: '#f59e0b', icon: <Box sx={{ p: 1, borderRadius: 2, background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: '#fff', display: 'flex', boxShadow: '0 4px 10px rgba(245,158,11,0.3)' }}><ReportIcon sx={{ fontSize: 24 }} /></Box>, desc: 'PDF document' },
] as const;

const SLIDESHOW_IMAGES = [
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1200',
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=1200',
  'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=1200',
];

import { 
  getBlueprint, 
  FORMAT_CONFIG, 
  ERA_CONFIG, 
  MATRIX_DESCRIPTIONS,
  BLOCK_DEFINITIONS,
  ArticleFormat, 
  ArticleEra, 
  SopBlock, 
  BlockType 
} from '@/lib/config/articleBlueprints';

const FORMAT_SHORT_DESCRIPTIONS: Record<ArticleFormat, string> = {
  brief: "Systemic market bottlenecks and real-time forces.",
  memo: "Capital deployment, TAM thesis, and investor returns.",
  playbook: "Step-by-step field protocols and operator survival SOPs.",
  comparison: "Rigorous showdown between models, tech, or locations.",
  culture: "Frontline human stories, labor dynamics, and incentives.",
};



// ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ
// SPIKY TITLE TEMPLATES
// ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ
const SPIKY_TITLE_TEMPLATES: Record<string, string[]> = {
  past: [
    "The [Failed Buzzword] Illusion: Why [Old Tech/Policy] Actually Destroyed [Value Chain Actor] in [Location], and Why [Target Persona] Must [Action]",
    "The Death of [Old System]: How [Macro Shock] Killed [Location]'s [Sector] in the Early 2020s, and Why [Target Persona] Must [Action]",
    "The [Metric/Dollar Amount] Mistake: Why [Location]'s [Value Chain Actors] Completely Abandoned [Failed Project], and Why [Target Persona] Must [Action]",
    "From [Good Intention] to [Bad Outcome]: The Tragic Legacy of [Old Method] for [Location]'s [Value Chain Actor], and Why [Target Persona] Must [Action]"
  ],
  present: [
    "The [Metric/Percentage] Paradox: Why [Location]'s [Value Chain Actor] is Surviving by [Unexpected Hack], and Why [Target Persona] Must [Action]",
    "Bypassing the [Broken Gatekeeper]: How [Value Chain Actor] in [Location] Are Using [New Method] Right Now, and Why [Target Persona] Must [Action]",
    "The Unspoken Truth About [Trend]: Why [Location]'s [Sector] Now Relies on [Controversial/Messy Fix], and Why [Target Persona] Must [Action]",
    `[Factor A] vs. [Factor B]: Why Only [Specific Winner] Can Afford to [Action] in ${new Date().getFullYear()} [Location], and Why [Target Persona] Must [Action]`
  ],
  future: [
    "The End of [Current Bottleneck]: How [Emerging Tech] Will Permanently Disrupt [Location]'s [Sector] by [Year], and Why [Target Persona] Must [Action]",
    "[Action Verb] the [Old Way]: Why [Value Chain Actor] Will Use [New Tech] to Bypass [Gatekeeper], and Why [Target Persona] Must [Action]",
    "From [Old Concept] to [New Concept]: The 2030 Roadmap for [Location]'s [Value Chain Actor], and Why [Target Persona] Must [Action]",
    "The [Metric/Market Size] Takeover: Why [Emerging Tech/Policy] is the Ultimate Bet for [Location] by 2030, and Why [Target Persona] Must [Action]"
  ]
};

const EXEC_SUMMARY_LABELS: Record<string, [string, string, string]> = {
  past: ["The Original Promise", "The Friction Point", "The Loss"],
  present: ["The Crisis", "The Workaround", "The Actor Affected"],
  future: ["The Dying Paradigm", "The Disruption", "The Year"]
};

// ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ
// SORTABLE WRAPPER
// ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ
function SortableBlockWrapper({ id, reorderUnlocked, children }: { id: string, reorderUnlocked: boolean, children: (attributes: any, listeners: any, setNodeRef: any, style: any, isDragging: boolean) => React.ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: !reorderUnlocked });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    position: 'relative' as const,
  };

  return (
    <>
      {children(attributes, listeners, setNodeRef, style, isDragging)}
    </>
  );
}

// ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ
// ANIMATIONS
// ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ

const slideUpFade = keyframes`
  from { opacity: 0; transform: translateY(40px); }
  to { opacity: 1; transform: translateY(0); }
`;

const toDateTimeLocalValue = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

// ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ
// COMPONENT
// ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ

export default function CreateLearnContentForm({ 
  onSuccess, 
  onCancel,
  postingAs = 'personal',
  selectedOrgId = null,
  onTypeChange,
  draftId = null,
  initialTaxonomy = null,
  initialType = 'article',
  initialDraftData = null
}: { 
  onSuccess?: () => void, 
  onCancel?: () => void,
  postingAs?: 'personal' | 'organization',
  selectedOrgId?: string | null,
  onTypeChange?: (type: string) => void,
  draftId?: string | null,
  initialTaxonomy?: {
    category?: string;
    subcategory?: string;
    timeframe?: string;
    commodity?: string;
    commodities?: string[];
    format?: ArticleFormat;
    targetDate?: string;
    title?: string;
    description?: string;
    contentScope?: LearnContentScope;
    campaignId?: string | null;
    chapterNumber?: number | null;
    spinoffFormat?: BookSpinoffFormat | null;
    crossPostToCore?: boolean;
  } | null,
  initialType?: string,
  initialDraftData?: any
}) {
  const { profile } = useSociety();
  const params = useParams();
  const tenantId = (params?.tenant as string) || 'food';
  const tenantConfig = getTenantConfig(tenantId);
  const challenges = tenantConfig.com.homepage.challenges;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingFiles, setPendingFiles] = useState<Record<string, File>>({});
  
  const { uploadFile, uploading } = useStorageUpload();
  const { suspendDock } = usePromptAssistant();

  // Wizard State
  const [step, setStep] = useState(() => (initialTaxonomy || initialDraftData || initialType ? 3 : 1));
  const [currentSlide, setCurrentSlide] = useState(0);

  // Suspend background Ideas Assistant while working inside the Article Canvas (Step 3)
  useEffect(() => {
    if (step === 3) {
      suspendDock(true);
    } else {
      suspendDock(false);
    }
    return () => {
      suspendDock(false);
    };
  }, [step, suspendDock]);

  const isBlockComplete = (b: any) => {
    switch (b.type) {
      case 'subheading': return !!b.content.text;
      case 'exec_summary': return !!b.content.point1 && !!b.content.point2 && !!b.content.point3;
      case 'myth_fact': return b.content.pairs && b.content.pairs.length > 0 && !!b.content.pairs[0].myth && !!b.content.pairs[0].fact;
      case 'core_interactive': return !!b.content.bionicText;
      case 'pull_quote': return !!b.content.quote && !!b.content.attribution;
      case 'media': return !!b.content.mediaUrl;
      case 'highlight_card': return !!b.content.imageUrl && !!b.content.caption;
      case 'data_embed': return !!b.content.iframeUrl;
      case 'live_poll': return !!b.content.question && !!b.content.options;
      case 'strategic_directive': return !!b.content.urgencyLevel && !!b.content.targetPersona;
      case 'call_to_action': return !!b.content.macroCtaId;
      case 'comparison_matrix': return !!b.content.optionAName && !!b.content.optionBName;
      case 'unit_economics_card': return !!b.content.tam || !!b.content.targetIrr;
      case 'protocol_steps': return Array.isArray(b.content.steps) && b.content.steps.length > 0;
      case 'timeline_tracker': return Array.isArray(b.content.milestones) && b.content.milestones.length > 0;
      case 'persona_dossier': return !!b.content.name && !!b.content.fieldQuote;
      case 'ecosystem_embed': return (!!b.content.title && !!b.content.ctaLink) || (Array.isArray(b.content.jobs) && b.content.jobs.length > 0 && !!b.content.jobs[0].title && !!b.content.jobs[0].ctaLink);
      default: return false;
    }
  };

  const handleImageUpload = (blockId: string, field: string, file: File) => {
    setPendingFiles(prev => ({ ...prev, [blockId]: file }));
    const objectUrl = URL.createObjectURL(file);
    updateBlock(blockId, field, objectUrl);
  };

  const registerNestedUpload = (blockId: string, file: File) => {
    const objectUrl = URL.createObjectURL(file);
    // Use a composite key including the unique blob URL so we can store multiple files per block
    setPendingFiles(prev => ({ ...prev, [`${blockId}::${objectUrl}`]: file }));
    return objectUrl;
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % SLIDESHOW_IMAGES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Step 2: Category Accordion
  const [activeAccordionIdx, setActiveAccordionIdx] = useState(0);
  const [categoryLocked, setCategoryLocked] = useState(false);
  const [showSubcategories, setShowSubcategories] = useState(false);
  const [selectedTimeframe, setSelectedTimeframe] = useState<'past'|'present'|'future'|''>('');
  const [showTitleSection, setShowTitleSection] = useState(false);
  const accordionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  const [currentDraftId, setCurrentDraftId] = useState<string | null>(draftId && draftId !== 'new' ? draftId : null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Collaborators & Co-authorship State
  const [collaborators, setCollaborators] = useState<CollaboratorItem[]>([]);
  const [isCoAuthorModalOpen, setIsCoAuthorModalOpen] = useState(false);

  // Publish Configuration Modal State
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);

  // Autosave State
  const [lastAutosavedAt, setLastAutosavedAt] = useState<Date | null>(null);
  const [isAutosaving, setIsAutosaving] = useState(false);
  const lastSavedContentRef = useRef<string>('');

  // Framework In-Progress Draft Resumption
  const [detectedDraft, setDetectedDraft] = useState<any>(null);
  const [checkingDraft, setCheckingDraft] = useState(false);

  // Auto-cycle accordion when not locked
  useEffect(() => {
    if (step !== 2 || categoryLocked) return;
    accordionTimerRef.current = setInterval(() => {
      setActiveAccordionIdx(prev => (prev + 1) % challenges.length);
    }, 3000);
    return () => {
      if (accordionTimerRef.current) clearInterval(accordionTimerRef.current);
    };
  }, [step, categoryLocked, challenges.length]);

  const handleCategorySelect = useCallback((idx: number, catId: string) => {
    setActiveAccordionIdx(idx);
    setSelectedCategory(catId);
    setCategoryLocked(true);
    setSelectedSubcategory('');
    setSelectedTimeframe('');
    setShowTitleSection(false);
    if (accordionTimerRef.current) clearInterval(accordionTimerRef.current);
    // Show subcategories quickly so it slides up alongside the lock animation
    setTimeout(() => setShowSubcategories(true), 50);
  }, []);

  const handleSubcategorySelect = useCallback((subId: string) => {
    setSelectedSubcategory(subId);
  }, []);

  const handleTimeframeSelect = useCallback((tf: 'past'|'present'|'future') => {
    setSelectedTimeframe(tf);
    setBlocks([]);
    setTimeout(() => setShowTitleSection(true), 400);
  }, []);

  const handleResetCategory = useCallback(() => {
    setCategoryLocked(false);
    setShowSubcategories(false);
    setSelectedSubcategory('');
    setSelectedTimeframe('');
    setShowTitleSection(false);
  }, []);

  // Core fields
  const [title, setTitle] = useState(() => initialDraftData?.title || initialTaxonomy?.title || '');
  const [description, setDescription] = useState(() => initialDraftData?.description || initialTaxonomy?.description || '');
  const [type, setType] = useState<CreateLearnContentPayload['type'] | ''>(() => (initialDraftData?.type || initialType || '') as CreateLearnContentPayload['type'] | '');
  
  const activeThemeColor = CONTENT_TYPES.find(c => c.value === type)?.color || ACCENT;
  
  const handleTypeSelect = (newType: CreateLearnContentPayload['type']) => {
    setType(newType);
    if (onTypeChange) onTypeChange(newType);
  };
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('');
  const [selectedCommodity, setSelectedCommodity] = useState<string>('');
  const [selectedCommodities, setSelectedCommodities] = useState<string[]>([]);
  const [selectedFormat, setSelectedFormat] = useState<ArticleFormat>('brief');
  const [selectedEra, setSelectedEra] = useState<ArticleEra>('present');
  const [hasLaunchedAssistant, setHasLaunchedAssistant] = useState(false);
  const [thumbnailUrl, setThumbnailUrl] = useState(() => initialDraftData?.thumbnailUrl || '');
  const [articleEditorMode, setArticleEditorMode] = useState<'framework' | 'canvas'>('framework');

  // Primary Home (Scope), Book/Project Link, and Paid Access State
  const [contentScope, setContentScope] = useState<LearnContentScope>(() =>
    normalizeLearnScope(initialTaxonomy?.contentScope ?? initialDraftData?.contentScope)
  );
  const [campaignId, setCampaignId] = useState<string>(() =>
    String(initialTaxonomy?.campaignId ?? initialDraftData?.campaignId ?? '')
  );
  const [chapterNumber, setChapterNumber] = useState<number | null>(() => {
    const raw = initialTaxonomy?.chapterNumber ?? initialDraftData?.chapterNumber;
    if (raw === undefined || raw === null || raw === '') return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) ? parsed : null;
  });
  const [spinoffFormat, setSpinoffFormat] = useState<BookSpinoffFormat | null>(() =>
    normalizeSpinoffFormat(initialTaxonomy?.spinoffFormat ?? initialDraftData?.spinoffFormat)
  );
  const [crossPostToCore, setCrossPostToCore] = useState<boolean>(() =>
    Boolean(initialTaxonomy?.crossPostToCore ?? initialDraftData?.crossPostToCore)
  );
  const [isPaid, setIsPaid] = useState<boolean>(() => Boolean(initialDraftData?.isPaid));
  const [costNP, setCostNP] = useState<string>(() =>
    initialDraftData?.costNP !== undefined && initialDraftData?.costNP !== null
      ? String(initialDraftData.costNP)
      : ''
  );
  const [selectableCampaigns, setSelectableCampaigns] = useState<SelectableBookOrProjectOption[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState<boolean>(true);
  const [uploadingCover, setUploadingCover] = useState<boolean>(false);
  const [uploadingMediaAsset, setUploadingMediaAsset] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    async function loadSelectableCampaigns() {
      try {
        const items = await getSelectableBooksAndProjectsForLearn();
        if (!cancelled && Array.isArray(items)) {
          setSelectableCampaigns(items);
        }
      } catch (err) {
        console.error('Failed to load books and projects:', err);
      } finally {
        if (!cancelled) {
          setLoadingCampaigns(false);
        }
      }
    }
    loadSelectableCampaigns();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedBook = useMemo(
    () => selectableCampaigns.find((item) => item.id === campaignId) || null,
    [selectableCampaigns, campaignId]
  );
  const cropFree = useMemo(
    () => isCropFreeTaxonomy({ contentScope, category: selectedCategory }),
    [contentScope, selectedCategory]
  );

  const { openClipDrawer, getNotesForPair, getNotesForBlock } = useClipNotes();
  const currentPairNotes = useMemo(() => {
    if (!selectedCommodity || !selectedCategory) return [];
    return getNotesForPair(selectedCommodity, selectedCategory);
  }, [getNotesForPair, selectedCommodity, selectedCategory]);

  const normalizeSubcategoryString = (str?: string): string => {
    if (!str) return '';
    return str
      .toLowerCase()
      .replace(/^[\s#0-9.-]+/, '') // strip leading numbers like "1.", "01 - ", "#1 "
      .replace(/\s*\(.*?\)\s*$/, '') // strip trailing brackets
      .replace(/&/g, ' and ') // normalize & to and
      .replace(/[^a-z0-9\s]/g, ' ') // replace special chars with spaces
      .replace(/\s+/g, ' ') // collapse multiple spaces
      .trim();
  };

  const isSubcategoryMatch = useCallback((sub: { id: string; title: string; desc?: string; shortName?: string }, targetVal?: string): boolean => {
    if (!targetVal) return false;
    
    const normTarget = normalizeSubcategoryString(targetVal);
    if (!normTarget) return false;
    
    const normId = normalizeSubcategoryString(sub.id);
    const normTitle = normalizeSubcategoryString(sub.title);
    const normShortName = normalizeSubcategoryString((sub as any).shortName);
    
    // 1. Exact normalized match
    if (normId === normTarget || normTitle === normTarget || normShortName === normTarget) return true;
    
    // 2. Direct inclusion match
    if (normTarget.length >= 3) {
      if (normId && (normId.includes(normTarget) || normTarget.includes(normId))) return true;
      if (normTitle && (normTitle.includes(normTarget) || normTarget.includes(normTitle))) return true;
      if (normShortName && (normShortName.includes(normTarget) || normTarget.includes(normShortName))) return true;
    }

    // 3. Token overlap match
    const targetWords = normTarget.split(' ').filter(w => w.length > 2 && !['and', 'the', 'for', 'with'].includes(w));
    const titleWords = normTitle.split(' ').filter(w => w.length > 2 && !['and', 'the', 'for', 'with'].includes(w));
    if (targetWords.length > 0 && titleWords.length > 0) {
      const matchingWords = targetWords.filter(tw => titleWords.some(titleW => titleW.includes(tw) || tw.includes(titleW)));
      if (matchingWords.length >= Math.min(2, targetWords.length)) {
        return true;
      }
    }

    // 4. Raw string inclusion check
    const rawSubFull = (sub.title || '').toLowerCase();
    const rawTargetFull = targetVal.toLowerCase();
    if (rawSubFull.includes(rawTargetFull) || rawTargetFull.includes(rawSubFull)) return true;

    return false;
  }, []);

  const resolveChallenge = useCallback((catIdentifier?: string) => {
    if (!catIdentifier) return challenges[0];
    const clean = catIdentifier.toLowerCase().trim();
    const byId = challenges.find(c => c.id.toLowerCase() === clean);
    if (byId) return byId;
    const byTitle = challenges.find(c => c.title.toLowerCase() === clean);
    if (byTitle) return byTitle;
    const byInc = challenges.find(c => c.title.toLowerCase().includes(clean) || clean.includes(c.title.toLowerCase()) || clean.includes(c.id.toLowerCase()) || c.id.toLowerCase().includes(clean));
    if (byInc) return byInc;
    return challenges[0];
  }, [challenges]);

  const currentSelectedChallenge = useMemo(() => {
    return resolveChallenge(selectedCategory);
  }, [resolveChallenge, selectedCategory]);

  const subcategoriesInSelectedCategory = useMemo(() => {
    return (currentSelectedChallenge?.subcategories || []).map((s: any) => ({
      id: s.id,
      title: s.title,
      description: s.desc || s.description || '',
      imageUrl: s.imageUrl || currentSelectedChallenge?.imageUrl || '',
      groupName: s.groupName || '',
      categoryId: currentSelectedChallenge?.id || '',
      categoryTitle: currentSelectedChallenge?.title || ''
    }));
  }, [currentSelectedChallenge]);

  const activeSubcategoryObj = useMemo(() => {
    if (!selectedSubcategory) return null;
    return subcategoriesInSelectedCategory.find(s => s.id === selectedSubcategory || isSubcategoryMatch(s, selectedSubcategory)) || null;
  }, [subcategoriesInSelectedCategory, selectedSubcategory, isSubcategoryMatch]);

  const isSubcategoryValid = Boolean(activeSubcategoryObj);
  const isBlueprintFilled = useMemo(() => {
    if (contentScope === 'book_project') {
      return Boolean(campaignId && spinoffFormat);
    }
    if (contentScope === 'standalone') {
      return Boolean(selectedFormat);
    }
    return Boolean(isSubcategoryValid && selectedFormat && selectedEra);
  }, [contentScope, campaignId, spinoffFormat, selectedFormat, selectedEra, isSubcategoryValid]);
  const currentBlueprint = useMemo(() => getBlueprint(selectedFormat, selectedEra) || [], [selectedFormat, selectedEra]);
  const activeFormatMeta = FORMAT_CONFIG[selectedFormat] || FORMAT_CONFIG.brief;
  const activeEraMeta = ERA_CONFIG[selectedEra] || ERA_CONFIG.present;

  const initialTaxonomyKey = useMemo(() => {
    if (!initialTaxonomy) return null;
    return JSON.stringify(initialTaxonomy);
  }, [initialTaxonomy]);
  const prevTaxonomyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!initialTaxonomy || initialTaxonomyKey === prevTaxonomyKeyRef.current) return;
    // CRITICAL: If we are editing an existing draft or draft blocks are present, do not wipe blocks or force framework mode!
    if ((draftId && draftId !== 'new') || (initialDraftData?.articleBlocks || initialDraftData?.article?.blocks)) return;
    prevTaxonomyKeyRef.current = initialTaxonomyKey;

    setType((initialType as any) || 'article');
    const resolvedScope = normalizeLearnScope(initialTaxonomy.contentScope);
    if (initialTaxonomy.contentScope) {
      setContentScope(resolvedScope);
    }
    if (initialTaxonomy.campaignId !== undefined) {
      setCampaignId(initialTaxonomy.campaignId || '');
    }
    if (initialTaxonomy.chapterNumber !== undefined) {
      setChapterNumber(initialTaxonomy.chapterNumber ?? null);
    }
    if (initialTaxonomy.spinoffFormat !== undefined) {
      setSpinoffFormat(normalizeSpinoffFormat(initialTaxonomy.spinoffFormat));
    }
    if (initialTaxonomy.crossPostToCore !== undefined) {
      setCrossPostToCore(Boolean(initialTaxonomy.crossPostToCore));
    }

    if (initialTaxonomy.commodity) setSelectedCommodity(initialTaxonomy.commodity);
    if (initialTaxonomy.commodities && Array.isArray(initialTaxonomy.commodities) && initialTaxonomy.commodities.length > 0) {
      setSelectedCommodities(initialTaxonomy.commodities);
      if (!initialTaxonomy.commodity) {
        setSelectedCommodity(formatCommoditySelectionTitle(initialTaxonomy.commodities));
      }
    } else if (initialTaxonomy.commodity) {
      setSelectedCommodities([initialTaxonomy.commodity]);
    }

    if (resolvedScope === 'foodnerve_core' || initialTaxonomy.category) {
      let targetCat = resolveChallenge(initialTaxonomy.category);
      let finalSubId = '';

      const rawSub = initialTaxonomy.subcategory || (initialTaxonomy as any).subcategoryId;
      if (rawSub) {
        // Search in target category first
        const currentSubs = (targetCat.subcategories || []).map((s: any) => ({ id: s.id, title: s.title, shortName: s.shortName }));
        const matchInCat = currentSubs.find((s: any) => isSubcategoryMatch(s, rawSub));
        if (matchInCat) {
          finalSubId = matchInCat.id;
        } else {
          // Search across other challenges if mismatched
          for (const chal of challenges) {
            const cSubs = (chal.subcategories || []).map((s: any) => ({ id: s.id, title: s.title, shortName: s.shortName }));
            const found = cSubs.find((s: any) => isSubcategoryMatch(s, rawSub));
            if (found) {
              targetCat = chal;
              finalSubId = found.id;
              break;
            }
          }
          if (!finalSubId) finalSubId = rawSub;
        }
      }

      setSelectedCategory(targetCat.id);
      setSelectedSubcategory(finalSubId);
    }

    if (initialTaxonomy.format) {
      const rawFmt = String(initialTaxonomy.format).toLowerCase().trim();
      const validFmt: ArticleFormat = ['brief', 'memo', 'playbook', 'comparison', 'culture'].includes(rawFmt)
        ? (rawFmt as ArticleFormat)
        : 'brief';
      setSelectedFormat(validFmt);
    }

    const rawEraSource = initialTaxonomy.timeframe || (initialTaxonomy as any).era;
    if (rawEraSource) {
      const rawEraStr = String(rawEraSource).toLowerCase().trim();
      const validEra: ArticleEra = rawEraStr.includes('past') ? 'past' : rawEraStr.includes('futur') ? 'future' : 'present';
      setSelectedTimeframe(validEra as any);
      setSelectedEra(validEra);
    }

    if (initialTaxonomy.targetDate) {
      setTargetDate(toDateTimeLocalValue(initialTaxonomy.targetDate));
      setPublishMode('scheduled');
    }
    if (initialTaxonomy.title) setTitle(initialTaxonomy.title);
    if (initialTaxonomy.description) setDescription(initialTaxonomy.description);

    // Keep blocks empty initially so the creator sees the Framework Blueprint preview & "Load This Framework" button
    setBlocks([]);
    setArticleEditorMode('framework');
    setStep(3); // Jump directly to builder
  }, [initialTaxonomyKey, initialTaxonomy, initialType, challenges, isSubcategoryMatch, resolveChallenge]);

  useEffect(() => {
    if (initialDraftData) {
      setType(initialDraftData.type || (initialType as any) || 'article');
      if (initialDraftData.title) setTitle(initialDraftData.title || '');
      if (initialDraftData.description) setDescription(initialDraftData.description || '');
      if (initialDraftData.thumbnailUrl) setThumbnailUrl(initialDraftData.thumbnailUrl);
      if (initialDraftData.contentScope) setContentScope(normalizeLearnScope(initialDraftData.contentScope));
      if (initialDraftData.campaignId !== undefined) setCampaignId(initialDraftData.campaignId || '');
      if (initialDraftData.chapterNumber !== undefined) {
        const parsedChapter = Number(initialDraftData.chapterNumber);
        setChapterNumber(
          initialDraftData.chapterNumber !== null && initialDraftData.chapterNumber !== '' && Number.isInteger(parsedChapter)
            ? parsedChapter
            : null
        );
      }
      if (initialDraftData.spinoffFormat !== undefined) {
        setSpinoffFormat(normalizeSpinoffFormat(initialDraftData.spinoffFormat));
      }
      if (initialDraftData.crossPostToCore !== undefined) {
        setCrossPostToCore(Boolean(initialDraftData.crossPostToCore));
      }
      if (initialDraftData.isPaid !== undefined) {
        setIsPaid(Boolean(initialDraftData.isPaid));
      }
      if (initialDraftData.costNP !== undefined && initialDraftData.costNP !== null) {
        setCostNP(String(initialDraftData.costNP));
      }
      if (initialDraftData.video?.videoUrl || initialDraftData.videoUrl) {
        setVideoUrl(initialDraftData.video?.videoUrl || initialDraftData.videoUrl || '');
      }
      if (initialDraftData.video?.duration || initialDraftData.class?.totalDuration || initialDraftData.duration) {
        setDuration(initialDraftData.video?.duration || initialDraftData.class?.totalDuration || initialDraftData.duration || '');
      }
      if (initialDraftData.class?.moduleCount || initialDraftData.classModules) {
        setClassModules(Number(initialDraftData.class?.moduleCount || initialDraftData.classModules) || 1);
      }
      if (initialDraftData.report?.pdfUrl || initialDraftData.reportPdfUrl) {
        setReportPdfUrl(initialDraftData.report?.pdfUrl || initialDraftData.reportPdfUrl || '');
      }
      if (initialDraftData.report?.pageCount || initialDraftData.reportPages) {
        setReportPages(Number(initialDraftData.report?.pageCount || initialDraftData.reportPages) || 1);
      }
      if (initialDraftData.commodities && Array.isArray(initialDraftData.commodities)) {
        setSelectedCommodities(initialDraftData.commodities);
      }
      if (initialDraftData.commodity) {
        setSelectedCommodity(initialDraftData.commodity);
        if (!initialDraftData.commodities || initialDraftData.commodities.length === 0) {
          setSelectedCommodities([initialDraftData.commodity]);
        }
      }
      if (initialDraftData.category) setSelectedCategory(initialDraftData.category || '');
      
      const rawSub = initialDraftData.subcategory || (initialDraftData as any).subcategoryId;
      if (rawSub) {
        const matched = subcategoriesInSelectedCategory.find(s => isSubcategoryMatch(s, rawSub));
        if (matched) {
          setSelectedSubcategory(matched.id);
        } else {
          setSelectedSubcategory(rawSub);
        }
      }

      if (initialDraftData.format) {
        const rawFmt = String(initialDraftData.format).toLowerCase().trim();
        const validFmt: ArticleFormat = ['brief', 'memo', 'playbook', 'comparison', 'culture'].includes(rawFmt)
          ? (rawFmt as ArticleFormat)
          : 'brief';
        setSelectedFormat(validFmt);
      }

      const rawEraSource = initialDraftData.timeframe || (initialDraftData as any).era;
      if (rawEraSource) {
        const rawEraStr = String(rawEraSource).toLowerCase().trim();
        const validEra: ArticleEra = rawEraStr.includes('past') ? 'past' : rawEraStr.includes('futur') ? 'future' : 'present';
        setSelectedTimeframe(validEra as any);
        setSelectedEra(validEra);
      }
      
      if (initialDraftData.targetDate) {
        try {
          const d = new Date(initialDraftData.targetDate);
          setTargetDate(toDateTimeLocalValue(d.toISOString()));
          setPublishMode('scheduled');
        } catch (e) {
          console.error('Invalid targetDate format', e);
        }
      }
      
      if (initialDraftData.collaborators) {
        try {
          const parsed = typeof initialDraftData.collaborators === 'string'
            ? JSON.parse(initialDraftData.collaborators)
            : initialDraftData.collaborators;
          if (Array.isArray(parsed)) setCollaborators(parsed);
        } catch (e) {
          console.error('Invalid collaborators format', e);
        }
      }

      if (initialDraftData.bottleneckTags) {
        try {
          const tags = typeof initialDraftData.bottleneckTags === 'string'
            ? JSON.parse(initialDraftData.bottleneckTags)
            : initialDraftData.bottleneckTags;
          if (Array.isArray(tags)) {
            const commTags = tags.filter((t: string) => commoditiesList.includes(t));
            if (commTags.length > 0) {
              setSelectedCommodities(prev => prev.length > 0 ? prev : commTags);
            }
            if (
              !initialDraftData.commodity &&
              commTags.length > 0 &&
              !isCropFreeTaxonomy({
                contentScope: initialDraftData.contentScope,
                category: initialDraftData.category,
              })
            ) {
              setSelectedCommodity(commTags[commTags.length - 1]);
            }
          }
        } catch (e) {}
      }

      const sourceBlocks = initialDraftData.articleBlocks || initialDraftData.article?.blocks;
      if (sourceBlocks && sourceBlocks.length > 0) {
        // Sort blocks by orderIndex just in case
        const sorted = [...sourceBlocks].sort((a: any, b: any) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
        const validBlocks = sorted
          .filter((b: any) => {
            const bType = (b.blockType || b.type) as BlockType;
            return bType && BLOCK_DEFINITIONS[bType];
          })
          .map((b: any, idx: number) => {
            const bType = (b.blockType || b.type) as BlockType;
            let content = {};
            if (typeof b.content === 'object' && b.content !== null) {
              content = b.content;
            } else if (typeof b.content === 'string') {
              try {
                const parsed = JSON.parse(b.content);
                content = typeof parsed === 'object' && parsed !== null ? parsed : { text: b.content };
              } catch {
                content = { text: b.content };
              }
            }
            return {
              id: b.id || `block_${Date.now()}_${idx}`,
              type: bType,
              role: BLOCK_DEFINITIONS[bType]?.label || 'Analysis',
              content
            };
          });

        if (validBlocks.length > 0) {
          setBlocks(validBlocks);
        }
        setArticleEditorMode('canvas');
      } else {
        setArticleEditorMode('canvas');
      }
      
      setStep(3); // Jump directly to builder
    }
  }, [initialDraftData, initialType, subcategoriesInSelectedCategory, isSubcategoryMatch]);

  // Media fields
  const [videoUrl, setVideoUrl] = useState('');
  const [duration, setDuration] = useState('');
  const [classModules, setClassModules] = useState<number>(1);
  const [reportPdfUrl, setReportPdfUrl] = useState('');
  const [reportPages, setReportPages] = useState<number>(1);
  const [targetDate, setTargetDate] = useState<string>('');
  const [publishMode, setPublishMode] = useState<'immediate' | 'scheduled'>('immediate');

  // Blocks fields (For Articles)
  const [blocks, setBlocks] = useState<Array<{ id: string, type: BlockType, content: Record<string, any>, role?: string, sopDesc?: string, sopHint?: string }>>([]);
  const [flippedBlockId, setFlippedBlockId] = useState<string | null>(null);
  const [reorderUnlocked, setReorderUnlocked] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [mediaUrlMode, setMediaUrlMode] = useState<Record<string, boolean>>({});
  const [isPipelineModalOpen, setIsPipelineModalOpen] = useState(false);
  const [isStreamModalOpen, setIsStreamModalOpen] = useState(false);
  const [isPromptSidePaneOpen, setIsPromptSidePaneOpen] = useState(false);
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);
  const [activeScratchpadBlock, setActiveScratchpadBlock] = useState<{ block: any, index: number } | null>(null);
  const [canvasAnchorFormat, setCanvasAnchorFormat] = useState<null | HTMLElement>(null);
  const [canvasAnchorEra, setCanvasAnchorEra] = useState<null | HTMLElement>(null);

  // Fallback direct draft loader if initialDraftData is missing or lacking blocks
  useEffect(() => {
    if (!draftId || draftId === 'new') return;
    if (blocks.length > 0) return;

    let cancelled = false;
    async function loadFullDraft() {
      try {
        const res = await getCollaborationDraft(draftId as string, profile?.uid);
        if (cancelled || !res.success || !res.draft) return;
        const d = res.draft;

        setCurrentDraftId(d.id);
        setType((d.type as any) || 'article');
        if (d.title) setTitle(d.title);
        if (d.description) setDescription(d.description);
        if (d.thumbnailUrl) setThumbnailUrl(d.thumbnailUrl);
        if ((d as any).contentScope) setContentScope(normalizeLearnScope((d as any).contentScope));
        if ((d as any).campaignId !== undefined) setCampaignId((d as any).campaignId || '');
        if ((d as any).chapterNumber !== undefined) {
          const parsedCh = Number((d as any).chapterNumber);
          setChapterNumber((d as any).chapterNumber !== null && Number.isInteger(parsedCh) ? parsedCh : null);
        }
        if ((d as any).spinoffFormat !== undefined) setSpinoffFormat(normalizeSpinoffFormat((d as any).spinoffFormat));
        if ((d as any).crossPostToCore !== undefined) setCrossPostToCore(Boolean((d as any).crossPostToCore));
        if ((d as any).isPaid !== undefined) setIsPaid(Boolean((d as any).isPaid));
        if ((d as any).costNP !== undefined && (d as any).costNP !== null) setCostNP(String((d as any).costNP));
        if ((d as any).video?.videoUrl) setVideoUrl((d as any).video.videoUrl);
        if ((d as any).video?.duration || (d as any).class?.totalDuration) {
          setDuration((d as any).video?.duration || (d as any).class?.totalDuration || '');
        }
        if ((d as any).class?.moduleCount) setClassModules(Number((d as any).class.moduleCount) || 1);
        if ((d as any).report?.pdfUrl) setReportPdfUrl((d as any).report.pdfUrl);
        if ((d as any).report?.pageCount) setReportPages(Number((d as any).report.pageCount) || 1);
        if (d.targetDate) {
          try {
            setTargetDate(toDateTimeLocalValue(new Date(d.targetDate).toISOString()));
          } catch {}
        }
        if (d.commodity && !isCropFreeTaxonomy({ contentScope: (d as any).contentScope, category: d.category })) {
          setSelectedCommodity(d.commodity);
        }
        if (d.category) setSelectedCategory(d.category);
        if (d.subcategory) setSelectedSubcategory(d.subcategory);

        if (d.format) {
          const rawFmt = String(d.format).toLowerCase().trim() as ArticleFormat;
          if (['brief', 'memo', 'playbook', 'comparison', 'culture'].includes(rawFmt)) {
            setSelectedFormat(rawFmt);
          }
        }
        const rawEra = d.timeframe || (d as any).era;
        if (rawEra) {
          const rawEraStr = String(rawEra).toLowerCase().trim();
          const validEra: ArticleEra = rawEraStr.includes('past') ? 'past' : rawEraStr.includes('futur') ? 'future' : 'present';
          setSelectedTimeframe(validEra as any);
          setSelectedEra(validEra);
        }

        const rawBlocks = d.article?.blocks || (d as any).articleBlocks;
        if (rawBlocks && rawBlocks.length > 0) {
          const sorted = [...rawBlocks].sort((a: any, b: any) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
          const valid = sorted
            .filter((b: any) => {
              const bType = (b.blockType || b.type) as BlockType;
              return bType && BLOCK_DEFINITIONS[bType];
            })
            .map((b: any, idx: number) => {
              const bType = (b.blockType || b.type) as BlockType;
              let content = {};
              if (typeof b.content === 'object' && b.content !== null) {
                content = b.content;
              } else if (typeof b.content === 'string') {
                try {
                  const parsed = JSON.parse(b.content);
                  content = typeof parsed === 'object' && parsed !== null ? parsed : { text: b.content };
                } catch {
                  content = { text: b.content };
                }
              }
              return {
                id: b.id || `block_${Date.now()}_${idx}`,
                type: bType,
                role: BLOCK_DEFINITIONS[bType]?.label || 'Analysis',
                content
              };
            });

          if (valid.length > 0) {
            setBlocks(valid);
          }
        }
        setArticleEditorMode('canvas');
        setStep(3);
      } catch (err) {
        console.error('Error hydrating draft by id:', err);
      }
    }

    loadFullDraft();
    return () => { cancelled = true; };
  }, [draftId, blocks.length, profile?.uid]);

  const toggleUrlMode = (id: string) => {
    setMediaUrlMode(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePipelineSuccess = useCallback((result: { title: string; description: string; blocks: GeneratedBlockResult[] }) => {
    if (result.title) setTitle(result.title);
    if (result.description) setDescription(result.description);
    if (result.blocks && result.blocks.length > 0) {
      const framework = getBlueprint(selectedFormat, selectedEra);
      const hydrated = result.blocks.map((b, idx) => {
        const sop = framework[idx];
        return {
          id: `block_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
          type: (sop?.type || b.type) as BlockType,
          role: sop?.role || b.role || 'Analysis',
          sopDesc: sop?.desc || '',
          sopHint: sop?.hint || '',
          content: b.content || {}
        };
      });
      setBlocks(hydrated);
      setArticleEditorMode('canvas');
    }
  }, [selectedFormat, selectedEra]);

  const handleSwitchCanvasBlueprint = useCallback((newFmt: ArticleFormat, newEra: ArticleEra) => {
    setSelectedFormat(newFmt);
    setSelectedEra(newEra);
    setSelectedTimeframe(newEra as any);
    
    const targetBlueprint = getBlueprint(newFmt, newEra);
    if (!targetBlueprint) return;
    
    // Re-map existing blocks while preserving entered content
    setBlocks(prevBlocks => {
      const existingPool = [...prevBlocks];
      const remappedBlocks: Array<{ id: string; type: BlockType; content: Record<string, any>; role?: string; sopDesc?: string; sopHint?: string }> = targetBlueprint.map((sop, idx) => {
        const existingIdx = existingPool.findIndex(b => b.type === sop.type);
        if (existingIdx !== -1) {
          const matched = existingPool[existingIdx];
          existingPool.splice(existingIdx, 1);
          return {
            ...matched,
            role: sop.role,
            sopDesc: sop.desc,
            sopHint: sop.hint
          };
        }
        // New block scaffold needed by new blueprint
        const defaultContent: Record<string, any> = {};
        if (sop.type === 'myth_fact') Object.assign(defaultContent, { myth: '', fact: '' });
        if (sop.type === 'live_poll') Object.assign(defaultContent, { question: '', options: '["Yes", "No"]' });
        if (sop.type === 'pull_quote') Object.assign(defaultContent, { quote: '', attribution: '' });
        if (sop.type === 'exec_summary') Object.assign(defaultContent, { point1: '', point2: '', point3: '', points: description || '' });
        if (sop.type === 'core_interactive') Object.assign(defaultContent, { bionicText: '', anchorQuestion: '', imageUrl: '' });
        if (sop.type === 'subheading') Object.assign(defaultContent, { text: title || '' });
        if (sop.type === 'comparison_matrix') Object.assign(defaultContent, { 
          optionAName: '', optionBName: '', winnerVerdict: '', 
          rows: [
            { criterion: 'CAPEX', optionAValue: '', optionBValue: '', winner: 'A' },
            { criterion: 'OPEX / mo', optionAValue: '', optionBValue: '', winner: 'B' },
            { criterion: 'Payback Period', optionAValue: '', optionBValue: '', winner: 'A' }
          ] 
        });
        if (sop.type === 'unit_economics_card') Object.assign(defaultContent, { 
          tam: '', targetIrr: '', ticketSize: '', paybackPeriod: '', grossMargin: '', primaryRisk: '', dealThesis: '' 
        });
        if (sop.type === 'protocol_steps') Object.assign(defaultContent, { 
          steps: [
            { stepNumber: 1, title: 'Initial Setup & Triage', role: 'Lead Operator', timeWindow: 'Day 1', description: '', checklist: ['Verify field safety protocols', 'Log baseline metrics'] }
          ] 
        });
        if (sop.type === 'timeline_tracker') Object.assign(defaultContent, { 
          milestones: [
            { dateOrYear: 'Milestone 1', title: 'Primary Catalyst', description: '', status: 'Trigger' }
          ] 
        });
        if (sop.type === 'persona_dossier') Object.assign(defaultContent, { 
          name: '', roleAndLocation: '', age: '', monthlyTurnover: '', bio: '', fieldQuote: '', avatarUrl: '' 
        });
        if (sop.type === 'ecosystem_embed') Object.assign(defaultContent, { 
          embedType: 'job', title: '', organization: '', location: '', compensationOrTarget: '', ctaText: 'Apply Now', ctaLink: '', jobId: '' 
        });
        return {
          id: `block_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
          type: sop.type as BlockType,
          content: defaultContent,
          role: sop.role,
          sopDesc: sop.desc,
          sopHint: sop.hint
        };
      });
      
      // Append any leftover custom blocks
      remappedBlocks.push(...existingPool);
      return remappedBlocks;
    });
  }, [title, description]);

  const handleStreamSync = useCallback((payload: { title?: string; description?: string; blocks: ParsedStreamBlock[] }) => {
    if (payload.title) setTitle(payload.title);
    if (payload.description) setDescription(payload.description);
    if (payload.blocks && payload.blocks.length > 0) {
      const hydrated = payload.blocks.map((b, idx) => ({
        id: `block_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
        type: b.type,
        role: b.role,
        sopDesc: b.sopDesc || '',
        sopHint: '',
        content: b.content || {}
      }));
      setBlocks(hydrated);
      setArticleEditorMode('canvas');
    }
  }, []);

  useEffect(() => {
    if (flippedBlockId) {
      setTimeout(() => {
        const el = document.getElementById(`block-${flippedBlockId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 250); // slight delay to allow flip animation to settle
    }
  }, [flippedBlockId]);

  // --- ACTION ITEMS CHECKLIST ---
  const actionItems = useMemo(() => {
    const items: Array<{ id: string, text: string }> = [];
    if (step !== 3) return items;
    
    blocks.forEach((b) => {
      // Missing Images
      const imageBlocks = ['highlight_card', 'quote_card', 'image_slider', 'interactive_poll', 'expert_analysis', 'pull_quote'];
      if (imageBlocks.includes(b.type)) {
        if (b.type === 'pull_quote' && (!b.content.avatarUrl || b.content.avatarUrl.trim() === '')) {
          items.push({ id: b.id, text: `Upload avatar for ${BLOCK_DEFINITIONS[b.type as keyof typeof BLOCK_DEFINITIONS]?.label || 'Block'}` });
        } else if (b.type !== 'pull_quote' && (!b.content.imageUrl || b.content.imageUrl.trim() === '')) {
          items.push({ id: b.id, text: `Upload image for ${BLOCK_DEFINITIONS[b.type as keyof typeof BLOCK_DEFINITIONS]?.label || 'Block'}` });
        }
      }
      
      // Missing Media Items (Evidence Block)
      if (b.type === 'media') {
        const hasMissingMedia = Array.isArray(b.content.items) && b.content.items.some((item: any) => !item.url || item.url.trim() === '');
        if (hasMissingMedia || !b.content.items || b.content.items.length === 0) {
          (b.content.items || [{ url: '' }]).forEach((item: any, itemIndex: number) => {
            if (!item.url || item.url.trim() === '') {
              items.push({ id: b.id, text: `Upload media ${itemIndex + 1} for Evidence Gallery` });
            }
          });
        }
      }
      
      // Missing CTA
      if (b.type === 'call_to_action') {
        if (!b.content.url || b.content.url.trim() === '') {
          items.push({ id: b.id, text: `Configure Final CTA URL` });
        }
      }
    });
    
    return items;
  }, [blocks, step]);

  const [isActionItemsMinimized, setIsActionItemsMinimized] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setBlocks((items) => {
        const oldIndex = items.findIndex(item => item.id === active.id);
        const newIndex = items.findIndex(item => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  }, []);

  const moveBlockUp = useCallback((index: number) => {
    if (index <= 0) return;
    setBlocks((items) => arrayMove(items, index, index - 1));
  }, []);

  const moveBlockDown = useCallback((index: number) => {
    setBlocks((items) => {
      if (index >= items.length - 1) return items;
      return arrayMove(items, index, index + 1);
    });
  }, []);

  const resetFrameworkOrder = useCallback(() => {
    const framework = getBlueprint(selectedFormat, selectedEra);
    if (!framework) return;
    
    const availableBlocks = [...blocks];
    const newBlocks: any[] = [];
    
    // Match blocks in exact framework order
    for (const fDef of framework) {
      const matchIdx = availableBlocks.findIndex(b => b.type === fDef.type);
      if (matchIdx !== -1) {
        newBlocks.push(availableBlocks[matchIdx]);
        availableBlocks.splice(matchIdx, 1);
      }
    }
    
    // Add any leftovers
    newBlocks.push(...availableBlocks);
    
    setBlocks(newBlocks);
    setReorderUnlocked(false);
    setShowResetModal(false);
  }, [blocks, selectedFormat, selectedEra]);

  const generateSlug = (t: string) => t.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

  const handleAddBlock = (bType: BlockType) => {
    const newBlock = { id: Math.random().toString(), type: bType, content: {} };
    // Initialize default fields based on type
    if (bType === 'myth_fact') newBlock.content = { myth: '', fact: '' };
    if (bType === 'live_poll') newBlock.content = { question: '', options: '["Yes", "No"]' };
    if (bType === 'pull_quote') newBlock.content = { quote: '', attribution: '' };
    if (bType === 'exec_summary') newBlock.content = { point1: '', point2: '', point3: '', points: '' };
    if (bType === 'core_interactive') newBlock.content = { bionicText: '', anchorQuestion: '', imageUrl: '' };
    if (bType === 'subheading') newBlock.content = { text: '' };
    if (bType === 'comparison_matrix') newBlock.content = { 
      optionAName: '', optionBName: '', winnerVerdict: '', 
      rows: [
        { criterion: 'CAPEX', optionAValue: '', optionBValue: '', winner: 'A' },
        { criterion: 'OPEX / mo', optionAValue: '', optionBValue: '', winner: 'B' },
        { criterion: 'Payback Period', optionAValue: '', optionBValue: '', winner: 'A' }
      ] 
    };
    if (bType === 'unit_economics_card') newBlock.content = { 
      tam: '', targetIrr: '', ticketSize: '', paybackPeriod: '', grossMargin: '', primaryRisk: '', dealThesis: '' 
    };
    if (bType === 'protocol_steps') newBlock.content = { 
      steps: [
        { stepNumber: 1, title: 'Isolate & Inspect Hardware', role: 'Operations Lead', timeWindow: 'Day 1', description: '', checklist: ['Verify power source is isolated', 'Document serial numbers'] }
      ] 
    };
    if (bType === 'timeline_tracker') newBlock.content = { 
      milestones: [
        { dateOrYear: 'Phase 1', title: 'Initiation & Infrastructure', description: '', status: 'Milestone' }
      ] 
    };
    if (bType === 'persona_dossier') newBlock.content = { 
      name: '', roleAndLocation: '', age: '', monthlyTurnover: '', bio: '', fieldQuote: '', avatarUrl: '' 
    };
    if (bType === 'ecosystem_embed') newBlock.content = { 
      embedType: 'job', title: '', organization: '', location: '', compensationOrTarget: '', ctaText: 'Apply Now', ctaLink: '', jobId: '' 
    };
    
    setBlocks([...blocks, newBlock]);
  };

  const updateBlock = (id: string, key: string, val: any) => {
    setBlocks(blocks.map(b => b.id === id ? { ...b, content: { ...b.content, [key]: val } } : b));
  };

  const removeBlock = (id: string) => {
    setBlocks(blocks.filter(b => b.id !== id));
    if (flippedBlockId === id) setFlippedBlockId(null);
    setPendingFiles(prev => {
      const newFiles = { ...prev };
      Object.keys(newFiles).forEach(k => {
        if (k === id || k.startsWith(`${id}::`)) delete newFiles[k];
      });
      return newFiles;
    });
  };

  const moveBlock = useCallback((index: number, direction: 'up' | 'down') => {
    setBlocks(prev => {
      const next = [...prev];
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
      return next;
    });
  }, []);

  const applyFramework = useCallback((fmt: ArticleFormat = selectedFormat, era: ArticleEra = selectedEra) => {
    const framework = getBlueprint(fmt, era);
    if (!framework) return;
    const newBlocks = framework.map((sop) => {
      const content: Record<string, any> = {};
      if (sop.type === 'myth_fact') Object.assign(content, { myth: '', fact: '' });
      if (sop.type === 'live_poll') Object.assign(content, { question: '', options: '["Yes", "No"]' });
      if (sop.type === 'pull_quote') Object.assign(content, { quote: '', attribution: '' });
      if (sop.type === 'exec_summary') Object.assign(content, { point1: '', point2: '', point3: '', points: description || '' });
      if (sop.type === 'core_interactive') Object.assign(content, { bionicText: '', anchorQuestion: '', imageUrl: '' });
      if (sop.type === 'subheading') Object.assign(content, { text: title || '' });
      if (sop.type === 'highlight_card') Object.assign(content, { imageUrl: '', caption: '' });
      if (sop.type === 'media') Object.assign(content, { mediaUrl: '', caption: '' });
      if (sop.type === 'comparison_matrix') Object.assign(content, { 
        optionAName: '', optionBName: '', winnerVerdict: '', 
        rows: [
          { criterion: 'CAPEX', optionAValue: '', optionBValue: '', winner: 'A' },
          { criterion: 'OPEX / mo', optionAValue: '', optionBValue: '', winner: 'B' },
          { criterion: 'Payback Period', optionAValue: '', optionBValue: '', winner: 'A' }
        ] 
      });
      if (sop.type === 'unit_economics_card') Object.assign(content, { 
        tam: '', targetIrr: '', ticketSize: '', paybackPeriod: '', grossMargin: '', primaryRisk: '', dealThesis: '' 
      });
      if (sop.type === 'protocol_steps') Object.assign(content, { 
        steps: [
          { stepNumber: 1, title: 'Initial Setup & Triage', role: 'Lead Operator', timeWindow: 'Day 1', description: '', checklist: ['Verify field safety protocols', 'Log baseline metrics'] }
        ] 
      });
      if (sop.type === 'timeline_tracker') Object.assign(content, { 
        milestones: [
          { dateOrYear: 'Milestone 1', title: 'Primary Catalyst', description: '', status: 'Trigger' }
        ] 
      });
      if (sop.type === 'persona_dossier') Object.assign(content, { 
        name: '', roleAndLocation: '', age: '', monthlyTurnover: '', bio: '', fieldQuote: '', avatarUrl: '' 
      });
      if (sop.type === 'ecosystem_embed') Object.assign(content, { 
        embedType: 'job', title: '', organization: '', location: '', compensationOrTarget: '', ctaText: 'Apply Now', ctaLink: '', jobId: '' 
      });
      return { id: Math.random().toString(), type: sop.type, content, role: sop.role, sopDesc: sop.desc, sopHint: sop.hint };
    });
    setBlocks(newBlocks);
    setFlippedBlockId(newBlocks[0]?.id || null);
    setArticleEditorMode('canvas');
  }, [selectedFormat, selectedEra, title, description]);

  const getBlockFillStats = (block: typeof blocks[0]) => {
    const c = block.content;
    let filled = 0;
    let total = 1;
    switch (block.type as string) {
      case 'subheading':
        total = 1; if (c.text) filled = 1; break;
      case 'core_interactive': case 'deep_dive':
        total = 1; if (c.bionicText || c.text || c.heading) filled = 1; break;
      case 'myth_fact': 
        const mfItems = c.pairs || [];
        total = Math.max(1, mfItems.length) * 2;
        mfItems.forEach((i: any) => { if (i.myth) filled++; if (i.fact) filled++; });
        break;
      case 'key_takeaways': case 'action_plan':
        const ktItems = c.items || [];
        total = Math.max(1, ktItems.length);
        ktItems.forEach((i: any) => { if (i.text) filled++; });
        break;
      case 'media': case 'evidence_gallery':
        const egItems = c.items || [];
        total = Math.max(1, egItems.length);
        egItems.forEach((i: any) => { if (i.url || i.mediaUrl) filled++; });
        break;
      case 'live_poll': case 'quick_poll':
        const optsArray = parsePollOptions(c.options);
        total = 1 + Math.max(2, optsArray.length);
        if (c.question) filled++;
        if (optsArray.length >= 2) filled += optsArray.length;
        break;
      case 'pull_quote': case 'expert_quote':
        total = 2; // Usually quote and author are required, role is optional
        if (c.quote || c.text) filled++;
        if (c.author || c.attribution) filled++;
        break;
      case 'exec_summary': 
        total = 3; 
        if (c.point1) filled++; 
        if (c.point2) filled++; 
        if (c.point3) filled++; 
        break;
      case 'highlight_card': 
        total = 1; if (c.caption || c.text || c.imageUrl) filled = 1; break;
      case 'strategic_directive': 
        total = 6;
        if (c.urgencyLevel) filled++; if (c.targetPersona) filled++;
        if (c.point1) filled++; if (c.point2) filled++; if (c.point3) filled++;
        if (c.microCtaId) filled++;
        break;
      case 'call_to_action': 
        total = 1; if (c.macroCtaId || c.text) filled = 1; break;
      case 'comparison_matrix':
        total = 3;
        if (c.optionAName) filled++;
        if (c.optionBName) filled++;
        if (Array.isArray(c.rows) && c.rows.length > 0) filled++;
        break;
      case 'unit_economics_card':
        total = 3;
        if (c.tam) filled++;
        if (c.targetIrr) filled++;
        if (c.primaryRisk || c.paybackPeriod || c.grossMargin) filled++;
        break;
      case 'protocol_steps':
        total = 1;
        if (Array.isArray(c.steps) && c.steps.length > 0 && c.steps.some((s: any) => s.title)) filled = 1;
        break;
      case 'timeline_tracker':
        total = 1;
        if (Array.isArray(c.milestones) && c.milestones.length > 0 && c.milestones.some((m: any) => m.title)) filled = 1;
        break;
      case 'persona_dossier':
        total = 3;
        if (c.name) filled++;
        if (c.roleAndLocation || c.monthlyTurnover) filled++;
        if (c.fieldQuote || c.bio) filled++;
        break;
      case 'ecosystem_embed':
        total = 3;
        const activeItem = (Array.isArray(c.jobs) && c.jobs.length > 0) ? c.jobs[0] : c;
        if (activeItem.title) filled++;
        if (activeItem.organization || activeItem.location) filled++;
        if (activeItem.ctaLink || activeItem.ctaText) filled++;
        break;
      default: 
        total = 1; if (Object.values(c).some(v => !!v)) filled = 1; break;
    }
    return { filled, total };
  };

  const isBlockFilled = (block: typeof blocks[0]) => {
    const stats = getBlockFillStats(block);
    return stats.filled >= stats.total;
  };

  const handleSubmit = async (isPublish = true, publishOverrides?: {
    postingAs?: 'user' | 'organization';
    selectedOrgId?: string | null;
    publishMode?: 'immediate' | 'scheduled';
    targetDate?: string;
    isAutoSave?: boolean;
  }) => {
    const isAuto = !!publishOverrides?.isAutoSave;
    if (loading && !isAuto) return;
    
    const effectivePostingAs = publishOverrides?.postingAs ?? postingAs;
    const effectiveOrgId = publishOverrides?.selectedOrgId !== undefined ? publishOverrides.selectedOrgId : selectedOrgId;
    const effectivePublishMode = publishOverrides?.publishMode ?? publishMode;
    const effectiveTargetDate = publishOverrides?.targetDate !== undefined ? publishOverrides.targetDate : targetDate;

    let finalTitle = title;
    let finalDesc = description;

    if (type === 'article') {
      const spikyBlock = blocks.find(b => b.type === 'subheading');
      if (spikyBlock && spikyBlock.content.text) {
        finalTitle = spikyBlock.content.text;
      }
      // Description is optional for articles, but we can derive it from exec_summary if needed
      const summaryBlock = blocks.find(b => b.type === 'exec_summary');
      if (summaryBlock && summaryBlock.content.point1) {
        finalDesc = summaryBlock.content.point1;
      }
    }

    if (isPublish && contentScope === 'book_project' && !campaignId) {
      setError('Pick a book or project before publishing.');
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (isPublish && type !== 'article' && !finalTitle.trim()) {
      setError('Add a title before publishing.');
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (isPublish && type === 'video' && !videoUrl.trim()) {
      setError('Add a video link or upload a video file before publishing.');
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (isPublish && type === 'report' && !reportPdfUrl.trim()) {
      setError('Add a PDF link or upload a guide file before publishing.');
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (isPublish && blocks.length > 0) {
      const incompleteBlocks = blocks.filter(b => !isBlockFilled(b));
      if (incompleteBlocks.length > 0) {
        // Collect friendly names for the incomplete blocks
        const blockNames = incompleteBlocks.map(b => {
          const def = BLOCK_DEFINITIONS[b.type as keyof typeof BLOCK_DEFINITIONS];
          return def ? def.label : 'Unknown Block';
        });
        
        // Remove duplicates and join
        const uniqueNames = Array.from(new Set(blockNames)).join(', ');
        setError(`Cannot publish yet. The following blocks are missing information: ${uniqueNames}`);
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    if (isPublish && effectivePublishMode === 'scheduled') {
      const scheduledTime = new Date(effectiveTargetDate).getTime();
      if (!effectiveTargetDate || Number.isNaN(scheduledTime) || scheduledTime <= Date.now()) {
        setError('Choose a future date and time before scheduling this article.');
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }
    
    if (!isAuto) {
      setLoading(true);
      setError(null);
      setSuccessMsg(null);
    }

    try {
      // 1. Upload pending files first
      let finalBlocks = [...blocks];
      const pendingBlockIds = Object.keys(pendingFiles);
      
      for (const pendingKey of pendingBlockIds) {
        const file = pendingFiles[pendingKey];
        const res = await uploadFile(file);
        if (res?.secure_url) {
          const blockId = pendingKey.includes('::') ? pendingKey.split('::')[0] : pendingKey;
          const targetBlobUrl = pendingKey.includes('::') ? pendingKey.split('::').slice(1).join('::') : null;

          finalBlocks = finalBlocks.map(b => {
            if (b.id === blockId) {
              const newContent = JSON.parse(JSON.stringify(b.content));
              
              const replaceBlobDeep = (obj: any) => {
                if (!obj) return;
                Object.keys(obj).forEach(k => {
                  if (typeof obj[k] === 'string' && obj[k].startsWith('blob:')) {
                    if (!targetBlobUrl || obj[k] === targetBlobUrl) {
                      obj[k] = res.secure_url;
                    }
                  } else if (typeof obj[k] === 'object' && obj[k] !== null) {
                    replaceBlobDeep(obj[k]);
                  }
                });
              };
              
              replaceBlobDeep(newContent);
              return { ...b, content: newContent };
            }
            return b;
          });
        }
      }

      let finalThumbnailUrl = thumbnailUrl;
      if (type === 'article') {
        const imageBlock = finalBlocks.find(b => b.content.imageUrl || b.content.mediaUrl);
        if (imageBlock) {
          finalThumbnailUrl = imageBlock.content.imageUrl || imageBlock.content.mediaUrl;
        }
      }

      // If collaborating on an existing draft, preserve the original lead author
      const isCollaboratingOnExistingDraft = !!(initialDraftData?.authorId && profile?.uid && initialDraftData.authorId !== profile.uid);

      let finalAuthorId = isCollaboratingOnExistingDraft ? initialDraftData.authorId : profile?.uid;
      let finalAuthorName = isCollaboratingOnExistingDraft 
        ? (initialDraftData.authorName || 'Lead Author') 
        : profile?.displayName;
      let finalAuthorAvatarUrl = isCollaboratingOnExistingDraft 
        ? initialDraftData.authorAvatarUrl 
        : profile?.avatarUrl;

      if (!isCollaboratingOnExistingDraft && effectivePostingAs === 'organization' && effectiveOrgId) {
        const org = profile?.organizations?.find(o => o.id === effectiveOrgId);
        if (org) {
          finalAuthorName = org.name;
          finalAuthorAvatarUrl = org.logoUrl;
        }
      }

      const includeCommodity = !cropFree && selectedCommodity.trim().length > 0;
      const resolvedBottleneckTags = contentScope === 'foodnerve_core'
        ? (Array.from(new Set([
            selectedSubcategory,
            selectedCategory,
            ...(includeCommodity ? [selectedCommodity.trim()] : []),
            ...(includeCommodity ? selectedCommodities : []),
            ...(includeCommodity && selectedCommodities.length >= commoditiesList.length ? ['all_commodities', 'evergreen'] : []),
            ...(includeCommodity && findMatchingBasket(selectedCommodities) ? [findMatchingBasket(selectedCommodities)!.id] : []),
          ])).filter(Boolean) as string[])
        : [];

      const resolvedCategory =
        contentScope === 'foodnerve_core'
          ? selectedCategory
          : contentScope === 'book_project' && crossPostToCore
          ? 'people'
          : undefined;
      const resolvedSubcategory =
        contentScope === 'foodnerve_core'
          ? selectedSubcategory
          : contentScope === 'book_project' && crossPostToCore
          ? 'love-and-family'
          : undefined;
      const resolvedTimeframe = contentScope === 'foodnerve_core' ? selectedTimeframe : undefined;

      const parsedExplicitTargetDate = effectiveTargetDate ? new Date(effectiveTargetDate) : null;
      const hasValidExplicitDate = Boolean(parsedExplicitTargetDate && !Number.isNaN(parsedExplicitTargetDate.getTime()));
      const skipSynthesizedPublishDate =
        contentScope === 'book_project' && (type === 'article' || type === 'video' || type === 'report' || type === 'class');
      const resolvedTargetDate = hasValidExplicitDate
        ? parsedExplicitTargetDate!.toISOString()
        : (isPublish && !skipSynthesizedPublishDate ? new Date().toISOString() : undefined);

      const parsedCostNP = isPaid && costNP.trim() !== '' ? Number(costNP) : null;

      const payload: CreateLearnContentPayload = {
        id: currentDraftId || undefined,
        title: finalTitle.trim() || 'Draft Content',
        slug: generateSlug(finalTitle.trim() || 'Draft Content'),
        description: finalDesc.trim() || 'No description provided.',
        type: type as "article" | "video" | "class" | "livestream" | "report",
        bottleneckTags: resolvedBottleneckTags,
        category: resolvedCategory,
        subcategory: resolvedSubcategory,
        timeframe: resolvedTimeframe,
        thumbnailUrl: finalThumbnailUrl,
        authorId: finalAuthorId,
        authorName: finalAuthorName,
        authorAvatarUrl: finalAuthorAvatarUrl,
        organizationId: effectivePostingAs === 'organization' ? effectiveOrgId : null,
        collaborators: collaborators.length > 0 ? collaborators : undefined,
        commodity: includeCommodity ? selectedCommodity.trim() : undefined,
        contentScope,
        campaignId: contentScope === 'book_project' ? (campaignId || null) : null,
        chapterNumber: contentScope === 'book_project' ? chapterNumber : null,
        spinoffFormat: contentScope === 'book_project' ? spinoffFormat : null,
        crossPostToCore: contentScope === 'book_project' ? crossPostToCore : false,
        isPaid,
        costNP: parsedCostNP !== null && Number.isFinite(parsedCostNP) ? Math.max(0, Math.floor(parsedCostNP)) : null,
        
        articleBlocks: type === 'article' ? finalBlocks.map((b, idx) => ({
          blockType: b.type,
          orderIndex: idx,
          content: JSON.stringify(b.content)
        })) : undefined,
        
        videoUrl: (type === 'video' || type === 'livestream' || type === 'class') ? (videoUrl.trim() || undefined) : undefined,
        videoDuration: type === 'video' ? duration : undefined,
        livestreamUrl: type === 'livestream' ? videoUrl : undefined,
        classModules: type === 'class' ? classModules : undefined,
        classDuration: type === 'class' ? duration : undefined,
        reportPdfUrl: type === 'report' ? reportPdfUrl : undefined,
        reportPages: type === 'report' ? reportPages : undefined,
        targetDate: resolvedTargetDate,
      };

      const result = await createLearnContent(payload, !isPublish);
      if (result.success) {
        if (isPublish) {
          onSuccess?.();
        } else {
          setCurrentDraftId(result.id ?? null);
          setLastAutosavedAt(new Date());
          if (!isAuto) {
            setSuccessMsg(`Draft saved successfully at ${new Date().toLocaleTimeString()}`);
            scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }
      } else if (!isAuto) {
        setError((result as { error?: string }).error || 'Could not save this content. Check your fields and try again.');
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err: any) {
      if (!isAuto) {
        setError(err.message || 'Something went wrong.');
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } finally {
      if (!isAuto) {
        setLoading(false);
      }
    }
  };

  // ─── AUTOSAVE DEBOUNCED EFFECT ───
  useEffect(() => {
    if (step !== 3 || type !== 'article' || blocks.length === 0) return;

    // Check if any block has user-inputted information
    const hasInfo = blocks.some(b => {
      if (!b.content) return false;
      return Object.values(b.content).some(val => {
        if (typeof val === 'string') return val.trim().length > 0;
        if (Array.isArray(val)) return val.length > 0;
        return false;
      });
    });

    if (!hasInfo) return;

    const serializedState = JSON.stringify({
      title,
      description,
      blocks: blocks.map(b => ({ type: b.type, content: b.content })),
      collaborators
    });

    if (serializedState === lastSavedContentRef.current) return;

    const timer = setTimeout(async () => {
      setIsAutosaving(true);
      try {
        await handleSubmit(false, { isAutoSave: true });
        lastSavedContentRef.current = serializedState;
      } catch (err) {
        console.error('Autosave failure:', err);
      } finally {
        setIsAutosaving(false);
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [step, type, blocks, title, description, collaborators]);

  // ─── LOAD FRAMEWORK IN-PROGRESS DRAFT DETECTION ───
  useEffect(() => {
    if (type !== 'article' || articleEditorMode !== 'framework') return;
    if (!selectedCategory || !selectedSubcategory || !selectedEra) return;

    let active = true;
    async function checkDraft() {
      setCheckingDraft(true);
      try {
        const res = await findMatchingDraft({
          userId: profile?.uid,
          category: selectedCategory,
          subcategory: selectedSubcategory,
          era: selectedEra,
          commodity: selectedCommodity,
        });

        if (active && res.success && res.draft) {
          // If not currently working on this draft already
          if (res.draft.id !== currentDraftId) {
            setDetectedDraft(res.draft);
          }
        } else if (active) {
          setDetectedDraft(null);
        }
      } catch (err) {
        console.error('Failed checking matching draft:', err);
      } finally {
        if (active) setCheckingDraft(false);
      }
    }

    checkDraft();
    return () => { active = false; };
  }, [type, articleEditorMode, selectedCategory, selectedSubcategory, selectedEra, selectedCommodity, profile?.uid, currentDraftId]);

  const handleResumeDraft = (draft: any) => {
    setCurrentDraftId(draft.id);
    if (draft.title) setTitle(draft.title);
    if (draft.description) setDescription(draft.description);
    if (draft.collaborators) {
      try {
        const parsed = typeof draft.collaborators === 'string' ? JSON.parse(draft.collaborators) : draft.collaborators;
        if (Array.isArray(parsed)) setCollaborators(parsed);
      } catch (e) {}
    }
    const sourceBlocks = draft.article?.blocks || draft.articleBlocks;
    if (sourceBlocks && sourceBlocks.length > 0) {
      const sorted = [...sourceBlocks].sort((a: any, b: any) => a.orderIndex - b.orderIndex);
      const hydrated = sorted.map((b: any, idx: number) => {
        let content = {};
        try {
          content = typeof b.content === 'string' ? JSON.parse(b.content) : (b.content || {});
        } catch (e) {}
        return {
          id: b.id || `block_${Date.now()}_${idx}`,
          type: b.blockType as BlockType,
          role: BLOCK_DEFINITIONS[b.blockType as BlockType]?.label || 'Analysis',
          content
        };
      });
      setBlocks(hydrated);
    }
    setDetectedDraft(null);
    setArticleEditorMode('canvas');
  };

  const handleStartFresh = () => {
    setCurrentDraftId(null);
    setDetectedDraft(null);
    applyFramework(selectedFormat, selectedEra);
    setArticleEditorMode('canvas');
  };

  const handleCoverImageUpload = async (file: File) => {
    setUploadingCover(true);
    try {
      const res = await uploadFile(file);
      if (res?.secure_url) {
        setThumbnailUrl(res.secure_url);
      }
    } catch (err: any) {
      setError(err?.message || 'Cover image upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleMediaFileUpload = async (file: File, target: 'video' | 'report') => {
    setUploadingMediaAsset(true);
    try {
      const res = await uploadFile(file);
      if (res?.secure_url) {
        if (target === 'video') {
          setVideoUrl(res.secure_url);
        } else {
          setReportPdfUrl(res.secure_url);
        }
      }
    } catch (err: any) {
      setError(err?.message || 'File upload failed.');
    } finally {
      setUploadingMediaAsset(false);
    }
  };

  const renderPrimaryHomePicker = (options?: { showTypeSwitcher?: boolean }) => {
    const typeChoices: Array<{ key: 'article' | 'video' | 'class' | 'report'; label: string; icon: React.ReactNode }> = [
      { key: 'article', label: 'Article', icon: <ArticleIcon sx={{ fontSize: 16 }} /> },
      { key: 'video', label: 'Video', icon: <VideoIcon sx={{ fontSize: 16 }} /> },
      { key: 'class', label: 'Masterclass', icon: <ClassIcon sx={{ fontSize: 16 }} /> },
      { key: 'report', label: 'PDF Guide', icon: <ReportIcon sx={{ fontSize: 16 }} /> },
    ];

    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
        {options?.showTypeSwitcher && (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
            <Typography sx={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Format Type
            </Typography>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
              {typeChoices.map((choice) => {
                const active = type === choice.key;
                return (
                  <Chip
                    key={choice.key}
                    icon={choice.icon as React.ReactElement}
                    label={choice.label}
                    onClick={() => {
                      handleTypeSelect(choice.key);
                      if (choice.key === 'article' && blocks.length === 0) {
                        setArticleEditorMode('framework');
                      }
                    }}
                    sx={{
                      fontWeight: 800,
                      fontSize: '0.78rem',
                      borderRadius: '10px',
                      bgcolor: active ? '#15803d' : 'rgba(15, 23, 42, 0.04)',
                      color: active ? '#ffffff' : '#334155',
                      border: active ? '1px solid #15803d' : '1px solid rgba(15, 23, 42, 0.08)',
                      '& .MuiChip-icon': { color: active ? '#ffffff' : '#475569' },
                      '&:hover': {
                        bgcolor: active ? '#166534' : 'rgba(15, 23, 42, 0.08)',
                      },
                    }}
                  />
                );
              })}
            </Stack>
          </Box>
        )}

        <Box>
          <Typography sx={{ fontSize: '0.82rem', fontWeight: 900, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em', mb: 1.25 }}>
            Primary Home
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
            {LEARN_SCOPE_OPTIONS.map((opt) => {
              const isSelected = contentScope === opt.value;
              const accent = opt.value === 'book_project' ? '#15803d' : opt.value === 'standalone' ? '#0f766e' : '#d97706';
              const iconNode =
                opt.value === 'book_project' ? (
                  <MenuBookIcon sx={{ fontSize: 20, color: isSelected ? accent : '#64748b' }} />
                ) : opt.value === 'standalone' ? (
                  <DescriptionIcon sx={{ fontSize: 20, color: isSelected ? accent : '#64748b' }} />
                ) : (
                  <PublicIcon sx={{ fontSize: 20, color: isSelected ? accent : '#64748b' }} />
                );

              return (
                <Paper
                  key={opt.value}
                  elevation={0}
                  onClick={() => {
                    setContentScope(opt.value);
                    if (opt.value === 'book_project' && !spinoffFormat) {
                      const defaultFmt: BookSpinoffFormat =
                        type === 'video'
                          ? 'short_form'
                          : type === 'class'
                          ? 'masterclass'
                          : type === 'report'
                          ? 'guide'
                          : 'long_form';
                      setSpinoffFormat(defaultFmt);
                    }
                  }}
                  sx={{
                    p: 2,
                    borderRadius: '16px',
                    cursor: 'pointer',
                    bgcolor: isSelected ? alpha(accent, 0.08) : '#f8fafc',
                    border: `1.5px solid ${isSelected ? accent : 'rgba(15, 23, 42, 0.09)'}`,
                    boxShadow: isSelected ? `0 8px 20px ${alpha(accent, 0.14)}` : 'none',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      borderColor: accent,
                      bgcolor: alpha(accent, 0.06),
                    },
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.75 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {iconNode}
                      <Typography sx={{ fontWeight: 900, fontSize: '0.92rem', color: '#0f172a' }}>
                        {opt.label}
                      </Typography>
                    </Box>
                    {isSelected && <CheckIcon sx={{ fontSize: 18, color: accent }} />}
                  </Box>
                  <Typography sx={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.45, fontWeight: 500 }}>
                    {opt.description}
                  </Typography>
                </Paper>
              );
            })}
          </Box>
        </Box>

        {contentScope === 'book_project' && (
          <Paper
            elevation={0}
            sx={{
              p: 2.25,
              borderRadius: '18px',
              bgcolor: '#f0fdf4',
              border: '1.5px solid #bbf7d0',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Book or Project"
                value={campaignId}
                onChange={(e) => {
                  setCampaignId(e.target.value);
                  setChapterNumber(null);
                }}
                helperText={
                  loadingCampaigns
                    ? 'Loading books and projects...'
                    : selectableCampaigns.length === 0
                    ? 'No books or projects found yet.'
                    : 'Choose the book or project page for this item.'
                }
                sx={{ '& .MuiOutlinedInput-root': { bgcolor: '#ffffff', borderRadius: '12px' } }}
              >
                <MenuItem value="">
                  <em>Select a Book or Project</em>
                </MenuItem>
                {selectableCampaigns.map((item) => (
                  <MenuItem key={item.id} value={item.id}>
                    {item.title}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                fullWidth
                size="small"
                label="Chapter"
                value={chapterNumber === null ? '' : String(chapterNumber)}
                onChange={(e) => {
                  const val = e.target.value;
                  setChapterNumber(val === '' ? null : Number(val));
                }}
                disabled={!selectedBook}
                helperText="Link to one chapter or keep for the whole book."
                sx={{ '& .MuiOutlinedInput-root': { bgcolor: '#ffffff', borderRadius: '12px' } }}
              >
                <MenuItem value="">Whole Book / General</MenuItem>
                {(selectedBook?.chapters || []).map((ch) => (
                  <MenuItem key={ch.number} value={String(ch.number)}>
                    Chapter {ch.number}: {ch.title}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                fullWidth
                size="small"
                label="Spin-Off Format"
                value={spinoffFormat || ''}
                onChange={(e) => {
                  const nextFmt = normalizeSpinoffFormat(e.target.value);
                  setSpinoffFormat(nextFmt);
                }}
                helperText="Pick how readers will use this material."
                sx={{ '& .MuiOutlinedInput-root': { bgcolor: '#ffffff', borderRadius: '12px' } }}
              >
                {SPINOFF_FORMAT_OPTIONS.map((fmt) => (
                  <MenuItem key={fmt.value} value={fmt.value}>
                    {fmt.label}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, pt: 0.5 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={crossPostToCore}
                    onChange={(e) => setCrossPostToCore(e.target.checked)}
                    color="success"
                    size="small"
                  />
                }
                label={
                  <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: '#14532d' }}>
                    Also cross-post to People &gt; Love &amp; Family
                  </Typography>
                }
              />

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={isPaid}
                      onChange={(e) => setIsPaid(e.target.checked)}
                      color="warning"
                      size="small"
                    />
                  }
                  label={
                    <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
                      Members-Only / Paid Access
                    </Typography>
                  }
                />
                {isPaid && (
                  <TextField
                    size="small"
                    type="number"
                    label="Cost (NP)"
                    value={costNP}
                    onChange={(e) => setCostNP(e.target.value)}
                    slotProps={{ htmlInput: { min: 0 } }}
                    sx={{ width: 120, '& .MuiOutlinedInput-root': { bgcolor: '#ffffff', borderRadius: '10px' } }}
                  />
                )}
              </Box>
            </Box>
          </Paper>
        )}
      </Box>
    );
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', position: 'relative' }}>
      <Box ref={scrollContainerRef} sx={{ flex: 1, overflowY: 'auto', px: { xs: 2.5, sm: 3.5 }, pt: 3, pb: { xs: 15, md: 20 }, display: 'flex', flexDirection: 'column', gap: 3.5 }}>
        
        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: '12px', '& .MuiAlert-message': { fontWeight: 600 } }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        
        {successMsg && (
          <Alert severity="success" sx={{ mb: 2, borderRadius: '12px', '& .MuiAlert-message': { fontWeight: 600 } }} onClose={() => setSuccessMsg(null)}>
            {successMsg}
          </Alert>
        )}

        {/* STEP 3: CONTENT / BLOCKS */}
        {step === 3 && (
          <Box sx={{ animation: 'fadeIn 0.3s', display: 'flex', flexDirection: 'column', gap: 0 }}>
            {type === 'article' ? (
              <Box sx={{ width: '100%' }}>
                {/* ═══════════════════════ CONTEXT HEADER ═══════════════════════ */}
                {(() => {
                  const fMeta = FORMAT_CONFIG[selectedFormat] || FORMAT_CONFIG.brief;
                  const eMeta = ERA_CONFIG[selectedEra] || ERA_CONFIG.present;
                  const currentChallenge = challenges.find(c => c.id === selectedCategory) || challenges[0];
                  const catName = currentChallenge?.title || 'Challenge';
                  const subcategoriesList = currentChallenge?.subcategories || [];
                  const activeSubObj = subcategoriesList.find(s => s.id === selectedSubcategory);
                  const subName = activeSubObj?.title || 'Select Subcategory';
                  
                  let formattedPublishDate = 'Scheduled in Calendar';
                  if (targetDate) {
                    try {
                      formattedPublishDate = format(new Date(targetDate), 'EEE, MMM d, yyyy');
                    } catch (e) {}
                  }

                  return (
                    <Box sx={{
                      display: 'flex', flexDirection: { xs: 'column', md: 'row' }, alignItems: { md: 'center' }, justifyContent: 'space-between', gap: 2,
                      mb: 4, p: '14px 20px', borderRadius: '18px',
                      background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.03) 0%, rgba(15, 23, 42, 0.08) 100%)',
                      border: '1px solid rgba(15, 23, 42, 0.06)',
                      backdropFilter: 'blur(16px)',
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,1), 0 4px 12px rgba(0,0,0,0.02)',
                      width: '100%'
                    }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        {/* Studio Root */}
                        <Box 
                          onClick={() => onCancel?.()} 
                          sx={{ 
                            display: 'flex', alignItems: 'center', gap: 0.5, px: 1.5, py: 0.75, borderRadius: '10px',
                            cursor: 'pointer', transition: 'all 0.2s ease', color: '#0f172a', bgcolor: 'rgba(255,255,255,0.8)',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                            '&:hover': { bgcolor: '#fff', transform: 'translateY(-1px)' }
                          }}
                        >
                          <ArticleIcon sx={{ fontSize: 18, color: ACCENT }} />
                          <Typography sx={{ fontWeight: 800, fontSize: '0.85rem' }}>Studio</Typography>
                        </Box>

                        <Typography sx={{ color: 'rgba(15, 23, 42, 0.3)', fontWeight: 400 }}>/</Typography>

                        {/* Scope / Commodity Pill */}
                        {contentScope === 'book_project' ? (
                          <>
                            <Chip
                              label={`📚 ${selectedBook ? selectedBook.title : 'Pick Book or Project'}${chapterNumber ? ` · Ch ${chapterNumber}` : ''}`}
                              size="small"
                              sx={{
                                bgcolor: '#ecfdf5',
                                color: '#065f46',
                                fontWeight: 800,
                                border: '1px solid #6ee7b7',
                              }}
                            />
                            {spinoffFormat && (
                              <Chip
                                label={getSpinoffFormatLabel(spinoffFormat)}
                                size="small"
                                sx={{ bgcolor: 'rgba(21, 128, 61, 0.1)', color: '#15803d', fontWeight: 700 }}
                              />
                            )}
                            {crossPostToCore && (
                              <Chip
                                label="People > Love & Family"
                                size="small"
                                sx={{ bgcolor: 'rgba(15, 23, 42, 0.05)', color: '#334155', fontWeight: 700 }}
                              />
                            )}
                          </>
                        ) : contentScope === 'standalone' ? (
                          <Chip
                            label="Standalone"
                            size="small"
                            sx={{
                              bgcolor: '#f0fdfa',
                              color: '#0f766e',
                              fontWeight: 800,
                              border: '1px solid #99f6e4',
                            }}
                          />
                        ) : (
                          <>
                            {!cropFree && selectedCommodity.trim().length > 0 && (
                              <Tooltip
                                title={
                                  selectedCommodities.length > 1
                                    ? `Active Focus (${selectedCommodities.length} corridors): ${selectedCommodities.join(', ')}`
                                    : `Active Focus: ${selectedCommodity}`
                                }
                                arrow
                              >
                                <Chip
                                  label={
                                    selectedCommodities.length > 1 && !selectedCommodity.includes('Basket') && !selectedCommodity.includes('National')
                                      ? `🌾 ${selectedCommodities[0]} +${selectedCommodities.length - 1} more`
                                      : `🌾 ${selectedCommodity}`
                                  }
                                  size="small"
                                  sx={{
                                    bgcolor: '#fff',
                                    color: '#0f172a',
                                    fontWeight: 800,
                                    border: selectedCommodities.length > 1 ? '1px solid rgba(16,185,129,0.5)' : '1px solid rgba(0,0,0,0.08)',
                                    boxShadow: selectedCommodities.length > 1 ? '0 2px 8px rgba(16,185,129,0.15)' : 'none',
                                    cursor: 'pointer'
                                  }}
                                />
                              </Tooltip>
                            )}

                            {/* Category */}
                            <Chip
                              label={`💼 ${catName}`}
                              size="small"
                              sx={{ bgcolor: 'rgba(0,0,0,0.04)', color: '#334155', fontWeight: 700 }}
                            />
                          </>
                        )}

                        {/* Calendar Publish Badge */}
                        {(contentScope !== 'book_project' || targetDate) && (
                          <Chip
                            icon={<CalendarIcon sx={{ fontSize: 14 }} />}
                            label={`📅 Publishes ${formattedPublishDate}`}
                            size="small"
                            sx={{ bgcolor: alpha(ACCENT, 0.12), color: ACCENT_DARK, fontWeight: 800, border: `1px solid ${alpha(ACCENT, 0.25)}` }}
                          />
                        )}
                      </Box>

                      {/* Right Controls: Autosave, Co-Authors, Mode Switcher */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        {/* Autosave Status Indicator */}
                        {isAutosaving ? (
                          <Chip
                            icon={<CircularProgress size={12} sx={{ color: '#d97706' }} />}
                            label="Autosaving..."
                            size="small"
                            sx={{ height: 28, fontSize: '0.72rem', fontWeight: 800, bgcolor: 'rgba(245, 158, 11, 0.12)', color: '#d97706', border: '1px solid rgba(245, 158, 11, 0.25)' }}
                          />
                        ) : lastAutosavedAt ? (
                          <Chip
                            icon={<CheckIcon sx={{ fontSize: '13px !important', color: '#10b981' }} />}
                            label={`Saved ${format(lastAutosavedAt, 'h:mm a')}`}
                            size="small"
                            sx={{ height: 28, fontSize: '0.72rem', fontWeight: 800, bgcolor: 'rgba(16, 185, 129, 0.1)', color: '#047857', border: '1px solid rgba(16, 185, 129, 0.2)' }}
                          />
                        ) : null}

                        {/* Co-Authors Button */}
                        <Tooltip title="Manage Co-Authors & Collaboration Directory">
                          <Button
                            size="small"
                            onClick={() => setIsCoAuthorModalOpen(true)}
                            startIcon={<PeopleIcon sx={{ fontSize: 16 }} />}
                            sx={{
                              height: 28, borderRadius: '10px', textTransform: 'none',
                              bgcolor: collaborators.length > 0 ? 'rgba(59, 130, 246, 0.1)' : 'rgba(0,0,0,0.04)',
                              color: collaborators.length > 0 ? '#2563eb' : '#475569',
                              fontWeight: 800, fontSize: '0.74rem', px: 1.5,
                              border: '1px solid',
                              borderColor: collaborators.length > 0 ? 'rgba(59, 130, 246, 0.3)' : 'rgba(0,0,0,0.08)',
                              boxShadow: collaborators.length > 0 ? '0 2px 6px rgba(59,130,246,0.15)' : 'none',
                              '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.2)' }
                            }}
                          >
                            {collaborators.length > 0 ? `${collaborators.length} Co-Author${collaborators.length > 1 ? 's' : ''}` : '+ Co-Author'}
                          </Button>
                        </Tooltip>

                        <Tooltip title={articleEditorMode === 'framework' ? "Viewing Framework Configurator" : "Tap to Switch to Framework Configurator"}>
                          <Chip 
                            icon={draftId && draftId !== 'new' ? <AccessTimeIcon sx={{ fontSize: 14 }} /> : <AddIcon sx={{ fontSize: 14 }} />}
                            label={`${draftId && draftId !== 'new' ? 'EDITING' : 'NEW'} ${eMeta.label.toUpperCase()} ${fMeta.label.toUpperCase()}`}
                            onClick={() => setArticleEditorMode(articleEditorMode === 'framework' ? 'canvas' : 'framework')}
                            size="small" 
                            sx={{ 
                              bgcolor: draftId && draftId !== 'new' ? 'rgba(245, 158, 11, 0.12)' : alpha(fMeta.color, 0.12), 
                              color: draftId && draftId !== 'new' ? '#d97706' : fMeta.color, 
                              fontWeight: 900, 
                              border: `1.5px solid ${draftId && draftId !== 'new' ? 'rgba(245, 158, 11, 0.3)' : alpha(fMeta.color, 0.35)}`,
                              px: 1.25, height: 28, fontSize: '0.74rem', letterSpacing: '0.04em',
                              cursor: 'pointer',
                              transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
                              '&:hover': {
                                transform: 'translateY(-1px)',
                                boxShadow: `0 4px 12px ${draftId && draftId !== 'new' ? 'rgba(245, 158, 11, 0.2)' : alpha(fMeta.color, 0.25)}`
                              },
                              '& .MuiChip-icon': { color: 'inherit' }
                            }} 
                          />
                        </Tooltip>
                      </Box>
                    </Box>
                  );
                })()}

                {/* ═══════════════════════ FRAMEWORK & BLUEPRINT PREVIEW SPACE ═══════════════════════ */}
                {articleEditorMode === 'framework' && (() => {
                  const currentChallenge = challenges.find(c => c.id === selectedCategory) || challenges[0];
                  const subcategoriesList = currentChallenge?.subcategories || [];
                  const activeFormatMeta = FORMAT_CONFIG[selectedFormat] || FORMAT_CONFIG.brief;
                  const activeEraMeta = ERA_CONFIG[selectedEra] || ERA_CONFIG.present;
                  const currentBlueprint = getBlueprint(selectedFormat, selectedEra);
                  const selectedSubObj = activeSubcategoryObj;

                  const formatsList: ArticleFormat[] = ['brief', 'memo', 'playbook', 'comparison', 'culture'];
                  const erasList: ArticleEra[] = ['past', 'present', 'future'];

                  const blueprintFilledCount =
                    contentScope === 'book_project'
                      ? (campaignId ? 1 : 0) + (spinoffFormat ? 1 : 0)
                      : contentScope === 'standalone'
                      ? (selectedFormat ? 1 : 0)
                      : (selectedFormat ? 1 : 0) + (selectedEra ? 1 : 0) + (isSubcategoryValid ? 1 : 0);
                  const blueprintTotalRequired =
                    contentScope === 'book_project' ? 2 : contentScope === 'standalone' ? 1 : 3;

                  return (
                    <Box sx={{ mb: 6, animation: 'fadeIn 0.3s ease' }}>
                      {/* ═══════════════════════ EDITORIAL BLUEPRINT CONFIGURATOR ═══════════════════════ */}
                      <Paper
                        elevation={0}
                        sx={{
                          mb: 4,
                          p: { xs: 2.5, sm: 3.5 },
                          borderRadius: '24px',
                          background: 'rgba(255, 255, 255, 0.95)',
                          backdropFilter: 'blur(20px)',
                          border: '1.5px solid',
                          borderColor: isBlueprintFilled ? alpha(activeFormatMeta.color, 0.35) : 'rgba(226, 232, 240, 0.9)',
                          boxShadow: isBlueprintFilled 
                            ? `0 12px 32px ${alpha(activeFormatMeta.color, 0.1)}, 0 2px 8px rgba(0,0,0,0.03)`
                            : '0 8px 30px rgba(0,0,0,0.03)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 2.5,
                          transition: 'all 0.25s ease'
                        }}
                      >
                        {/* IN-PROGRESS DRAFT RESUMPTION BANNER */}
                        {detectedDraft && (
                          <Paper
                            elevation={0}
                            sx={{
                              p: 2.5,
                              borderRadius: '20px',
                              bgcolor: 'rgba(245, 158, 11, 0.08)',
                              border: '1.5px solid rgba(245, 158, 11, 0.35)',
                              boxShadow: '0 8px 24px rgba(245, 158, 11, 0.1)',
                              display: 'flex',
                              flexDirection: { xs: 'column', md: 'row' },
                              alignItems: { md: 'center' },
                              justifyContent: 'space-between',
                              gap: 2,
                              mb: 1
                            }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75 }}>
                              <Box sx={{
                                width: 44, height: 44, borderRadius: '14px',
                                bgcolor: '#f59e0b', color: '#fff',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                              }}>
                                <ArticleIcon sx={{ fontSize: 24 }} />
                              </Box>
                              <Box>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                  <Typography sx={{ fontWeight: 900, fontSize: '0.98rem', color: '#0f172a' }}>
                                    In-Progress Draft Detected
                                  </Typography>
                                  <Chip
                                    label="Auto-Saved Work Found"
                                    size="small"
                                    sx={{ bgcolor: 'rgba(245, 158, 11, 0.2)', color: '#b45309', fontWeight: 800, fontSize: '0.7rem' }}
                                  />
                                </Box>
                                <Typography sx={{ color: '#475569', fontSize: '0.84rem', mt: 0.25 }}>
                                  You previously worked on &quot;<strong>{detectedDraft.title || 'Untitled Draft'}</strong>&quot; for {(selectedSubObj?.title || selectedSubcategory || '').replace(/\s*\(.*?\)\s*$/, '').trim()} • {activeEraMeta.label} ({detectedDraft.article?.blocks?.length || 0} blocks populated).
                                </Typography>
                              </Box>
                            </Box>

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexShrink: 0 }}>
                              <Button
                                variant="contained"
                                onClick={() => handleResumeDraft(detectedDraft)}
                                startIcon={<CheckIcon />}
                                sx={{
                                  bgcolor: '#f59e0b', color: '#fff', fontWeight: 900,
                                  borderRadius: '12px', textTransform: 'none', px: 2.5, py: 1,
                                  '&:hover': { bgcolor: '#d97706' }
                                }}
                              >
                                Continue Working on Draft
                              </Button>
                              <Button
                                variant="outlined"
                                onClick={() => handleStartFresh()}
                                sx={{
                                  borderColor: 'rgba(15, 23, 42, 0.2)', color: '#0f172a', fontWeight: 800,
                                  borderRadius: '12px', textTransform: 'none', px: 2, py: 1,
                                  '&:hover': { borderColor: '#0f172a', bgcolor: 'rgba(15, 23, 42, 0.04)' }
                                }}
                              >
                                Start Fresh
                              </Button>
                            </Box>
                          </Paper>
                        )}

                        {/* PRIMARY HOME SCOPE PICKER */}
                        {renderPrimaryHomePicker({ showTypeSwitcher: !currentDraftId })}

                        <Divider sx={{ borderColor: 'rgba(15, 23, 42, 0.08)' }} />

                        {/* Top Question & Parameters Status */}
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
                          <Box>
                            <Typography variant="h6" sx={{ fontWeight: 900, color: '#0f172a', lineHeight: 1.25, fontSize: { xs: '1.05rem', sm: '1.25rem' }, letterSpacing: '-0.02em' }}>
                              {contentScope === 'book_project'
                                ? (isBlueprintFilled ? 'Ready to write your book or project article' : 'Pick your book and format above to begin')
                                : contentScope === 'standalone'
                                ? 'Pick your article style to start writing'
                                : isBlueprintFilled
                                ? 'These are the subcategory and article type you are writing today'
                                : 'Which subcategory and article type are you writing today?'}
                            </Typography>
                            <Typography sx={{ color: '#64748b', fontSize: '0.84rem', fontWeight: 500, mt: 0.35 }}>
                              {contentScope === 'book_project'
                                ? (isBlueprintFilled
                                  ? `Linked to ${selectedBook?.title || 'your book'}${chapterNumber ? ` (Chapter ${chapterNumber})` : ''} as ${getSpinoffFormatLabel(spinoffFormat)}.`
                                  : 'Choose a book or project and a spin-off format to unlock the writing canvas.')
                                : contentScope === 'standalone'
                                ? `Standalone ${activeFormatMeta.label} with no farming tags or crop labels.`
                                : isBlueprintFilled
                                ? `Targeting ${(selectedSubObj?.title || 'Selected Subcategory').replace(/\s*\(.*?\)\s*$/, '').trim()} · ${activeEraMeta.label} Horizon (${activeFormatMeta.label})`
                                : `Select all three parameters below to generate your verified ${currentBlueprint.length}-block SOP framework.`}
                            </Typography>
                          </Box>

                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                            <Chip
                              label={`${currentBlueprint.length} SOP Blocks Loaded`}
                              size="small"
                              sx={{
                                bgcolor: alpha(activeFormatMeta.color, 0.1),
                                color: activeFormatMeta.color,
                                fontWeight: 800,
                                fontSize: '0.72rem',
                                borderRadius: '8px'
                              }}
                            />
                            <Chip
                              label={isBlueprintFilled ? '✓ Ready to Load' : `${blueprintFilledCount} / ${blueprintTotalRequired} Selected`}
                              size="small"
                              sx={{
                                bgcolor: isBlueprintFilled ? alpha(activeFormatMeta.color, 0.14) : 'rgba(245, 158, 11, 0.12)',
                                color: isBlueprintFilled ? activeFormatMeta.color : '#d97706',
                                border: `1.5px solid ${isBlueprintFilled ? alpha(activeFormatMeta.color, 0.35) : 'rgba(245, 158, 11, 0.3)'}`,
                                fontWeight: 900,
                                fontSize: '0.74rem',
                                borderRadius: '999px',
                                px: 0.5
                              }}
                            />
                            {isBlueprintFilled && contentScope !== 'foodnerve_core' && (
                              <Button
                                size="small"
                                variant="contained"
                                onClick={() => {
                                  applyFramework(selectedFormat, selectedEra);
                                  setArticleEditorMode('canvas');
                                }}
                                sx={{
                                  bgcolor: '#15803d',
                                  color: '#ffffff',
                                  fontWeight: 800,
                                  fontSize: '0.78rem',
                                  textTransform: 'none',
                                  borderRadius: '10px',
                                  px: 2,
                                  '&:hover': { bgcolor: '#166534' },
                                }}
                              >
                                Load This Framework
                              </Button>
                            )}
                          </Box>
                        </Box>

                        {/* Dropdown Options Grid (Adapts to Primary Home Scope) */}
                        <Box
                          sx={{
                            display: 'grid',
                            gridTemplateColumns:
                              contentScope === 'foodnerve_core'
                                ? { xs: '1fr', md: 'repeat(3, 1fr)' }
                                : { xs: '1fr', md: 'minmax(0, 360px)' },
                            gap: 2,
                          }}
                        >
                          
                          {/* Dropdown 1: Article Type (Format) */}
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            <Typography sx={{ fontSize: '0.84rem', fontWeight: 800, color: '#334155', ml: 0.5, display: 'flex', alignItems: 'center', gap: 0.75 }}>
                              <span>⚡</span> Article Type
                            </Typography>
                            <PremiumDropdown
                              fullWidth
                              colorTheme={activeFormatMeta.color}
                              label="Select Article Type..."
                              popoverTitle="Select Article Type"
                              popoverSubtitle="Choose the structural format and depth for this publication"
                              options={formatsList.map(fmt => {
                                const meta = FORMAT_CONFIG[fmt];
                                const bp = getBlueprint(fmt, selectedEra);
                                return {
                                  id: fmt,
                                  label: meta.label,
                                  secondaryLabel: `${bp.length} Blocks · ${FORMAT_SHORT_DESCRIPTIONS[fmt] || meta.desc}`,
                                  emoji: meta.emoji,
                                };
                              })}
                              value={selectedFormat ? {
                                id: selectedFormat,
                                label: activeFormatMeta.label,
                                secondaryLabel: `${currentBlueprint.length} Blocks · ${FORMAT_SHORT_DESCRIPTIONS[selectedFormat] || activeFormatMeta.desc}`,
                                emoji: activeFormatMeta.emoji,
                              } : null}
                              onChange={(opt: any) => {
                                const fmt = opt?.id || opt;
                                if (fmt) setSelectedFormat(fmt as ArticleFormat);
                              }}
                              getOptionId={(opt: any) => opt?.id || opt}
                              getOptionLabel={(opt: any) => opt?.label || opt}
                              getOptionSecondary={(opt: any) => opt?.secondaryLabel}
                              getOptionEmoji={(opt: any) => opt?.emoji}
                            />
                          </Box>

                          {/* Dropdown 2 & 3: Only for FoodNerve Core */}
                          {contentScope === 'foodnerve_core' && (
                            <>
                              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                <Typography sx={{ fontSize: '0.84rem', fontWeight: 800, color: '#334155', ml: 0.5, display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                  <span>⏳</span> Temporal Era
                                </Typography>
                                <PremiumDropdown
                                  fullWidth
                                  colorTheme={activeEraMeta.color || activeFormatMeta.color}
                                  label="Select Temporal Era..."
                                  popoverTitle="Select Temporal Horizon"
                                  popoverSubtitle="Determines narrative arc, historical perspective, and SOP block definitions"
                                  options={[
                                    {
                                      id: 'past',
                                      label: 'Past Era (The Autopsy)',
                                      secondaryLabel: 'Root cause autopsy, historical context & breakdown',
                                      emoji: '📜',
                                      tag: 'PAST'
                                    },
                                    {
                                      id: 'present',
                                      label: 'Present Era (The Battlefield)',
                                      secondaryLabel: 'Active operational bottleneck & ground truth',
                                      emoji: '⚡',
                                      tag: 'PRESENT'
                                    },
                                    {
                                      id: 'future',
                                      label: 'Future Era (The Foresight)',
                                      secondaryLabel: 'Horizon technologies & 2030 predictions',
                                      emoji: '🚀',
                                      tag: 'FUTURE'
                                    }
                                  ]}
                                  value={selectedEra ? {
                                    id: selectedEra,
                                    label: `${activeEraMeta.label} Era`,
                                    secondaryLabel: activeEraMeta.desc || (selectedEra === 'past' ? 'The Autopsy (Historical root cause)' : selectedEra === 'present' ? 'The Battlefield (Active field crisis)' : 'The Foresight (2030 horizon tech)'),
                                    emoji: activeEraMeta.emoji || '⚡',
                                    tag: selectedEra.toUpperCase()
                                  } : null}
                                  onChange={(opt: any) => {
                                    const eraId = (opt?.id || opt) as ArticleEra;
                                    if (eraId) {
                                      setSelectedEra(eraId);
                                      setSelectedTimeframe(eraId as any);
                                    }
                                  }}
                                  getOptionId={(opt: any) => opt?.id || opt}
                                  getOptionLabel={(opt: any) => opt?.label || opt}
                                  getOptionSecondary={(opt: any) => opt?.secondaryLabel}
                                  getOptionTag={(opt: any) => opt?.tag}
                                  getOptionEmoji={(opt: any) => opt?.emoji}
                                />
                              </Box>

                              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                <Typography sx={{ fontSize: '0.84rem', fontWeight: 800, color: '#334155', ml: 0.5, display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                  <span>🎯</span> Subcategory Focus
                                </Typography>
                                <PremiumDropdown
                                  fullWidth
                                  colorTheme={activeFormatMeta.color}
                                  label="Select Subcategory..."
                                  popoverTitle="Select Subcategory Focus"
                                  popoverSubtitle={`Choose structural focus within ${currentChallenge?.title || 'this category'}`}
                                  options={subcategoriesList.map(sub => {
                                    const rawTitle = sub.title || '';
                                    const bracketMatch = rawTitle.match(/^(.*?)\s*\((.+)\)\s*$/);
                                    const mainTitle = bracketMatch ? bracketMatch[1].trim() : rawTitle.trim();
                                    const bracketDesc = bracketMatch ? bracketMatch[2].trim() : ((sub as any).description || (sub as any).desc || '');
                                    return {
                                      id: sub.id,
                                      label: mainTitle,
                                      secondaryLabel: bracketDesc,
                                      emoji: '🎯',
                                      data: sub
                                    };
                                  })}
                                  value={selectedSubObj ? {
                                    id: selectedSubObj.id,
                                    label: (selectedSubObj.title || '').replace(/\s*\(.*?\)\s*$/, '').trim(),
                                    secondaryLabel: (selectedSubObj as any).description || (selectedSubObj as any).desc || '',
                                    emoji: '🎯',
                                  } : null}
                                  onChange={(opt: any) => {
                                    const subId = opt?.id || opt;
                                    setSelectedSubcategory(subId);
                                  }}
                                  getOptionId={(opt: any) => opt?.id || opt}
                                  getOptionLabel={(opt: any) => opt?.label || opt?.title || opt}
                                  getOptionSecondary={(opt: any) => opt?.secondaryLabel || opt?.description || opt?.desc}
                                  getOptionEmoji={(opt: any) => opt?.emoji || '🎯'}
                                />
                              </Box>
                            </>
                          )}
                        </Box>
                      </Paper>


                      {/* Header of Framework Blueprint */}
                      <Box sx={{ textAlign: 'center', mb: 4, pt: 1 }}>
                        <Typography sx={{ fontWeight: 900, fontSize: '1.6rem', color: '#0f172a', mb: 0.5 }}>
                          {activeFormatMeta.emoji} {activeFormatMeta.label} · {activeEraMeta.label}
                        </Typography>
                        <Typography sx={{ color: '#64748b', fontSize: '0.95rem', maxWidth: 600, mx: 'auto', fontWeight: 500 }}>
                          Recommended {currentBlueprint.length} blocks to structure this type of article.
                        </Typography>
                      </Box>

                      {/* Live Reactive Timeline Preview */}
                      <Box sx={{ position: 'relative', pl: { xs: 3, md: 5 }, maxWidth: 800, mx: 'auto', mb: 4 }}>
                        <Box sx={{
                          position: 'absolute', left: { xs: 12, md: 20 }, top: 12, bottom: 12,
                          width: 3, background: `linear-gradient(180deg, ${activeFormatMeta.color} 0%, ${alpha(activeFormatMeta.color, 0.1)} 100%)`,
                          borderRadius: 2,
                        }} />

                        {currentBlueprint.map((sop, idx) => {
                          const bDef = BLOCK_DEFINITIONS[sop.type] || { label: sop.type, color: activeFormatMeta.color };
                          return (
                            <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', mb: 2, position: 'relative' }}>
                              <Box sx={{
                                position: 'absolute', left: { xs: -21.5, md: -33.5 },
                                width: 24, height: 24, borderRadius: '50%',
                                bgcolor: '#fff', border: `3px solid ${bDef.color}`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                mt: 1.5, zIndex: 2, boxShadow: `0 2px 8px ${alpha(bDef.color, 0.3)}`
                              }}>
                                <Typography sx={{ fontSize: '0.7rem', fontWeight: 900, color: '#0f172a' }}>{idx + 1}</Typography>
                              </Box>
                              <PremiumCard
                                variant="glass"
                                baseColor={bDef.color}
                                sx={{
                                  flex: 1, p: 2.5, borderRadius: '18px',
                                  transition: 'all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
                                  '&:hover': { transform: 'translateX(6px)', borderColor: alpha(bDef.color, 0.4), boxShadow: `0 8px 24px ${alpha(bDef.color, 0.12)}` },
                                }}
                              >
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5, flexWrap: 'wrap', gap: 1 }}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                    <Typography sx={{ fontWeight: 800, color: '#0f172a', fontSize: '1rem' }}>{sop.role}</Typography>
                                    <Chip label={bDef.label} size="small" sx={{ height: 20, fontSize: '0.68rem', bgcolor: alpha(bDef.color, 0.15), color: bDef.color, fontWeight: 800 }} />
                                  </Box>
                                  {/* Block Scratchpad Trigger */}
                                {(() => {
                                  const blockNotesList = getNotesForBlock(sop.role || sop.type, draftId || 'new');
                                  const count = blockNotesList.length;
                                  return (
                                    <Tooltip title="Open Block Scratchpad & Purpose Directive">
                                      <Chip
                                        icon={<span style={{ fontSize: '0.82rem' }}>📝</span>}
                                        label={count > 0 ? `Notes (${count})` : "Scratchpad"}
                                        size="small"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setActiveScratchpadBlock({
                                            block: {
                                              id: `blueprint_${idx}`,
                                              type: sop.type as BlockType,
                                              role: sop.role,
                                              sopDesc: sop.desc,
                                              sopHint: sop.hint,
                                              content: {}
                                            },
                                            index: idx
                                          });
                                        }}
                                        sx={{
                                          height: 26,
                                          fontSize: '0.72rem',
                                          fontWeight: 800,
                                          bgcolor: count > 0 ? alpha('#16a34a', 0.14) : 'rgba(0,0,0,0.04)',
                                          color: count > 0 ? '#16a34a' : '#475569',
                                          border: `1.5px solid ${count > 0 ? alpha('#16a34a', 0.35) : 'rgba(0,0,0,0.08)'}`,
                                          cursor: 'pointer',
                                          transition: 'all 0.18s',
                                          '&:hover': {
                                            bgcolor: count > 0 ? alpha('#16a34a', 0.22) : 'rgba(0,0,0,0.08)',
                                            transform: 'translateY(-1px)',
                                            borderColor: '#16a34a'
                                          }
                                        }}
                                      />
                                    </Tooltip>
                                  );
                                })()}
                                </Box>
                                <Typography sx={{ color: '#475569', fontSize: '0.85rem', lineHeight: 1.4 }}>{sop.desc}</Typography>
                              </PremiumCard>
                            </Box>
                          );
                        })}
                      </Box>

                      {/* ═══ START / IGNORE CALL TO ACTION CARD ═══ */}
                      <Paper
                        elevation={0}
                        sx={{
                          p: { xs: 3, md: 3.75 },
                          borderRadius: '28px',
                          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.96) 0%, rgba(30, 41, 59, 0.94) 100%)',
                          backdropFilter: 'blur(24px)',
                          border: `1.5px solid rgba(255, 255, 255, 0.12)`,
                          boxShadow: `0 24px 60px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.15)`,
                          display: 'flex',
                          flexDirection: { xs: 'column', md: 'row' },
                          alignItems: { xs: 'center', md: 'center' },
                          justifyContent: 'space-between',
                          gap: { xs: 2.5, md: 4 },
                          position: 'relative',
                          overflow: 'hidden',
                          mt: 4,
                          maxWidth: 800,
                          mx: 'auto'
                        }}
                      >
                        {/* Subtle Ambient Radial Glow */}
                        <Box sx={{
                          position: 'absolute',
                          top: -40,
                          right: -40,
                          width: 200,
                          height: 200,
                          borderRadius: '50%',
                          background: `radial-gradient(circle, ${alpha(activeFormatMeta.color, 0.25)} 0%, transparent 70%)`,
                          pointerEvents: 'none',
                          filter: 'blur(20px)'
                        }} />

                        {/* Left Content */}
                        <Box sx={{ flex: 1, textAlign: { xs: 'center', md: 'left' }, position: 'relative', zIndex: 1 }}>
                          <Typography sx={{ color: '#ffffff', fontWeight: 900, fontSize: { xs: '1.25rem', md: '1.4rem' }, letterSpacing: '-0.025em', mb: 0.75, lineHeight: 1.2 }}>
                            Get The Full Article Here
                          </Typography>
                          <Typography sx={{ color: 'rgba(255, 255, 255, 0.65)', fontSize: '0.9rem', lineHeight: 1.55, maxWidth: 500, fontWeight: 450 }}>
                            Spend 1 minute to auto-draft all {currentBlueprint.length} blocks with AgroLLM, or choose Ignore to write yourself.
                          </Typography>
                        </Box>

                        {/* Right Buttons: Start & Ignore */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexShrink: 0, flexWrap: 'wrap', justifyContent: 'center', position: 'relative', zIndex: 1 }}>
                          <Button
                            variant="contained"
                            onClick={() => {
                              setHasLaunchedAssistant(true);
                              setIsPromptSidePaneOpen(true);
                            }}
                            startIcon={<AutoAwesomeIcon sx={{ fontSize: 18 }} />}
                            sx={{
                              bgcolor: activeFormatMeta.color,
                              color: '#fff',
                              fontWeight: 900,
                              px: 3.75,
                              py: 1.35,
                              borderRadius: '16px',
                              fontSize: '0.95rem',
                              textTransform: 'none',
                              letterSpacing: '0.01em',
                              boxShadow: `0 8px 24px ${alpha(activeFormatMeta.color, 0.5)}`,
                              transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
                              '&:hover': {
                                bgcolor: alpha(activeFormatMeta.color, 0.9),
                                transform: 'translateY(-2px)',
                                boxShadow: `0 12px 30px ${alpha(activeFormatMeta.color, 0.65)}`
                              }
                            }}
                          >
                            Start
                          </Button>
                          <Button
                            variant="outlined"
                            onClick={() => {
                              applyFramework(selectedFormat, selectedEra);
                              setArticleEditorMode('canvas');
                            }}
                            sx={{
                              borderColor: 'rgba(255, 255, 255, 0.2)',
                              color: 'rgba(255, 255, 255, 0.9)',
                              fontWeight: 800,
                              px: 3.25,
                              py: 1.35,
                              borderRadius: '16px',
                              fontSize: '0.95rem',
                              textTransform: 'none',
                              bgcolor: 'rgba(255, 255, 255, 0.04)',
                              backdropFilter: 'blur(10px)',
                              transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
                              '&:hover': {
                                borderColor: 'rgba(255, 255, 255, 0.45)',
                                bgcolor: 'rgba(255, 255, 255, 0.1)',
                                color: '#fff',
                                transform: 'translateY(-2px)'
                              }
                            }}
                          >
                            Ignore
                          </Button>
                        </Box>
                      </Paper>

                      {/* SUPPORTIVE ASSISTANT STATUS ALERT (Shows if assistant was launched but blocks not yet ingested) */}
                      {hasLaunchedAssistant && blocks.length === 0 && (
                        <Paper
                          elevation={0}
                          sx={{
                            p: 2,
                            borderRadius: '16px',
                            bgcolor: 'rgba(59, 130, 246, 0.08)',
                            border: '1px solid rgba(59, 130, 246, 0.25)',
                            maxWidth: 800,
                            mx: 'auto',
                            mt: 2.5,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                          }}
                        >
                          <InfoOutlinedIcon sx={{ color: '#60a5fa', fontSize: 22, flexShrink: 0 }} />
                          <Box sx={{ flex: 1 }}>
                            <Typography sx={{ color: '#bfdbfe', fontSize: '0.84rem', fontWeight: 600, lineHeight: 1.5 }}>
                              We haven't detected your ingested blocks yet. Don't worry — your progress is saved in your browser, and you can resume anytime by clicking <strong>Start</strong> above.
                            </Typography>
                          </Box>
                        </Paper>
                      )}
                    </Box>
                  );
                })()}


                {/* ═══ ACTIVE BLOCK CANVAS ═══ */}
                {articleEditorMode === 'canvas' && (
                  <Box sx={{ animation: 'fadeIn 0.25s ease' }}>
                    {/* Collaborative Co-Authoring Indicator */}
                    {initialDraftData?.authorId && profile?.uid && initialDraftData.authorId !== profile.uid && (
                      <Paper
                        elevation={0}
                        sx={{
                          p: 2,
                          px: 2.5,
                          mb: 3,
                          borderRadius: '16px',
                          bgcolor: 'rgba(59, 130, 246, 0.08)',
                          border: '1.5px solid rgba(59, 130, 246, 0.25)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 1.5
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar src={initialDraftData.authorAvatarUrl} sx={{ width: 34, height: 34, bgcolor: '#3b82f6' }}>
                            {initialDraftData.authorName?.charAt(0) || 'A'}
                          </Avatar>
                          <Box>
                            <Typography sx={{ fontWeight: 800, fontSize: '0.88rem', color: '#1e3a8a', lineHeight: 1.2 }}>
                              Collaborative Co-Author Workspace
                            </Typography>
                            <Typography sx={{ fontSize: '0.76rem', color: '#475569' }}>
                              You are collaborating on this draft with <strong>{initialDraftData.authorName || 'the lead author'}</strong>. Edits you make will auto-save to the shared draft.
                            </Typography>
                          </Box>
                        </Box>
                        <Chip
                          label="Co-Author Privileges Active"
                          size="small"
                          sx={{ bgcolor: '#3b82f6', color: '#fff', fontWeight: 800, fontSize: '0.72rem' }}
                        />
                      </Paper>
                    )}
                    {/* ═══ CANVAS BLUEPRINT & TEMPORAL LENS SWITCHER ═══ */}
                    {(() => {
                      const fMeta = FORMAT_CONFIG[selectedFormat] || FORMAT_CONFIG.brief;
                      const eMeta = ERA_CONFIG[selectedEra] || ERA_CONFIG.present;
                      const activeSubObj = subcategoriesInSelectedCategory.find(s => s.id === selectedSubcategory || isSubcategoryMatch(s, selectedSubcategory));

                      return (
                        <Paper
                          elevation={0}
                          sx={{
                            mb: 3.5,
                            p: { xs: 1.5, sm: 2 },
                            borderRadius: '20px',
                            background: 'rgba(255, 255, 255, 0.92)',
                            backdropFilter: 'blur(20px)',
                            border: `1.5px solid ${alpha(fMeta.color, 0.25)}`,
                            boxShadow: `0 8px 28px ${alpha(fMeta.color, 0.08)}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: 1.5
                          }}
                        >
                          {/* Left: Interactive Lens Trigger Pills */}
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
                            <Typography sx={{ fontSize: '0.74rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b' }}>
                              Active Blueprint:
                            </Typography>

                            {/* Format Trigger Pill */}
                            <Button
                              onClick={(e) => setCanvasAnchorFormat(e.currentTarget)}
                              endIcon={<ArrowDownIcon sx={{ fontSize: 16, transition: 'transform 0.2s', transform: canvasAnchorFormat ? 'rotate(180deg)' : 'none' }} />}
                              sx={{
                                bgcolor: alpha(fMeta.color, 0.1),
                                color: fMeta.color,
                                fontWeight: 900,
                                fontSize: '0.86rem',
                                px: 2,
                                py: 0.65,
                                borderRadius: '14px',
                                border: `1.5px solid ${alpha(fMeta.color, 0.35)}`,
                                textTransform: 'none',
                                boxShadow: `0 2px 10px ${alpha(fMeta.color, 0.12)}`,
                                '&:hover': {
                                  bgcolor: alpha(fMeta.color, 0.18),
                                  borderColor: fMeta.color,
                                  transform: 'translateY(-1px)'
                                },
                                transition: 'all 0.18s'
                              }}
                            >
                              <span style={{ marginRight: 7, fontSize: '0.95rem' }}>{fMeta.emoji}</span>
                              {fMeta.label}
                            </Button>

                            <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#94a3b8' }}>
                              in
                            </Typography>

                            {/* Era Trigger Pill */}
                            <Button
                              onClick={(e) => setCanvasAnchorEra(e.currentTarget)}
                              endIcon={<ArrowDownIcon sx={{ fontSize: 16, transition: 'transform 0.2s', transform: canvasAnchorEra ? 'rotate(180deg)' : 'none' }} />}
                              sx={{
                                bgcolor: alpha(eMeta.color, 0.1),
                                color: eMeta.color,
                                fontWeight: 900,
                                fontSize: '0.86rem',
                                px: 2,
                                py: 0.65,
                                borderRadius: '14px',
                                border: `1.5px solid ${alpha(eMeta.color, 0.35)}`,
                                textTransform: 'none',
                                boxShadow: `0 2px 10px ${alpha(eMeta.color, 0.12)}`,
                                '&:hover': {
                                  bgcolor: alpha(eMeta.color, 0.18),
                                  borderColor: eMeta.color,
                                  transform: 'translateY(-1px)'
                                },
                                transition: 'all 0.18s'
                              }}
                            >
                              <span style={{ marginRight: 7, fontSize: '0.95rem' }}>{eMeta.emoji}</span>
                              {eMeta.label} Horizon
                            </Button>
                          </Box>

                          {/* Right: Block Count & Blueprint Switcher */}
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                            <Chip
                              label={`${blocks.length} SOP Blocks`}
                              size="small"
                              sx={{
                                fontWeight: 800,
                                fontSize: '0.74rem',
                                bgcolor: alpha(fMeta.color, 0.12),
                                color: fMeta.color,
                                borderRadius: '10px',
                                height: 26,
                                border: `1px solid ${alpha(fMeta.color, 0.25)}`
                              }}
                            />

                            <Tooltip title="View Framework Blueprint Preview">
                              <Button
                                size="small"
                                onClick={() => setArticleEditorMode('framework')}
                                startIcon={<SparkleIcon sx={{ fontSize: 15 }} />}
                                sx={{
                                  borderRadius: '12px',
                                  fontSize: '0.76rem',
                                  fontWeight: 800,
                                  px: 1.5,
                                  py: 0.65,
                                  bgcolor: 'rgba(0,0,0,0.04)',
                                  color: '#475569',
                                  border: '1px solid rgba(0,0,0,0.08)',
                                  textTransform: 'none',
                                  '&:hover': { bgcolor: 'rgba(0,0,0,0.08)', color: '#0f172a' }
                                }}
                              >
                                Blueprint
                              </Button>
                            </Tooltip>
                          </Box>

                          {/* ═══ FORMAT POPOVER (GLASSY, NO BACKDROP DIMMING) ═══ */}
                          <Popover
                            open={Boolean(canvasAnchorFormat)}
                            anchorEl={canvasAnchorFormat}
                            onClose={() => setCanvasAnchorFormat(null)}
                            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                            slotProps={{
                              backdrop: {
                                sx: {
                                  bgcolor: 'transparent',
                                  backdropFilter: 'none'
                                }
                              },
                              paper: {
                                elevation: 0,
                                sx: {
                                  mt: 1.25,
                                  p: 1.25,
                                  borderRadius: '22px',
                                  width: { xs: 290, sm: 340 },
                                  background: 'rgba(255, 255, 255, 0.96)',
                                  backdropFilter: 'blur(28px)',
                                  border: '1.5px solid rgba(0,0,0,0.08)',
                                  boxShadow: '0 20px 48px -8px rgba(0,0,0,0.16), 0 8px 24px -4px rgba(0,0,0,0.08)',
                                  animation: 'fadeIn 0.15s ease'
                                }
                              }
                            }}
                          >
                            <Box sx={{ px: 1.5, pt: 1, pb: 1, borderBottom: '1px solid rgba(0,0,0,0.05)', mb: 0.75 }}>
                              <Typography sx={{ fontSize: '0.72rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94a3b8' }}>
                                Switch Article Format
                              </Typography>
                              <Typography sx={{ fontSize: '0.74rem', color: '#64748b', mt: 0.25 }}>
                                Reconfigures the 12 SOP blocks sequence
                              </Typography>
                            </Box>

                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                              {(['brief', 'memo', 'playbook', 'comparison', 'culture'] as ArticleFormat[]).map(fmt => {
                                const meta = FORMAT_CONFIG[fmt];
                                const isSelected = selectedFormat === fmt;
                                const shortDesc = FORMAT_SHORT_DESCRIPTIONS[fmt] || meta.desc;
                                return (
                                  <Box
                                    key={fmt}
                                    onClick={() => {
                                      handleSwitchCanvasBlueprint(fmt, selectedEra);
                                      setCanvasAnchorFormat(null);
                                    }}
                                    sx={{
                                      p: 1.2,
                                      borderRadius: '16px',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      gap: 1.5,
                                      bgcolor: isSelected ? alpha(meta.color, 0.08) : 'transparent',
                                      border: `1.5px solid ${isSelected ? alpha(meta.color, 0.35) : 'transparent'}`,
                                      transition: 'all 0.18s cubic-bezier(0.2, 0.8, 0.2, 1)',
                                      '&:hover': {
                                        bgcolor: alpha(meta.color, 0.12),
                                        transform: 'translateX(3px)'
                                      }
                                    }}
                                  >
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                                      <Box sx={{
                                        width: 38,
                                        height: 38,
                                        borderRadius: '12px',
                                        bgcolor: isSelected ? meta.color : alpha(meta.color, 0.12),
                                        color: isSelected ? '#fff' : meta.color,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '1.1rem',
                                        flexShrink: 0,
                                        boxShadow: isSelected ? `0 4px 12px ${alpha(meta.color, 0.35)}` : 'none'
                                      }}>
                                        {meta.emoji}
                                      </Box>
                                      <Box sx={{ minWidth: 0 }}>
                                        <Typography sx={{
                                          fontWeight: 800,
                                          fontSize: '0.88rem',
                                          color: isSelected ? meta.color : '#0f172a',
                                          lineHeight: 1.2
                                        }}>
                                          {meta.label}
                                        </Typography>
                                        <Typography sx={{
                                          fontSize: '0.72rem',
                                          color: '#64748b',
                                          mt: 0.25,
                                          whiteSpace: 'nowrap',
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis'
                                        }}>
                                          {shortDesc}
                                        </Typography>
                                      </Box>
                                    </Box>
                                    {isSelected && (
                                      <Box sx={{
                                        width: 22,
                                        height: 22,
                                        borderRadius: '50%',
                                        bgcolor: meta.color,
                                        color: '#fff',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0
                                      }}>
                                        <CheckIcon sx={{ fontSize: 14 }} />
                                      </Box>
                                    )}
                                  </Box>
                                );
                              })}
                            </Box>
                          </Popover>

                          {/* ═══ ERA POPOVER (GLASSY, NO BACKDROP DIMMING) ═══ */}
                          <Popover
                            open={Boolean(canvasAnchorEra)}
                            anchorEl={canvasAnchorEra}
                            onClose={() => setCanvasAnchorEra(null)}
                            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                            slotProps={{
                              backdrop: {
                                sx: {
                                  bgcolor: 'transparent',
                                  backdropFilter: 'none'
                                }
                              },
                              paper: {
                                elevation: 0,
                                sx: {
                                  mt: 1.25,
                                  p: 1.25,
                                  borderRadius: '22px',
                                  width: { xs: 290, sm: 340 },
                                  background: 'rgba(255, 255, 255, 0.96)',
                                  backdropFilter: 'blur(28px)',
                                  border: '1.5px solid rgba(0,0,0,0.08)',
                                  boxShadow: '0 20px 48px -8px rgba(0,0,0,0.16), 0 8px 24px -4px rgba(0,0,0,0.08)',
                                  animation: 'fadeIn 0.15s ease'
                                }
                              }
                            }}
                          >
                            <Box sx={{ px: 1.5, pt: 1, pb: 1, borderBottom: '1px solid rgba(0,0,0,0.05)', mb: 0.75 }}>
                              <Typography sx={{ fontSize: '0.72rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#94a3b8' }}>
                                Select Temporal Horizon
                              </Typography>
                              <Typography sx={{ fontSize: '0.74rem', color: '#64748b', mt: 0.25 }}>
                                Shifts narrative timeframe & analytical depth
                              </Typography>
                            </Box>

                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                              {(['past', 'present', 'future'] as ArticleEra[]).map(era => {
                                const meta = ERA_CONFIG[era];
                                const isSelected = selectedEra === era;
                                const eraDesc = era === 'past' ? 'Historical context, antecedents & root causes'
                                  : era === 'present' ? 'Live realities, market dynamics & operational bottlenecks'
                                  : 'Strategic foresight, emerging trends & next-gen playbook';
                                return (
                                  <Box
                                    key={era}
                                    onClick={() => {
                                      handleSwitchCanvasBlueprint(selectedFormat, era);
                                      setCanvasAnchorEra(null);
                                    }}
                                    sx={{
                                      p: 1.2,
                                      borderRadius: '16px',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      gap: 1.5,
                                      bgcolor: isSelected ? alpha(meta.color, 0.08) : 'transparent',
                                      border: `1.5px solid ${isSelected ? alpha(meta.color, 0.35) : 'transparent'}`,
                                      transition: 'all 0.18s cubic-bezier(0.2, 0.8, 0.2, 1)',
                                      '&:hover': {
                                        bgcolor: alpha(meta.color, 0.12),
                                        transform: 'translateX(3px)'
                                      }
                                    }}
                                  >
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                                      <Box sx={{
                                        width: 38,
                                        height: 38,
                                        borderRadius: '12px',
                                        bgcolor: isSelected ? meta.color : alpha(meta.color, 0.12),
                                        color: isSelected ? '#fff' : meta.color,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '1.1rem',
                                        flexShrink: 0,
                                        boxShadow: isSelected ? `0 4px 12px ${alpha(meta.color, 0.35)}` : 'none'
                                      }}>
                                        {meta.emoji}
                                      </Box>
                                      <Box sx={{ minWidth: 0 }}>
                                        <Typography sx={{
                                          fontWeight: 800,
                                          fontSize: '0.88rem',
                                          color: isSelected ? meta.color : '#0f172a',
                                          lineHeight: 1.2
                                        }}>
                                          {meta.label} Horizon
                                        </Typography>
                                        <Typography sx={{
                                          fontSize: '0.72rem',
                                          color: '#64748b',
                                          mt: 0.25,
                                          whiteSpace: 'nowrap',
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis'
                                        }}>
                                          {eraDesc}
                                        </Typography>
                                      </Box>
                                    </Box>
                                    {isSelected && (
                                      <Box sx={{
                                        width: 22,
                                        height: 22,
                                        borderRadius: '50%',
                                        bgcolor: meta.color,
                                        color: '#fff',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0
                                      }}>
                                        <CheckIcon sx={{ fontSize: 14 }} />
                                      </Box>
                                    )}
                                  </Box>
                                );
                              })}
                            </Box>
                          </Popover>
                        </Paper>
                      );
                    })()}




                    {/* Canvas header + Reorder toggle */}
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3.5, flexWrap: 'wrap', gap: 2 }}>
                      <Box>
                        <Typography sx={{ fontWeight: 900, fontSize: '1.6rem', color: '#0f172a', letterSpacing: '-0.02em' }}>Block Canvas</Typography>
                        <Typography sx={{ color: '#475569', fontSize: '0.95rem', mt: 0.5, fontWeight: 500 }}>
                          Tap a card to flip it and edit. <strong style={{ color: '#0f172a' }}>{blocks.filter(b => isBlockFilled(b)).length}</strong> of <strong style={{ color: '#0f172a' }}>{blocks.length}</strong> blocks filled.
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                        {/* Scratchpad Trigger */}
                        <Button
                          startIcon={<span style={{ fontSize: '1.05rem' }}>📝</span>}
                          onClick={() => setIsScratchpadOpen(true)}
                          size="medium"
                          sx={{
                            color: '#059669',
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            textTransform: 'none',
                            borderRadius: '14px',
                            px: 2.2,
                            py: 0.9,
                            border: `1.5px solid ${alpha('#059669', 0.35)}`,
                            bgcolor: alpha('#059669', 0.08),
                            backdropFilter: 'blur(8px)',
                            boxShadow: `0 2px 10px ${alpha('#059669', 0.1)}`,
                            '&:hover': { bgcolor: alpha('#059669', 0.16), borderColor: '#059669', transform: 'translateY(-1px)' },
                            transition: 'all 0.2s',
                          }}
                        >
                          Scratchpad
                        </Button>

                        {/* Prompts Trigger */}
                        <Tooltip title="Open Editorial Prompt Terminal & Block Re-prompter">
                          <Button
                            startIcon={<SparkleIcon sx={{ fontSize: 16 }} />}
                            onClick={() => setIsPromptSidePaneOpen(true)}
                            size="medium"
                            sx={{
                              color: '#475569',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                              textTransform: 'none',
                              borderRadius: '14px',
                              px: 2,
                              py: 0.9,
                              border: '1.5px solid rgba(0,0,0,0.08)',
                              bgcolor: 'rgba(255,255,255,0.6)',
                              backdropFilter: 'blur(8px)',
                              '&:hover': { bgcolor: 'rgba(255,255,255,0.9)', color: '#0f172a', borderColor: 'rgba(0,0,0,0.18)' },
                              transition: 'all 0.2s',
                            }}
                          >
                            Prompts
                          </Button>
                        </Tooltip>

                        {/* Reset Builder */}
                        <Tooltip title="Reset Builder">
                          <IconButton onClick={() => setShowResetModal(true)} sx={{ color: '#ef4444', bgcolor: 'rgba(239,68,68,0.05)', '&:hover': { bgcolor: 'rgba(239,68,68,0.1)' } }}>
                            <ReplayIcon />
                          </IconButton>
                        </Tooltip>

                        {reorderUnlocked && (
                          <Button
                            onClick={() => setShowResetModal(true)}
                            size="small"
                            sx={{ color: '#ef4444', fontWeight: 700, borderRadius: '12px', '&:hover': { bgcolor: 'rgba(239,68,68,0.1)' } }}
                          >
                            Reset Order
                          </Button>
                        )}

                        {/* Reorder Button */}
                        <Button
                          startIcon={reorderUnlocked ? <CheckIcon sx={{ fontSize: 18 }} /> : <SwapVertIcon sx={{ fontSize: 18 }} />}
                          onClick={() => {
                            setReorderUnlocked(prev => !prev);
                          }}
                          size="medium"
                          sx={{
                            color: reorderUnlocked ? ACCENT : '#475569',
                            fontWeight: 700, fontSize: '0.85rem', textTransform: 'none',
                            borderRadius: '14px', px: 2.5, py: 0.9,
                            border: `2px solid ${reorderUnlocked ? alpha(ACCENT, 0.5) : 'rgba(0,0,0,0.1)'}`,
                            bgcolor: reorderUnlocked ? alpha(ACCENT, 0.08) : 'rgba(255,255,255,0.6)',
                            backdropFilter: 'blur(8px)',
                            '&:hover': { bgcolor: reorderUnlocked ? alpha(ACCENT, 0.15) : 'rgba(255,255,255,0.9)', borderColor: reorderUnlocked ? ACCENT : 'rgba(0,0,0,0.2)' },
                            transition: 'all 0.2s',
                          }}
                        >
                          {reorderUnlocked ? 'Done' : 'Reorder'}
                        </Button>
                      </Box>
                    </Box>

                  {/* Block cards */}
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                      <SortableContext items={blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
                        {blocks.map((b, i) => {
                          const isFlipped = flippedBlockId === b.id;
                          const fillStats = getBlockFillStats(b);
                          const filled = fillStats.filled >= fillStats.total;
                          const fillPercent = Math.min(100, Math.round((fillStats.filled / fillStats.total) * 100));
                          const bDef = BLOCK_DEFINITIONS[b.type] || { color: '#ccc', label: 'Unknown Block' };
                          const color = bDef.color;
                          
                          const hasImageField = ['highlight_card', 'media', 'data_embed'].includes(b.type);
                          const imageUrl = b.content.imageUrl || b.content.mediaUrl;

                          return (
                            <SortableBlockWrapper key={b.id} id={b.id} reorderUnlocked={reorderUnlocked}>
                              {(attributes, listeners, setNodeRef, style, isDragging) => (
                                <Box id={`block-${b.id}`} ref={setNodeRef} style={style} sx={{ perspective: '1600px', mb: 2.5, scrollMarginTop: '120px', ...(isDragging ? { opacity: 0.8, filter: 'brightness(1.05)', zIndex: 50 } : {}) }}>
                                  <Box sx={{
                                    position: 'relative',
                                    transition: 'transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)',
                                    transformStyle: 'preserve-3d',
                                    transformOrigin: 'center center',
                                    transform: isFlipped ? 'rotateX(-180deg)' : 'none',
                                  }}>
                            {/* ΓòÉΓòÉΓòÉΓòÉ FRONT FACE ΓòÉΓòÉΓòÉΓòÉ */}
                            <Box
                              onClick={() => !isFlipped && setFlippedBlockId(b.id)}
                              sx={{
                                backfaceVisibility: 'hidden',
                                position: isFlipped ? 'absolute' : 'relative',
                                width: '100%', top: 0,
                                borderRadius: '20px',
                                border: `1px solid ${filled ? alpha(color, 0.8) : alpha(color, 0.15)}`,
                                background: filled 
                                  ? `linear-gradient(135deg, ${color} 0%, ${alpha(color, 0.8)} 100%)`
                                  : `linear-gradient(to right, ${alpha(color, 0.2)} ${fillPercent}%, rgba(255,255,255,0.95) ${fillPercent}%, rgba(248,250,252,0.9) 100%)`,
                                backdropFilter: 'blur(16px)',
                                boxShadow: filled ? `0 12px 32px ${alpha(color, 0.3)}` : `0 8px 32px rgba(0,0,0,0.04)`,
                                overflow: 'hidden',
                                cursor: 'pointer',
                                transition: 'all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
                                '&:hover': {
                                  borderColor: filled ? color : alpha(color, 0.6),
                                  boxShadow: filled ? `0 16px 48px ${alpha(color, 0.4)}` : `0 12px 48px rgba(0,0,0,0.08)`,
                                  transform: 'translateY(-2px)'
                                },
                              }}
                            >
                              {fillPercent > 0 && (
                                <Typography sx={{ 
                                  position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', 
                                  fontWeight: 900, fontSize: { xs: '2rem', md: '3.5rem' }, 
                                  color: filled ? 'rgba(255,255,255,0.15)' : alpha(color, 0.1), pointerEvents: 'none', letterSpacing: '0.05em',
                                  textTransform: 'uppercase', whiteSpace: 'nowrap', zIndex: 0
                                }}>
                                  {filled ? 'COMPLETED' : `${fillStats.filled} / ${fillStats.total} FILLED`}
                                </Typography>
                              )}
                              <Box sx={{ display: 'flex', alignItems: 'stretch', position: 'relative', zIndex: 1 }}>
                                {/* Left accent bar */}
                                <Box sx={{
                                  width: filled ? 0 : 6, flexShrink: 0,
                                  background: filled
                                    ? `transparent`
                                    : `linear-gradient(180deg, ${alpha(color, 0.4)} 0%, ${alpha(color, 0.1)} 100%)`,
                                }} />
                                <Box sx={{ p: { xs: 2, md: 3 }, flex: 1, display: 'flex', alignItems: 'center', gap: 2.5 }}>
                                  {/* Number badge */}
                                  <Box sx={{
                                    width: 44, height: 44, borderRadius: '14px', flexShrink: 0,
                                    bgcolor: filled ? 'rgba(255,255,255,0.2)' : alpha(color, 0.1), 
                                    border: filled ? '1px solid rgba(255,255,255,0.3)' : `1px solid ${alpha(color, 0.2)}`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    boxShadow: filled ? '0 4px 12px rgba(0,0,0,0.1)' : 'none',
                                    transition: 'all 0.3s ease'
                                  }}>
                                    <Typography sx={{ fontWeight: 800, fontSize: '1.1rem', color: filled ? '#fff' : color }}>{i + 1}</Typography>
                                  </Box>
                                  {/* Info */}
                                  <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5, flexWrap: 'wrap' }}>
                                      <Typography sx={{ fontWeight: 800, color: filled ? '#fff' : '#0f172a', fontSize: { xs: '1.05rem', md: '1.15rem' }, letterSpacing: '-0.01em' }}>
                                        {b.role || bDef.label}
                                      </Typography>
                                      <Chip label={bDef.label} size="small" sx={{ height: 24, fontSize: '0.7rem', bgcolor: filled ? 'rgba(255,255,255,0.2)' : alpha(color, 0.15), color: filled ? '#fff' : color, fontWeight: 700, border: `1px solid ${filled ? 'rgba(255,255,255,0.3)' : alpha(color, 0.2)}` }} />
                                    </Box>
                                    <Typography sx={{ color: filled ? 'rgba(255,255,255,0.8)' : '#64748b', fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>
                                      {filled ? 'Content added — tap to edit' : (b.sopDesc || 'Tap to fill this block')}
                                    </Typography>
                                  </Box>
                                  {/* Image Thumbnail */}
                                  {hasImageField && imageUrl && (
                                    <Box sx={{ width: 60, height: 44, borderRadius: 2, flexShrink: 0, overflow: 'hidden', border: filled ? '1px solid rgba(255,255,255,0.3)' : '1px solid rgba(0,0,0,0.1)', display: { xs: 'none', md: 'block' } }}>
                                      <img src={imageUrl} alt="Thumbnail" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => (e.currentTarget.style.display = 'none')} />
                                    </Box>
                                  )}
                                  {/* Reorder / Delete controls */}
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                                    {/* Reorder controls - revealed only when Reorder mode is active */}
                                    {reorderUnlocked && (
                                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, bgcolor: filled ? 'rgba(255,255,255,0.08)' : alpha(ACCENT, 0.05), border: filled ? '1px solid rgba(255,255,255,0.2)' : `1px solid ${alpha(ACCENT, 0.2)}`, borderRadius: '10px', p: 0.4 }}>
                                        {/* Drag Handle */}
                                        <Tooltip title="Drag to reorder">
                                          <Box
                                            {...attributes}
                                            {...listeners}
                                            sx={{
                                              cursor: 'grab',
                                              '&:active': { cursor: 'grabbing' },
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              p: 0.6,
                                              borderRadius: '6px',
                                              color: filled ? 'rgba(255,255,255,0.85)' : ACCENT,
                                              '&:hover': {
                                                color: filled ? '#fff' : '#0f172a',
                                                bgcolor: filled ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.06)',
                                              },
                                              transition: 'all 0.15s ease',
                                            }}
                                          >
                                            <DragIndicatorIcon sx={{ fontSize: 18 }} />
                                          </Box>
                                        </Tooltip>

                                        {/* Move Up */}
                                        <Tooltip title="Move block up">
                                          <span>
                                            <IconButton
                                              size="small"
                                              disabled={i === 0}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                moveBlockUp(i);
                                              }}
                                              sx={{
                                                color: filled ? 'rgba(255,255,255,0.85)' : '#64748b',
                                                p: 0.4,
                                                borderRadius: '6px',
                                                '&:hover': { bgcolor: filled ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.08)' },
                                                '&.Mui-disabled': { opacity: 0.25 },
                                              }}
                                            >
                                              <ArrowUpIcon sx={{ fontSize: 16 }} />
                                            </IconButton>
                                          </span>
                                        </Tooltip>

                                        {/* Move Down */}
                                        <Tooltip title="Move block down">
                                          <span>
                                            <IconButton
                                              size="small"
                                              disabled={i === blocks.length - 1}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                moveBlockDown(i);
                                              }}
                                              sx={{
                                                color: filled ? 'rgba(255,255,255,0.85)' : '#64748b',
                                                p: 0.4,
                                                borderRadius: '6px',
                                                '&:hover': { bgcolor: filled ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.08)' },
                                                '&.Mui-disabled': { opacity: 0.25 },
                                              }}
                                            >
                                              <ArrowDownIcon sx={{ fontSize: 16 }} />
                                            </IconButton>
                                          </span>
                                        </Tooltip>
                                      </Box>
                                    )}

                                    <Tooltip title="Open Block Scratchpad">
                                      <IconButton
                                        size="small"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setActiveScratchpadBlock({ block: b, index: i });
                                        }}
                                        sx={{
                                          bgcolor: filled ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.04)',
                                          color: filled ? '#fff' : '#475569',
                                          border: filled ? '1px solid rgba(255,255,255,0.3)' : '1px solid rgba(0,0,0,0.08)',
                                          '&:hover': { bgcolor: alpha('#16a34a', 0.15), color: '#16a34a' }
                                        }}
                                      >
                                        <span style={{ fontSize: '0.85rem' }}>📝</span>
                                      </IconButton>
                                    </Tooltip>
                                    <IconButton size="small" onClick={() => removeBlock(b.id)} sx={{ bgcolor: filled ? 'rgba(255,255,255,0.15)' : 'rgba(239,68,68,0.05)', color: filled ? '#fff' : '#ef4444', border: filled ? '1px solid rgba(255,255,255,0.3)' : '1px solid rgba(239,68,68,0.1)', '&:hover': { bgcolor: '#ef4444', color: '#fff', borderColor: '#ef4444' } }}>
                                      <DeleteIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                  </Box>
                                </Box>
                              </Box>
                            </Box>

                            {/* ΓòÉΓòÉΓòÉΓòÉ BACK FACE (FORM) ΓòÉΓòÉΓòÉΓòÉ */}
                            <Box sx={{
                              backfaceVisibility: 'hidden',
                              transform: 'rotateX(180deg)',
                              position: isFlipped ? 'relative' : 'absolute',
                              width: '100%', top: 0,
                              borderRadius: '20px',
                              border: `1px solid ${alpha(color, 0.4)}`,
                              background: `linear-gradient(135deg, rgba(255,255,255,1) 0%, rgba(248,250,252,0.95) 100%)`,
                              backdropFilter: 'blur(20px)',
                              boxShadow: `0 16px 48px rgba(0,0,0,0.08)`,
                              overflow: 'hidden',
                            }}>
                              {/* Back header */}
                              <Box sx={{
                                display: 'flex', alignItems: 'center', gap: 2,
                                px: 3, py: 2,
                                borderBottom: `1px solid rgba(0,0,0,0.06)`,
                                background: alpha(color, 0.05),
                              }}>
                                <Box sx={{ width: 32, height: 32, borderRadius: '10px', bgcolor: alpha(color, 0.15), display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${alpha(color, 0.2)}` }}>
                                  <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color }}>{i + 1}</Typography>
                                </Box>
                                <Typography sx={{ fontWeight: 800, color: '#0f172a', fontSize: '1.1rem', flex: 1 }}>
                                  {b.role || bDef.label}
                                </Typography>
                                {b.sopHint && (
                                  <Typography sx={{ color: '#64748b', fontSize: '0.85rem', fontStyle: 'italic', display: { xs: 'none', md: 'block' }, fontWeight: 500 }}>
                                    e.g. &ldquo;{b.sopHint}&rdquo;
                                  </Typography>
                                )}
                                {/* Block Scratchpad Trigger */}
                                {(() => {
                                  const blockNotesList = getNotesForBlock(b.role || b.type, draftId || 'new');
                                  const count = blockNotesList.length;
                                  return (
                                    <Tooltip title="Open Block Scratchpad & Purpose Directive">
                                      <Chip
                                        icon={<span style={{ fontSize: '0.82rem' }}>📝</span>}
                                        label={count > 0 ? `Notes (${count})` : "Scratchpad"}
                                        size="small"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setActiveScratchpadBlock({ block: b, index: i });
                                        }}
                                        sx={{
                                          height: 26,
                                          fontSize: '0.72rem',
                                          fontWeight: 800,
                                          bgcolor: count > 0 ? alpha('#16a34a', 0.14) : 'rgba(0,0,0,0.04)',
                                          color: count > 0 ? '#16a34a' : '#475569',
                                          border: `1.5px solid ${count > 0 ? alpha('#16a34a', 0.35) : 'rgba(0,0,0,0.08)'}`,
                                          cursor: 'pointer',
                                          transition: 'all 0.18s',
                                          '&:hover': {
                                            bgcolor: count > 0 ? alpha('#16a34a', 0.22) : 'rgba(0,0,0,0.08)',
                                            transform: 'translateY(-1px)',
                                            borderColor: '#16a34a'
                                          }
                                        }}
                                      />
                                    </Tooltip>
                                  );
                                })()}
                                <Tooltip title="Re-draft or refine this block with AgroLLM">
                                  <Chip
                                    icon={<AutoAwesomeIcon sx={{ fontSize: 13, color: `${color} !important` }} />}
                                    label="AI Refine"
                                    size="small"
                                    onClick={() => setIsPromptSidePaneOpen(true)}
                                    sx={{
                                      bgcolor: alpha(color, 0.1),
                                      color: color,
                                      fontWeight: 800,
                                      fontSize: '0.72rem',
                                      border: `1px solid ${alpha(color, 0.25)}`,
                                      cursor: 'pointer',
                                      height: 26,
                                      '&:hover': { bgcolor: alpha(color, 0.2), transform: 'translateY(-1px)' }
                                    }}
                                  />
                                </Tooltip>
                                <Tooltip title="Done editing">
                                  <IconButton
                                    size="medium"
                                    onClick={() => setFlippedBlockId(null)}
                                    sx={{
                                      bgcolor: color, color: '#fff',
                                      boxShadow: `0 4px 12px ${alpha(color, 0.3)}`,
                                      '&:hover': { bgcolor: alpha(color, 0.9), transform: 'scale(1.05)' },
                                    }}
                                  >
                                    <CheckIcon sx={{ fontSize: 20, fontWeight: 900 }} />
                                  </IconButton>
                                </Tooltip>
                              </Box>

                              {/* Back form fields */}
                              <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                <Box sx={{ p: 2, borderRadius: '12px', bgcolor: alpha(color, 0.05), border: `1px solid ${alpha(color, 0.1)}` }}>
                                  <Typography sx={{ fontWeight: 800, color: '#0f172a', fontSize: '0.9rem', mb: 0.5 }}>Why this block matters:</Typography>
                                  <Typography sx={{ color: '#475569', fontSize: '0.9rem', lineHeight: 1.5 }}>
                                    {b.sopDesc || "Provides critical structure and context to your audience."}
                                  </Typography>
                                </Box>
                                {b.type === 'subheading' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    {selectedTimeframe && (
                                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                        {SPIKY_TITLE_TEMPLATES[selectedTimeframe as keyof typeof SPIKY_TITLE_TEMPLATES]?.map((tmpl, idx) => (
                                          <Chip 
                                            key={idx} 
                                            label={tmpl.replace(/\[.*?\]/g, '___')} 
                                            onClick={() => updateBlock(b.id, 'text', tmpl)}
                                            sx={{ bgcolor: alpha(color, 0.05), color, border: `1px solid ${alpha(color, 0.2)}`, fontWeight: 600, '&:hover': { bgcolor: alpha(color, 0.1) } }}
                                          />
                                        ))}
                                      </Box>
                                    )}
                                      <PremiumTextField colorTheme={color}
                                        fullWidth  label="Spiky Header Text (Pattern: [Bold Part]: [Italic Part])" placeholder={b.sopHint || ''}
                                        value={b.content.text || ''} 
                                        multiline minRows={2}
                                        onChange={e => {
                                          updateBlock(b.id, 'text', e.target.value);
                                        }}
                                        helperText={`${(b.content.text || '').length} / 150 characters max`}
                                        sx={{ 
                                          '& .MuiOutlinedInput-root': { borderRadius: '14px', color: '#0f172a', bgcolor: 'rgba(0,0,0,0.02)', '& fieldset': { borderColor: 'rgba(0,0,0,0.15)' }, '&:hover fieldset': { borderColor: alpha(color, 0.5) }, '&.Mui-focused fieldset': { borderColor: color, borderWidth: 2 } }, 
                                          '& .MuiInputLabel-root': { color: '#475569', fontWeight: 600 },
                                          '& .MuiFormHelperText-root': { textAlign: 'right', fontWeight: 600, color: (b.content.text || '').length > 150 ? '#ef4444' : 'text.secondary' }
                                        }}
                                      />
                                  </Box>
                                )}
                                {b.type === 'core_interactive' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <PremiumTextField colorTheme={color}
                                      fullWidth  label="Heading (Optional)"
                                      placeholder="Section Heading" value={b.content.heading || ''} onChange={e => updateBlock(b.id, 'heading', e.target.value)}
                                      
                                    />
                                    <PremiumMarkdownEditor colorTheme={color}
                                      fullWidth multiline rows={8}  label="Deep Analysis (Multiple Paragraphs)"
                                      placeholder={b.sopDesc || ''} value={b.content.bionicText || ''} onChange={(e: any) => updateBlock(b.id, 'bionicText', e.target.value)}
                                      
                                    />
                                    <PremiumTextField colorTheme={color}
                                      fullWidth  label="Discussion Prompt (Optional)"
                                      placeholder={b.sopHint || 'Do you know if your organization has deployed this workaround?'} value={b.content.discussionPrompt || ''} onChange={e => updateBlock(b.id, 'discussionPrompt', e.target.value)}
                                      
                                    />
                                  </Box>
                                )}
                                  {b.type === 'myth_fact' && (
                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                      {(b.content.pairs || [{ myth: '', fact: '' }]).map((pair: any, idx: number) => (
                                        <Box key={idx} sx={{ 
                                          display: 'flex', flexDirection: 'column', gap: 2, 
                                          p: 3, borderRadius: '16px', 
                                          bgcolor: alpha(color, 0.02),
                                          border: `1px solid ${alpha(color, 0.1)}`,
                                          position: 'relative'
                                        }}>
                                          {idx > 0 && (
                                            <IconButton onClick={() => {
                                              const newPairs = (b.content.pairs || [{ myth: '', fact: '' }]).filter((_: any, i: number) => i !== idx);
                                              updateBlock(b.id, 'pairs', newPairs);
                                            }} sx={{ position: 'absolute', top: 8, right: 8, color: '#ef4444' }}>
                                              <DeleteIcon fontSize="small" />
                                            </IconButton>
                                          )}
                                          
                                          <PremiumMarkdownEditor colorTheme={color}
                                            fullWidth multiline rows={4} label={`Myth ${idx + 1}`}
                                            placeholder="What stakeholders believed..." value={pair.myth} onChange={(e: any) => {
                                              const newPairs = [...(b.content.pairs || [{ myth: '', fact: '' }])];
                                              newPairs[idx].myth = e.target.value;
                                              updateBlock(b.id, 'pairs', newPairs);
                                            }}
                                            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px', color: '#0f172a', bgcolor: alpha(color, 0.03), '& fieldset': { borderColor: alpha(color, 0.2) }, '&:hover fieldset': { borderColor: alpha(color, 0.5) }, '&.Mui-focused fieldset': { borderColor: color, borderWidth: 2 } }, '& .MuiInputLabel-root': { color: '#475569', fontWeight: 600 } }}
                                          />
                                          <PremiumMarkdownEditor colorTheme={color}
                                            fullWidth multiline rows={4} label={`Reality ${idx + 1}`}
                                            placeholder="What actually happened..." value={pair.fact} onChange={(e: any) => {
                                              const newPairs = [...(b.content.pairs || [{ myth: '', fact: '' }])];
                                              newPairs[idx].fact = e.target.value;
                                              updateBlock(b.id, 'pairs', newPairs);
                                            }}
                                            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px', color: '#0f172a', bgcolor: alpha(color, 0.03), '& fieldset': { borderColor: alpha(color, 0.2) }, '&:hover fieldset': { borderColor: alpha(color, 0.5) }, '&.Mui-focused fieldset': { borderColor: color, borderWidth: 2 } }, '& .MuiInputLabel-root': { color: '#475569', fontWeight: 600 } }}
                                          />
                                        </Box>
                                      ))}
                                      <Button
                                        
                                        onClick={() => {
                                          const newPairs = [...(b.content.pairs || [{ myth: '', fact: '' }]), { myth: '', fact: '' }];
                                          updateBlock(b.id, 'pairs', newPairs);
                                        }}
                                        sx={{ 
                                          alignSelf: 'flex-start', borderRadius: '12px', textTransform: 'none', fontWeight: 700, 
                                          px: 3, py: 1.5,
                                          background: `linear-gradient(135deg, ${alpha(color, 0.1)}, ${alpha(color, 0.2)})`,
                                          color: color, 
                                          border: `1px solid ${alpha(color, 0.3)}`,
                                          backdropFilter: 'blur(8px)',
                                          boxShadow: `0 4px 12px ${alpha(color, 0.1)}`,
                                          transition: 'all 0.3s ease',
                                          '&:hover': { 
                                            background: `linear-gradient(135deg, ${alpha(color, 0.15)}, ${alpha(color, 0.3)})`,
                                            boxShadow: `0 6px 16px ${alpha(color, 0.2)}`,
                                            transform: 'translateY(-1px)'
                                          } 
                                        }}
                                      >
                                        + Add Another Myth/Fact Pair
                                      </Button>
                                    <PremiumTextField colorTheme={color}
                                      fullWidth  label="Discussion Prompt (Optional)"
                                      placeholder="Do you know if this myth still holds in your sector or corridor?" value={b.content.discussionPrompt || ''} onChange={e => updateBlock(b.id, 'discussionPrompt', e.target.value)}
                                      
                                    />
                                  </Box>
                                )}
                                {b.type === 'live_poll' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <PremiumTextField colorTheme={color}
                                      fullWidth  label="Poll Question"
                                      placeholder={b.sopHint || ''} value={b.content.question || ''} onChange={e => updateBlock(b.id, 'question', e.target.value)}
                                      
                                    />
                                    <PollOptionsEditor 
                                      initialOptions={b.content.options || ''} 
                                      onChange={opts => updateBlock(b.id, 'options', opts)} 
                                      color={color} 
                                    />
                                    <PremiumTextField colorTheme={color}
                                      fullWidth  label="Discussion Prompt (Optional)"
                                      placeholder="Do you know if operators in your network vote similarly?" value={b.content.discussionPrompt || ''} onChange={e => updateBlock(b.id, 'discussionPrompt', e.target.value)}
                                      
                                    />
                                  </Box>
                                )}
                                {b.type === 'strategic_directive' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <PremiumAutocomplete
                                      label="Urgency Level"
                                      value={b.content.urgencyLevel || ''}
                                      options={[
                                        { label: '🟡 MONITOR', value: 'MONITOR' },
                                        { label: '🟠 PREPARE', value: 'PREPARE' },
                                        { label: '🔴 EXECUTE NOW', value: 'EXECUTE NOW' }
                                      ]}
                                      onChange={(event, val: any) => updateBlock(b.id, 'urgencyLevel', val?.value || val)}
                                      colorTheme={color}
                                    />
                                    <PremiumTextField colorTheme={color}
                                      fullWidth label="Target Persona (e.g., Policymakers, VCs)"
                                      placeholder="Agri-Tech VCs" value={b.content.targetPersona || ''} onChange={e => updateBlock(b.id, 'targetPersona', e.target.value)}
                                    />
                                    <PremiumMarkdownEditor colorTheme={color}
                                      fullWidth multiline rows={2} label="🎯 Point 1: The Threat/Reality"
                                      placeholder="What happens if they ignore this?" value={b.content.point1 || ''} onChange={e => updateBlock(b.id, 'point1', e.target.value)}
                                    />
                                    <PremiumMarkdownEditor colorTheme={color}
                                      fullWidth multiline rows={2} label="➔ Point 2: The Immediate Action"
                                      placeholder="Halt, Dismantle, Deploy..." value={b.content.point2 || ''} onChange={e => updateBlock(b.id, 'point2', e.target.value)}
                                    />
                                    <PremiumMarkdownEditor colorTheme={color}
                                      fullWidth multiline rows={2} label="📡 Point 3: The Long-Term Pivot"
                                      placeholder="How to convert this into a monopoly" value={b.content.point3 || ''} onChange={e => updateBlock(b.id, 'point3', e.target.value)}
                                    />
                                    <PremiumAutocomplete
                                      label="Micro CTA (Tactical Link)"
                                      value={b.content.microCtaId || ''}
                                      options={MICRO_CTAS.map(cta => ({ label: cta.text, value: cta.id }))}
                                      onChange={(event, val: any) => updateBlock(b.id, 'microCtaId', val?.value || val)}
                                      colorTheme={color}
                                    />
                                  </Box>
                                )}
                                {b.type === 'call_to_action' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <PremiumAutocomplete
                                      label="Macro CTA (Platform Growth Banner)"
                                      value={b.content.macroCtaId || ''}
                                      options={MACRO_CTAS.map(cta => ({ label: cta.hook, value: cta.id }))}
                                      onChange={(event, val: any) => updateBlock(b.id, 'macroCtaId', val?.value || val)}
                                      colorTheme={color}
                                    />
                                  </Box>
                                )}
                                {b.type === 'pull_quote' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <PremiumMarkdownEditor colorTheme={color}
                                      fullWidth multiline rows={3}  label="Quote Text"
                                      placeholder={b.sopHint || ''} value={b.content.quote || ''} onChange={(e: any) => updateBlock(b.id, 'quote', e.target.value)}
                                      
                                    />
                                    <Box sx={{ display: 'flex', gap: 2, flexDirection: 'column' }}>
                                      <PremiumTextField colorTheme={color}
                                        fullWidth  label="Attribution"
                                        placeholder="Name, Title" value={b.content.attribution || ''} onChange={e => updateBlock(b.id, 'attribution', e.target.value)}
                                        
                                      />
                                        <Box sx={{ flex: 1, display: 'flex', gap: 1, alignItems: 'center' }}>
                                          {mediaUrlMode[b.id] ? (
                                            <PremiumTextField colorTheme={color}
                                              fullWidth  label="Avatar/Logo URL (Optional)"
                                              placeholder="https://..." value={b.content.avatarUrl || ''} onChange={e => updateBlock(b.id, 'avatarUrl', e.target.value)}
                                              
                                            />
                                          ) : (
                                            <Button
                                               component="label" fullWidth
                                              sx={{ height: 56, borderRadius: '14px', borderStyle: 'dashed', borderWidth: 2, color: color, borderColor: alpha(color, 0.4), '&:hover': { borderColor: color, bgcolor: alpha(color, 0.05) }, justifyContent: 'flex-start', px: 2 }}
                                            >
                                              <input type="file" hidden accept="image/*" onChange={(e) => { if (e.target.files?.[0]) handleImageUpload(b.id, 'avatarUrl', e.target.files[0]); }} />
                                              {uploading ? <CircularProgress size={24} color="inherit" /> : (
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                  <UploadIcon />
                                                  <Typography sx={{ fontWeight: 700, textTransform: 'none' }}>Upload Avatar</Typography>
                                                </Box>
                                              )}
                                            </Button>
                                          )}
                                          <Tooltip title={mediaUrlMode[b.id] ? "Switch to Upload" : "Paste URL instead"}>
                                            <IconButton onClick={(e) => { e.stopPropagation(); toggleUrlMode(b.id); }} sx={{ bgcolor: alpha(color, 0.1), color, '&:hover': { bgcolor: alpha(color, 0.2) }, width: 48, height: 48, borderRadius: '14px', flexShrink: 0 }}>
                                              {mediaUrlMode[b.id] ? <UploadIcon /> : <LinkIcon />}
                                            </IconButton>
                                          </Tooltip>
                                        </Box>
                                    </Box>
                                    <PremiumTextField colorTheme={color}
                                      fullWidth  label="Discussion Prompt (Optional)"
                                      placeholder="Do you know if this quote reflects your current corridor reality?" value={b.content.discussionPrompt || ''} onChange={e => updateBlock(b.id, 'discussionPrompt', e.target.value)}
                                      
                                    />
                                  </Box>
                                )}
                                {b.type === 'exec_summary' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    {[0, 1, 2].map(idx => (
                                      <PremiumMarkdownEditor colorTheme={color}
                                        key={idx}
                                        fullWidth  
                                        multiline minRows={2}
                                        label={selectedTimeframe ? EXEC_SUMMARY_LABELS[selectedTimeframe as keyof typeof EXEC_SUMMARY_LABELS][idx] : `Summary Point ${idx + 1}`}
                                        value={b.content[`point${idx + 1}`] || ''} onChange={(e: any) => updateBlock(b.id, `point${idx + 1}`, e.target.value)}
                                        
                                      />
                                    ))}
                                  </Box>
                                )}
                                {b.type === 'highlight_card' && (
                                  <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
                                    <Box sx={{ flex: 2, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                      <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
                                        <PremiumAutocomplete
                                          options={['Autopsy', 'Critical', 'Current Reality', 'Failure', 'Forecast', 'Insight', 'Post-Mortem', 'Prediction', 'Root Cause', 'Solution', 'Status Quo', 'Strategy', 'Success', 'Trend', 'Vision', 'Warning']}
                                          freeSolo
                                          colorTheme={color}
                                          label="Status Tag"
                                          value={b.content.label || ''}
                                          onChange={(e, newValue) => updateBlock(b.id, 'label', newValue || '')}
                                          onInputChange={(e, newInputValue) => updateBlock(b.id, 'label', newInputValue)}
                                          fullWidth
                                          sx={{ flex: 1 }}
                                        />
                                      </Box>
                                      <PremiumMarkdownEditor colorTheme={color}
                                        fullWidth  label="Caption / Statistic"
                                        multiline minRows={3}
                                        placeholder={b.sopHint || 'What collapsed and when?'} value={b.content.caption || ''} onChange={(e: any) => updateBlock(b.id, 'caption', e.target.value)}
                                        
                                      />
                                      {b.content.imagePrompt && <AIImagePromptDisplay promptText={b.content.imagePrompt} color={color} />}
                                      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                                        {mediaUrlMode[b.id] ? (
                                          <PremiumTextField colorTheme={color}
                                            fullWidth  label="Background Image URL"
                                            placeholder="https://..." value={b.content.imageUrl || ''} onChange={e => updateBlock(b.id, 'imageUrl', e.target.value)}
                                            
                                          />
                                        ) : (
                                          <Button
                                             component="label" fullWidth
                                            sx={{ height: 56, borderRadius: '14px', borderStyle: 'dashed', borderWidth: 2, color: color, borderColor: alpha(color, 0.4), '&:hover': { borderColor: color, bgcolor: alpha(color, 0.05) }, justifyContent: 'flex-start', px: 2 }}
                                          >
                                            <input type="file" hidden accept="image/*" onChange={(e) => { if (e.target.files?.[0]) handleImageUpload(b.id, 'imageUrl', e.target.files[0]); }} />
                                            {uploading ? <CircularProgress size={24} color="inherit" /> : (
                                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                <UploadIcon />
                                                <Typography sx={{ fontWeight: 700, textTransform: 'none' }}>Upload Image</Typography>
                                              </Box>
                                            )}
                                          </Button>
                                        )}
                                        <Tooltip title={mediaUrlMode[b.id] ? "Switch to Upload" : "Paste URL instead"}>
                                          <IconButton onClick={(e) => { e.stopPropagation(); toggleUrlMode(b.id); }} sx={{ bgcolor: alpha(color, 0.1), color, '&:hover': { bgcolor: alpha(color, 0.2) }, width: 48, height: 48, borderRadius: '14px', flexShrink: 0 }}>
                                            {mediaUrlMode[b.id] ? <UploadIcon /> : <LinkIcon />}
                                          </IconButton>
                                        </Tooltip>
                                      </Box>
                                    </Box>
                                    <Box sx={{ flex: 1, borderRadius: '14px', overflow: 'hidden', bgcolor: 'rgba(0,0,0,0.03)', border: '1px dashed rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 120 }}>
                                      {b.content.imageUrl ? (
                                        <img src={b.content.imageUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                                      ) : (
                                        <Typography sx={{ color: '#94a3b8', fontSize: '0.8rem', fontWeight: 600 }}>Image Preview</Typography>
                                      )}
                                    </Box>
                                  </Box>
                                )}
                                {b.type === 'data_embed' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <PremiumTextField colorTheme={color}
                                      fullWidth  label="Data Embed URL"
                                      placeholder="https://dune.com/embeds/..." value={b.content.iframeUrl || ''} onChange={e => updateBlock(b.id, 'iframeUrl', e.target.value)}
                                      helperText="Paste the URL of the chart or dashboard you want to embed. We will securely sandbox it."
                                      sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px', color: '#0f172a', bgcolor: 'rgba(0,0,0,0.02)', '& fieldset': { borderColor: 'rgba(0,0,0,0.15)' }, '&:hover fieldset': { borderColor: alpha(color, 0.5) }, '&.Mui-focused fieldset': { borderColor: color, borderWidth: 2 } }, '& .MuiInputLabel-root': { color: '#475569', fontWeight: 600 }, '& .MuiFormHelperText-root': { color: '#64748b' } }}
                                    />
                                  </Box>
                                )}
                                {b.type === 'media' && (
                                  <Box sx={{ p: 1 }}>
                                    <EvidenceGalleryEditor
                                      initialItems={b.content.items || []}
                                      onChange={(newItems) => updateBlock(b.id, 'items', newItems)}
                                      color={color}
                                      blockId={b.id}
                                      uploadFn={registerNestedUpload}
                                      uploading={uploading}
                                    />
                                    <PremiumTextField colorTheme={color}
                                      fullWidth  label="Discussion Prompt (Optional)"
                                      placeholder="What stands out to you in this evidence?" value={b.content.discussionPrompt || ''} onChange={e => updateBlock(b.id, 'discussionPrompt', e.target.value)}
                                      sx={{ mt: 3, '& .MuiOutlinedInput-root': { borderRadius: '14px', color: '#0f172a', bgcolor: 'rgba(0,0,0,0.02)', '& fieldset': { borderColor: 'rgba(0,0,0,0.15)' }, '&:hover fieldset': { borderColor: alpha(color, 0.5) }, '&.Mui-focused fieldset': { borderColor: color, borderWidth: 2 } }, '& .MuiInputLabel-root': { color: '#475569', fontWeight: 600 } }}
                                    />
                                  </Box>
                                )}
                                {b.type === 'data_embed' && (
                                  <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
                                    <Box sx={{ flex: 2, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                      <PremiumTextField colorTheme={color}
                                        fullWidth  label="Embed URL or Code"
                                        placeholder="Paste embed code or URL..." value={b.content.embedUrl || ''} onChange={e => updateBlock(b.id, 'embedUrl', e.target.value)}
                                        
                                      />
                                      <PremiumTextField colorTheme={color}
                                        fullWidth  label="Caption"
                                        placeholder="Describe this data..." value={b.content.caption || ''} onChange={e => updateBlock(b.id, 'caption', e.target.value)}
                                        
                                      />
                                    </Box>
                                    <Box sx={{ flex: 1, borderRadius: '14px', overflow: 'hidden', bgcolor: 'rgba(0,0,0,0.03)', border: '1px dashed rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 120 }}>
                                      <Typography sx={{ color: '#94a3b8', fontSize: '0.8rem', fontWeight: 600, textAlign: 'center', px: 2 }}>{b.content.embedUrl ? 'Data Embed Active' : 'Embed Preview'}</Typography>
                                    </Box>
                                  </Box>
                                )}
                                {b.type === 'comparison_matrix' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                                      <PremiumTextField
                                        colorTheme={color}
                                        fullWidth label="Option A Name (e.g. Solar Milling)"
                                        placeholder="Solar Milling (Decentralized)"
                                        value={b.content.optionAName || ''}
                                        onChange={e => updateBlock(b.id, 'optionAName', e.target.value)}
                                      />
                                      <PremiumTextField
                                        colorTheme={color}
                                        fullWidth label="Option B Name (e.g. Diesel Milling)"
                                        placeholder="Diesel Generator Milling"
                                        value={b.content.optionBName || ''}
                                        onChange={e => updateBlock(b.id, 'optionBName', e.target.value)}
                                      />
                                    </Box>

                                    <Typography sx={{ fontSize: '0.82rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                      Comparison Criteria Breakdown
                                    </Typography>

                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                      {(b.content.rows || []).map((row: any, rIdx: number) => (
                                        <Box key={rIdx} sx={{ p: 2, borderRadius: '14px', bgcolor: alpha(color, 0.03), border: `1px solid ${alpha(color, 0.15)}`, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                                            <PremiumTextField
                                              colorTheme={color}
                                              size="small"
                                              label={`Criterion ${rIdx + 1} (e.g. CAPEX)`}
                                              value={row.criterion || ''}
                                              onChange={e => {
                                                const nextRows = [...(b.content.rows || [])];
                                                nextRows[rIdx].criterion = e.target.value;
                                                updateBlock(b.id, 'rows', nextRows);
                                              }}
                                              sx={{ flex: 2 }}
                                            />
                                            <PremiumAutocomplete
                                              label="Advantage"
                                              size="small"
                                              value={row.winner || 'Tie'}
                                              options={[{ label: `Option A (${b.content.optionAName || 'A'})`, value: 'A' }, { label: `Option B (${b.content.optionBName || 'B'})`, value: 'B' }, { label: 'Equal / Tie', value: 'Tie' }]}
                                              onChange={(e, val: any) => {
                                                const nextRows = [...(b.content.rows || [])];
                                                nextRows[rIdx].winner = val?.value || val;
                                                updateBlock(b.id, 'rows', nextRows);
                                              }}
                                              colorTheme={color}
                                              sx={{ flex: 1.2 }}
                                            />
                                            {rIdx > 0 && (
                                              <IconButton size="small" color="error" onClick={() => {
                                                const nextRows = (b.content.rows || []).filter((_: any, i: number) => i !== rIdx);
                                                updateBlock(b.id, 'rows', nextRows);
                                              }}>
                                                <DeleteIcon fontSize="small" />
                                              </IconButton>
                                            )}
                                          </Box>
                                          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                                            <PremiumTextField
                                              colorTheme={color}
                                              size="small"
                                              label={`Option A (${b.content.optionAName || 'A'})`}
                                              placeholder="$12,000 upfront"
                                              value={row.optionAValue || ''}
                                              onChange={e => {
                                                const nextRows = [...(b.content.rows || [])];
                                                nextRows[rIdx].optionAValue = e.target.value;
                                                updateBlock(b.id, 'rows', nextRows);
                                              }}
                                            />
                                            <PremiumTextField
                                              colorTheme={color}
                                              size="small"
                                              label={`Option B (${b.content.optionBName || 'B'})`}
                                              placeholder="$4,500 + $800/mo diesel"
                                              value={row.optionBValue || ''}
                                              onChange={e => {
                                                const nextRows = [...(b.content.rows || [])];
                                                nextRows[rIdx].optionBValue = e.target.value;
                                                updateBlock(b.id, 'rows', nextRows);
                                              }}
                                            />
                                          </Box>
                                        </Box>
                                      ))}

                                      <Button
                                        onClick={() => {
                                          const nextRows = [...(b.content.rows || []), { criterion: '', optionAValue: '', optionBValue: '', winner: 'A' }];
                                          updateBlock(b.id, 'rows', nextRows);
                                        }}
                                        sx={{
                                          alignSelf: 'flex-start', borderRadius: '12px', textTransform: 'none', fontWeight: 700,
                                          px: 2.5, py: 1, bgcolor: alpha(color, 0.08), color, border: `1px dashed ${alpha(color, 0.3)}`,
                                          '&:hover': { bgcolor: alpha(color, 0.15) }
                                        }}
                                      >
                                        + Add Comparison Row
                                      </Button>
                                    </Box>

                                    <PremiumTextField
                                      colorTheme={color}
                                      fullWidth
                                      label="Winner Verdict / Strategic Takeaway"
                                      placeholder="Solar milling reaches breakeven in month 14 and insulates operators from fuel shocks."
                                      value={b.content.winnerVerdict || ''}
                                      onChange={e => updateBlock(b.id, 'winnerVerdict', e.target.value)}
                                    />
                                  </Box>
                                )}
                                {b.type === 'unit_economics_card' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
                                      <PremiumTextField
                                        colorTheme={color}
                                        label="TAM (Addressable Market)"
                                        placeholder="$450M West Africa"
                                        value={b.content.tam || ''}
                                        onChange={e => updateBlock(b.id, 'tam', e.target.value)}
                                      />
                                      <PremiumTextField
                                        colorTheme={color}
                                        label="Target IRR"
                                        placeholder="32.5%"
                                        value={b.content.targetIrr || ''}
                                        onChange={e => updateBlock(b.id, 'targetIrr', e.target.value)}
                                      />
                                      <PremiumTextField
                                        colorTheme={color}
                                        label="Ticket / Deal Size"
                                        placeholder="$500k - $2M"
                                        value={b.content.ticketSize || ''}
                                        onChange={e => updateBlock(b.id, 'ticketSize', e.target.value)}
                                      />
                                      <PremiumTextField
                                        colorTheme={color}
                                        label="Gross Margin"
                                        placeholder="44%"
                                        value={b.content.grossMargin || ''}
                                        onChange={e => updateBlock(b.id, 'grossMargin', e.target.value)}
                                      />
                                      <PremiumTextField
                                        colorTheme={color}
                                        label="Payback Period"
                                        placeholder="18 - 24 Months"
                                        value={b.content.paybackPeriod || ''}
                                        onChange={e => updateBlock(b.id, 'paybackPeriod', e.target.value)}
                                      />
                                      <PremiumTextField
                                        colorTheme={color}
                                        label="Primary Downside Risk"
                                        placeholder="FX devaluation & off-taker default"
                                        value={b.content.primaryRisk || ''}
                                        onChange={e => updateBlock(b.id, 'primaryRisk', e.target.value)}
                                      />
                                    </Box>

                                    <PremiumMarkdownEditor
                                      colorTheme={color}
                                      fullWidth multiline rows={3}
                                      label="Investment Thesis & Margin Engine"
                                      placeholder="Why this unit economic structure creates defensible alpha in the current market..."
                                      value={b.content.dealThesis || ''}
                                      onChange={(e: any) => updateBlock(b.id, 'dealThesis', e.target.value)}
                                    />
                                  </Box>
                                )}
                                {b.type === 'protocol_steps' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                    {(b.content.steps || []).map((step: any, sIdx: number) => (
                                      <Box key={sIdx} sx={{ p: 2.5, borderRadius: '16px', bgcolor: alpha(color, 0.03), border: `1px solid ${alpha(color, 0.15)}`, display: 'flex', flexDirection: 'column', gap: 2 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                                          <Typography sx={{ fontWeight: 900, color: color, fontSize: '0.95rem' }}>
                                            Step {sIdx + 1}
                                          </Typography>
                                          {sIdx > 0 && (
                                            <IconButton size="small" color="error" onClick={() => {
                                              const nextSteps = (b.content.steps || []).filter((_: any, i: number) => i !== sIdx);
                                              updateBlock(b.id, 'steps', nextSteps);
                                            }}>
                                              <DeleteIcon fontSize="small" />
                                            </IconButton>
                                          )}
                                        </Box>

                                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr 1fr' }, gap: 1.5 }}>
                                          <PremiumTextField
                                            colorTheme={color}
                                            size="small"
                                            label="Step Action Title"
                                            placeholder="Isolate Cold Storage Compressor"
                                            value={step.title || ''}
                                            onChange={e => {
                                              const nextSteps = [...(b.content.steps || [])];
                                              nextSteps[sIdx].title = e.target.value;
                                              updateBlock(b.id, 'steps', nextSteps);
                                            }}
                                          />
                                          <PremiumTextField
                                            colorTheme={color}
                                            size="small"
                                            label="Assigned Role"
                                            placeholder="Field Engineer"
                                            value={step.role || ''}
                                            onChange={e => {
                                              const nextSteps = [...(b.content.steps || [])];
                                              nextSteps[sIdx].role = e.target.value;
                                              updateBlock(b.id, 'steps', nextSteps);
                                            }}
                                          />
                                          <PremiumTextField
                                            colorTheme={color}
                                            size="small"
                                            label="Time Window"
                                            placeholder="Day 1 (08:00)"
                                            value={step.timeWindow || ''}
                                            onChange={e => {
                                              const nextSteps = [...(b.content.steps || [])];
                                              nextSteps[sIdx].timeWindow = e.target.value;
                                              updateBlock(b.id, 'steps', nextSteps);
                                            }}
                                          />
                                        </Box>

                                        <PremiumMarkdownEditor
                                          colorTheme={color}
                                          fullWidth multiline rows={2}
                                          label="Step Execution Protocol Details"
                                          placeholder="Specific operational teardown instructions..."
                                          value={step.description || ''}
                                          onChange={(e: any) => {
                                            const nextSteps = [...(b.content.steps || [])];
                                            nextSteps[sIdx].description = e.target.value;
                                            updateBlock(b.id, 'steps', nextSteps);
                                          }}
                                        />

                                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                          <Typography sx={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                                            Checklist Items
                                          </Typography>
                                          {(step.checklist || []).map((chk: string, cIdx: number) => (
                                            <Box key={cIdx} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                              <PremiumTextField
                                                colorTheme={color}
                                                size="small"
                                                fullWidth
                                                placeholder={`Action item ${cIdx + 1}`}
                                                value={chk}
                                                onChange={e => {
                                                  const nextSteps = [...(b.content.steps || [])];
                                                  nextSteps[sIdx].checklist = [...(nextSteps[sIdx].checklist || [])];
                                                  nextSteps[sIdx].checklist[cIdx] = e.target.value;
                                                  updateBlock(b.id, 'steps', nextSteps);
                                                }}
                                              />
                                              {cIdx > 0 && (
                                                <IconButton size="small" onClick={() => {
                                                  const nextSteps = [...(b.content.steps || [])];
                                                  nextSteps[sIdx].checklist = (nextSteps[sIdx].checklist || []).filter((_: any, i: number) => i !== cIdx);
                                                  updateBlock(b.id, 'steps', nextSteps);
                                                }}>
                                                  <DeleteIcon fontSize="small" />
                                                </IconButton>
                                              )}
                                            </Box>
                                          ))}
                                          <Button
                                            size="small"
                                            onClick={() => {
                                              const nextSteps = [...(b.content.steps || [])];
                                              nextSteps[sIdx].checklist = [...(nextSteps[sIdx].checklist || []), ''];
                                              updateBlock(b.id, 'steps', nextSteps);
                                            }}
                                            sx={{ alignSelf: 'flex-start', fontSize: '0.75rem', textTransform: 'none', fontWeight: 700, color }}
                                          >
                                            + Add Checklist Item
                                          </Button>
                                        </Box>
                                      </Box>
                                    ))}

                                    <Button
                                      onClick={() => {
                                        const nextSteps = [...(b.content.steps || []), { stepNumber: (b.content.steps || []).length + 1, title: '', role: '', timeWindow: '', description: '', checklist: [''] }];
                                        updateBlock(b.id, 'steps', nextSteps);
                                      }}
                                      sx={{
                                        alignSelf: 'flex-start', borderRadius: '12px', textTransform: 'none', fontWeight: 700,
                                        px: 3, py: 1.25, bgcolor: alpha(color, 0.08), color, border: `1px dashed ${alpha(color, 0.3)}`,
                                        '&:hover': { bgcolor: alpha(color, 0.15) }
                                      }}
                                    >
                                      + Add Execution Step
                                    </Button>
                                  </Box>
                                )}
                                {b.type === 'timeline_tracker' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                    {(b.content.milestones || []).map((m: any, mIdx: number) => (
                                      <Box key={mIdx} sx={{ p: 2, borderRadius: '14px', bgcolor: alpha(color, 0.03), border: `1px solid ${alpha(color, 0.15)}`, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                                          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 2fr 1fr' }, gap: 1.5, flex: 1 }}>
                                            <PremiumTextField
                                              colorTheme={color}
                                              size="small"
                                              label="Year / Date / Phase"
                                              placeholder="Q1 2023 / 2030 Horizon"
                                              value={m.dateOrYear || ''}
                                              onChange={e => {
                                                const nextM = [...(b.content.milestones || [])];
                                                nextM[mIdx].dateOrYear = e.target.value;
                                                updateBlock(b.id, 'milestones', nextM);
                                              }}
                                            />
                                            <PremiumTextField
                                              colorTheme={color}
                                              size="small"
                                              label="Milestone Event Title"
                                              placeholder="Anchor Borrowers Default Wave"
                                              value={m.title || ''}
                                              onChange={e => {
                                                const nextM = [...(b.content.milestones || [])];
                                                nextM[mIdx].title = e.target.value;
                                                updateBlock(b.id, 'milestones', nextM);
                                              }}
                                            />
                                            <PremiumTextField
                                              colorTheme={color}
                                              size="small"
                                              label="Status Tag"
                                              placeholder="Failure Trigger / Milestone"
                                              value={m.status || ''}
                                              onChange={e => {
                                                const nextM = [...(b.content.milestones || [])];
                                                nextM[mIdx].status = e.target.value;
                                                updateBlock(b.id, 'milestones', nextM);
                                              }}
                                            />
                                          </Box>
                                          {mIdx > 0 && (
                                            <IconButton size="small" color="error" onClick={() => {
                                              const nextM = (b.content.milestones || []).filter((_: any, i: number) => i !== mIdx);
                                              updateBlock(b.id, 'milestones', nextM);
                                            }}>
                                              <DeleteIcon fontSize="small" />
                                            </IconButton>
                                          )}
                                        </Box>
                                        <PremiumMarkdownEditor
                                          colorTheme={color}
                                          fullWidth multiline rows={2}
                                          label="Milestone Description & Significance"
                                          placeholder="What happened at this point in the timeline..."
                                          value={m.description || ''}
                                          onChange={(e: any) => {
                                            const nextM = [...(b.content.milestones || [])];
                                            nextM[mIdx].description = e.target.value;
                                            updateBlock(b.id, 'milestones', nextM);
                                          }}
                                        />
                                      </Box>
                                    ))}

                                    <Button
                                      onClick={() => {
                                        const nextM = [...(b.content.milestones || []), { dateOrYear: '', title: '', description: '', status: '' }];
                                        updateBlock(b.id, 'milestones', nextM);
                                      }}
                                      sx={{
                                        alignSelf: 'flex-start', borderRadius: '12px', textTransform: 'none', fontWeight: 700,
                                        px: 3, py: 1.25, bgcolor: alpha(color, 0.08), color, border: `1px dashed ${alpha(color, 0.3)}`,
                                        '&:hover': { bgcolor: alpha(color, 0.15) }
                                      }}
                                    >
                                      + Add Timeline Milestone
                                    </Button>
                                  </Box>
                                )}
                                {b.type === 'persona_dossier' && (
                                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr 1fr' }, gap: 2 }}>
                                      <PremiumTextField
                                        colorTheme={color}
                                        label="Operator / Trader Full Name"
                                        placeholder="Hajiya Amina Bello"
                                        value={b.content.name || ''}
                                        onChange={e => updateBlock(b.id, 'name', e.target.value)}
                                      />
                                      <PremiumTextField
                                        colorTheme={color}
                                        label="Role & Location"
                                        placeholder="Onion Aggregator, Kano"
                                        value={b.content.roleAndLocation || ''}
                                        onChange={e => updateBlock(b.id, 'roleAndLocation', e.target.value)}
                                      />
                                      <PremiumTextField
                                        colorTheme={color}
                                        label="Monthly Turnover / Volume"
                                        placeholder="4,200 Bags / ₦48M"
                                        value={b.content.monthlyTurnover || ''}
                                        onChange={e => updateBlock(b.id, 'monthlyTurnover', e.target.value)}
                                      />
                                    </Box>

                                    <PremiumMarkdownEditor
                                      colorTheme={color}
                                      fullWidth multiline rows={3}
                                      label="Raw Field Quote (Voice of the Ground)"
                                      placeholder="Direct unvarnished testimony from the operator..."
                                      value={b.content.fieldQuote || ''}
                                      onChange={(e: any) => updateBlock(b.id, 'fieldQuote', e.target.value)}
                                    />

                                    <PremiumMarkdownEditor
                                      colorTheme={color}
                                      fullWidth multiline rows={2}
                                      label="Background & Operating Reality"
                                      placeholder="Context on their operations, family labor, and local network..."
                                      value={b.content.bio || ''}
                                      onChange={(e: any) => updateBlock(b.id, 'bio', e.target.value)}
                                    />

                                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                                      <Box sx={{ flex: 1 }}>
                                        {mediaUrlMode[b.id] ? (
                                          <PremiumTextField
                                            colorTheme={color}
                                            fullWidth label="Avatar/Photo URL"
                                            placeholder="https://..."
                                            value={b.content.avatarUrl || ''}
                                            onChange={e => updateBlock(b.id, 'avatarUrl', e.target.value)}
                                          />
                                        ) : (
                                          <Button
                                            component="label" fullWidth
                                            sx={{ height: 56, borderRadius: '14px', borderStyle: 'dashed', borderWidth: 2, color, borderColor: alpha(color, 0.4), '&:hover': { borderColor: color, bgcolor: alpha(color, 0.05) }, justifyContent: 'flex-start', px: 2 }}
                                          >
                                            <input type="file" hidden accept="image/*" onChange={(e) => { if (e.target.files?.[0]) handleImageUpload(b.id, 'avatarUrl', e.target.files[0]); }} />
                                            {uploading ? <CircularProgress size={24} color="inherit" /> : (
                                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                <UploadIcon />
                                                <Typography sx={{ fontWeight: 700, textTransform: 'none' }}>Upload Persona Photo</Typography>
                                              </Box>
                                            )}
                                          </Button>
                                        )}
                                      </Box>
                                      <Tooltip title={mediaUrlMode[b.id] ? "Switch to Upload" : "Paste URL instead"}>
                                        <IconButton onClick={(e) => { e.stopPropagation(); toggleUrlMode(b.id); }} sx={{ bgcolor: alpha(color, 0.1), color, '&:hover': { bgcolor: alpha(color, 0.2) }, width: 48, height: 48, borderRadius: '14px', flexShrink: 0 }}>
                                          {mediaUrlMode[b.id] ? <UploadIcon /> : <LinkIcon />}
                                        </IconButton>
                                      </Tooltip>
                                    </Box>
                                  </Box>
                                )}
                                {b.type === 'ecosystem_embed' && (
                                  <EcosystemJobPicker
                                    blockId={b.id}
                                    content={b.content}
                                    articleCommodity={selectedCommodity}
                                    articleCategory={selectedCategory}
                                    articleSubcategory={subcategoriesInSelectedCategory.find(s => s.id === selectedSubcategory)?.title || selectedSubcategory}
                                    colorTheme={color}
                                    userId={profile?.uid}
                                    userOrgs={profile?.organizations || []}
                                    onSelectJob={(jobData) => {
                                      setBlocks(blocks.map(blk => blk.id === b.id ? {
                                        ...blk,
                                        content: {
                                          ...blk.content,
                                          ...jobData
                                        }
                                      } : blk));
                                    }}
                                    onUpdateField={(key, val) => updateBlock(b.id, key, val)}
                                     onClear={() => {
                                       setBlocks(blocks.map(blk => blk.id === b.id ? {
                                         ...blk,
                                         content: {
                                           embedType: 'job',
                                           title: '',
                                           organization: '',
                                           location: '',
                                           compensationOrTarget: '',
                                           ctaText: 'Apply Now',
                                           ctaLink: '',
                                           jobId: ''
                                         }
                                       } : blk));
                                     }}
                                   />
                                 )}
                               </Box>
                             </Box>
                                   </Box>
                                 </Box>
                               )}
                             </SortableBlockWrapper>
                      );
                    })}
                      </SortableContext>
                    </DndContext>

                    {/* ─── ADD CUSTOM BLOCK EXPANSIVE GRID ─── */}
                    <AddCustomBlockGrid
                      onAddBlock={handleAddBlock}
                      activeThemeColor={activeThemeColor}
                      currentBlockCount={blocks.length}
                    />
                  </Box>
                )}
              </Box>
            ) : (
              <Box sx={{ animation: 'fadeIn 0.3s', maxWidth: 880, mx: 'auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 3 }}>
                {/* Context Header Bar */}
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 1.5,
                    p: '14px 20px',
                    borderRadius: '18px',
                    background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.03) 0%, rgba(15, 23, 42, 0.08) 100%)',
                    border: '1px solid rgba(15, 23, 42, 0.06)',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Box
                      onClick={() => onCancel?.()}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.5,
                        px: 1.5,
                        py: 0.75,
                        borderRadius: '10px',
                        cursor: 'pointer',
                        color: '#0f172a',
                        bgcolor: 'rgba(255,255,255,0.85)',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                        '&:hover': { bgcolor: '#fff' },
                      }}
                    >
                      {type === 'video' ? (
                        <VideoIcon sx={{ fontSize: 18, color: '#ef4444' }} />
                      ) : type === 'class' ? (
                        <ClassIcon sx={{ fontSize: 18, color: '#8b5cf6' }} />
                      ) : (
                        <ReportIcon sx={{ fontSize: 18, color: '#f59e0b' }} />
                      )}
                      <Typography sx={{ fontWeight: 800, fontSize: '0.85rem' }}>Studio</Typography>
                    </Box>

                    <Typography sx={{ color: 'rgba(15, 23, 42, 0.3)' }}>/</Typography>

                    <Chip
                      label={type === 'video' ? 'Video' : type === 'class' ? 'Masterclass' : 'PDF Guide'}
                      size="small"
                      sx={{ bgcolor: alpha(activeThemeColor, 0.12), color: activeThemeColor, fontWeight: 800 }}
                    />

                    {contentScope === 'book_project' ? (
                      <Chip
                        label={`📚 ${selectedBook ? selectedBook.title : 'Pick Book or Project'}${chapterNumber ? ` · Ch ${chapterNumber}` : ''}`}
                        size="small"
                        sx={{ bgcolor: '#ecfdf5', color: '#065f46', fontWeight: 800, border: '1px solid #6ee7b7' }}
                      />
                    ) : contentScope === 'standalone' ? (
                      <Chip
                        label="Standalone"
                        size="small"
                        sx={{ bgcolor: '#f0fdfa', color: '#0f766e', fontWeight: 800, border: '1px solid #99f6e4' }}
                      />
                    ) : (
                      <Chip
                        label="FoodNerve Core"
                        size="small"
                        sx={{ bgcolor: 'rgba(245, 158, 11, 0.12)', color: '#b45309', fontWeight: 800 }}
                      />
                    )}
                  </Box>

                  <Button
                    size="small"
                    onClick={() => onCancel?.()}
                    sx={{ textTransform: 'none', fontWeight: 700, color: '#475569' }}
                  >
                    Back to Studio
                  </Button>
                </Box>

                {/* Primary Home Scope Picker Card */}
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 2.5, sm: 3.5 },
                    borderRadius: '24px',
                    bgcolor: '#ffffff',
                    border: '1.5px solid rgba(226, 232, 240, 0.9)',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.03)',
                  }}
                >
                  {renderPrimaryHomePicker({ showTypeSwitcher: !currentDraftId })}
                </Paper>

                {/* Core Details Card */}
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 2.5, sm: 3.5 },
                    borderRadius: '24px',
                    bgcolor: '#ffffff',
                    border: '1.5px solid rgba(226, 232, 240, 0.9)',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2.5,
                  }}
                >
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#0f172a', mb: 0.5 }}>
                      Basic Details
                    </Typography>
                    <Typography sx={{ color: '#64748b', fontSize: '0.85rem' }}>
                      Give this {type === 'video' ? 'video' : type === 'class' ? 'masterclass' : 'guide'} a clear title, short summary, and cover image.
                    </Typography>
                  </Box>

                  <TextField
                    fullWidth
                    required
                    label="Title"
                    placeholder={
                      type === 'video'
                        ? 'Example: How to spot fake seed bags in 2 minutes'
                        : type === 'class'
                        ? 'Example: Building a strong family food budget'
                        : 'Example: Step-by-step storage checklist'
                    }
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px' } }}
                  />

                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Short Description / Summary"
                    placeholder="Write a plain 1 to 2 sentence summary so people know what they will learn."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px' } }}
                  />

                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Typography sx={{ fontSize: '0.84rem', fontWeight: 800, color: '#334155' }}>
                      Cover Image
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1.5, flexDirection: { xs: 'column', sm: 'row' }, alignItems: { sm: 'center' } }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Cover Image URL"
                        placeholder="https://..."
                        value={thumbnailUrl}
                        onChange={(e) => setThumbnailUrl(e.target.value)}
                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                      />
                      <Button
                        component="label"
                        variant="outlined"
                        disabled={uploading || uploadingCover}
                        startIcon={uploadingCover ? <CircularProgress size={16} /> : <UploadIcon />}
                        sx={{
                          flexShrink: 0,
                          borderRadius: '12px',
                          textTransform: 'none',
                          fontWeight: 800,
                          px: 2.5,
                          height: 40,
                          borderColor: 'rgba(15, 23, 42, 0.2)',
                          color: '#0f172a',
                        }}
                      >
                        {uploadingCover ? 'Uploading...' : 'Upload Image'}
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleCoverImageUpload(file);
                            }
                            e.target.value = '';
                          }}
                        />
                      </Button>
                    </Box>

                    {thumbnailUrl && (
                      <Box
                        sx={{
                          width: '100%',
                          maxWidth: 320,
                          height: 160,
                          borderRadius: '14px',
                          overflow: 'hidden',
                          border: '1px solid rgba(15, 23, 42, 0.1)',
                          bgcolor: '#f8fafc',
                        }}
                      >
                        <img
                          src={thumbnailUrl}
                          alt="Cover preview"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </Box>
                    )}
                  </Box>

                  {contentScope !== 'book_project' && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', pt: 0.5 }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={isPaid}
                            onChange={(e) => setIsPaid(e.target.checked)}
                            color="warning"
                            size="small"
                          />
                        }
                        label={
                          <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                            Members-Only / Paid Access
                          </Typography>
                        }
                      />
                      {isPaid && (
                        <TextField
                          size="small"
                          type="number"
                          label="Cost (NP)"
                          value={costNP}
                          onChange={(e) => setCostNP(e.target.value)}
                          slotProps={{ htmlInput: { min: 0 } }}
                          sx={{ width: 130, '& .MuiOutlinedInput-root': { borderRadius: '10px' } }}
                        />
                      )}
                    </Box>
                  )}
                </Paper>

                {/* Type-Specific Details Card */}
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 2.5, sm: 3.5 },
                    borderRadius: '24px',
                    bgcolor: '#ffffff',
                    border: '1.5px solid rgba(226, 232, 240, 0.9)',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2.5,
                  }}
                >
                  {type === 'video' && (
                    <>
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 900, color: '#0f172a', mb: 0.5 }}>
                          Video Source
                        </Typography>
                        <Typography sx={{ color: '#64748b', fontSize: '0.85rem' }}>
                          Paste a YouTube or Vimeo link, or upload a video file.
                        </Typography>
                      </Box>

                      <Box sx={{ display: 'flex', gap: 1.5, flexDirection: { xs: 'column', sm: 'row' }, alignItems: { sm: 'center' } }}>
                        <TextField
                          fullWidth
                          required
                          label="Video URL"
                          placeholder="https://youtube.com/watch?v=... or https://vimeo.com/..."
                          value={videoUrl}
                          onChange={(e) => setVideoUrl(e.target.value)}
                          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px' } }}
                        />
                        <Button
                          component="label"
                          variant="outlined"
                          disabled={uploading || uploadingMediaAsset}
                          startIcon={uploadingMediaAsset ? <CircularProgress size={16} /> : <UploadIcon />}
                          sx={{
                            flexShrink: 0,
                            borderRadius: '12px',
                            textTransform: 'none',
                            fontWeight: 800,
                            px: 2.5,
                            height: 54,
                            borderColor: 'rgba(15, 23, 42, 0.2)',
                            color: '#0f172a',
                          }}
                        >
                          {uploadingMediaAsset ? 'Uploading...' : 'Upload Video'}
                          <input
                            type="file"
                            accept="video/*"
                            hidden
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleMediaFileUpload(file, 'video');
                              }
                              e.target.value = '';
                            }}
                          />
                        </Button>
                      </Box>

                      <TextField
                        label="Duration"
                        placeholder="e.g. 2 min or 25 min"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        sx={{ maxWidth: 280, '& .MuiOutlinedInput-root': { borderRadius: '14px' } }}
                      />
                    </>
                  )}

                  {type === 'class' && (
                    <>
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 900, color: '#0f172a', mb: 0.5 }}>
                          Masterclass Details
                        </Typography>
                        <Typography sx={{ color: '#64748b', fontSize: '0.85rem' }}>
                          Set how many lessons this class has and when it starts.
                        </Typography>
                      </Box>

                      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 2 }}>
                        <TextField
                          fullWidth
                          type="number"
                          label="Module Count"
                          value={classModules}
                          onChange={(e) => setClassModules(Math.max(1, Number(e.target.value) || 1))}
                          slotProps={{ htmlInput: { min: 1 } }}
                          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px' } }}
                        />
                        <TextField
                          fullWidth
                          label="Total Duration"
                          placeholder="e.g. 90 min or 4 weeks"
                          value={duration}
                          onChange={(e) => setDuration(e.target.value)}
                          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px' } }}
                        />
                      </Box>

                      <TextField
                        fullWidth
                        type="datetime-local"
                        label="Scheduled Date and Time (Optional)"
                        value={targetDate}
                        onChange={(e) => setTargetDate(e.target.value)}
                        slotProps={{ inputLabel: { shrink: true } }}
                        helperText="Add a date and time if this Masterclass is a scheduled session so it shows on the Calendar and Today's Events."
                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px' } }}
                      />

                      <TextField
                        fullWidth
                        label="Intro Video or Lesson URL (Optional)"
                        placeholder="https://youtube.com/watch?v=... or lesson link"
                        value={videoUrl}
                        onChange={(e) => setVideoUrl(e.target.value)}
                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px' } }}
                      />
                    </>
                  )}

                  {type === 'report' && (
                    <>
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 900, color: '#0f172a', mb: 0.5 }}>
                          PDF Guide File
                        </Typography>
                        <Typography sx={{ color: '#64748b', fontSize: '0.85rem' }}>
                          Paste a PDF link or upload your downloadable guide.
                        </Typography>
                      </Box>

                      <Box sx={{ display: 'flex', gap: 1.5, flexDirection: { xs: 'column', sm: 'row' }, alignItems: { sm: 'center' } }}>
                        <TextField
                          fullWidth
                          required
                          label="PDF Guide URL"
                          placeholder="https://..."
                          value={reportPdfUrl}
                          onChange={(e) => setReportPdfUrl(e.target.value)}
                          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px' } }}
                        />
                        <Button
                          component="label"
                          variant="outlined"
                          disabled={uploading || uploadingMediaAsset}
                          startIcon={uploadingMediaAsset ? <CircularProgress size={16} /> : <UploadIcon />}
                          sx={{
                            flexShrink: 0,
                            borderRadius: '12px',
                            textTransform: 'none',
                            fontWeight: 800,
                            px: 2.5,
                            height: 54,
                            borderColor: 'rgba(15, 23, 42, 0.2)',
                            color: '#0f172a',
                          }}
                        >
                          {uploadingMediaAsset ? 'Uploading...' : 'Upload PDF'}
                          <input
                            type="file"
                            accept="application/pdf"
                            hidden
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleMediaFileUpload(file, 'report');
                              }
                              e.target.value = '';
                            }}
                          />
                        </Button>
                      </Box>

                      <TextField
                        type="number"
                        label="Page Count"
                        value={reportPages}
                        onChange={(e) => setReportPages(Math.max(1, Number(e.target.value) || 1))}
                        slotProps={{ htmlInput: { min: 1 } }}
                        sx={{ maxWidth: 220, '& .MuiOutlinedInput-root': { borderRadius: '14px' } }}
                      />
                    </>
                  )}
                </Paper>
              </Box>
            )}
          </Box>
        )}

      </Box>

      {/* FOOTER */}
      {!(type === 'article' && articleEditorMode === 'framework') && (
        <Box sx={{ px: 3, py: 2, borderTop: '1px solid rgba(0,0,0,0.06)', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
          {step < 3 ? (
            <Button 
              variant="contained" 
              onClick={() => setStep(step + 1)} 
              disabled={(step === 1 && !type) || (step === 2 && !selectedTimeframe)}
              sx={{ 
                bgcolor: activeThemeColor, 
                fontWeight: 700, 
                px: 3, 
                borderRadius: 2,
                '&:disabled': {
                  bgcolor: 'rgba(0,0,0,0.12)',
                }
              }} 
              endIcon={<ArrowForwardIcon />}
            >
              Next Step
            </Button>
          ) : (
            /* ═══ STANDARD ACTIONS IN CANVAS MODE ═══ */
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end', width: '100%' }}>
              {type === 'article' && (
                <Button
                  onClick={() => setPreviewOpen(true)}
                  startIcon={<SparkleIcon sx={{ color: '#8b5cf6' }} />}
                  sx={{
                    borderColor: 'rgba(139,92,246,0.3)',
                    color: '#64748b',
                    bgcolor: 'rgba(139,92,246,0.05)',
                    fontWeight: 800,
                    borderRadius: '12px',
                    px: 3,
                    '&:hover': {
                      bgcolor: 'rgba(139,92,246,0.1)',
                      borderColor: '#8b5cf6',
                      color: '#0f172a',
                      transform: 'translateY(-2px)'
                    },
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                >
                  Preview
                </Button>
              )}
              <Button
                onClick={() => handleSubmit(false)}
                disabled={loading}
                sx={{
                  bgcolor: 'rgba(245, 158, 11, 0.1)',
                  color: '#d97706',
                  fontWeight: 800,
                  borderRadius: '12px',
                  px: 3,
                  '&:hover': {
                    bgcolor: 'rgba(245, 158, 11, 0.2)',
                    color: '#b45309'
                  }
                }}
              >
                {loading ? 'Saving...' : 'Save Draft'}
              </Button>
              <Button 
                variant="contained" 
                onClick={() => {
                  if (type === 'article') {
                    setIsPublishModalOpen(true);
                  } else {
                    handleSubmit(true);
                  }
                }} 
                disabled={loading} 
                sx={{ 
                  bgcolor: activeThemeColor, 
                  fontWeight: 800, 
                  px: 4, 
                  borderRadius: '12px',
                  opacity: (type === 'article' && blocks.length > 0 && !blocks.every(b => isBlockFilled(b))) ? 0.5 : 1
                }}
              >
                {loading ? 'Publishing...' : 'Publish'}
              </Button>
            </Box>
          )}
        </Box>
      )}

      {/* PREMIUM PREVIEW DIALOG */}
      <Dialog 
        open={previewOpen} 
        onClose={() => setPreviewOpen(false)}
        maxWidth={false}
        sx={{ 
          backdropFilter: 'blur(12px)',
          backgroundColor: 'rgba(0,0,0,0.2)',
          '& .MuiDialog-paper': { 
            width: '85vw',
            height: '85vh',
            maxHeight: '85vh',
            bgcolor: '#f8fafc',
            borderRadius: '24px',
            overflow: 'hidden',
            boxShadow: '0 24px 64px rgba(0,0,0,0.2)',
            position: 'relative'
          } 
        }}
      >
        {/* Floating Glassy Pill Header */}
        <Box sx={{ 
          position: 'absolute', top: 24, right: 24, zIndex: 10,
          display: 'flex', alignItems: 'center', gap: 1.5,
          p: 1, pr: 1.5, pl: 2,
          background: 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(248,250,252,0.8) 100%)',
          backdropFilter: 'blur(16px)',
          borderRadius: '100px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
          border: '1px solid rgba(255,255,255,0.5)'
        }}>
          <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: 1 }}>
            <SparkleIcon sx={{ color: '#8b5cf6', fontSize: 16 }} /> Preview
          </Typography>
          <Box sx={{ width: '1px', height: 16, bgcolor: 'rgba(0,0,0,0.1)' }} />
          <IconButton onClick={() => setPreviewOpen(false)} size="small" sx={{ bgcolor: 'rgba(0,0,0,0.04)', color: '#0f172a', '&:hover': { bgcolor: 'rgba(239,68,68,0.1)', color: '#ef4444' } }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>

        <Box sx={{ flex: 1, overflowY: 'auto', p: { xs: 3, md: 6, lg: 8 }, display: 'flex', justifyContent: 'center', bgcolor: '#fff' }}>
          <Box className="article-typography-scope" sx={{ width: '100%', maxWidth: 800 }}>
            <ArticleTypographyScope themeMode="light" accentColor={selectedTimeframe === 'past' ? '#ef4444' : selectedTimeframe === 'present' ? '#10b981' : '#3b82f6'} compactTopMargin />
            {/* Content Blocks */}
            {blocks.map((b) => (
              <Box key={b.id} sx={{ mb: 5, position: 'relative' }}>
                <ArticleBlockRenderer 
                  block={{ id: b.id, blockType: b.type, content: b.content }} 
                  themeMode="light" 
                  accentColor={selectedTimeframe === 'past' ? '#ef4444' : selectedTimeframe === 'present' ? '#10b981' : '#3b82f6'} 
                  author={{ 
                    name: [profile?.prefixes?.[0], profile?.firstName || "You", profile?.lastName, profile?.suffixes?.[0]].filter(Boolean).join(' '), 
                    avatarUrl: profile?.avatarUrl || "https://i.pravatar.cc/150?u=preview",
                    isVerified: true
                  }}
                  onOpenInsights={() => console.log('Insights clicked in preview')}
                />
              </Box>
            ))}
          </Box>
        </Box>
      </Dialog>

      {/* ΓöÇΓöÇΓöÇ MODALS ΓöÇΓöÇΓöÇ */}


      <Dialog open={showResetModal} onClose={() => setShowResetModal(false)} sx={{ '& .MuiDialog-paper': { borderRadius: '24px', p: 1 } }}>
        <DialogTitle sx={{ fontWeight: 900, fontSize: '1.4rem', color: '#ef4444' }}>
          Reset Block Order?
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: '#475569', fontWeight: 500, fontSize: '1.05rem', lineHeight: 1.6 }}>
            This will reorganize your blocks back into the original <strong style={{ color: '#0f172a' }}>{selectedTimeframe?.toUpperCase()}</strong> sequence.
            <br /><br />
            Your typed contents will <strong>not</strong> be deleted.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setShowResetModal(false)} sx={{ color: '#64748b', fontWeight: 700 }}>
            Cancel
          </Button>
          <Button onClick={resetFrameworkOrder} variant="contained" sx={{ bgcolor: '#ef4444', color: '#fff', borderRadius: '12px', fontWeight: 800, '&:hover': { bgcolor: '#dc2626' } }}>
            Reset Order
          </Button>
        </DialogActions>
      </Dialog>
      {/* FLOATING ACTION ITEMS CHECKLIST */}
      {step === 3 && actionItems.length > 0 && (
        <Box sx={{
          position: 'fixed',
          bottom: { xs: 100, md: 84 },
          left: { xs: 20, md: 40 }, // Moved to left to avoid covering submit buttons on the right
          zIndex: 1000,
          width: { xs: 'calc(100% - 40px)', sm: 340 },
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          borderRadius: '24px',
          border: '1px solid rgba(0,0,0,0.08)',
          boxShadow: '0 12px 40px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.04)',
          overflow: 'hidden',
          animation: `${slideUpFade} 0.4s cubic-bezier(0.16, 1, 0.3, 1)`,
        }}>
          {/* Header */}
          <Box sx={{ 
            px: 3, py: 2, 
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between'
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <SparkleIcon sx={{ color: '#fbbf24', fontSize: 18 }} />
              <Typography sx={{ fontWeight: 800, fontSize: '0.9rem', letterSpacing: '0.05em' }}>
                Action Items
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Chip 
                label={`${actionItems.length} left`}
                size="small"
                sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', fontWeight: 800, fontSize: '0.7rem', height: 22 }}
              />
              <IconButton 
                size="small" 
                onClick={() => setIsActionItemsMinimized(!isActionItemsMinimized)}
                sx={{ color: '#fff', p: 0.5, '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' } }}
              >
                {isActionItemsMinimized ? <ArrowUpIcon fontSize="small" /> : <ArrowDownIcon fontSize="small" />}
              </IconButton>
            </Box>
          </Box>
          
          {/* List */}
          <Box sx={{ 
            p: isActionItemsMinimized ? 0 : 2, 
            maxHeight: isActionItemsMinimized ? 0 : '300px', 
            overflowY: 'auto',
            opacity: isActionItemsMinimized ? 0 : 1,
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            display: isActionItemsMinimized ? 'none' : 'block' // Ensure it doesn't take space/clicks when hidden
          }}>
            {actionItems.map((item, i) => (
              <Box 
                key={`${item.id}-${i}`}
                onClick={() => {
                  setFlippedBlockId(item.id);
                  const el = document.getElementById(`block-${item.id}`);
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                sx={{
                  display: 'flex', alignItems: 'flex-start', gap: 1.5,
                  p: 1.5, borderRadius: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.03)' }
                }}
              >
                <Box sx={{ 
                  width: 20, height: 20, borderRadius: '50%', 
                  border: '2px solid rgba(0,0,0,0.15)', mt: 0.2, flexShrink: 0 
                }} />
                <Typography sx={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', lineHeight: 1.4 }}>
                  {item.text}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      )}

      {/* ═══ GLOBAL SLIDE-OVER CLIP NOTES DRAWER ═══ */}
      <ClipNoteDrawer
        currentCommodity={selectedCommodity}
        currentCategory={selectedCategory}
        currentArticleId={draftId || 'new'}
      />

      {/* ═══ 5-STEP AGROLLM DRAFTING PIPELINE MODAL ═══ */}
      <PipelineGenerationModal
        open={isPipelineModalOpen}
        onClose={() => setIsPipelineModalOpen(false)}
        commodity={selectedCommodity}
        category={selectedCategory}
        subcategory={subcategoriesInSelectedCategory.find(s => s.id === selectedSubcategory)?.title || selectedSubcategory}
        format={selectedFormat}
        era={selectedEra}
        title={title || (activeSubcategoryObj?.title ? `${activeSubcategoryObj.title} Analysis` : 'Agribusiness Strategic Intelligence')}
        description={description}
        pinnedClips={currentPairNotes.map(n => n.content)}
        onSuccess={handlePipelineSuccess}
        onFallbackManual={() => {
          applyFramework(selectedFormat, selectedEra);
          setArticleEditorMode('canvas');
        }}
      />

      {/* ═══ STREAM DRAFTING & TOKEN INGESTION MODAL ═══ */}
      <StreamDraftingModal
        open={isStreamModalOpen}
        onClose={() => setIsStreamModalOpen(false)}
        format={selectedFormat}
        era={selectedEra}
        commodity={selectedCommodity}
        category={selectedCategory}
        currentTitle={title}
        currentDescription={description}
        currentBlocks={blocks}
        onSyncToCanvas={handleStreamSync}
      />

      {/* ═══ EDITORIAL PROMPT SYSTEM & BLOCK REFINER SIDE PANE ═══ */}
      
      {/* ═══ SCRATCHPAD MODAL (80vw x 80vh) ═══ */}
      
      {/* ═══ BLOCK SCRATCHPAD MODAL ═══ */}
      <BlockScratchpadModal
        open={Boolean(activeScratchpadBlock)}
        onClose={() => setActiveScratchpadBlock(null)}
        block={activeScratchpadBlock?.block || null}
        blockIndex={activeScratchpadBlock?.index || 0}
        format={selectedFormat}
        era={selectedEra}
        commodity={selectedCommodity}
        category={selectedCategory}
        currentTitle={title}
      />

      <ScratchpadModal
        open={isScratchpadOpen}
        onClose={() => setIsScratchpadOpen(false)}
        commodity={selectedCommodity}
        category={selectedCategory}
        subcategory={subcategoriesInSelectedCategory.find(s => s.id === selectedSubcategory)?.title || selectedSubcategory}
        format={selectedFormat}
        era={selectedEra}
        currentTitle={title}
        blocks={blocks}
        onReorderBlocks={(newBlocks) => setBlocks(newBlocks)}
      />

      <EditorialPromptSidePane
        open={isPromptSidePaneOpen}
        onClose={() => setIsPromptSidePaneOpen(false)}
        onOpen={() => setIsPromptSidePaneOpen(true)}
        draftId={currentDraftId}
        format={selectedFormat}
        era={selectedEra}
        commodity={selectedCommodity}
        commodities={selectedCommodities.length > 0 ? selectedCommodities : (selectedCommodity ? [selectedCommodity] : [])}
        category={selectedCategory}
        subcategory={subcategoriesInSelectedCategory.find(s => s.id === selectedSubcategory)?.title || selectedSubcategory}
        currentTitle={title}
        currentDescription={description}
        blocks={blocks}
        pinnedClips={currentPairNotes.map(n => n.content)}
        onUpdateBlockContent={(blockId, newContent) => updateBlock(blockId, 'content', newContent)}
        onIngestAllBlocks={(newBlocks) => {
          setBlocks(newBlocks);
          setArticleEditorMode('canvas');
          setHasLaunchedAssistant(false);
        }}
        onUpdateTitle={(newTitle) => setTitle(newTitle)}
        onUpdateDescription={(newDesc) => setDescription(newDesc)}
        onUpdateCommodities={(newCommodities) => {
          setSelectedCommodities(newCommodities);
          if (newCommodities.length === 1) {
            setSelectedCommodity(newCommodities[0]);
          }
        }}
      />

      {/* ─── PUBLISH CONFIGURATION MODAL ─── */}
      <PublishConfigModal
        open={isPublishModalOpen}
        onClose={() => setIsPublishModalOpen(false)}
        userProfile={profile}
        organizations={profile?.organizations || []}
        initialPostingAs={postingAs === 'organization' ? 'organization' : 'user'}
        initialOrgId={selectedOrgId}
        initialPublishMode={publishMode}
        initialTargetDate={targetDate}
        themeColor={activeThemeColor}
        loading={loading}
        onConfirmPublish={(cfg) => {
          setPublishMode(cfg.publishMode);
          setTargetDate(cfg.targetDate);
          setIsPublishModalOpen(false);
          handleSubmit(true, {
            postingAs: cfg.postingAs,
            selectedOrgId: cfg.selectedOrgId,
            publishMode: cfg.publishMode,
            targetDate: cfg.targetDate
          });
        }}
      />

      {/* ─── CO-AUTHORS & COLLABORATORS MODAL ─── */}
      <CoAuthorModal
        open={isCoAuthorModalOpen}
        onClose={() => setIsCoAuthorModalOpen(false)}
        draftId={currentDraftId}
        articleTitle={title}
        collaborators={collaborators}
        onUpdateCollaborators={(newCollabs) => setCollaborators(newCollabs)}
        currentUserId={profile?.uid}
        currentUserName={profile?.displayName}
        themeColor={activeThemeColor}
        tenant={tenantId}
      />

    </Box>
  );
}
