import { RoadmapIcon, ChangelogIcon } from "@featul/ui/icons/product";
/**
 * App icon entry point. Components import semantic names from here so repeated
 * actions share artwork. Add new library mappings here, or custom SVGs in artwork.tsx.
 * Search, chevrons, and directional controls intentionally retain their outline style.
 */
import {
  IconUserFilled,
  IconIdFilled,
  IconDropletFilled,
  IconContrastFilled,
  IconLayoutSidebarFilled,
  IconLayoutListFilled,
  IconRosetteFilled,
  IconLayoutSidebarRightFilled,
  IconSquareLetterAFilled,
  IconHomeFilled,
  IconPlayerPauseFilled,
  IconCodeCircleFilled,
  IconFileRssFilled,
  IconGhostFilled,
  IconCircleDotFilled,
  IconCircleCheckFilled,
  IconCircleXFilled,
  IconMailFilled,
  IconLayoutBoardFilled,
  IconMessageFilled,
  IconMessageCircleFilled,
  IconWorldFilled,
  IconKeyFilled,
  IconPuzzleFilled,
  IconSettingsFilled,
  IconBellFilled,
  IconMoonFilled,
  IconSunFilled,
  IconSquareRoundedCheckFilled,
  IconClockFilled,
  IconCopyFilled,
  IconTagFilled,
  IconTrashFilled,
  IconPhotoFilled,
  IconMicrophoneFilled,
  IconMoodSmileFilled,
  IconZoomCancelFilled,
  IconThumbUpFilled,
  IconLockFilled,
  IconFlagFilled,
  IconSquareRoundedPlusFilled,
  IconShieldCheckFilled,
  IconEditFilled,
  IconFilePencilFilled,
  IconBandageFilled,
  IconHelpCircleFilled,
  IconCircleArrowUpFilled,
  IconPaletteFilled,
  IconArchiveFilled,
  IconCreditCardFilled,
  IconCrownFilled,
  IconFolderFilled,
  IconDatabaseFilled,
  IconCalendarFilled,
  IconSortDescending2Filled,
  IconListCheckFilled,
  IconStack2Filled,
  IconInfoSquareRoundedFilled,
  IconHelpSquareRoundedFilled,
  IconAlertSquareRoundedFilled,
  IconBookFilled,
  IconBoltFilled,
  IconGiftFilled,
  IconSparklesFilled,
  IconBulbFilled,
  IconThumbDownFilled,
  IconFileTextFilled,
  IconGraphFilled,
  IconEyeFilled,
  IconTableFilled,
  IconFileUploadFilled,
  IconSquareRoundedArrowLeftFilled,
  IconSquareRoundedChevronUpFilled,
  IconSquareRoundedChevronDownFilled,
  IconSquareRoundedChevronLeftFilled,
  IconSquareRoundedChevronRightFilled,
  IconSquareRoundedChevronsRightFilled,
  IconSquareRoundedChevronsLeftFilled,
  IconSquareRoundedArrowRightFilled,
  IconCaretRightFilled,
  IconLinkFilled,
  IconCalendarEventFilled,
  IconCaretDownFilled,
  IconCaretUpFilled,
  IconClipboardCheckFilled,
  IconDeviceDesktopFilled,
  IconDeviceMobileFilled,
  IconDeviceTabletFilled,
  IconCircleKeyFilled,
  type Icon as TablerIcon,
  type IconProps as TablerIconProps,
} from "@tabler/icons-react";
import {
  LogoutIcon,
  ShareIcon,
  LowTractionIcon,
  FilterIcon,
  NoCollectionIcon,
  OpenExternalIcon,
  MergeFilledIcon,
  SolidPanelIcon,
  ExpandFilledIcon,
  BrokenLinkFilledIcon,
  WandFilledIcon,
  AlignFilledIcon,
  LanguagesIcon,
} from "./artwork";
// The sidebar inbox: its row and the icon for each kind of request in it.
export {
  InboxTrayIcon,
  AnnounceIcon,
  HalfCircleIcon,
  PieCircleIcon,
  PlusCircleIcon,
} from "./artwork";
export {
  LanguagesIcon,
  LogoutIcon,
  RoadmapIcon,
  ChangelogIcon,
  ShareIcon,
  LowTractionIcon,
  FilterIcon,
  NoCollectionIcon,
  OpenExternalIcon,
  WandFilledIcon,
  AlignFilledIcon,
};
export { HomeIcon } from "@featul/ui/icons/home";
import {
  type LucideIcon,
  type LucideProps,
  AlignLeft as LucideAlignLeft,
  ArrowBigDown as LucideArrowBigDown,
  ArrowBigUp as LucideArrowBigUp,
  ArrowLeft as LucideArrowLeft,
  ArrowRight as LucideArrowRight,
  CornerDownLeft as LucideCornerDownLeft,
  RotateCcw as LucideRotateCcw,
  ArrowUp as LucideArrowUp,
  ArrowUpRight as LucideArrowUpRight,
  TrendingUp as LucideTrendingUp,
  TrendingDown as LucideTrendingDown,
  CalendarCheck2 as LucideCalendarCheck2,
  Camera as LucideCamera,
  Check as LucideCheck,
  ChevronDown as LucideChevronDown,
  ChevronLeft as LucideChevronLeft,
  ChevronRight as LucideChevronRight,
  ChevronsDown as LucideChevronsDown,
  ChevronsUp as LucideChevronsUp,
  ChevronsUpDown as LucideChevronsUpDown,
  CircleUserRound as LucideCircleUserRound,
  Clipboard as LucideClipboard,
  ClipboardCheck as LucideClipboardCheck,
  Cloud as LucideCloud,
  Code2 as LucideCode2,
  EllipsisVertical as LucideEllipsisVertical,
  FileText as LucideFileText,
  Fingerprint as LucideFingerprint,
  GripVertical as LucideGripVertical,
  Headset as LucideHeadset,
  History as LucideHistory,
  KeyRound as LucideKeyRound,
  Link2 as LucideLink2,
  List as LucideList,
  ListChecks as LucideListChecks,
  Mail as LucideMail,
  Maximize2 as LucideMaximize2,
  Menu as LucideMenu,
  Rss as LucideRss,
  MessageSquareText as LucideMessageSquareText,
  MoreHorizontal as LucideMoreHorizontal,
  Paperclip as LucidePaperclip,
  Plus as LucidePlus,
  Redo2 as LucideRedo2,
  Reply as LucideReply,
  Save as LucideSave,
  ScanFace as LucideScanFace,
  Sparkles as LucideSparkles,
  Square as LucideSquare,
  Undo2 as LucideUndo2,
  Upload as LucideUpload,
  UserRoundPlus as LucideUserRoundPlus,
  UsersRound as LucideUsersRound,
  Wand2 as LucideWand2,
  X as LucideX,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { PanelIcon as StatefulPanelIcon } from "@featul/ui/icons/panel";

/** Outline controls retain their established 18px, 1.5px stroke. */
function outline(Icon: LucideIcon) {
  function OutlineIcon(props: LucideProps) {
    return (
      <Icon
        size={18}
        fill="none"
        strokeWidth={1.5}
        {...props}
        aria-hidden={
          props["aria-hidden"] ?? (props["aria-label"] ? undefined : true)
        }
      />
    );
  }

  OutlineIcon.displayName = `Outline${Icon.displayName ?? "Icon"}`;
  return OutlineIcon;
}

export type AppIcon = ComponentType<LucideProps>;

/** Filled semantic icons: use this module from app components, never a library directly. */
function solid(Icon: TablerIcon) {
  return function FilledIcon(props: TablerIconProps) {
    return (
      <Icon
        size={18}
        {...props}
        aria-hidden={
          props["aria-hidden"] ?? (props["aria-label"] ? undefined : true)
        }
      />
    );
  };
}

/**
 * The search icon: a magnifier cut out of the same rounded tile as the help icon.
 * The holes are part of one path, so whatever is behind shows through.
 */
function TileSearchIcon({ size = 18, ...props }: SVGProps<SVGSVGElement> & { size?: number | string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      {...props}
      aria-hidden={props["aria-hidden"] ?? (props["aria-label"] ? undefined : true)}
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 2l.642 .005l.616 .017l.299 .013l.579 .034l.553 .046c4.687 .455 6.65 2.333 7.166 6.906l.03 .29l.046 .553l.041 .727l.006 .15l.017 .617l.005 .642l-.005 .642l-.017 .616l-.013 .299l-.034 .579l-.046 .553c-.455 4.687 -2.333 6.65 -6.906 7.166l-.29 .03l-.553 .046l-.727 .041l-.15 .006l-.617 .017l-.642 .005l-.642 -.005l-.616 -.017l-.299 -.013l-.579 -.034l-.553 -.046c-4.687 -.455 -6.65 -2.333 -7.166 -6.906l-.03 -.29l-.046 -.553l-.041 -.727l-.006 -.15l-.017 -.617l-.004 -.318v-.648l.004 -.318l.017 -.616l.013 -.299l.034 -.579l.046 -.553c.455 -4.687 2.333 -6.65 6.906 -7.166l.29 -.03l.553 -.046l.727 -.041l.15 -.006l.617 -.017c.21 -.003 .424 -.005 .642 -.005z M15.29 13.664l2.523 2.523a1.15 1.15 0 0 1-1.626 1.626l-2.523-2.523a5.05 5.05 0 1 1 1.626-1.626z M8.25 11a2.75 2.75 0 1 0 5.5 0a2.75 2.75 0 1 0-5.5 0z"
      />
    </svg>
  );
}

export const AccountIcon = solid(IconUserFilled);
export const MailIcon = solid(IconMailFilled);
export const BoardIcon = solid(IconLayoutBoardFilled);
export const CollectIcon = solid(IconMessageFilled);
export const DomainIcon = solid(IconWorldFilled);
export const IntegrationIcon = solid(IconPuzzleFilled);
export const DeveloperIcon = solid(IconKeyFilled);
export const SettingIcon = solid(IconSettingsFilled);
export const Bell = solid(IconBellFilled);
export const CheckCircle = solid(IconSquareRoundedCheckFilled);
export const Clock = solid(IconClockFilled);
export const Copy = solid(IconCopyFilled);
/** Opens or views something elsewhere: a filled rounded tile with the arrow cut out. */
export const ExternalLink = OpenExternalIcon;
export const TagIcon = solid(IconTagFilled);
export const Trash2 = solid(IconTrashFilled);
export const ImageIcon = solid(IconPhotoFilled);
export const MicrophoneIcon = solid(IconMicrophoneFilled);
export const LockIcon = solid(IconLockFilled);
export const FlagIcon = solid(IconFlagFilled);
export const PlusIcon = solid(IconSquareRoundedPlusFilled);
export const ShieldIcon = solid(IconShieldCheckFilled);
export const EditIcon = solid(IconEditFilled);
export const WriteIcon = solid(IconFilePencilFilled);
export const FixIcon = solid(IconBandageFilled);
export const HelpCircleIcon = solid(IconHelpCircleFilled);
export const UpgradeIcon = solid(IconCircleArrowUpFilled);
export const AppearanceIcon = solid(IconPaletteFilled);
export const ArchiveIcon = solid(IconArchiveFilled);
export const RequestsIcon = solid(IconStack2Filled);
export const BillingIcon = solid(IconCreditCardFilled);
export const PlanIcon = solid(IconCrownFilled);
export const DocsIcon = solid(IconFolderFilled);
export const ExportIcon = solid(IconDatabaseFilled);
export const HelpCenterIcon = solid(IconHelpSquareRoundedFilled);
export const BookIcon = solid(IconBookFilled);
export const SearchGapIcon = solid(IconZoomCancelFilled);
export const BrokenLinkIcon = BrokenLinkFilledIcon;
export const BoltIcon = solid(IconBoltFilled);
export const GiftIcon = solid(IconGiftFilled);
export const ClearIcon = solid(IconCircleXFilled);
export const SparklesIcon = solid(IconSparklesFilled);
export const BulbIcon = solid(IconBulbFilled);
export const DislikeIcon = solid(IconThumbDownFilled);
export const ArticleIcon = solid(IconFileTextFilled);
export const AnalyticsIcon = solid(IconGraphFilled);
export const EyeIcon = solid(IconEyeFilled);
export const IdCardIcon = solid(IconIdFilled);
export const RssFeedIcon = solid(IconFileRssFilled);
export const AnonymousIcon = solid(IconGhostFilled);
export const IssueOpenIcon = solid(IconCircleDotFilled);
export const IssueClosedIcon = solid(IconCircleCheckFilled);
export const SnippetIcon = solid(IconCodeCircleFilled);
export const DropletIcon = solid(IconDropletFilled);
export const ContrastIcon = solid(IconContrastFilled);
export const SidebarLayoutIcon = solid(IconLayoutSidebarFilled);
export const SpacingIcon = solid(IconLayoutListFilled);
export const RosetteIcon = solid(IconRosetteFilled);
export const PeekIcon = solid(IconLayoutSidebarRightFilled);
export const TextSizeIcon = solid(IconSquareLetterAFilled);
export const StartPageIcon = solid(IconHomeFilled);
export const PauseIcon = solid(IconPlayerPauseFilled);
export const DesktopIcon = solid(IconDeviceDesktopFilled);
export const PhoneIcon = solid(IconDeviceMobileFilled);
export const TabletIcon = solid(IconDeviceTabletFilled);
export const PasskeyIcon = solid(IconCircleKeyFilled);

export function PanelIcon({
  side = "left",
  filled = true,
  size = 18,
  ...props
}: SVGProps<SVGSVGElement> & {
  size?: number | string;
  side?: "left" | "right";
  filled?: boolean;
}) {
  if (!filled) {
    return (
      <StatefulPanelIcon side={side} width={size} height={size} {...props} />
    );
  }
  return <SolidPanelIcon side={side} size={size as number} {...props} />;
}

export const SidebarPanelIcon = PanelIcon;

export const AlertCircle = solid(IconAlertSquareRoundedFilled);
export const AlignLeft = outline(LucideAlignLeft);
export const ArrowBigDown = outline(LucideArrowBigDown);
export const ArrowBigUp = outline(LucideArrowBigUp);
export const ArrowLeft = outline(LucideArrowLeft);
export const ArrowRight = outline(LucideArrowRight);
export const CornerDownLeft = outline(LucideCornerDownLeft);
export const RetryIcon = outline(LucideRotateCcw);
export const ArrowUp = outline(LucideArrowUp);
export const MoonIcon = solid(IconMoonFilled);
export const SunIcon = solid(IconSunFilled);
export const RssIcon = outline(LucideRss);
export const CalendarCheck2 = outline(LucideCalendarCheck2);
export const CalendarDays = solid(IconCalendarFilled);
export const Camera = outline(LucideCamera);
export const Check = outline(LucideCheck);
export const ChevronDown = outline(LucideChevronDown);
export const ChevronLeft = outline(LucideChevronLeft);
export const ChevronRight = outline(LucideChevronRight);
export const ChevronsDown = outline(LucideChevronsDown);
export const ChevronsUp = outline(LucideChevronsUp);
export const ChevronsUpDown = outline(LucideChevronsUpDown);
export const ClipboardCheck = outline(LucideClipboardCheck);
export const Code2 = outline(LucideCode2);
export const EllipsisVertical = outline(LucideEllipsisVertical);
export const FileText = outline(LucideFileText);
export const FingerprintIcon = outline(LucideFingerprint);
export const Headset = outline(LucideHeadset);
export const History = outline(LucideHistory);
export const Link2 = outline(LucideLink2);
export const ListChecks = outline(LucideListChecks);
export const Mail = outline(LucideMail);
export const Maximize2 = outline(LucideMaximize2);
export const MessageCircleOff = LowTractionIcon;
export const MessageSquareText = outline(LucideMessageSquareText);
export const MoreHorizontal = outline(LucideMoreHorizontal);
export const ReplyIcon = outline(LucideReply);
export const MoreVertical = EllipsisVertical;
export const Paperclip = outline(LucidePaperclip);
export const Plus = outline(LucidePlus);
export const Redo2 = outline(LucideRedo2);
export const Save = outline(LucideSave);
export const Search = TileSearchIcon;
export const Sparkles = outline(LucideSparkles);
export const Square = outline(LucideSquare);
export const Undo2 = outline(LucideUndo2);
export const Upload = outline(LucideUpload);
export const UserRoundPlus = outline(LucideUserRoundPlus);
export const UsersRound = outline(LucideUsersRound);
export const Wand2 = outline(LucideWand2);
export const X = outline(LucideX);

// Existing app icon names continue to work while their artwork follows the nav style.
export const SearchIcon = TileSearchIcon;

export const ArrowLeftIcon = ArrowLeft;
export const ArrowIcon = outline(LucideArrowUpRight);
export const TrendUpIcon = outline(LucideTrendingUp);
export const TrendDownIcon = outline(LucideTrendingDown);
export const AiIcon = Sparkles;
export const AvatarIcon = outline(LucideCircleUserRound);
export const CalendarIcon = CalendarDays;
export const CheckIcon = Check;
export const ChevronDownIcon = ChevronDown;
export const ChevronLeftIcon = ChevronLeft;
export const ChevronRightIcon = ChevronRight;
export const CircleQuestionMarkIcon = solid(IconHelpSquareRoundedFilled);
export const ClipboardIcon = outline(LucideClipboard);
export const CloudIcon = outline(LucideCloud);
export const CommentsIcon = solid(IconMessageCircleFilled);
export const CsvIcon = solid(IconTableFilled);
export const DocumentTextIcon = FileText;
export const FileExportIcon = solid(IconFileUploadFilled);
export const InfoIcon = solid(IconInfoSquareRoundedFilled);
export const IdeaIcon = BulbIcon;
export const KeyIcon = outline(LucideKeyRound);
export const ListFilterIcon = solid(IconListCheckFilled);
export const ListIcon = outline(LucideList);
export const MenuIcon = outline(LucideMenu);
export const MergeIcon = MergeFilledIcon;
export const MoveVerticalIcon = outline(LucideGripVertical);
export { StarIcon } from "@featul/ui/icons/star";
export const TickIcon = CheckCircle;
export const TrashIcon = Trash2;
export const UserFocusIcon = outline(LucideScanFace);
export const XMarkIcon = X;

// Semantic aliases share the same component, so artwork cannot drift between screens.
export const MemberIcon = AccountIcon;
export const BoardDialogIcon = BoardIcon;
export const TimezoneIcon = Clock;
export const Tags = TagIcon;

// Brand, status, and specialized controls retain their existing artwork.
export { LoaderIcon } from "@featul/ui/icons/loader";
export { GoogleIcon } from "@featul/ui/icons/google";
export { GitHubIcon } from "@featul/ui/icons/github";
export { IconAi } from "@tabler/icons-react";
export { ChangelogDraftIcon } from "@featul/ui/icons/changelog-draft";
export { ChangelogPublishedIcon } from "@featul/ui/icons/changelog-published";
export { NotraIcon } from "@featul/ui/icons/notra";
export { PinIcon } from "@featul/ui/icons/pin";
export { FeatulLogoIcon } from "@featul/ui/icons/featul-logo";
export { StarPinIcon } from "@featul/ui/icons/star-pin";
export { PinLockIcon } from "@featul/ui/icons/flag-merge";
export { StarLockIcon } from "@featul/ui/icons/flag-merge";
export { StarPinLockIcon } from "@featul/ui/icons/flag-merge";
export { default as PlannedIcon } from "@featul/ui/icons/planned";
export { default as ProgressIcon } from "@featul/ui/icons/progress";
export { default as ReviewIcon } from "@featul/ui/icons/review";
export { default as CompletedIcon } from "@featul/ui/icons/completed";
export { default as PendingIcon } from "@featul/ui/icons/pending";
export { default as ClosedIcon } from "@featul/ui/icons/closed";
export const ArrowUpDownIcon = solid(IconSortDescending2Filled);
export { DropdownIcon } from "@featul/ui/icons/dropdown";
export { DownloadIcon } from "@featul/ui/icons/download";
export { CannyIcon } from "@featul/ui/icons/canny";
export { NoltIcon } from "@featul/ui/icons/nolt";
export { ProductBoardIcon } from "@featul/ui/icons/productboard";
export { DiscordIcon } from "@featul/ui/icons/discord";
export { SlackIcon } from "@featul/ui/icons/slack";
export const DangerDeleteIcon = TrashIcon;
export const MoreIcon = MenuIcon;
export const ArrowBackIcon = solid(IconSquareRoundedArrowLeftFilled);
export const CalendarEventIcon = solid(IconCalendarEventFilled);
export const CaretDownIcon = solid(IconCaretDownFilled);
export const CaretUpIcon = solid(IconCaretUpFilled);
export const ClipboardDoneIcon = solid(IconClipboardCheckFilled);
export { WorkspaceSwitcherIcon } from "@featul/ui/icons/workspace";
export { SelectBoxIcon } from "@featul/ui/icons/select-box";

export const EmojiIcon = solid(IconMoodSmileFilled);
export const LikeIcon = solid(IconThumbUpFilled);
export const UpvoteIcon = solid(IconSquareRoundedChevronUpFilled);
export const LinkIcon = solid(IconLinkFilled);
/* Filled controls for the request bar and back links. */
export const BackIcon = solid(IconSquareRoundedChevronLeftFilled);
export const ForwardIcon = solid(IconSquareRoundedChevronRightFilled);
export const StepUpIcon = UpvoteIcon;
export const StepDownIcon = solid(IconSquareRoundedChevronDownFilled);
export const CloseSideIcon = solid(IconSquareRoundedChevronsRightFilled);
/** Closes a panel that slides out on the left, such as the inbox. */
export const CloseSideLeftIcon = solid(IconSquareRoundedChevronsLeftFilled);
export const ExpandIcon = ExpandFilledIcon;
/* Top bar history arrows and breadcrumb separators. */
export const HistoryBackIcon = ArrowBackIcon;
export const HistoryForwardIcon = solid(IconSquareRoundedArrowRightFilled);
export const CrumbSeparatorIcon = solid(IconCaretRightFilled);

/** Brand marks used by workspace sharing actions. */
export {
  IconBrandX as XBrandIcon,
  IconBrandLinkedin as LinkedInBrandIcon,
  IconBrandFacebook as FacebookBrandIcon,
  IconBrandReddit as RedditBrandIcon,
} from "@tabler/icons-react";
