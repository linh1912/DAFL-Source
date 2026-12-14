import React from 'react';

export function EntityBreadcrumb({
  root,
  current,
  onBackToList,
}: {
  root: string;
  current: string;
  onBackToList: () => void;
}) {
  void onBackToList;
  return (
    <nav className="sa-breadcrumb" aria-label="Breadcrumb" data-testid="admin-entity-breadcrumb">
      <span className="sa-breadcrumb-link">{root}</span>
      <span aria-hidden="true">&gt;</span>
      <span aria-current="page">{current}</span>
    </nav>
  );
}
