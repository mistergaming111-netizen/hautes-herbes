import type { ReactNode } from 'react';

/** Titre des pages annexes, posé directement sur le ciel. */
export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-8 max-w-2xl">
      <h1 className="hh-title text-4xl sm:text-6xl">{title}</h1>
      {children && <div className="mt-3 text-base text-ink-2 sm:text-lg">{children}</div>}
    </header>
  );
}

export function Bar({ ratio, className = '' }: { ratio: number; className?: string }) {
  return (
    <div className={`h-3 overflow-hidden rounded-full bg-paper-tint ${className}`}>
      <div className="h-full rounded-full bg-leaf transition-[width] duration-700" style={{ width: `${Math.min(100, ratio * 100)}%` }} />
    </div>
  );
}
