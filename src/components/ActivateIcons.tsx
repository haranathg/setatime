import type { ActivateKey } from '../types';

// One set of line icons for the Activate menu, drawn to the same grid and
// stroke so the rows read as a family. They replace emoji, which each
// arrive in a different style depending on the platform's font.

type IconName = ActivateKey | 'shuffle' | 'sliders' | 'chevron';

const PATHS: Record<IconName, React.ReactNode> = {
  // a seedling: stem and two leaves
  stuck: (
    <>
      <path d="M12 21v-9" />
      <path d="M12 14c0-3.2-2.4-5.5-6.5-5.5C5.5 12 8 14 12 14z" />
      <path d="M12 11.5c0-3.4 2.2-6 6.5-6.5.3 4.2-2.2 6.5-6.5 6.5z" />
    </>
  ),
  // play
  start: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 8.5l5.5 3.5-5.5 3.5z" />
    </>
  ),
  // target
  knockOne: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  // a stack of cards
  triage: (
    <>
      <rect x="4" y="8" width="13" height="12" rx="2" />
      <path d="M8 4.5h10a2 2 0 0 1 2 2V16" />
    </>
  ),
  // clipboard note
  reflect: (
    <>
      <rect x="5" y="4.5" width="14" height="16" rx="2" />
      <path d="M9.5 3h5v3h-5z" />
      <path d="M9 11.5h6M9 15.5h4" />
    </>
  ),
  // a line heading up
  predict: (
    <>
      <path d="M4 17.5l5-6 4 3.5 7-8.5" />
      <path d="M15.5 6.5H20V11" />
    </>
  ),
  // a small tree of nodes
  maps: (
    <>
      <circle cx="12" cy="5" r="2" />
      <circle cx="6" cy="19" r="2" />
      <circle cx="18" cy="19" r="2" />
      <path d="M12 7v5M6 17v-5h12v5" />
    </>
  ),
  // compass
  sort: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  // waves
  breathe: (
    <>
      <path d="M3 9.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
      <path d="M3 15.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
    </>
  ),
  shuffle: (
    <>
      <path d="M4 7h3c5 0 5 10 10 10h3" />
      <path d="M4 17h3c1.4 0 2.4-.8 3.3-2M13.7 9c.9-1.200 1.900-2 3.300-2h3" />
      <path d="M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 8h8M16 8h4M4 16h4M12 16h8" />
      <circle cx="14" cy="8" r="2" />
      <circle cx="10" cy="16" r="2" />
    </>
  ),
  chevron: <path d="M9 6l6 6-6 6" />,
};

export default function ActivateIcon({
  name,
  size = 20,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
