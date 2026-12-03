import type { ReactNode, SVGProps } from 'react';
import type { IconName } from '../dashboard-data';

export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    track: (
      <>
        <path d="M4 18c3-8 7-11 16-14" />
        <circle cx="4" cy="18" r="2" fill="currentColor" />
        <circle cx="12" cy="13" r="2" fill="currentColor" />
        <circle cx="20" cy="4" r="2" fill="currentColor" />
      </>
    ),
    tower: <path d="M5 21V8h14v13M5 8V5h3v3M11 8V5h3v3M17 8V5h2v3M10 21v-5a2 2 0 0 1 4 0v5" />,
    tutor: (
      <>
        <path d="M21 11.5a8 8 0 0 1-8 8H9l-6 2 2-5a8 8 0 1 1 16-5z" />
        <circle cx="9" cy="12" r=".8" fill="currentColor" />
        <circle cx="12" cy="12" r=".8" fill="currentColor" />
        <circle cx="15" cy="12" r=".8" fill="currentColor" />
      </>
    ),
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    check: <path d="M20 6L9 17l-5-5" />,
    code: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M10 9l-3 3 3 3M14 9l3 3-3 3" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M8 3v4M16 3v4M3 10h18" />
      </>
    ),
    medal: (
      <>
        <circle cx="12" cy="8" r="5" />
        <path d="M8.5 12l-2 9 5.5-3 5.5 3-2-9" />
        <path d="M12 6v4M10 8h4" />
      </>
    ),
    brain: (
      <>
        <path d="M9.5 4.5A3.5 3.5 0 0 0 6 8v1a3 3 0 0 0-1 5.8A3.5 3.5 0 0 0 9.5 19H12V4.5z" />
        <path d="M14.5 4.5A3.5 3.5 0 0 1 18 8v1a3 3 0 0 1 1 5.8A3.5 3.5 0 0 1 14.5 19H12V4.5z" />
        <path d="M8 10h4M12 14h4M8 15h4M12 7h4" />
      </>
    ),
    chat: (
      <>
        <path d="M21 11.5a8 8 0 0 1-8 8H9l-6 2 2-5a8 8 0 1 1 16-5z" />
        <path d="M8 12h.01M12 12h.01M16 12h.01" />
      </>
    ),
    shield: (
      <>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
    layers: <path d="M12 2l9 5-9 5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="M18 6L6 18M6 6l12 12" />,
    sparkles: <path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7L12 3z" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    flame: (
      <path d="M12 21c3.8 0 6.5-2.6 6.5-6.2 0-2.6-1.4-4.8-4-7.3.2 2.4-1 3.7-2.2 4.5.2-3.3-1.6-5.8-4.3-8 .4 3.4-2.5 6-1.7 10.6.6 3.7 3 6.4 5.7 6.4z" />
    ),
  };

  return (
    <svg
      aria-hidden="true"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
