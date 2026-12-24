/** Trois brins d'herbe devant un soleil. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="shrink-0">
      <circle cx="31" cy="17" r="11" fill="rgb(var(--sun))" />
      <path d="M14 46C14 34 10 25 3 20c11 1 17 11 17 26z" fill="rgb(var(--grass-1))" />
      <path d="M22 46C21 28 23 14 32 4c-2 14 2 25 0 42z" fill="rgb(var(--grass-2))" />
      <path d="M34 46c0-11 4-19 12-24-5 9-4 15-5 24z" fill="rgb(var(--grass-1))" />
    </svg>
  );
}
