/**
 * Cropmark icon set.
 * 24×24 grid, 2px strokes, square caps, mitred joins. Paths only so any
 * renderer (Lit, Astro, plain SVG) can draw the exact same marks.
 */
export const ICON_PATHS = {
  'arrow-right': ['M3 12h17M13 5l7 7-7 7'],
  'arrow-up-right': ['M6 18 18 6M8 6h10v10'],
  'arrow-down': ['M12 3v17M5 13l7 7 7-7'],
  check: ['M4 12.5 9.5 18 20 6.5'],
  x: ['M5 5l14 14M19 5 5 19'],
  plus: ['M12 4v16M4 12h16'],
  minus: ['M4 12h16'],
  'chevron-down': ['M5 9l7 7 7-7'],
  'chevron-right': ['M9 5l7 7-7 7'],
  'chevron-left': ['M15 5l-7 7 7 7'],
  'chevron-up': ['M5 15l7-7 7 7'],
  copy: ['M8 8h12v12H8z', 'M16 8V4H4v12h4'],
  menu: ['M3 6h18M3 12h18M3 18h18'],
  search: ['M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z', 'M15.5 15.5 21 21'],
  info: ['M3 3h18v18H3z', 'M12 10v8M12 6.5v.01'],
  warning: ['M12 3 22 20H2L12 3z', 'M12 9v5M12 17v.01'],
  alert: ['M3 3h18v18H3z', 'M8 8l8 8M16 8l-8 8'],
  external: ['M9 5H5v14h14v-4', 'M13 5h6v6M19 5 11 13'],
  sun: ['M8 8h8v8H8z', 'M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2'],
  moon: ['M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5z'],
  code: ['M8 7 3 12l5 5M16 7l5 5-5 5M14 4l-4 16'],
  sliders: ['M4 8h9M17 8h3M4 16h3M11 16h9', 'M15 5v6M9 13v6'],
  grid: ['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  type: ['M4 6V4h16v2M12 4v16M8 20h8'],
  filter: ['M3 5h18l-7 8v6l-4-2v-4L3 5z'],
  download: ['M12 3v13M6 11l6 6 6-6M4 21h16'],
  terminal: ['M3 4h18v16H3z', 'M7 9l3 3-3 3M13 15h4'],
  layers: ['M12 3 3 8l9 5 9-5-9-5z', 'M3 12l9 5 9-5M3 16l9 5 9-5'],
  rotate: ['M4 4v6h6', 'M20 20v-6h-6', 'M20 10a8 8 0 0 0-14.2-3.6L4 8', 'M4 14a8 8 0 0 0 14.2 3.6L20 16'],
  'calendar': ['M4 5h16v15H4z', 'M4 9h16', 'M8 3v4M16 3v4'],
  clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7v5l3 2'],
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof ICON_PATHS;

export const ICON_NAMES = Object.keys(ICON_PATHS) as IconName[];
