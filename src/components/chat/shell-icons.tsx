import type { SVGProps } from "react";

/** Stroke icons (20px grid) for the chat shell: pins, export, links, shortcuts. All decorative. */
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

export const PinIcon = () => (
  <Icon>
    <path d="M7.5 3.5h5l-.8 4.2 2.8 2.8v1.2h-9v-1.2l2.8-2.8-.8-4.2Z" />
    <path d="M10 11.7v4.8" />
  </Icon>
);

export const UnpinIcon = () => (
  <Icon>
    <path d="M7.5 3.5h5l-.8 4.2 2.8 2.8v1.2h-9v-1.2l2.8-2.8-.8-4.2Z" />
    <path d="M10 11.7v4.8M3.5 3.5l13 13" />
  </Icon>
);

export const DownloadIcon = () => (
  <Icon>
    <path d="M10 3.5v9M6.5 9l3.5 3.5L13.5 9M4 15.5h12" />
  </Icon>
);

export const LinkIcon = () => (
  <Icon>
    <path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.9.9" />
    <path d="M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.9-.9" />
  </Icon>
);

export const KeyboardIcon = () => (
  <Icon>
    <rect x="2.5" y="5" width="15" height="10" rx="2" />
    <path d="M5.5 8h.01M8.5 8h.01M11.5 8h.01M14.5 8h.01M5.5 11h.01M14.5 11h.01M8 11.8h4" />
  </Icon>
);

export const UploadIcon = () => (
  <Icon>
    <path d="M10 13V4M6.5 7.5 10 4l3.5 3.5M4 13v1.5a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V13" />
  </Icon>
);
