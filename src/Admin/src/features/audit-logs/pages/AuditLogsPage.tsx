import React from 'react';
import { Copy } from 'lucide-react';
import { PageToolbar } from '../../../components/common/PageToolbar';
import { EmptyState } from '../../../components/common/EmptyState';
import { Pagination } from '../../../components/common/Pagination';
import { Badge } from '../../../components/common/Badge';
import { DateCell, TableSkeleton } from '../../../components/common/AdminUiPrimitives';
import { auditActionTone, PAGE_SIZE } from '../../../utils/adminFormatters';
import type { AuditLog } from '../../../utils/adminTypes';

export function AuditLogsPage({
  filteredAudit,
  auditPaging,
  auditLoading,
  auditError,
  auditSearch,
  setAuditSearch,
  auditDateFromInput,
  setAuditDateFromInput,
  auditDateToInput,
  setAuditDateToInput,
  auditDateFrom,
  setAuditDateFrom,
  auditDateTo,
  setAuditDateTo,
  setAuditPage,
  resetAudit,
}: {
  filteredAudit: AuditLog[];
  auditPaging: { totalPages: number; safePage: number; paged: AuditLog[] };
  auditLoading: boolean;
  auditError: string | null;
  auditSearch: string;
  setAuditSearch: (v: string) => void;
  auditDateFromInput: string;
  setAuditDateFromInput: (v: string) => void;
  auditDateToInput: string;
  setAuditDateToInput: (v: string) => void;
  auditDateFrom: string;
  setAuditDateFrom: (v: string) => void;
  auditDateTo: string;
  setAuditDateTo: (v: string) => void;
  setAuditPage: (p: number) => void;
  resetAudit: () => void;
}) {
  return (
    <section className="sa-list-section">
      <div className="sa-list-card">
        <PageToolbar
          testidPrefix="logs"
          searchValue={auditSearch}
          onSearchChange={setAuditSearch}
          searchPlaceholder="Tìm người thực hiện, hành động..."
          onReset={resetAudit}
          filters={(
            <>
              <input type="date" className="sa-input sa-filter-date" value={auditDateFromInput} onChange={e => { setAuditDateFromInput(e.target.value); setAuditDateFrom(e.target.value); }} aria-label="Từ ngày" data-testid="admin-log-date-from" />
              <input type="date" className="sa-input sa-filter-date" value={auditDateToInput} onChange={e => { setAuditDateToInput(e.target.value); setAuditDateTo(e.target.value); }} aria-label="Đến ngày" data-testid="admin-log-date-to" />
            </>
          )}
        />
        {auditLoading ? (
          <TableSkeleton />
        ) : auditError ? (
          <p className="sa-error">{auditError}</p>
        ) : filteredAudit.length === 0 ? (
          <EmptyState
            title={auditSearch.trim() || auditDateFrom || auditDateTo ? 'Không tìm thấy nhật ký' : 'Chưa có nhật ký nào'}
            desc={auditSearch.trim() || auditDateFrom || auditDateTo ? 'Thử đổi từ khóa hoặc khoảng ngày khác.' : 'Thao tác quản trị sẽ được ghi lại tại đây.'}
          />
        ) : (
          <div className="sa-table-wrap">
            <table>
              <thead><tr><th>STT</th><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Đối tượng</th></tr></thead>
              <tbody>
                {auditPaging.paged.map((a, idx) => (
                  <tr key={a.id}>
                    <td>{(auditPaging.safePage - 1) * PAGE_SIZE + idx + 1}</td>
                    <td><DateCell value={a.createdAt} /></td>
                    <td>{a.actorEmail}</td>
                    <td>
                      {/DELETE/i.test(a.action) ? (
                        <span className="sa-badge sa-badge--darkred">{a.action}</span>
                      ) : (
                        <Badge tone={auditActionTone(a.action)}>{a.action}</Badge>
                      )}
                    </td>
                    <td>
                      {a.entityType ?? '—'}
                      {a.entityId ? (
                        <span className="sa-entity-id">
                          {' '}({String(a.entityId).slice(0, 8)}…)
                          <button
                            type="button"
                            className="sa-copy-btn"
                            title="Sao chép ID đối tượng"
                            aria-label={`Sao chép ID ${a.entityId}`}
                            onClick={() => { try { void navigator.clipboard?.writeText(String(a.entityId)); } catch { /* không sao chép được thì thôi */ } }}
                          >
                            <Copy size={16} strokeWidth={2} />
                          </button>
                        </span>
                      ) : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filteredAudit.length > 0 && (
          <Pagination page={auditPaging.safePage} totalPages={auditPaging.totalPages} total={filteredAudit.length} pageSize={PAGE_SIZE} testid="admin-returns-audit-pagination" onPage={setAuditPage} />
        )}
      </div>
    </section>
  );
}
