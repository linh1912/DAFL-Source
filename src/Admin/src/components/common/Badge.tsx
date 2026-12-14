import React from 'react';

export type BadgeTone = 'yellow' | 'blue' | 'green' | 'red' | 'gray' | 'orange';

export function Badge({
  tone,
  children,
  testid,
}: {
  tone: BadgeTone;
  children: React.ReactNode;
  testid?: string;
}) {
  return (
    <span className={`sa-badge sa-badge--${tone}`} data-testid={testid}>
      {children}
    </span>
  );
}
