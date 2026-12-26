// Screen sizes in rem. No DOM here, so vite.config.ts can import it.
// Keep in step with the --breakpoint-* tokens in src/index.css (a test checks).
export const BREAKPOINTS = { xs: 30, md: 48, lg: 64 } as const;

export const PHONE_QUERY = `(width < ${BREAKPOINTS.xs}rem)`;
export const TABLET_QUERY = `(width >= ${BREAKPOINTS.md}rem)`;
export const WIDE_QUERY = `(width >= ${BREAKPOINTS.lg}rem)`;
export const NARROW_QUERY = `(width < ${BREAKPOINTS.lg}rem)`;
// Desktop = wide AND a mouse/trackpad. A wide touch screen (iPad landscape) is a tablet.
export const DESKTOP_QUERY = `${WIDE_QUERY} and (pointer: fine)`;
