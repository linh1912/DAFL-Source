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
// 2. FORM DANH MỤC — Modal max 560px (đợt 18; đợt 21 thêm variant="page"
//    cho trang full page /categories/*, nội dung form dùng chung).
// ============================================================================

export interface CategoryFormInitial {
  id: string; code: string; name: string; description: string; sortOrder: string;
  isActive: boolean; slug: string; iconUrl: string;
  /** Chế độ xem: hiện ở khối "Lịch sử" cuối form (chỉ khi có dữ liệu). */
  createdAt?: string; updatedAt?: string; updatedBy?: string;
}

export interface CategorySavePayload {
  id: string; code: string; name: string; description: string; sortOrder: number;
  isActive: boolean; slug: string; iconUrl: string;
}

const CATEGORY_ERROR_TESTID: Record<string, string> = {
  code: 'admin-category-code-input',
  name: 'admin-category-name-input',
  slug: 'admin-category-slug-input',
};

export function CategoryForm({ initial, onSave, onRequestClose, mode: modeProp, onSwitchToEdit, variant }: {
  initial: CategoryFormInitial;
  onSave: (payload: CategorySavePayload) => Promise<FormSaveResult>;
  onRequestClose: (dirty: boolean) => void;
  mode?: FormMode;
  onSwitchToEdit?: () => void;
  /** Đợt 21 — 'drawer' (FormShell 680px, đợt 18, mặc định) và 'page' (trang
   *  full page: header sticky có nút Lưu/Hủy ở trên cùng, KHÔNG Drawer).
   *  Nội dung form (trường + validate + upload) dùng chung. */
  variant?: 'drawer' | 'page';
}) {
  const isPage = variant === 'page';
  const isEdit = initial.id !== '';
  const mode: FormMode = modeProp ?? (isEdit ? 'edit' : 'create');
  const isView = mode === 'view';
  const [code, setCode] = useState(initial.code);
  const [name, setName] = useState(initial.name);
  // Khi sửa: giữ slug hiện có, không tự sinh đè. Khi tạo: tự sinh từ tên
  // cho tới khi người dùng sửa slug tay thì dừng.
  const [slug, setSlug] = useState(initial.slug);
  const [slugEdited, setSlugEdited] = useState(initial.id !== '');
  const [description, setDescription] = useState(initial.description);
  const [sortOrder, setSortOrder] = useState(initial.sortOrder);
  const [isActive, setIsActive] = useState(initial.isActive);
  const initialValidIconUrl = isImageUrl(initial.iconUrl) ? initial.iconUrl : '';
  const [images, setImages] = useState<UploadImageItem[]>(() =>
    initialValidIconUrl ? [imageItemFromUrl(initialValidIconUrl)] : []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const uploadedIconUrl = images.filter(i => i.status === 'ready' && i.url).map(i => i.url)[0] ?? '';
  const iconUrl = uploadedIconUrl || (initial.iconUrl && !isImageUrl(initial.iconUrl) ? '' : '');
  const dirty = isView ? false :
    code !== initial.code || name !== initial.name || slug !== initial.slug || description !== initial.description ||
    sortOrder !== initial.sortOrder || isActive !== initial.isActive || uploadedIconUrl !== initialValidIconUrl;

  const validateAll = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    const codeErr = validateEntityCode(code.trim().toUpperCase(), 'danh mục');
    if (codeErr) errs.code = codeErr;
    const n = name.trim();
    if (n.length === 0) errs.name = REQUIRED_MSG;
    else if (n.length < 2 || n.length > 150) errs.name = 'Tên danh mục phải có từ 2 đến 150 ký tự.';
    if (slug !== '' && !/^[a-z0-9-]+$/.test(slug)) errs.slug = 'Slug chỉ gồm chữ thường, số và gạch ngang.';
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

  /** Áp lỗi server đã map field (vd trùng mã) xuống errors + toast cảnh báo + focus ô lỗi đầu. */
  const applyServerFieldErrors = (fieldErrors: Record<string, string>) => {
    setErrors(prev => ({ ...prev, ...fieldErrors }));
    notifyDuplicate('category', fieldErrors);
    focusFirstError('admin-category-form', fieldErrors,
      ['code', 'name', 'slug'], CATEGORY_ERROR_TESTID);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errs = validateAll();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      focusFirstError('admin-category-form', errs, ['code', 'name', 'slug'], CATEGORY_ERROR_TESTID);
      return;
    }
    setSubmitting(true);
    const res = await onSave({
      id: initial.id,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      description,
      sortOrder: Number(sortOrder) || 0,
      isActive,
      slug: slug.trim(),
      iconUrl,
    });
    setSubmitting(false);
    if (!res.ok) {
      if (res.fieldErrors && Object.keys(res.fieldErrors).length > 0) applyServerFieldErrors(res.fieldErrors);
      else setFormError(res.error || 'Không lưu được danh mục.');
      return;
    }
    const displayName = shortName(name.trim());
    if (isEdit) {
      notify.success(messages.toast.category.updated.title, fmt(messages.toast.category.updated.desc, { tên: displayName }));
    } else {
      notify.success(messages.toast.category.added.title, fmt(messages.toast.category.added.desc, { tên: displayName }));
    }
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
    ? (isView ? `Chi tiết danh mục ${code || name}` : isEdit ? 'Chỉnh sửa danh mục' : 'Thêm mới danh mục')
    : (isView ? 'Chi tiết danh mục' : isEdit ? 'Chỉnh sửa danh mục' : 'Thêm danh mục');
  /** Đợt 26: bỏ subtitle — tiêu đề đã đủ thông tin ("Thêm danh mục mới cho
   *  sàn." / "Chỉnh sửa thông tin danh mục." / "Xem thông tin danh mục."). */
  const subtitle: string | undefined = undefined;

  /** Nút footer dùng chung cho cả 2 variant (Drawer + trang full page):
   *  Drawer đặt ở footer FormShell, trang full page đặt ở header sticky. */
  const footer = isView ? (
    <>
      <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-category-cancel-btn" onClick={requestClose}>
        Đóng
      </button>
      {onSwitchToEdit && (
        <button type="button" className="sa-btn" data-testid="admin-category-edit-btn" onClick={onSwitchToEdit}>
          Chỉnh sửa
        </button>
      )}
    </>
  ) : (
    <>
      <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-category-cancel-btn" onClick={requestClose}>
        Hủy
      </button>
      <button type="submit" className="sa-btn" data-testid="admin-category-save-btn" disabled={submitting || (isEdit && !dirty)}>
        {submitting ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Lưu'}
      </button>
    </>
  );

  /** Nội dung form dùng chung cho cả 2 variant (đợt 21): Drawer (FormShell)
   *  và trang full page (form thường + header sticky). Chỉ khác cách bọc ngoài. */
  const body = (
    <>
      {formError && <p className="sa-error" role="alert">{formError}</p>}
      <FormSection title="Thông tin cơ bản">
        <div className="sa-form-grid">
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-category-code">Mã DM</label>
            {isView ? (
              <ViewInput id="admin-category-code" testid="admin-category-code-input" value={orDash(code)} />
            ) : (
              <>
                <input
                  id="admin-category-code"
                  className={`sa-input${errors.code ? ' sa-input-error' : ''}`}
                  value={code}
                  data-testid="admin-category-code-input"
                  aria-describedby={errors.code ? 'admin-category-code-error' : undefined}
                  disabled={isEdit}
                  placeholder="Để trống để tự sinh (DM-xxxx)"
                  maxLength={20}
                  title={isEdit ? 'Mã danh mục không thay đổi khi sửa' : undefined}
                  onChange={e => { setCode(e.target.value.toUpperCase()); setErrors(prev => clearError(prev, 'code')); }}
                  onBlur={() => validateField('code')}
                />
                <FieldError id="admin-category-code-error" testid="admin-category-code-error" message={errors.code} />
              </>
            )}
          </div>
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-category-name">Tên danh mục{!isView && <Req />}</label>
            {isView ? (
              <ViewInput id="admin-category-name" testid="admin-category-name-input" value={orDash(name)} />
            ) : (
              <>
                <input
                  id="admin-category-name"
                  className={`sa-input${errors.name ? ' sa-input-error' : ''}`}
                  value={name}
                  data-testid="admin-category-name-input"
                  aria-describedby={errors.name ? 'admin-category-name-error' : undefined}
                  maxLength={150}
                  onChange={e => {
                    const v = e.target.value;
                    setName(v);
                    setErrors(prev => clearError(prev, 'name'));
                    if (!slugEdited) setSlug(slugify(v));
                  }}
                  onBlur={() => validateField('name')}
                />
                <FieldError id="admin-category-name-error" testid="admin-category-name-error" message={errors.name} />
              </>
            )}
          </div>
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-category-slug">Slug</label>
            {isView ? (
              <ViewInput id="admin-category-slug" testid="admin-category-slug-input" value={orDash(slug)} />
            ) : (
              <>
                <input
                  id="admin-category-slug"
                  className={`sa-input${errors.slug ? ' sa-input-error' : ''}${isEdit ? ' sa-view-input' : ''}`}
                  value={slug}
                  data-testid="admin-category-slug-input"
                  aria-describedby={errors.slug ? 'admin-category-slug-error' : undefined}
                  readOnly={isEdit}
                  title={isEdit ? 'Slug không thay đổi khi sửa' : undefined}
                  onChange={e => { setSlug(e.target.value); setSlugEdited(true); setErrors(prev => clearError(prev, 'slug')); }}
                  onBlur={() => validateField('slug')}
                />
                <FieldError id="admin-category-slug-error" testid="admin-category-slug-error" message={errors.slug} />
              </>
            )}
          </div>
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-category-sort-order">Thứ tự sắp xếp</label>
            {isView ? (
              <ViewInput id="admin-category-sort-order" testid="admin-category-sort-order-input" value={sortOrder === '' ? '—' : sortOrder} />
            ) : (
              <>
                <input
                  id="admin-category-sort-order"
                  className="sa-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={sortOrder}
                  data-testid="admin-category-sort-order-input"
                  onChange={e => setSortOrder(e.target.value.replace(/[^0-9]/g, ''))}
                />
              </>
            )}
          </div>
          <div className="sa-field sa-field-wide">
            <label className="sa-field-label" htmlFor="admin-category-description">Mô tả</label>
            {isView ? (
              <ViewInput id="admin-category-description" testid="admin-category-description-input" value={orDash(description)} />
            ) : (
              <input
                id="admin-category-description"
                className="sa-input"
                value={description}
                data-testid="admin-category-description-input"
                onChange={e => setDescription(e.target.value)}
              />
            )}
          </div>
          <div className="sa-field sa-field-wide">
            <span className="sa-field-label">Trạng thái</span>
            {isView ? (
              <StatusBadge
                tone={isActive ? 'green' : 'gray'}
                label={isActive ? 'Hiển thị' : 'Đang ẩn'}
                testid="admin-category-status-badge"
              />
            ) : (
              <Toggle
                checked={isActive}
                onChange={setIsActive}
                testid="admin-category-status-toggle"
                label={isActive ? 'Hiển thị' : 'Đang ẩn'}
              />
            )}
          </div>
        </div>
      </FormSection>
      <FormSection title="Hình ảnh">
        {isView ? (
          <ViewImageGallery prefix="admin-category-image" urls={isImageUrl(iconUrl) ? [iconUrl] : []} />
        ) : (
          <ImageUploader prefix="admin-category-image" images={images} onChange={setImages} multiple={false} max={1} />
        )}
      </FormSection>
      {isView && (
        <ViewMeta prefix="admin-category" createdAt={initial.createdAt} updatedAt={initial.updatedAt} updatedBy={initial.updatedBy} />
      )}
    </>
  );

  /** Trang full page (đợt 21): header sticky chứa tiêu đề + nút Lưu/Hủy ở trên
   *  cùng, form là <form> thường (không Drawer/overlay, không FormShell). */
  if (isPage) {
    return (
      <form ref={pageFormRef} onSubmit={isView ? undefined : handleSubmit} data-testid="admin-category-form" data-form-mode={mode} noValidate className="sa-promo-page-form">
        <div className="sa-promo-page-head sa-page-sticky-head">
          <div className="sa-promo-page-head-text">
            <h2 data-testid="admin-category-form-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="sa-promo-page-head-actions">
            <FormBackButton testid="admin-category-form-back-btn" onBack={handleBack} />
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
      testid="admin-category-form-modal"
      formTestid="admin-category-form"
      formMode={mode}
      onClose={requestClose}
      onSubmit={isView ? undefined : handleSubmit}
      footer={footer}
    >
      {body}
    </FormShell>
  );
}

// ============================================================================