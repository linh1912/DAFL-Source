import React from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({
  title,
  desc,
  action,
  testid,
}: {
  title: string;
  desc?: string;
  action?: React.ReactNode;
  testid?: string;
}) {
  return (
    <div className="sa-empty-state" data-testid={testid ?? 'empty-state'}>
      <span className="sa-empty-state-icon" aria-hidden="true">
        <Inbox size={24} strokeWidth={1.8} />
      </span>
      <p className="sa-empty-state-title">{title}</p>
      {desc && <p className="sa-empty-state-desc">{desc}</p>}
      {action && <div className="sa-empty-state-action">{action}</div>}
    </div>
  );
}
