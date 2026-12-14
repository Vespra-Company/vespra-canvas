import type { ComponentType, SVGProps } from 'react';
import type { IconType } from '@astryxdesign/core/Icon';
import type { HarnessId } from '@studio/events';
import {
  AlertCircle,
  AlertTriangle,
  AlignLeft,
  AlignRight,
  AppWindow,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Blocks,
  Bot,
  Boxes,
  Braces,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  Clock,
  CloudDownload,
  CloudUpload,
  Code2,
  Command,
  Copy,
  Cpu,
  Database,
  Ellipsis,
  ExternalLink,
  FilePlus2,
  Files,
  Focus,
  Folder,
  FolderPlus,
  GitBranch,
  GitMerge,
  Hand,
  Image,
  ImagePlus,
  Info,
  Layers,
  LayoutGrid,
  Lightbulb,
  LoaderCircle,
  LogOut,
  Maximize2,
  MessageCircleQuestion,
  Minus,
  Monitor,
  Mouse,
  MousePointer,
  MousePointerClick,
  PanelLeft,
  PanelRight,
  Paperclip,
  Pause,
  Pencil,
  Play,
  PlayCircle,
  Plug,
  Plus,
  Redo2,
  RotateCw,
  Ruler,
  Search,
  Server,
  Settings,
  Share,
  Smartphone,
  Sparkles,
  SquareDashed,
  SquareDashedMousePointer,
  Star,
  StopCircle,
  Tablet,
  Terminal,
  Trash2,
  Type,
  Undo2,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
  type LucideProps,
} from 'lucide-react';

interface StudioGlyphProps extends SVGProps<SVGSVGElement> {
  size?: number | string | undefined;
}

export type StudioGlyphComponent = React.FC<StudioGlyphProps>;

function wrapLucide(Base: ComponentType<LucideProps>, name: string): StudioGlyphComponent {
  function Glyph({ mode: _mode, size, width, height, strokeWidth, ...rest }: StudioGlyphProps): React.JSX.Element {
    const resolvedSize = size ?? width ?? height;
    return (
      <Base
        {...rest}
        {...(resolvedSize !== undefined ? { size: resolvedSize } : {})}
        {...(width !== undefined ? { width } : {})}
        {...(height !== undefined ? { height } : {})}
        strokeWidth={strokeWidth ?? 1.5}
      />
    );
  }
  Glyph.displayName = name;
  return Glyph as StudioGlyphComponent;
}

function wrapSvgPath(pathD: string, name: string, filled = true): StudioGlyphComponent {
  function SvgGlyph({ mode: _mode, size, width, height, ...rest }: StudioGlyphProps): React.JSX.Element {
    const dim = size ?? width ?? height ?? 20;
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...rest}
      >
        {filled ? (
          <path d={pathD} fill="currentColor" />
        ) : (
          <path d={pathD} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    );
  }
  SvgGlyph.displayName = name;
  return SvgGlyph as StudioGlyphComponent;
}

const GITHUB_PATH =
  'M12 2C6.475 2 2 6.475 2 12c0 4.425 2.8625 8.1625 6.8375 9.4875.5.0875.6875-.2125.6875-.475 0-.2375-.0125-1.025-.0125-1.8625-2.5125.4625-3.1625-.6125-3.3625-1.175-.1125-.2875-.6-1.175-1.025-1.4125-.35-.1875-.85-.65-.0125-.6625.7875-.0125 1.35.725 1.5375 1.025.9 1.5125 2.3375 1.0875 2.9125.825.0875-.65.35-1.0875.6375-1.3375-2.225-.25-4.55-1.1125-4.55-4.9375 0-1.0875.3875-1.9875 1.025-2.6875-.1-.25-.45-1.275.1-2.65 0 0 .8375-.2625 2.75 1.025a9.28 9.28 0 0 1 2.5-.3375c.85 0 1.7.1125 2.5.3375 1.9125-1.3 2.75-1.025 2.75-1.025.55 1.375.2 2.4.1 2.65.6375.7 1.025 1.5875 1.025 2.6875 0 3.8375-2.3375 4.6875-4.5625 4.9375.3625.3125.675.9125.675 1.85 0 1.3375-.0125 2.4125-.0125 2.75 0 .2625.1875.575.6875.475A10.01 10.01 0 0 0 22 12c0-5.525-4.475-10-10-10Z';

const GOOGLE_PATH =
  'M21.35 11.1H12v2.9h5.35c-.25 1.45-1.1 2.65-2.35 3.45v2.85h3.8c2.25-2.05 3.55-5.1 3.55-8.7 0-.6-.05-1.15-.15-1.7l.15.2ZM12 21c2.95 0 5.45-.95 7.25-2.65l-3.8-2.85c-1 .65-2.25 1.05-3.45 1.05-2.65 0-4.9-1.8-5.7-4.2H2.4v2.95C4.2 18.85 7.8 21 12 21ZM6.3 12.35A6.05 6.05 0 0 1 6 10.5c0-.65.1-1.3.3-1.85V5.7H2.4A9.96 9.96 0 0 0 1.35 10.5c0 1.7.4 3.3 1.05 4.8l3.9-2.95ZM12 4.45c1.55 0 2.95.55 4.05 1.6l3.05-3.05C17.25 1.3 14.85 0 12 0 7.8 0 4.2 2.15 2.4 5.7l3.9 2.95c.8-2.4 3.05-4.2 5.7-4.2Z';

export const VendorGithubGlyph = wrapSvgPath(GITHUB_PATH, 'VendorGithubGlyph');
export const VendorGoogleGlyph = wrapSvgPath(GOOGLE_PATH, 'VendorGoogleGlyph');

export const PlusIcon = wrapLucide(Plus, 'PlusIcon');
export const ReloadIcon = wrapLucide(RotateCw, 'ReloadIcon');
export const WindowGlyph = wrapLucide(AppWindow, 'WindowGlyph');
export const ServerGlyph = wrapLucide(Server, 'ServerGlyph');
export const ChipGlyph = wrapLucide(Cpu, 'ChipGlyph');
export const PlaygroundGlyph = wrapLucide(Boxes, 'PlaygroundGlyph');
export const MinusIcon = wrapLucide(Minus, 'MinusIcon');
export const QuestionWaitingGlyph = wrapLucide(MessageCircleQuestion, 'QuestionWaitingGlyph');
export const AddInspirationGlyph = wrapLucide(ImagePlus, 'AddInspirationGlyph');
export const ScrollKeyGlyph = wrapLucide(Mouse, 'ScrollKeyGlyph');
export const PromptsTipGlyph = wrapLucide(Sparkles, 'PromptsTipGlyph');
export const PlayGlyph = wrapLucide(Play, 'PlayGlyph');
export const PauseIcon = wrapLucide(Pause, 'PauseIcon');
export const VolumeOnIcon = wrapLucide(Volume2, 'VolumeOnIcon');
export const VolumeOffIcon = wrapLucide(VolumeX, 'VolumeOffIcon');
export const SquareCursorGlyph = wrapLucide(SquareDashedMousePointer, 'SquareCursorGlyph');
export const TextGlyph = wrapLucide(Type, 'TextGlyph');
export const ImageGlyph = wrapLucide(Image, 'ImageGlyph');
export const BackIcon = wrapLucide(ChevronLeft, 'BackIcon');
export const ForwardIcon = wrapLucide(ChevronRight, 'ForwardIcon');
export const MoreIcon = wrapLucide(Ellipsis, 'MoreIcon');
export const OpenExternalIcon = wrapLucide(ArrowUpRight, 'OpenExternalIcon');
export const FolderIcon = wrapLucide(Folder, 'FolderIcon');

export const ProjectsIcon = wrapLucide(LayoutGrid, 'ProjectsIcon');
export const NavBackIcon = wrapLucide(ArrowLeft, 'NavBackIcon');
export const NavForwardIcon = wrapLucide(ArrowRight, 'NavForwardIcon');
export const RailLeftOpenIcon = wrapLucide(PanelLeft, 'RailLeftOpenIcon');
export const RailRightOpenIcon = wrapLucide(PanelRight, 'RailRightOpenIcon');
export const RailLeftClosedIcon = wrapLucide(AlignLeft, 'RailLeftClosedIcon');
export const RailRightClosedIcon = wrapLucide(AlignRight, 'RailRightClosedIcon');

export const GithubIcon = VendorGithubGlyph;
export const StarIcon = wrapLucide(Star, 'StarIcon');
export const BranchIcon = wrapLucide(GitBranch, 'BranchIcon');
export const CloudUploadIcon = wrapLucide(CloudUpload, 'CloudUploadIcon');
export const CloudDownloadIcon = wrapLucide(CloudDownload, 'CloudDownloadIcon');
export const ExportIcon = wrapLucide(Share, 'ExportIcon');
export const MergedIcon = wrapLucide(GitMerge, 'MergedIcon');
export const BellIcon = wrapLucide(Bell, 'BellIcon');

export const PaperclipIcon = wrapLucide(Paperclip, 'PaperclipIcon');
export const RunShortcutIcon = wrapLucide(Command, 'RunShortcutIcon');
export const EditIcon = wrapLucide(Pencil, 'EditIcon');
export const TrashIcon = wrapLucide(Trash2, 'TrashIcon');
export const CloseIcon = wrapLucide(X, 'CloseIcon');
export const CloseSmallIcon = wrapLucide(X, 'CloseSmallIcon');
export const ConnectorsIcon = wrapLucide(Plug, 'ConnectorsIcon');
export const SendArrowIcon = wrapLucide(ArrowRight, 'SendArrowIcon');
export const CheckIcon = wrapLucide(Check, 'CheckIcon');
export const CircleCheckIcon = wrapLucide(CircleCheck, 'CircleCheckIcon');

export const PhoneIcon = wrapLucide(Smartphone, 'PhoneIcon');
export const TabletIcon = wrapLucide(Tablet, 'TabletIcon');
export const DesktopIcon = wrapLucide(Monitor, 'DesktopIcon');
export const CopyIcon = wrapLucide(Copy, 'CopyIcon');
export const ElementSelectionIcon = wrapLucide(SquareDashed, 'ElementSelectionIcon');
export const ElementPickerIcon = wrapLucide(MousePointerClick, 'ElementPickerIcon');

export const ClaudeMarkIcon = wrapLucide(Sparkles, 'ClaudeMarkIcon');
export const ClaudeCodeMarkIcon = wrapLucide(Terminal, 'ClaudeCodeMarkIcon');
export const OpenAiMarkIcon = wrapLucide(Bot, 'OpenAiMarkIcon');
export const OpenAiCodexMarkIcon = wrapLucide(Cpu, 'OpenAiCodexMarkIcon');
export const OpenCodeMarkIcon = wrapLucide(Code2, 'OpenCodeMarkIcon');
export const AntigravityMarkIcon = wrapLucide(Layers, 'AntigravityMarkIcon');
export const OtherAgentAppsIcon = wrapLucide(ExternalLink, 'OtherAgentAppsIcon');

export function modelMarkIcon(harnessId: HarnessId | undefined): IconType {
  return harnessId === 'codex' ? OpenAiMarkIcon : ClaudeMarkIcon;
}

export const AiProvidersIcon = wrapLucide(Sparkles, 'AiProvidersIcon');
export const BlankProjectIcon = wrapLucide(FilePlus2, 'BlankProjectIcon');

export const GlyphSelect = wrapLucide(MousePointer, 'GlyphSelect');
export const GlyphPan = wrapLucide(Hand, 'GlyphPan');
export const GlyphFrame = wrapLucide(AppWindow, 'GlyphFrame');
export const GlyphSection = wrapLucide(SquareDashed, 'GlyphSection');
export const SectionGlyph = wrapLucide(SquareDashed, 'SectionGlyph');
export const GlyphText = wrapLucide(Type, 'GlyphText');
export const GlyphImage = wrapLucide(Image, 'GlyphImage');
export const GlyphArtifact = wrapLucide(Boxes, 'GlyphArtifact');
export const GlyphComponents = wrapLucide(Blocks, 'GlyphComponents');
export const GlyphStack = wrapLucide(Database, 'GlyphStack');

export const GlyphPlayCircle = wrapLucide(PlayCircle, 'GlyphPlayCircle');
export const GlyphStopCircle = wrapLucide(StopCircle, 'GlyphStopCircle');
export const GlyphLoadingCircle = wrapLucide(LoaderCircle, 'GlyphLoadingCircle');

export const GlyphCross = wrapLucide(X, 'GlyphCross');
export const GlyphCircleInfo = wrapLucide(Info, 'GlyphCircleInfo');

export const ClockIcon = wrapLucide(Clock, 'ClockIcon');
export const NewDraftIcon = wrapLucide(Pencil, 'NewDraftIcon');
export const SettingsIcon = wrapLucide(Settings, 'SettingsIcon');
export const Folder2Icon = wrapLucide(Folder, 'Folder2Icon');
export const FolderAddIcon = wrapLucide(FolderPlus, 'FolderAddIcon');
export const ChevronDownIcon = wrapLucide(ChevronDown, 'ChevronDownIcon');
export const PlusLargeIcon = wrapLucide(Plus, 'PlusLargeIcon');
export const RecenterIcon = wrapLucide(Focus, 'RecenterIcon');
export const HelpIcon = wrapLucide(CircleHelp, 'HelpIcon');
export const SignOutIcon = wrapLucide(LogOut, 'SignOutIcon');

export const GlyphFiles = wrapLucide(Files, 'GlyphFiles');
export const FileGlyph = wrapLucide(Files, 'FileGlyph');
export const GlyphCode = wrapLucide(Code2, 'GlyphCode');
export const CodeBracketsGlyph = wrapLucide(Braces, 'CodeBracketsGlyph');

export const SparkleIcon = wrapLucide(Sparkles, 'SparkleIcon');
export const WarningTriangleIcon = wrapLucide(AlertTriangle, 'WarningTriangleIcon');
export const ExclamationCircleIcon = wrapLucide(AlertCircle, 'ExclamationCircleIcon');
export const ConsoleIcon = wrapLucide(Terminal, 'ConsoleIcon');
export const SubscriptionTickIcon = wrapLucide(BadgeCheck, 'SubscriptionTickIcon');

export const GlyphTips = wrapLucide(Lightbulb, 'GlyphTips');
export const GlyphTipsPrompts = wrapLucide(Sparkles, 'GlyphTipsPrompts');
export const GlyphTipsHotkeys = wrapLucide(Command, 'GlyphTipsHotkeys');
export const GlyphOpenPrompt = wrapLucide(ArrowUpRight, 'GlyphOpenPrompt');
export const GlyphSearch = wrapLucide(Search, 'GlyphSearch');
export const GlyphTryPrompt = wrapLucide(ArrowRight, 'GlyphTryPrompt');
export const GlyphBack = wrapLucide(ChevronLeft, 'GlyphBack');

export const HOTKEY_GLYPHS = {
  openTips: GlyphTips,
  hidePanels: RailLeftOpenIcon,
  switchTab: WindowGlyph,
  select: GlyphSelect,
  pan: GlyphPan,
  addBrowser: GlyphFrame,
  addText: GlyphText,
  addImage: GlyphImage,
  design: SquareCursorGlyph,
  preview: PlayGlyph,
  undo: wrapLucide(Undo2, 'HotkeyUndo'),
  redo: wrapLucide(Redo2, 'HotkeyRedo'),
  duplicate: CopyIcon,
  front: wrapLucide(Layers, 'HotkeyFront'),
  back: wrapLucide(Layers, 'HotkeyBack'),
  zoomIn: wrapLucide(ZoomIn, 'HotkeyZoomIn'),
  zoomOut: wrapLucide(ZoomOut, 'HotkeyZoomOut'),
  fit: wrapLucide(Maximize2, 'HotkeyFit'),
  selection: RecenterIcon,
  actual: GlyphSearch,
  measure: wrapLucide(Ruler, 'HotkeyMeasure'),
  scrollPage: ScrollKeyGlyph,
  saveCode: GlyphCode,
} as const;
