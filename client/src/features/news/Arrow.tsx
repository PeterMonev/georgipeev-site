/** Drawn and not typed: the site's fonts have no arrows, and a borrowed one never fits. */
export function Arrow({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" width="1em" height="1em" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M3 16h25M18 6l10 10-10 10" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
