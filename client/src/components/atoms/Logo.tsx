/**
 * The logo: a suitcase stamped with a rocket. Its colours come from the theme (globals.css).
 */
export function Logo({ size = 28, markOnly }: { size?: number; markOnly?: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5">
      <svg
        viewBox="8 15 184 184"
        width={size}
        height={size}
        role={markOnly ? 'img' : undefined}
        aria-label={markOnly ? 'JumpJob' : undefined}
        aria-hidden={markOnly ? undefined : true}
      >
        <path d="M70 58V46a16 16 0 0 1 16-16h28a16 16 0 0 1 16 16v12" fill="none" stroke="var(--logo-case)" strokeWidth="13" />
        <rect x="14" y="54" width="172" height="130" rx="24" fill="var(--logo-case)" />
        <path d="M40 46h16v26H40zM144 46h16v26h-16z" fill="var(--accent)" stroke="var(--accent)" strokeWidth="5" strokeLinejoin="round" />
        <g transform="translate(98 124) rotate(45) scale(1.06)" fill="var(--logo-rocket)">
          <path d="M0-46C17-32 23-8 15 26h-30C-23-8-17-32 0-46Z" />
          <path d="M-17 2-31 34l18-9ZM17 2l14 32-18-9Z" stroke="var(--logo-rocket)" strokeWidth="3" strokeLinejoin="round" />
          <circle cy="-12" r="8" fill="var(--logo-case)" />
          <path d="M-9 31C-8 40-3 46 0 52c3-6 8-12 9-21Z" fill="var(--accent)" />
        </g>
      </svg>
      {!markOnly && (
        <span className="text-base font-semibold tracking-tight whitespace-nowrap">JumpJob</span>
      )}
    </span>
  );
}
