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
import '../styles/product-form.css';

// ============================================================================
// 1. FORM SẢN PHẨM — Drawer 600px (đợt 18)
// ============================================================================

export interface ProductFormInitial {
  id: string; code: string; name: string; categoryId: string; price: string; originalPrice: string;
  stock: string; description: string; imageUrl: string; isActive: boolean;
  /** Danh sách ảnh đầy đủ (nếu có) — chế độ xem hiện gallery; thiếu thì dùng imageUrl. */
  imageUrls?: string[];
  /** Chế độ xem: hiện ở khối "Lịch sử" cuối form (chỉ khi có dữ liệu). */
  createdAt?: string; updatedAt?: string; updatedBy?: string;
}

export interface ProductSavePayload {
  id: string; code: string; name: string; categoryId: string; price: number; originalPrice: number | null;
  stock: number; description: string; imageUrl: string; imageUrls: string[]; isActive: boolean;
}

const PRODUCT_ERROR_TESTID: Record<string, string> = {
  code: 'admin-product-code-input',
  name: 'admin-product-name-input',
  categoryId: 'admin-product-category-select',
  price: 'admin-product-price-input',
  originalPrice: 'admin-product-original-price-input',
  stock: 'admin-product-stock-input',
};

export function ProductForm({ initial, categories, onSave, onRequestClose, mode: modeProp, onSwitchToEdit, variant }: {
  initial: ProductFormInitial;
  categories: Array<{ id: string; name: string }>;
  onSave: (payload: ProductSavePayload) => Promise<FormSaveResult>;
  onRequestClose: (dirty: boolean) => void;
  mode?: FormMode;
  onSwitchToEdit?: () => void;
  /** Đợt 21 — 'drawer' (FormShell 760px, đợt 18, mặc định) và 'page' (trang
   *  full page: header sticky có nút Lưu/Hủy ở trên cùng, KHÔNG Drawer).
   *  Nội dung form (trường + validate + upload) dùng chung. (Đợt 27: đã bỏ
   *  card "Xem trước" khỏi form sản phẩm.) */
  variant?: 'drawer' | 'page';
}) {
  const isPage = variant === 'page';
  const isEdit = initial.id !== '';
  const mode: FormMode = modeProp ?? (isEdit ? 'edit' : 'create');
  const isView = mode === 'view';
  const [code, setCode] = useState(initial.code);
  const [name, setName] = useState(initial.name);
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [price, setPrice] = useState(initial.price.replace(/\D/g, ''));
  const [originalPrice, setOriginalPrice] = useState(initial.originalPrice.replace(/\D/g, ''));
  const [stock, setStock] = useState(initial.stock.replace(/\D/g, ''));
  const [description, setDescription] = useState(initial.description);
  const [isActive, setIsActive] = useState(initial.isActive);
  const initialUrls = initial.imageUrls && initial.imageUrls.length > 0
    ? initial.imageUrls
    : initial.imageUrl ? [initial.imageUrl] : [];
  const [images, setImages] = useState<UploadImageItem[]>(() => initialUrls.map(imageItemFromUrl));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const descRef = useRef<HTMLTextAreaElement>(null);

  const readyUrls = images.filter(i => i.status === 'ready' && i.url).map(i => i.url);
  const dirty = isView ? false :
    code !== initial.code || name !== initial.name || categoryId !== initial.categoryId || price !== initial.price.replace(/\D/g, '') ||
    originalPrice !== initial.originalPrice.replace(/\D/g, '') || stock !== initial.stock.replace(/\D/g, '') ||
    description !== initial.description || isActive !== initial.isActive ||
    JSON.stringify(readyUrls) !== JSON.stringify(initialUrls);

  // Textarea mô tả tự giãn chiều cao theo nội dung.
  useEffect(() => {
    const el = descRef.current;
    if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; }
  }, [description]);

  /** Stepper tồn kho giữ-chuột-tăng-liên-tục (đợt 25): pointerdown bước 1 lần
   *  rồi sau 400ms lặp mỗi 80ms; nhả chuột/rời nút/hủy thì dừng (dọn cả khi
   *  unmount). onClick chỉ chạy cho bàn phím (Enter/Space) — click chuột đã
   *  bước ở pointerdown nên bỏ qua nhờ cờ stockPointerUsedRef. */
  const stockHoldTimerRef = useRef<number | null>(null);
  const stockHoldIntervalRef = useRef<number | null>(null);
  const stockPointerUsedRef = useRef(false);
  const stopStockHold = () => {
    if (stockHoldTimerRef.current !== null) { window.clearTimeout(stockHoldTimerRef.current); stockHoldTimerRef.current = null; }
    if (stockHoldIntervalRef.current !== null) { window.clearInterval(stockHoldIntervalRef.current); stockHoldIntervalRef.current = null; }
  };
  useEffect(() => stopStockHold, []);
  const changeStock = (delta: number) => {
    setStock(prev => String(Math.max(0, (prev === '' ? 0 : Number(prev)) + delta)));
    setErrors(prev => clearError(prev, 'stock'));
  };
  const onStockStepPointerDown = (delta: 1 | -1) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    stockPointerUsedRef.current = true;
    changeStock(delta);
    stopStockHold();
    stockHoldTimerRef.current = window.setTimeout(() => {
      stockHoldIntervalRef.current = window.setInterval(() => changeStock(delta), 80);
    }, 400);
  };
  const onStockStepClick = (delta: 1 | -1) => () => {
    if (stockPointerUsedRef.current) { stockPointerUsedRef.current = false; return; }
    changeStock(delta);
  };

  const validateAll = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    const codeErr = validateEntityCode(code.trim().toUpperCase(), 'sản phẩm');
    if (codeErr) errs.code = codeErr;
    const n = name.trim();
    if (n.length === 0) errs.name = REQUIRED_MSG;
    else if (n.length < 3 || n.length > 120) errs.name = 'Tên sản phẩm phải có từ 3 đến 120 ký tự.';
    if (!categoryId) errs.categoryId = REQUIRED_MSG;
    const p = parseMoney(price);
    if (price === '') errs.price = REQUIRED_MSG;
    else if (!(p > 0)) errs.price = 'Giá bán phải lớn hơn 0.';
    if (originalPrice !== '') {
      const op = parseMoney(originalPrice);
      if (!(op >= p)) errs.originalPrice = 'Giá gốc phải lớn hơn hoặc bằng giá bán.';
    }
    if (stock === '') errs.stock = REQUIRED_MSG;
    else {
      const s = Number(stock);
      if (!Number.isInteger(s) || s < 0) errs.stock = 'Tồn kho phải là số nguyên ≥ 0.';
    }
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
    notifyDuplicate('product', fieldErrors);
    focusFirstError('admin-product-form', fieldErrors,
      ['code', 'name', 'categoryId', 'price', 'originalPrice', 'stock'], PRODUCT_ERROR_TESTID);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errs = validateAll();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      notify.warning(messages.toast.form.invalid.title, messages.toast.form.invalid.desc);
      focusFirstError('admin-product-form', errs,
        ['code', 'name', 'categoryId', 'price', 'originalPrice', 'stock'], PRODUCT_ERROR_TESTID);
      return;
    }
    setSubmitting(true);
    const res = await onSave({
      id: initial.id,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      categoryId,
      price: parseMoney(price),
      originalPrice: originalPrice === '' ? null : parseMoney(originalPrice),
      stock: Number(stock),
      description,
      imageUrl: readyUrls[0] ?? '',
      imageUrls: readyUrls,
      isActive,
    });
    setSubmitting(false);
    if (!res.ok) {
      if (res.fieldErrors && Object.keys(res.fieldErrors).length > 0) applyServerFieldErrors(res.fieldErrors);
      else setFormError(res.error || 'Không lưu được sản phẩm.');
      return;
    }
    // Thành công: toast chung "Đã lưu sản phẩm" (đợt 25/26 — không nêu tên SP);
    // cha đóng form + reload (form unmount, không cần làm gì thêm).
    notify.success(messages.toast.product.saved.title, messages.toast.product.saved.desc);
    const displayName = shortName(name.trim());
    if (Number(stock) === 0) {
      notify.info(messages.toast.product.outOfStock.title, fmt(messages.toast.product.outOfStock.desc, { tên: displayName }));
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
    ? (isView ? 'Chi tiết sản phẩm' : isEdit ? 'Chỉnh sửa sản phẩm' : 'Thêm mới sản phẩm')
    : (isView ? 'Chi tiết sản phẩm' : isEdit ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm');
  const subtitle: string | undefined = undefined;
  // Đợt 26: bỏ subtitle — tiêu đề đã đủ thông tin (không còn dòng mô tả dưới
  // tiêu đề form: "Thêm sản phẩm mới lên sàn." / "Chỉnh sửa thông tin sản phẩm
  // đang bán." / "Xem thông tin sản phẩm."). Header chỉ render <p> khi có subtitle.

  const priceNum = parseMoney(price);
  const origNum = originalPrice === '' ? null : parseMoney(originalPrice);
  const pct = discountPercent(Number.isNaN(priceNum) ? 0 : priceNum, origNum);
  const stockNum = stock === '' ? 0 : Number(stock);
  /** Nhãn trạng thái tồn kho cạnh stepper (đợt 25): ≥ ngưỡng Còn hàng, 1–9
   *  Sắp hết hàng, 0 Hết hàng; chưa nhập thì chưa hiện. */
  const stockStatus = stock === '' ? null
    : stockNum >= LOW_STOCK_THRESHOLD ? { tone: 'green', label: 'Còn hàng' }
    : stockNum >= 1 ? { tone: 'yellow', label: 'Sắp hết hàng' }
    : { tone: 'red', label: 'Hết hàng' };

  /** Nội dung form dùng chung cho cả 2 variant (đợt 21): Drawer (FormShell)
   *  và trang full page (form thường + header sticky). Chỉ khác cách bọc ngoài:
   *  Drawer xếp 1 cột theo thứ tự cũ (body), trang full page xếp lưới 2 cột
   *  (pageBody, đợt 25/26). Mỗi section tách thành const riêng để dùng chung. */
  const formErrorNode = formError && <p className="sa-error" role="alert">{formError}</p>;
  const basicSection = (
    <FormSection title="Thông tin cơ bản">
        <div className="sa-form-grid">
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-product-code">Mã SP</label>
            {isView ? (
              <ViewInput id="admin-product-code" testid="admin-product-code-input" value={orDash(code)} />
            ) : (
              <>
                <span className="sa-code-lock-wrap">
                  <input
                    id="admin-product-code"
                    className={`sa-input${errors.code ? ' sa-input-error' : ''}`}
                    value={code}
                    data-testid="admin-product-code-input"
                    aria-describedby={errors.code ? 'admin-product-code-error' : undefined}
                    disabled={isEdit}
                    placeholder="Để trống để tự sinh (SP-xxxx)"
                    maxLength={20}
                    onChange={e => { setCode(e.target.value.toUpperCase()); setErrors(prev => clearError(prev, 'code')); }}
                    onBlur={() => validateField('code')}
                  />
                  {isEdit && (
                    <span className="sa-code-lock" title="Mã sản phẩm không thể thay đổi">
                      <Lock size={16} strokeWidth={2} aria-hidden="true" />
                    </span>
                  )}
                </span>
                <FieldError id="admin-product-code-error" testid="admin-product-code-error" message={errors.code} />
              </>
            )}
          </div>
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-product-category">Danh mục{!isView && <Req />}</label>
            <CategoryPicker
              value={categoryId}
              categories={categories}
              onChange={v => {
                setCategoryId(v);
                // Xóa lỗi ngay khi đã chọn (validateField đọc state cũ trong cùng event nên không dùng ở đây).
                if (v) setErrors(prev => { const n = { ...prev }; delete n.categoryId; return n; });
              }}
              testid="admin-product-category-select"
              errorId={errors.categoryId ? 'admin-product-category-error' : undefined}
              disabled={isView}
              placeholder={isView ? '—' : 'Chọn danh mục'}
            />
            {!isView && <FieldError id="admin-product-category-error" testid="admin-product-category-error" message={errors.categoryId} />}
          </div>
          <div className="sa-field sa-field-wide">
            <label className="sa-field-label" htmlFor="admin-product-name">Tên sản phẩm{!isView && <Req />}</label>
            {isView ? (
              <ViewInput id="admin-product-name" testid="admin-product-name-input" value={orDash(name)} />
            ) : (
              <>
                <input
                  id="admin-product-name"
                  className={`sa-input${errors.name ? ' sa-input-error' : ''}`}
                  value={name}
                  data-testid="admin-product-name-input"
                  aria-describedby={errors.name ? 'admin-product-name-error' : undefined}
                  maxLength={120}
                  onChange={e => { setName(e.target.value); setErrors(prev => clearError(prev, 'name')); }}
                  onBlur={() => validateField('name')}
                />
                <FieldError id="admin-product-name-error" testid="admin-product-name-error" message={errors.name} />
              </>
            )}
          </div>
        </div>
    </FormSection>
  );
  const priceSection = (
    <FormSection title="Giá & tồn kho">
        <div className="sa-form-grid">
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-product-price">Giá bán{!isView && <Req />}</label>
            {isView ? (
              <ViewInput id="admin-product-price" testid="admin-product-price-input" value={price === '' ? '—' : formatMoneyVND(price)} />
            ) : (
              <>
                <MoneyInput
                  id="admin-product-price"
                  value={price}
                  onChange={v => { setPrice(v); setErrors(prev => clearError(prev, 'price')); }}
                  testid="admin-product-price-input"
                  errorId={errors.price ? 'admin-product-price-error' : undefined}
                  error={!!errors.price}
                />
                <FieldError id="admin-product-price-error" testid="admin-product-price-error" message={errors.price} />
              </>
            )}
          </div>
          <div className="sa-field">
            <span className="sa-field-label-row">
              <label className="sa-field-label" htmlFor="admin-product-original-price">Giá gốc</label>
              {!isView && pct !== null && <span className="sa-discount-badge" data-testid="admin-product-discount-badge">-{pct}%</span>}
            </span>
            {isView ? (
              <ViewInput id="admin-product-original-price" testid="admin-product-original-price-input" value={originalPrice === '' ? '—' : formatMoneyVND(originalPrice)} />
            ) : (
              <>
                <MoneyInput
                  id="admin-product-original-price"
                  value={originalPrice}
                  onChange={v => { setOriginalPrice(v); setErrors(prev => clearError(prev, 'originalPrice')); }}
                  testid="admin-product-original-price-input"
                  errorId={errors.originalPrice ? 'admin-product-original-price-error' : undefined}
                  error={!!errors.originalPrice}
                />
                <FieldError id="admin-product-original-price-error" testid="admin-product-original-price-error" message={errors.originalPrice} />
              </>
            )}
          </div>
          <div className="sa-field sa-field-wide">
            <label className="sa-field-label" htmlFor="admin-product-stock">Tồn kho{!isView && <Req />}</label>
            {isView ? (
              <ViewInput id="admin-product-stock" testid="admin-product-stock-input" value={stock === '' ? '—' : stock} />
            ) : (
              <>
                <span className="sa-stock-row">
                  <span className="sa-stepper">
                    <button
                      type="button"
                      className="sa-stepper-btn"
                      data-testid="admin-product-stock-minus-btn"
                      aria-label="Giảm tồn kho"
                      disabled={stockNum <= 0}
                      onPointerDown={onStockStepPointerDown(-1)}
                      onPointerUp={stopStockHold}
                      onPointerLeave={stopStockHold}
                      onPointerCancel={stopStockHold}
                      onClick={onStockStepClick(-1)}
                    >
                      −
                    </button>
                    <input
                      id="admin-product-stock"
                      className={`sa-input sa-stepper-input${errors.stock ? ' sa-input-error' : ''}`}
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={stock}
                      data-testid="admin-product-stock-input"
                      aria-describedby={errors.stock ? 'admin-product-stock-error' : undefined}
                      onChange={e => { setStock(e.target.value.replace(/\D/g, '')); setErrors(prev => clearError(prev, 'stock')); }}
                      onBlur={() => validateField('stock')}
                      onKeyDown={e => {
                        if (e.key === 'ArrowUp') { e.preventDefault(); changeStock(1); }
                        else if (e.key === 'ArrowDown') { e.preventDefault(); changeStock(-1); }
                      }}
                    />
                    <button
                      type="button"
                      className="sa-stepper-btn"
                      data-testid="admin-product-stock-plus-btn"
                      aria-label="Tăng tồn kho"
                      onPointerDown={onStockStepPointerDown(1)}
                      onPointerUp={stopStockHold}
                      onPointerLeave={stopStockHold}
                      onPointerCancel={stopStockHold}
                      onClick={onStockStepClick(1)}
                    >
                      +
                    </button>
                  </span>
                  {stockStatus && (
                    <span className={`sa-stock-pill sa-stock-pill-${stockStatus.tone}`} data-testid="admin-product-stock-status">
                      <span className="sa-stock-dot" aria-hidden="true" />
                      {stockStatus.label}
                    </span>
                  )}
                </span>
                <FieldError id="admin-product-stock-error" testid="admin-product-stock-error" message={errors.stock} />
              </>
            )}
          </div>
        </div>
    </FormSection>
  );
  const statusSection = (
    <FormSection title="Trạng thái">
      <div className="sa-field">
        <span className="sa-field-label sa-visually-hidden">Trạng thái</span>
        {isView ? (
          <StatusBadge
            tone={isActive ? 'green' : 'gray'}
            label={isActive ? 'Đang bán' : 'Đang ẩn'}
            testid="admin-product-status-badge"
          />
        ) : (
          <Toggle
            checked={isActive}
            onChange={setIsActive}
            testid="admin-product-status-toggle"
            label={isActive ? 'Đang bán' : 'Đã ẩn'}
          />
        )}
      </div>
    </FormSection>
  );
  const imageSection = (
    <FormSection title="Hình ảnh">
        {isView ? (
          <ViewImageGallery prefix="admin-product-image" urls={readyUrls} />
        ) : (
          <ImageUploader prefix="admin-product-image" images={images} onChange={setImages} multiple max={8} />
        )}
    </FormSection>
  );
  const descSection = (
    <FormSection title="Mô tả">
        <div className="sa-field">
          <label className="sa-field-label sa-visually-hidden" htmlFor="admin-product-description">Mô tả</label>
          <textarea
            ref={descRef}
            id="admin-product-description"
            className={`sa-input sa-textarea-auto${isView ? ' sa-view-input' : ''}`}
            rows={3}
            value={isView ? orDash(description) : description}
            data-testid="admin-product-description-input"
            readOnly={isView}
            maxLength={2000}
            onChange={e => setDescription(e.target.value)}
          />
        </div>
    </FormSection>
  );
  const viewMetaNode = isView ? (
    <ViewMeta prefix="admin-product" createdAt={initial.createdAt} updatedAt={initial.updatedAt} updatedBy={initial.updatedBy} />
  ) : null;
  /** Drawer: 1 cột theo thứ tự cũ (cơ bản, giá, trạng thái, hình ảnh, mô tả). */
  const body = (
    <>
      {formErrorNode}
      {basicSection}
      {priceSection}
      {statusSection}
      {imageSection}
      {descSection}
      {viewMetaNode}
    </>
  );
  /** Trang full page (đợt 25/26): lưới 2 cột trái 1.6fr/phải 1fr — trái: thông
   *  tin cơ bản, mô tả, hình ảnh; phải: giá & tồn kho, trạng thái.
   *  Dưới 960px 1 cột. (Đợt 27: bỏ hẳn card "Xem trước" khỏi cột phải.) */
  const pageBody = (
    <>
      {formErrorNode}
      <div className="sa-product-form-cols">
        <div className="sa-product-form-col">{basicSection}{descSection}{imageSection}</div>
        <div className="sa-product-form-col sa-product-form-col-side">{priceSection}{statusSection}</div>
      </div>
      {viewMetaNode}
    </>
  );

  /** Trang full page (đợt 21): header sticky chứa tiêu đề + nút Lưu/Hủy ở trên
   *  cùng, form là <form> thường (không Drawer/overlay, không FormShell). */
  if (isPage) {
    return (
      <form ref={pageFormRef} onSubmit={isView ? undefined : handleSubmit} data-testid="admin-product-form" data-form-mode={mode} noValidate className="sa-product-page-form">
        <div className="sa-product-page-head sa-page-sticky-head">
          <div className="sa-product-page-head-text">
            <h2 data-testid="admin-product-form-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="sa-product-page-head-actions">
            <FormBackButton testid="admin-product-form-back-btn" onBack={handleBack} />
            {isView ? (
              <>
                <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-product-cancel-btn" onClick={requestClose}>
                  Đóng
                </button>
                {onSwitchToEdit && (
                  <button type="button" className="sa-btn" data-testid="admin-product-edit-btn" onClick={onSwitchToEdit}>
                    Chỉnh sửa
                  </button>
                )}
              </>
            ) : (
              <>
                <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-product-cancel-btn" onClick={requestClose}>
                  Hủy
                </button>
                <button type="submit" className="sa-btn" data-testid="admin-product-save-btn" disabled={submitting || (isEdit && !dirty)}>
                  {submitting ? (<><span className="sa-btn-spinner" aria-hidden="true" /> Đang lưu...</>) : isEdit ? 'Lưu thay đổi' : 'Lưu'}
                </button>
              </>
            )}
          </div>
        </div>
        {pageBody}
      </form>
    );
  }

  return (
    <FormShell
      width={760}
      title={title}
      description={subtitle}
      testid="admin-product-form-modal"
      formTestid="admin-product-form"
      formMode={mode}
      onClose={requestClose}
      onSubmit={isView ? undefined : handleSubmit}
      footer={isView ? (
        <>
          <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-product-cancel-btn" onClick={requestClose}>
            Đóng
          </button>
          {onSwitchToEdit && (
            <button type="button" className="sa-btn" data-testid="admin-product-edit-btn" onClick={onSwitchToEdit}>
              Chỉnh sửa
            </button>
          )}
        </>
      ) : (
        <>
          <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-product-cancel-btn" onClick={requestClose}>
            Hủy
          </button>
          <button type="submit" className="sa-btn" data-testid="admin-product-save-btn" disabled={submitting || (isEdit && !dirty)}>
            {submitting ? (<><span className="sa-btn-spinner" aria-hidden="true" /> Đang lưu...</>) : isEdit ? 'Lưu thay đổi' : 'Lưu'}
          </button>
        </>
      )}
    >
      {body}
    </FormShell>
  );
}
