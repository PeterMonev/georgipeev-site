/**
 * Every sign the admin uses, drawn here: one line weight, one box, and the
 * colour of whatever text stands beside it. No icon font and no request.
 */
const drawings = {
  // A record: the admin's own first page.
  home: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M12 6.2a5.8 5.8 0 0 1 5.8 5.8" />
    </>
  ),
  concerts: (
    <>
      <path d="M3.5 8.5v-2h17v2.6a2.9 2.9 0 0 0 0 5.8v2.6h-17v-2.6a2.9 2.9 0 0 0 0-5.8Z" />
      <path d="M14.5 6.5v2M14.5 11v2M14.5 15.5v2" />
    </>
  ),
  songs: (
    <>
      <path d="M9 17.5V6l10-2v11.5" />
      <ellipse cx="6.6" cy="17.5" rx="2.4" ry="2" />
      <ellipse cx="16.6" cy="15.5" rx="2.4" ry="2" />
    </>
  ),
  // A page with a picture on it and lines of text.
  pages: (
    <>
      <rect x="4.5" y="3.5" width="15" height="17" rx="2" />
      <path d="M8 7.5h8v4.5H8ZM8 15h8M8 17.6h5" />
    </>
  ),
  photos: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.6" />
      <path d="m4 17 4.8-4.2 3.4 2.8 3.8-4.4 4.3 4.6" />
    </>
  ),
  news: (
    <>
      <path d="M4 5.5h12.5v13H6a2 2 0 0 1-2-2Z" />
      <path d="M16.5 9.5H20v7a2 2 0 0 1-2 2h-1.5M7 9h6.5M7 12.2h6.5M7 15.4h4" />
    </>
  ),
  enquiries: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4.5 7.5 7.5 5.7 7.5-5.7" />
    </>
  ),
  about: (
    <>
      <circle cx="12" cy="8.5" r="3.7" />
      <path d="M4.8 19.5c.8-3.7 3.7-5.7 7.2-5.7s6.4 2 7.2 5.7" />
    </>
  ),
  password: (
    <>
      <circle cx="8.2" cy="15.8" r="4" />
      <path d="m11 13 8-8M16 8l2.7 2.7M13.4 10.6l1.7 1.7" />
    </>
  ),
  leave: (
    <>
      <path d="M13.5 4.5H6a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 6 19.5h7.5" />
      <path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5" />
    </>
  ),
  out: <path d="M8 16 17 7M9.5 7H17v7.5" />,
  more: (
    <>
      <circle cx="5.5" cy="12" r="1.1" />
      <circle cx="12" cy="12" r="1.1" />
      <circle cx="18.5" cy="12" r="1.1" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6" />
      <path d="m15.3 15.3 4.7 4.7" />
    </>
  ),
  trash: <path d="M4.5 7h15M9 7V4.5h6V7M6.5 7l.8 12.5h9.4L17.5 7M10.2 10.5v5.5M13.8 10.5v5.5" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </>
  ),
  edit: <path d="m5 19 .9-3.9L16.4 4.6a1.6 1.6 0 0 1 2.3 0l.7.7a1.6 1.6 0 0 1 0 2.3L8.9 18.1ZM14.5 6.5l3 3" />,
  eye: (
    <>
      <path d="M2.8 12S6 6 12 6s9.2 6 9.2 6S18 18 12 18s-9.2-6-9.2-6Z" />
      <circle cx="12" cy="12" r="2.7" />
    </>
  ),
  hidden: (
    <path d="M4 4l16 16M9.7 6.3A9 9 0 0 1 12 6c6 0 9.2 6 9.2 6a16 16 0 0 1-3 3.6M14.5 17.7A9 9 0 0 1 12 18c-6 0-9.2-6-9.2-6a16 16 0 0 1 3.7-4.2M10.2 10.2a2.7 2.7 0 0 0 3.7 3.7" />
  ),
  grip: (
    <>
      <circle cx="9" cy="6" r="1.1" />
      <circle cx="15" cy="6" r="1.1" />
      <circle cx="9" cy="12" r="1.1" />
      <circle cx="15" cy="12" r="1.1" />
      <circle cx="9" cy="18" r="1.1" />
      <circle cx="15" cy="18" r="1.1" />
    </>
  ),
  left: <path d="M19 12H5M11 6l-6 6 6 6" />,
  right: <path d="M5 12h14M13 6l6 6-6 6" />,
  up: <path d="M12 19V5M6 11l6-6 6 6" />,
  down: <path d="M12 5v14M6 13l6 6 6-6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  phone: (
    <path d="M7.8 4.5 5 5.3c-.6 7.4 6.3 14.3 13.7 13.7l.8-2.8-4-2.4-1.8 1.6c-2-.9-4-2.9-4.9-4.9l1.6-1.8Z" />
  ),
  reply: <path d="M9.5 6 4 11.5 9.5 17M4.5 11.5H14c3.6 0 6 2.3 6 6.5" />,
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  upload: <path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9M4.5 15v3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3" />,
  warning: <path d="M12 4.5 3.5 19h17ZM12 10v4.2M12 16.6v.2" />,
};

export type IconName = keyof typeof drawings;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      // The word beside it, or the label of the button around it, says it.
      aria-hidden="true"
      focusable="false"
    >
      {drawings[name]}
    </svg>
  );
}
