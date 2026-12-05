import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  illustration?: "search" | "leaf" | "reports" | "sparkle";
}

const illustrations: Record<string, ReactNode> = {
  search: (
    <svg viewBox="0 0 200 160" className="w-40 h-32 mx-auto" fill="none" aria-hidden>
      <ellipse cx="100" cy="140" rx="70" ry="6" className="fill-muted" />
      <circle cx="85" cy="70" r="38" className="stroke-primary" strokeWidth="4" />
      <circle cx="85" cy="70" r="28" className="fill-secondary/60" />
      <line x1="115" y1="100" x2="145" y2="130" className="stroke-primary" strokeWidth="6" strokeLinecap="round" />
      <path d="M70 70 q15 -15 30 0" className="stroke-primary" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="78" cy="62" r="2.5" className="fill-primary" />
      <circle cx="92" cy="62" r="2.5" className="fill-primary" />
    </svg>
  ),
  leaf: (
    <svg viewBox="0 0 200 160" className="w-40 h-32 mx-auto" fill="none" aria-hidden>
      <ellipse cx="100" cy="140" rx="60" ry="5" className="fill-muted" />
      <path d="M100 30 C140 50 150 100 100 130 C50 100 60 50 100 30 Z" className="fill-secondary stroke-primary" strokeWidth="3" />
      <path d="M100 35 L100 125" className="stroke-primary" strokeWidth="2" />
      <path d="M100 60 L80 75 M100 75 L75 95 M100 90 L80 105 M100 60 L120 75 M100 75 L125 95 M100 90 L120 105" className="stroke-primary/60" strokeWidth="1.5" />
    </svg>
  ),
  reports: (
    <svg viewBox="0 0 200 160" className="w-40 h-32 mx-auto" fill="none" aria-hidden>
      <ellipse cx="100" cy="145" rx="60" ry="5" className="fill-muted" />
      <rect x="55" y="35" width="90" height="100" rx="8" className="fill-card stroke-primary" strokeWidth="3" />
      <line x1="70" y1="60" x2="130" y2="60" className="stroke-primary/40" strokeWidth="3" strokeLinecap="round" />
      <line x1="70" y1="78" x2="120" y2="78" className="stroke-primary/40" strokeWidth="3" strokeLinecap="round" />
      <line x1="70" y1="96" x2="125" y2="96" className="stroke-primary/40" strokeWidth="3" strokeLinecap="round" />
      <circle cx="145" cy="40" r="14" className="fill-accent" />
      <path d="M140 40 L144 44 L150 36" className="stroke-accent-foreground" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  ),
  sparkle: (
    <svg viewBox="0 0 200 160" className="w-40 h-32 mx-auto" fill="none" aria-hidden>
      <ellipse cx="100" cy="140" rx="60" ry="5" className="fill-muted" />
      <path d="M100 40 L108 72 L140 80 L108 88 L100 120 L92 88 L60 80 L92 72 Z" className="fill-secondary stroke-primary" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="50" cy="50" r="3" className="fill-accent" />
      <circle cx="155" cy="55" r="2.5" className="fill-primary" />
      <circle cx="160" cy="110" r="3" className="fill-accent" />
      <circle cx="45" cy="115" r="2" className="fill-primary" />
    </svg>
  ),
};

export function EmptyState({ icon, title, description, action, illustration }: EmptyStateProps) {
  return (
    <div className="bg-muted/30 rounded-2xl border border-dashed border-border p-12 text-center animate-fade-in">
      {illustration ? illustrations[illustration] : icon ? <div className="text-5xl mb-3">{icon}</div> : null}
      <h3 className="font-display text-xl mt-4">{title}</h3>
      {description && <p className="text-muted-foreground mt-1 max-w-sm mx-auto text-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
