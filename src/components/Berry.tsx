/** Icône de la monnaie du site. */
export function Berry({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden>
      <path d="M12 8c5 0 8.5 3 8.5 7.5S16.5 22.5 12 22.5 3.5 20 3.5 15.5 7 8 12 8z" fill="#4a6fd0" />
      <path d="M12 9.5 9.5 6.5 5.5 7l2-3.5L12 5l4.5-1.5 2 3.5-4-.5z" fill="#3f9a55" />
      <circle cx="8.5" cy="14" r="1.7" fill="#fff" opacity=".75" />
    </svg>
  );
}
