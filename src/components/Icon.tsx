import type { ReactNode } from 'react'
import styles from './Icon.module.css'

/** The soft inner fill that gives the icons their duotone look (the same color, faint). */
const DUO = { fill: 'currentColor', fillOpacity: 0.22 } as const

/*
 * The app's own icons, drawn for it (no icon package): 24×24, bold rounded strokes in the
 * text color, with a faint duotone fill. Add one here when a page needs it.
 */
const ICONS = {
  gate: (
    <>
      <path d="M4.5 21V10.5a7.5 7.5 0 0 1 15 0V21z" {...DUO} />
      <path d="M4.5 21V10.5a7.5 7.5 0 0 1 15 0V21" />
      <path d="M3 21h18M9.5 21v-8M14.5 21v-8M9.5 13h5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" {...DUO} />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.4c2.1.8 3.5 2.9 3.5 5.6" />
    </>
  ),
  applications: (
    <>
      <rect x="3" y="3" width="7.5" height="7.5" rx="2.2" {...DUO} />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="2.2" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="2.2" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2.2" {...DUO} />
    </>
  ),
  waiting: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  back: <path d="M19.5 12h-15M10.5 6l-6 6 6 6" />,
  logout: (
    <>
      <path d="M14 3.5h3.5a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1-2.5 2.5H14" {...DUO} />
      <path d="M14 3.5h3.5a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1-2.5 2.5H14" />
      <path d="M9.5 16.5 5 12l4.5-4.5M5 12h10.5" />
    </>
  ),
  plus: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" {...DUO} />
      <path d="m15.5 15.5 5 5" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4.2L19 9.2a2.9 2.9 0 0 0-4.2-4.2L4 15.8z" {...DUO} />
      <path d="M13.5 6.5l4 4M4 20h4.2L19 9.2a2.9 2.9 0 0 0-4.2-4.2L4 15.8z" />
    </>
  ),
  save: <path d="m4.5 12.5 4.8 4.8L19.5 7" />,
  trash: (
    <>
      <path d="M6 7.5l1 12a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5l1-12z" {...DUO} />
      <path d="M3.5 7.5h17M9 7.5V4.5h6v3M6 7.5l1 12a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5l1-12M10 11.5v5M14 11.5v5" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" {...DUO} />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <path d="M12 14.5v2.5" />
    </>
  ),
  power: (
    <>
      <path d="M12 3v8.5" />
      <path d="M7 6.3a8 8 0 1 0 10 0" />
    </>
  ),
  alert: (
    <>
      <path
        d="M10.3 4.2 2.6 17.6A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-2.9L13.7 4.2a2 2 0 0 0-3.4 0z"
        {...DUO}
      />
      <path d="M12 9.5v4M12 17h.01" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <path d="m8 12.3 2.8 2.8L16 9.8" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <path d="M12 11v5.5M12 7.5h.01" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" {...DUO} />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" {...DUO} />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof ICONS

type IconProps = {
  name: IconName
  /** Pixels; the default fits next to body text. */
  size?: number
}

/** One of the app's icons; decorative, so the text next to it says what it means. */
export function Icon({ name, size = 18 }: IconProps) {
  return (
    <svg
      className={styles.icon}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  )
}
