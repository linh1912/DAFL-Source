import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  testid,
  onPage,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  testid: string;
  onPage: (page: number) => void;
}) {
  const safeTotalPages = Math.max(totalPages, total > 0 ? 1 : 0);
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="sa-pager" data-testid={testid}>
      <span className="sa-pager-info">
        Hiển thị {from}–{to} / {total} kết quả
      </span>
      <span className="sa-pager-btns">
        <button
          type="button"
          className="sa-pager-btn"
          data-testid={`${testid}-prev`}
          aria-label="Trang trước"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft size={16} strokeWidth={2} />
        </button>
        <span className="sa-pager-range" data-testid={`${testid}-range`}>
          Trang {page} / {safeTotalPages}
        </span>
        <button
          type="button"
          className="sa-pager-btn"
          data-testid={`${testid}-next`}
          aria-label="Trang sau"
          disabled={page >= safeTotalPages || safeTotalPages === 0}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight size={16} strokeWidth={2} />
        </button>
      </span>
    </div>
  );
}
