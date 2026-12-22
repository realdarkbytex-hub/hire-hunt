/**
 * Route transition (Design 1 spec): 340ms fade + 10px rise on every
 * navigation. Templates remount per segment, so the CSS animation replays;
 * fill-mode backwards leaves no transform behind (no layout shift, fixed
 * children unaffected once it ends). Disabled under prefers-reduced-motion
 * in globals.css.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="hh-page-enter">{children}</div>;
}
