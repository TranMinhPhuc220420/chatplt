import type { SVGProps } from "react";

/** Small stroke icons (20px grid) shared by the chat UI. All decorative. */
function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5 shrink-0"
      {...props}
    >
      {children}
    </svg>
  );
}

export const PlusIcon = () => (
  <Icon>
    <path d="M10 4v12M4 10h12" />
  </Icon>
);

export const NewChatIcon = () => (
  <Icon>
    <path d="M9 3.5H5.5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V11" />
    <path d="m14.2 3.3 2.5 2.5L10 12.5l-3 .5.5-3 6.7-6.7Z" />
  </Icon>
);

export const SidebarIcon = () => (
  <Icon>
    <rect x="3" y="4" width="14" height="12" rx="2.5" />
    <path d="M8 4v12" />
  </Icon>
);

export const ArrowUpIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M10 16V4M5 9l5-5 5 5" />
  </Icon>
);

export const ArrowDownIcon = () => (
  <Icon strokeWidth={1.8}>
    <path d="M10 4v12M5 11l5 5 5-5" />
  </Icon>
);

export const ArrowLeftIcon = () => (
  <Icon>
    <path d="M16 10H4M9 5l-5 5 5 5" />
  </Icon>
);

export const StopIcon = () => (
  <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0" fill="currentColor">
    <rect x="5" y="5" width="10" height="10" rx="2" />
  </svg>
);

export const PaperclipIcon = () => (
  <Icon>
    <path d="m15.5 9.5-5.6 5.6a3.5 3.5 0 0 1-5-5l6-6a2.3 2.3 0 0 1 3.3 3.3l-6 6a1.2 1.2 0 0 1-1.7-1.7L12 6.2" />
  </Icon>
);

export const CopyIcon = () => (
  <Icon className="size-4 shrink-0">
    <rect x="7" y="7" width="9.5" height="9.5" rx="2" />
    <path d="M13 7V5.5a2 2 0 0 0-2-2H5.5a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2H7" />
  </Icon>
);

export const CheckIcon = () => (
  <Icon className="size-4 shrink-0">
    <path d="m4.5 10.5 3.5 3.5 7.5-8" />
  </Icon>
);

export const RefreshIcon = () => (
  <Icon className="size-4 shrink-0">
    <path d="M16 10a6 6 0 1 1-1.8-4.3M16 3.5V7h-3.5" />
  </Icon>
);

export const MoreIcon = () => (
  <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0" fill="currentColor">
    <circle cx="4.5" cy="10" r="1.5" />
    <circle cx="10" cy="10" r="1.5" />
    <circle cx="15.5" cy="10" r="1.5" />
  </svg>
);

export const PencilIcon = () => (
  <Icon className="size-4 shrink-0">
    <path d="m13.5 3.5 3 3L7 16H4v-3l9.5-9.5Z" />
  </Icon>
);

export const TrashIcon = () => (
  <Icon className="size-4 shrink-0">
    <path d="M3.5 5.5h13M8 5.5V4h4v1.5M5 5.5l.8 10a1.5 1.5 0 0 0 1.5 1.5h5.4a1.5 1.5 0 0 0 1.5-1.5l.8-10" />
  </Icon>
);

export const DocIcon = () => (
  <Icon className="size-4 shrink-0">
    <path d="M11.5 2.5H6a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 6 17.5h8a1.5 1.5 0 0 0 1.5-1.5V6.5l-4-4Z" />
    <path d="M11.5 2.5v4h4" />
  </Icon>
);

export const GlobeIcon = () => (
  <Icon className="size-4 shrink-0">
    <circle cx="10" cy="10" r="7" />
    <path d="M3 10h14M10 3c2 2.2 2.8 4.5 2.8 7s-.8 4.8-2.8 7c-2-2.2-2.8-4.5-2.8-7S8 5.2 10 3Z" />
  </Icon>
);

export const CloseIcon = () => (
  <Icon className="size-4 shrink-0">
    <path d="m5 5 10 10M15 5 5 15" />
  </Icon>
);

export const Spinner = () => (
  <svg aria-hidden viewBox="0 0 20 20" className="size-4 shrink-0 animate-spin">
    <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeOpacity={0.2} strokeWidth={2} />
    <path d="M17 10a7 7 0 0 0-7-7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
  </svg>
);

export const SearchIcon = () => (
  <Icon className="size-4 shrink-0">
    <circle cx="8.75" cy="8.75" r="5.25" />
    <path d="m12.75 12.75 3.75 3.75" />
  </Icon>
);

/** Thumbs for answer feedback; `filled` marks the chosen one. */
export const ThumbUpIcon = ({ filled = false }: { filled?: boolean }) => (
  <Icon fill={filled ? "currentColor" : "none"}>
    <path d="M6.5 8.5v8h-2a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h2Zm0 0 3-5.5a1.8 1.8 0 0 1 2.4 2L11.3 8h3.9a1.8 1.8 0 0 1 1.8 2.1l-1 5a1.8 1.8 0 0 1-1.8 1.4H6.5" />
  </Icon>
);

export const ThumbDownIcon = ({ filled = false }: { filled?: boolean }) => (
  <Icon fill={filled ? "currentColor" : "none"}>
    <path d="M13.5 11.5v-8h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2Zm0 0-3 5.5a1.8 1.8 0 0 1-2.4-2l.6-3H4.8A1.8 1.8 0 0 1 3 9.9l1-5a1.8 1.8 0 0 1 1.8-1.4h7.7" />
  </Icon>
);
