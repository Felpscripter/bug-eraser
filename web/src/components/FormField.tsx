import type { ReactNode } from 'react';

export function FormField({ label, children, span }: { label: string; children: ReactNode; span?: boolean }) {
  return (
    <label className={`field${span ? ' field-span' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}
