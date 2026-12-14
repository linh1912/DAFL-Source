import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { formatDateTimeVN } from '../../utils/formUtils';
import { notify } from '../../utils/notify';
import { confirmAction } from './ConfirmDialog';
import { messages } from '../../utils/messages.vi';

export type FormMode = 'create' | 'edit' | 'view';

export const LOW_STOCK_THRESHOLD = 10;

export interface FormSaveResult { ok: boolean; error?: string; fieldErrors?: Record<string, string> }

export const focusField = (formTestid: string, fieldTestid: string) => {
  const el = document.querySelector(
    `[data-testid="${formTestid}"] [data-testid="${fieldTestid}"]`,
  ) as HTMLElement | null;
  if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'center' });
  el?.focus();
};

export const focusFirstError = (formTestid: string, errors: Record<string, string>, order: string[], testidOf: Record<string, string>) => {
  const first = order.find(f => errors[f]);
  if (first) focusField(formTestid, testidOf[first]);
};

export const clearError = (prev: Record<string, string>, field: string): Record<string, string> => {
  if (!(field in prev)) return prev;
  const next = { ...prev };
  delete next[field];
  return next;
};

export const FormSection = ({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) => (
  <div className={`sa-form-section${className ? ` ${className}` : ''}`}>
    <h4 className="sa-form-section-title">{title}</h4>
    {children}
  </div>
);

export const ViewInput = ({ id, testid, value }: { id: string; testid: string; value: string }) => (
  <input id={id} className="sa-input sa-view-input" value={value} data-testid={testid} readOnly />
);

export const StatusBadge = ({ tone, label, testid }: {
  tone: 'green' | 'gray' | 'red' | 'yellow' | 'blue' | 'orange'; label: string; testid: string;
}) => (
  <span className={`fs-badge fs-badge-${tone}`} data-testid={testid}>{label}</span>
);

export const ViewMeta = ({ prefix, createdAt, updatedAt, updatedBy }: {
  prefix: string; createdAt?: string; updatedAt?: string; updatedBy?: string;
}) => {
  if (!createdAt && !updatedAt && !updatedBy) return null;
  return (
    <FormSection title="Lịch sử">
      <div className="fs-view-meta">
        {createdAt && (
          <div className="fs-view-meta-row">
            <span>Ngày tạo</span>
            <span data-testid={`${prefix}-created-at`}>{formatDateTimeVN(createdAt)}</span>
          </div>
        )}
        {updatedAt && (
          <div className="fs-view-meta-row">
            <span>Ngày cập nhật</span>
            <span data-testid={`${prefix}-updated-at`}>{formatDateTimeVN(updatedAt)}</span>
          </div>
        )}
        {updatedBy && (
          <div className="fs-view-meta-row">
            <span>Người cập nhật</span>
            <span data-testid={`${prefix}-updated-by`}>{updatedBy}</span>
          </div>
        )}
      </div>
    </FormSection>
  );
};

export const notifyDuplicate = (entity: 'product' | 'category' | 'promo' | 'customer', fieldErrors: Record<string, string>) => {
  if (fieldErrors.code) {
    if (entity === 'product') notify.warning(messages.validate.duplicateProductCode, 'Vui lòng nhập mã khác.');
    else if (entity === 'category') notify.warning(messages.validate.duplicateCategoryCode, 'Vui lòng nhập mã khác.');
    else if (entity === 'promo') notify.warning(messages.toast.promo.duplicateCode.title, messages.toast.promo.duplicateCode.desc);
    else notify.warning(messages.validate.duplicateCustomerCode, 'Vui lòng nhập mã khác.');
  }
  if (fieldErrors.slug) notify.warning(messages.toast.category.duplicateSlug.title, messages.toast.category.duplicateSlug.desc);
  if (fieldErrors.name) notify.warning(messages.toast.product.duplicateName.title, messages.toast.product.duplicateName.desc);
  if (fieldErrors.email) notify.warning(messages.toast.customer.duplicateEmail.title, messages.toast.customer.duplicateEmail.desc);
  if (fieldErrors.phoneNumber) notify.warning(messages.toast.customer.duplicatePhone.title, messages.toast.customer.duplicatePhone.desc);
};

export const orDash = (v: string): string => (v.trim() === '' ? '—' : v.trim());

let discardConfirmPending = false;
export const requestDiscardConfirm = async (dirty: boolean, onRequestClose: (dirty: boolean) => void) => {
  if (!dirty) { onRequestClose(false); return; }
  if (discardConfirmPending) return;
  discardConfirmPending = true;
  try {
    const pending = confirmAction({
      title: messages.confirm.discardForm.title,
      message: messages.confirm.discardForm.message,
      confirmText: messages.confirm.discardForm.confirmText,
      cancelText: 'Ở lại',
      variant: 'warning',
    });
    const answered = await Promise.race([
      pending.then(r => ({ settled: true as const, ...r })),
      new Promise<{ settled: false }>(resolve => {
        setTimeout(() => resolve({ settled: false }), 300);
      }),
    ]);
    if (answered.settled) {
      if (answered.confirmed) onRequestClose(false);
      return;
    }
    const dialogOpen = typeof document !== 'undefined'
      && !!document.querySelector('[data-testid="confirm-dialog"]');
    if (!dialogOpen) {
      onRequestClose(true);
      return;
    }
    const { confirmed } = await pending;
    if (confirmed) onRequestClose(false);
  } finally {
    discardConfirmPending = false;
  }
};

export const goBackOrClose = (dirty: boolean, onRequestClose: (dirty: boolean) => void) => {
  if (dirty) { void requestDiscardConfirm(dirty, onRequestClose); return; }
  if (typeof window !== 'undefined' && window.history.length > 1) window.history.back();
  else onRequestClose(false);
};

export const FormBackButton = ({ testid, onBack }: { testid: string; onBack: () => void }) => (
  <button type="button" className="sa-btn sa-btn-ghost sa-form-back-btn" data-testid={testid} onClick={onBack}>
    <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" /> Quay lại
  </button>
);
