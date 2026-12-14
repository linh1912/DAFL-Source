import React, { useEffect, useRef, useState } from 'react';
import { PHONE_FORMAT_MSG, PHONE_RE, REQUIRED_MSG, discountPercent, formatDateTimeVN, formatDateVN, formatMoneyVND, parseMoney, randomPromoCode, slugify, validateEntityCode } from '../../../utils/formUtils';
import { CategoryPicker, FieldError, ImageUploader, MoneyInput, Req, Toggle, ViewImageGallery, imageItemFromUrl, isImageUrl } from '../../../components/common/FormControls';
import type { UploadImageItem } from '../../../components/common/FormControls';
import { ArrowLeft, Banknote, Lock, Percent, Save, Sparkles, Truck } from 'lucide-react';
import { FormShell } from '../../../components/common/FormShell';
import { notify } from '../../../utils/notify';
import { fmt, messages, shortName } from '../../../utils/messages.vi';
import {
  clearError,
  focusFirstError,
  FormBackButton,
  FormSection,
  goBackOrClose,
  LOW_STOCK_THRESHOLD,
  notifyDuplicate,
  orDash,
  requestDiscardConfirm,
  StatusBadge,
  ViewInput,
  ViewMeta,
  type FormMode,
  type FormSaveResult,
} from '../../../components/common/AdminFormHelpers';
export type { FormMode, FormSaveResult };

// ============================================================================
// 4. FORM SỬA KHÁCH HÀNG (đợt 17, Q1, mẫu VCB SCR_02/SCR_04) — Modal max 560px
//    (đợt 21 thêm variant="page" cho trang full page /customers/*, nội dung dùng chung).
//    Chỉ sửa (admin không tạo khách): Mã KH disable, Email chỉ xem (disabled),
//    sửa được Họ tên / SĐT / Địa chỉ.
//    Lưu -> PUT /api/admin/customers/{id}.
// ============================================================================

export interface CustomerFormInitial {
  id: string; code: string; fullName: string; email: string; phoneNumber: string; address: string;
  /** Chế độ xem: hiện ở khối "Lịch sử" cuối form (chỉ khi có dữ liệu). */
  createdAt?: string; updatedAt?: string; updatedBy?: string;
}

export interface CustomerSavePayload {
  id: string; fullName: string; phoneNumber: string | null; address: string | null;
}

const CUSTOMER_ERROR_TESTID: Record<string, string> = {
  fullName: 'admin-customer-name-input',
  phoneNumber: 'admin-customer-phone-input',
  address: 'admin-customer-address-input',
};

export function CustomerForm({ initial, onSave, onRequestClose, mode: modeProp, onSwitchToEdit, variant }: {
  initial: CustomerFormInitial;
  onSave: (payload: CustomerSavePayload) => Promise<FormSaveResult>;
  onRequestClose: (dirty: boolean) => void;
  mode?: FormMode;
  onSwitchToEdit?: () => void;
  /** Đợt 21 — 'drawer' (FormShell 680px, đợt 18, mặc định) và 'page' (trang
   *  full page: header sticky có nút Lưu/Hủy ở trên cùng, KHÔNG Drawer).
   *  Nội dung form (trường + validate) dùng chung. */
  variant?: 'drawer' | 'page';
}) {
  const isPage = variant === 'page';
  const isEdit = initial.id !== '';
  const mode: FormMode = modeProp ?? (isEdit ? 'edit' : 'create');
  const isView = mode === 'view';
  const [fullName, setFullName] = useState(initial.fullName);
  const [phoneNumber, setPhoneNumber] = useState(initial.phoneNumber);
  const [address, setAddress] = useState(initial.address);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const dirty = isView ? false :
    fullName !== initial.fullName || phoneNumber !== initial.phoneNumber || address !== initial.address;

  const validateAll = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (fullName.trim().length === 0) errs.fullName = REQUIRED_MSG;
    const phone = phoneNumber.trim();
    if (phone !== '' && !PHONE_RE.test(phone)) errs.phoneNumber = PHONE_FORMAT_MSG;
    return errs;
  };

  const validateField = (field: string) => {
    const errs = validateAll();
    setErrors(prev => {
      const next = { ...prev };
      if (errs[field]) next[field] = errs[field];
      else delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errs = validateAll();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      focusFirstError('admin-customer-form', errs,
        ['fullName', 'phoneNumber', 'address'], CUSTOMER_ERROR_TESTID);
      return;
    }
    setSubmitting(true);
    const res = await onSave({
      id: initial.id,
      fullName: fullName.trim(),
      phoneNumber: phoneNumber.trim() === '' ? null : phoneNumber.trim(),
      address: address.trim() === '' ? null : address.trim(),
    });
    setSubmitting(false);
    if (!res.ok) {
      if (res.fieldErrors && Object.keys(res.fieldErrors).length > 0) {
        setErrors(prev => ({ ...prev, ...res.fieldErrors }));
        notifyDuplicate('customer', res.fieldErrors);
        focusFirstError('admin-customer-form', res.fieldErrors,
          ['fullName', 'phoneNumber', 'address'], CUSTOMER_ERROR_TESTID);
      } else setFormError(res.error || 'Không lưu được thông tin khách hàng.');
      return;
    }
    notify.success(messages.toast.customer.updated.title,
      fmt(messages.toast.customer.updated.desc, { tên: shortName(fullName.trim()) }));
    // Thành công: cha đóng form + reload (form unmount, không cần làm gì thêm).
  };

  const requestClose = () => void requestDiscardConfirm(dirty, onRequestClose);
  const handleBack = () => goBackOrClose(dirty, onRequestClose);
  /** Đợt 21 — trang full page không có FormShell nên tự lo autofocus ô đầu
   *  + ESC (FormShell làm việc này ở Drawer): ESC khi chưa sửa thì đóng ngay,
   *  đã sửa thì hỏi "Hủy các thay đổi?" qua requestClose. requestCloseRef
   *  tránh closure cũ (dirty) trong listener đăng ký 1 lần khi mount. */
  const pageFormRef = useRef<HTMLFormElement>(null);
  const requestCloseRef = useRef(requestClose);
  requestCloseRef.current = requestClose;
  useEffect(() => {
    if (!isPage) return;
    const first = pageFormRef.current?.querySelector<HTMLElement>('input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); requestCloseRef.current(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPage]);
  const title = isPage
    ? (isView ? `Chi tiết khách hàng ${initial.code || fullName}` : 'Chỉnh sửa khách hàng')
    : (isView ? 'Chi tiết khách hàng' : isEdit ? 'Chỉnh sửa khách hàng' : 'Thêm khách hàng');
  /** Đợt 26: chỉ giữ subtitle ở chế độ sửa (ghi rõ mã + email không đổi);
   *  "Xem thông tin khách hàng." / "Thêm khách hàng mới." đã bỏ. */
  const subtitle: string | undefined = !isView && isEdit ? 'Mã khách hàng và email không thay đổi khi sửa.' : undefined;

  /** Nút footer dùng chung cho cả 2 variant (Drawer + trang full page):
   *  Drawer đặt ở footer FormShell, trang full page đặt ở header sticky. */
  const footer = isView ? (
    <>
      <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-customer-cancel-btn" onClick={requestClose}>
        Đóng
      </button>
      {onSwitchToEdit && (
        <button type="button" className="sa-btn" data-testid="admin-customer-edit-btn" onClick={onSwitchToEdit}>
          Chỉnh sửa
        </button>
      )}
    </>
  ) : (
    <>
      <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-customer-cancel-btn" onClick={requestClose}>
        Hủy
      </button>
      <button type="submit" className="sa-btn" data-testid="admin-customer-save-btn" disabled={submitting || (isEdit && !dirty)}>
        {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
      </button>
    </>
  );

  /** Nội dung form dùng chung cho cả 2 variant (đợt 21): Drawer (FormShell)
   *  và trang full page (form thường + header sticky). Chỉ khác cách bọc ngoài. */
  const body = (
    <>
      {formError && <p className="sa-error" role="alert">{formError}</p>}
      <FormSection title="Thông tin tài khoản">
        <div className="sa-form-grid">
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-customer-code">Mã KH</label>
            {isView ? (
              <ViewInput id="admin-customer-code" testid="admin-customer-code-input" value={orDash(initial.code)} />
            ) : (
              <input
                id="admin-customer-code"
                className="sa-input"
                value={initial.code}
                data-testid="admin-customer-code-input"
                disabled
                readOnly
                title="Mã khách hàng không thay đổi khi sửa"
              />
            )}
          </div>
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-customer-email">Email</label>
            {isView ? (
              <ViewInput id="admin-customer-email" testid="admin-customer-email-input" value={orDash(initial.email)} />
            ) : (
              <input
                id="admin-customer-email"
                className="sa-input"
                value={initial.email}
                data-testid="admin-customer-email-input"
                disabled
                readOnly
                title="Email là định danh đăng nhập — chỉ xem, không sửa"
              />
            )}
          </div>
        </div>
      </FormSection>
      <FormSection title="Thông tin cá nhân">
        <div className="sa-form-grid">
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-customer-name">Họ tên{!isView && <Req />}</label>
            {isView ? (
              <ViewInput id="admin-customer-name" testid="admin-customer-name-input" value={orDash(fullName)} />
            ) : (
              <>
                <input
                  id="admin-customer-name"
                  className={`sa-input${errors.fullName ? ' sa-input-error' : ''}`}
                  value={fullName}
                  data-testid="admin-customer-name-input"
                  aria-describedby={errors.fullName ? 'admin-customer-name-error' : undefined}
                  onChange={e => { setFullName(e.target.value); setErrors(prev => clearError(prev, 'fullName')); }}
                  onBlur={() => validateField('fullName')}
                />
                <FieldError id="admin-customer-name-error" testid="admin-customer-name-error" message={errors.fullName} />
              </>
            )}
          </div>
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-customer-phone">Số điện thoại</label>
            {isView ? (
              <ViewInput id="admin-customer-phone" testid="admin-customer-phone-input" value={orDash(phoneNumber)} />
            ) : (
              <>
                <input
                  id="admin-customer-phone"
                  className={`sa-input${errors.phoneNumber ? ' sa-input-error' : ''}`}
                  value={phoneNumber}
                  data-testid="admin-customer-phone-input"
                  aria-describedby={errors.phoneNumber ? 'admin-customer-phone-error' : undefined}
                  placeholder="0xxxxxxxxx"
                  onChange={e => { setPhoneNumber(e.target.value); setErrors(prev => clearError(prev, 'phoneNumber')); }}
                  onBlur={() => validateField('phoneNumber')}
                />
                <FieldError id="admin-customer-phone-error" testid="admin-customer-phone-error" message={errors.phoneNumber} />
              </>
            )}
          </div>
          <div className="sa-field sa-field-wide">
            <label className="sa-field-label" htmlFor="admin-customer-address">Địa chỉ</label>
            {isView ? (
              <ViewInput id="admin-customer-address" testid="admin-customer-address-input" value={orDash(address)} />
            ) : (
              <input
                id="admin-customer-address"
                className="sa-input"
                value={address}
                data-testid="admin-customer-address-input"
                onChange={e => setAddress(e.target.value)}
              />
            )}
          </div>
        </div>
      </FormSection>
      {isView && (
        <ViewMeta prefix="admin-customer" createdAt={initial.createdAt} updatedAt={initial.updatedAt} updatedBy={initial.updatedBy} />
      )}
    </>
  );

  /** Trang full page (đợt 21): header sticky chứa tiêu đề + nút Lưu/Hủy ở trên
   *  cùng, form là <form> thường (không Drawer/overlay, không FormShell). */
  if (isPage) {
    return (
      <form ref={pageFormRef} onSubmit={isView ? undefined : handleSubmit} data-testid="admin-customer-form" data-form-mode={mode} noValidate className="sa-promo-page-form">
        <div className="sa-promo-page-head sa-page-sticky-head">
          <div className="sa-promo-page-head-text">
            <h2 data-testid="admin-customer-form-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="sa-promo-page-head-actions">
            <FormBackButton testid="admin-customer-form-back-btn" onBack={handleBack} />
            {footer}
          </div>
        </div>
        {body}
      </form>
    );
  }

  return (
    <FormShell
      width={680}
      title={title}
      description={subtitle}
      testid="admin-customer-form-page"
      formTestid="admin-customer-form"
      formMode={mode}
      onClose={requestClose}
      onSubmit={isView ? undefined : handleSubmit}
      footer={footer}
    >
      {body}
    </FormShell>
  );
}