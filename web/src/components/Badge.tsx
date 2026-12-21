import type { ReactNode } from 'react';

export function Badge({ kind, value, children }: { kind: string; value: string; children: ReactNode }) {
  return <span className={`badge badge-${kind} badge-${kind}-${value}`}>{children}</span>;
}
