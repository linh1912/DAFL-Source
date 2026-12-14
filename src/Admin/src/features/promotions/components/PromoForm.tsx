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
import '../styles/promo-value.css';

// 3. FORM KHUYẾN MÃI — Modal max 560px (đợt 18; KHÔNG có field ảnh:
//    backend không có entity nào chứa ảnh khuyến mãi)
// ============================================================================

export interface PromoFormInitial {
  id: string; code: string; description: string; discountType: string; discountValue: string;
  minOrderAmount: string; maxDiscountAmount: string; startDate: string; expiryDate: string;
  maxUses: string; maxUsesPerUser: string; minTier: string; scopeType: string;
  scopeCategoryId: string; scopeProductIds: string;
  /** Chế độ xem: nhãn trạng thái (vd "Nháp", "Đang chạy") + khối "Lịch sử". */
  statusLabel?: string;
  createdAt?: string; updatedAt?: string; updatedBy?: string;
}

export interface PromoSavePayload extends PromoFormInitial {
  /** Chỉ ở chế độ tạo: kích hoạt ngay sau khi tạo thành công. */
  activateNow: boolean;
}

const PROMO_ERROR_TESTID: Record<string, string> = {
  code: 'admin-promo-code-input',
  discountValue: 'admin-promo-value-input',
  minOrderAmount: 'admin-promo-min-order-input',
  maxDiscountAmount: 'admin-promo-max-discount-input',
  maxUses: 'admin-promo-max-uses-input',
  startDate: 'admin-promo-start-input',
  expiryDate: 'admin-promo-expiry-input',
  scope: 'admin-promo-code-input',
};

/** Ngày kết thúc ở form là <input type="date"> nên chỉ lấy phần YYYY-MM-DD. */
const toDateOnly = (s: string) => (s && s.includes('T') ? s.slice(0, 10) : s);

export const DISCOUNT_TYPE_LABEL: Record<string, string> = {
  Fixed: 'Cố định',
  Percentage: 'Phần trăm',
  FreeShip: 'Miễn phí ship',
};

/** Đợt 21 — PromoForm có 2 cách hiển thị: 'drawer' (FormShell 680px, đợt 18,
 *  giữ nguyên cho tương thích) và 'page' (trang full page: header sticky có
 *  nút Lưu/Hủy ở trên cùng, section/card, radio card chọn loại giảm, KHÔNG
 *  nút "Tạo mã ngẫu nhiên", KHÔNG dòng hướng dẫn dưới textbox, KHÔNG toggle
 *  "Kích hoạt ngay sau khi tạo"). Chỉ module Khuyến mãi dùng variant page;
 *  SP/Danh mục/Khách hàng vẫn Drawer. */
export function PromoForm({ initial, categories, onSave, onRequestClose, mode: modeProp, onSwitchToEdit, variant }: {
  initial: PromoFormInitial;
  categories: Array<{ id: string; name: string }>;
  onSave: (payload: PromoSavePayload) => Promise<FormSaveResult>;
  onRequestClose: (dirty: boolean) => void;
  mode?: FormMode;
  onSwitchToEdit?: () => void;
  variant?: 'drawer' | 'page';
}) {
  const isPage = variant === 'page';
  const normInitial: PromoFormInitial = { ...initial, expiryDate: toDateOnly(initial.expiryDate) };
  const isEdit = normInitial.id !== '';
  const mode: FormMode = modeProp ?? (isEdit ? 'edit' : 'create');
  const isView = mode === 'view';
  const [code, setCode] = useState(normInitial.code);
  const [description, setDescription] = useState(normInitial.description);
  const [discountType, setDiscountType] = useState(normInitial.discountType);
  const [discountValue, setDiscountValue] = useState(normInitial.discountValue);
  const [minOrderAmount, setMinOrderAmount] = useState(normInitial.minOrderAmount.replace(/\D/g, ''));
  const [maxDiscountAmount, setMaxDiscountAmount] = useState(normInitial.maxDiscountAmount.replace(/\D/g, ''));
  const [startDate, setStartDate] = useState(normInitial.startDate);
  const [expiryDate, setExpiryDate] = useState(normInitial.expiryDate);
  const [maxUses, setMaxUses] = useState(normInitial.maxUses);
  const [maxUsesPerUser, setMaxUsesPerUser] = useState(normInitial.maxUsesPerUser);
  const [minTier, setMinTier] = useState(normInitial.minTier);
  const [scopeType, setScopeType] = useState(normInitial.scopeType);
  const [scopeCategoryId, setScopeCategoryId] = useState(normInitial.scopeCategoryId);
  const [scopeProductIds, setScopeProductIds] = useState(normInitial.scopeProductIds);
  const [activateNow, setActivateNow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const dirty = isView ? false :
    code !== normInitial.code || description !== normInitial.description ||
    discountType !== normInitial.discountType || discountValue !== normInitial.discountValue ||
    minOrderAmount !== normInitial.minOrderAmount.replace(/\D/g, '') ||
    maxDiscountAmount !== normInitial.maxDiscountAmount.replace(/\D/g, '') ||
    startDate !== normInitial.startDate || expiryDate !== normInitial.expiryDate ||
    maxUses !== normInitial.maxUses || maxUsesPerUser !== normInitial.maxUsesPerUser ||
    minTier !== normInitial.minTier || scopeType !== normInitial.scopeType ||
    scopeCategoryId !== normInitial.scopeCategoryId || scopeProductIds !== normInitial.scopeProductIds ||
    activateNow;

  /** Validate khi lưu (đợt 21): lỗi hiện NGAY DƯỚI trường tương ứng + border đỏ.
   *  FreeShip ĐÃ CHỐT theo spec đợt 21: KHÔNG yêu cầu nhập giá trị (0 được phép)
   *  — chỉ Fixed/Percentage bắt buộc giá trị > 0 (Percentage ≤ 100). Trước đây
   *  validateAll bắt giá trị > 0 với MỌI loại giảm nên FreeShip luôn lỗi
   *  (điểm [CẦN XÁC MINH] cũ, nay đã chốt). Chế độ sửa cũng validate đầy đủ
   *  giá trị/trần/lượt/ngày như chế độ tạo (trước đây sửa chỉ kiểm đơn tối thiểu).
   *  So ngày theo phần YYYY-MM-DD: hết hạn phải SAU ngày bắt đầu. */
  const validateAll = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!discountType) errs.discountValue = REQUIRED_MSG;
    else if (discountType !== 'FreeShip') {
      const dv = Number(discountValue);
      if (discountValue.trim() === '') errs.discountValue = REQUIRED_MSG;
      else if (!(dv > 0) || (discountType === 'Percentage' && dv > 100)) {
        errs.discountValue = 'Giá trị giảm không hợp lệ (giảm % tối đa 100).';
      }
    }
    const minOrder = Number(minOrderAmount) || 0;
    if (minOrder < 0) errs.minOrderAmount = 'Đơn tối thiểu không được âm.';
    if (maxDiscountAmount.trim() !== '') {
      const md = Number(maxDiscountAmount);
      if (Number.isNaN(md) || md < 0) errs.maxDiscountAmount = 'Giảm tối đa không được âm.';
    }
    if (maxUses.trim() !== '') {
      const mu = Number(maxUses);
      if (!Number.isInteger(mu) || mu <= 0) errs.maxUses = 'Số lượt dùng tối đa phải là số nguyên dương.';
    }
    const startDay = startDate ? startDate.slice(0, 10) : '';
    const expiryDay = expiryDate ? expiryDate.slice(0, 10) : '';
    if (startDay && expiryDay && expiryDay <= startDay) {
      errs.expiryDate = 'Ngày hết hạn phải sau ngày bắt đầu.';
    }
    if (isEdit) return errs;
    const c = code.trim().toUpperCase();
    if (c === '') errs.code = REQUIRED_MSG;
    else if (!/^[A-Za-z0-9_-]{3,50}$/.test(c)) errs.code = 'Mã chỉ gồm chữ, số, gạch ngang/gạch dưới, từ 3 đến 50 ký tự.';
    if (scopeType === 'Category' && !scopeCategoryId) errs.scope = 'Voucher theo danh mục phải chọn danh mục.';
    if (scopeType === 'Product' && !scopeProductIds.trim()) errs.scope = 'Voucher theo sản phẩm phải chọn ít nhất 1 sản phẩm (nhập ID, cách nhau bằng dấu phẩy).';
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
      focusFirstError('admin-promo-form', errs,
        ['code', 'discountValue', 'minOrderAmount', 'maxDiscountAmount', 'maxUses', 'startDate', 'expiryDate', 'scope'], PROMO_ERROR_TESTID);
      return;
    }
    setSubmitting(true);
    const res = await onSave({
      id: normInitial.id,
      code: code.trim().toUpperCase(),
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      startDate,
      expiryDate,
      maxUses,
      maxUsesPerUser,
      minTier,
      scopeType,
      scopeCategoryId,
      scopeProductIds,
      // Đợt 21: trang full page KHÔNG tự kích hoạt sau khi tạo (tạo mới mặc định
      // Nháp) — activateNow luôn false ở variant page; Drawer cũ giữ toggle.
      activateNow: isPage ? false : (!isEdit && activateNow),
    });
    setSubmitting(false);
    if (!res.ok) {
      if (res.fieldErrors && Object.keys(res.fieldErrors).length > 0) {
        setErrors(prev => ({ ...prev, ...res.fieldErrors }));
        notifyDuplicate('promo', res.fieldErrors);
        focusFirstError('admin-promo-form', res.fieldErrors,
          ['code', 'discountValue', 'minOrderAmount', 'maxDiscountAmount', 'maxUses', 'startDate', 'expiryDate', 'scope'], PROMO_ERROR_TESTID);
      } else setFormError(res.error || 'Không lưu được khuyến mãi.');
      return;
    }
    const displayCode = code.trim().toUpperCase();
    if (isEdit) {
      notify.success(messages.toast.promo.updated.title, fmt(messages.toast.promo.updated.desc, { mã: displayCode }));
    } else {
      notify.success(messages.toast.promo.added.title, fmt(messages.toast.promo.added.desc, { mã: displayCode }));
    }
  };

  const requestClose = () => void requestDiscardConfirm(dirty, onRequestClose);
  const handleBack = () => goBackOrClose(dirty, onRequestClose);
  /** Đợt 21 — tiêu đề trang full page theo spec (ghi đè tiêu đề Drawer chỉ ở variant page). */
  const title = isPage
    ? (isView ? `Chi tiết khuyến mãi ${normInitial.code}` : isEdit ? 'Chỉnh sửa khuyến mãi' : 'Thêm mới khuyến mãi')
    : (isView ? `Chi tiết khuyến mãi ${normInitial.code}` : isEdit ? `Chỉnh sửa khuyến mãi ${normInitial.code}` : 'Tạo khuyến mãi mới');
  /** Đợt 26: chỉ giữ subtitle khi mang thông tin thật — ở chế độ sửa, ghi rõ
   *  trường nào sửa được (mã/loại giảm/phạm vi không đổi). Các subtitle còn
   *  lại ("Tạo ở trạng thái Nháp — bấm Kích hoạt để chạy", "Thiết lập thông
   *  tin...", "Xem thông tin khuyến mãi.") đã bỏ. */
  const subtitle: string | undefined = !isView && isEdit
    ? 'Voucher Nháp: chỉ sửa được mô tả, giá trị giảm, đơn tối thiểu, trần giảm, ngày kết thúc và tổng lượt. Mã, loại giảm và phạm vi không đổi.'
    : undefined;

  /** Radio card chọn loại giảm (đợt 24 — dùng chung cả 2 variant page/drawer,
   *  thay segmented đợt 18 + radio card ngang đợt 21): bấm cả card để chọn;
   *  card chọn viền xanh lá #166534 + nền #ecf8ef + ring 3px xanh nhạt, icon
   *  đổi sang nền xanh đậm chữ trắng, radio tô đầy. testid/role/aria-checked
   *  giữ nguyên — test Vitest/Selenium phụ thuộc vào chúng. */
  const discountTypeCard = (type: string, testid: string, label: string, desc: string, icon: React.ReactNode) => (
    <button
      key={type}
      type="button"
      role="radio"
      aria-checked={discountType === type}
      data-testid={testid}
      className={`pv-type-card${discountType === type ? ' pv-type-card-selected' : ''}`}
      disabled={isEdit}
      onClick={() => setDiscountType(type)}
    >
      <span className="pv-type-top" aria-hidden="true">
        <span className="pv-type-icon">{icon}</span>
        <span className="pv-type-radio" />
      </span>
      <span className="pv-type-name">{label}</span>
      <span className="pv-type-desc">{desc}</span>
    </button>
  );

  /** Điều hướng radiogroup loại giảm bằng phím mũi tên (đợt 24): Trái/Lên =
   *  loại trước, Phải/Xuống = loại sau, quay vòng; focus đi theo lựa chọn.
   *  Chế độ sửa khóa loại giảm (disabled) nên không đổi. */
  const onDiscountTypeKeyDown = (e: React.KeyboardEvent) => {
    if (isEdit) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const order = ['Fixed', 'Percentage', 'FreeShip'];
    const testidOf: Record<string, string> = {
      Fixed: 'admin-promo-discount-type-fixed',
      Percentage: 'admin-promo-discount-type-percent',
      FreeShip: 'admin-promo-discount-type-freeship',
    };
    const dir = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
    const next = order[(order.indexOf(discountType) + dir + order.length) % order.length];
    setDiscountType(next);
    const group = e.currentTarget as HTMLElement;
    group.querySelector<HTMLElement>(`[data-testid="${testidOf[next]}"]`)?.focus();
  };

  /** Đợt 24 — dải xem trước mức giảm (chỉ hiển thị, KHÔNG đổi state/validate):
   *  tính từ state đang nhập, cập nhật realtime. Quy tắc chốt:
   *  - Đơn tối thiểu 0/trống -> "cho mọi đơn hàng" (không hiện "cho đơn từ 0₫").
   *  - Phần trăm: không có giảm tối đa -> bỏ phần "(tối đa …)".
   *  - FreeShip chỉ cần đơn tối thiểu; chưa có giá trị giảm hợp lệ (Fixed/
   *    Percentage trống, = 0, % > 100, hoặc chưa chọn loại) -> câu muted
   *    "Nhập mức giảm để xem trước". */
  const dvDigits = discountValue.replace(/\D/g, '');
  const dvNum = dvDigits === '' ? NaN : Number(dvDigits);
  const minDigits = minOrderAmount.replace(/\D/g, '');
  const minNum = minDigits === '' ? 0 : Number(minDigits);
  const maxDigits = maxDiscountAmount.replace(/\D/g, '');
  const maxNum = maxDigits === '' ? 0 : Number(maxDigits);
  const minPart = minNum > 0 ? (<>đơn từ <strong>{formatMoneyVND(minDigits)}</strong></>) : 'mọi đơn hàng';
  let previewMuted = true;
  let previewContent: React.ReactNode = 'Nhập mức giảm để xem trước';
  if (discountType === 'Fixed' && dvNum > 0) {
    previewMuted = false;
    previewContent = (<>Giảm <strong>{formatMoneyVND(dvDigits)}</strong> cho {minPart}</>);
  } else if (discountType === 'Percentage' && dvNum >= 1 && dvNum <= 100) {
    previewMuted = false;
    previewContent = (
      <>Giảm <strong>{dvNum}%</strong>{maxNum > 0 ? (<> (tối đa <strong>{formatMoneyVND(maxDigits)}</strong>)</>) : null} cho {minPart}</>
    );
  } else if (discountType === 'FreeShip') {
    previewMuted = false;
    previewContent = (<>Miễn phí vận chuyển cho {minPart}</>);
  }

  /** Nội dung form dùng chung cho cả 2 variant (đợt 21): Drawer (FormShell) và
   *  trang full page (form thường + header sticky). Chỉ khác cách bọc ngoài. */
  const body = (
    <>
      {formError && <p className="sa-error" role="alert">{formError}</p>}
      {!isView && errors.scope && <p className="sa-error" role="alert">{errors.scope}</p>}
      <FormSection title="Thông tin cơ bản">
        <div className="sa-form-grid">
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-promo-code">Mã{!isView && <Req />}</label>
            {isView ? (
              <ViewInput id="admin-promo-code" testid="admin-promo-code-input" value={orDash(code)} />
            ) : (
              <>
                <span className="sa-code-row">
                  <input
                    id="admin-promo-code"
                    className={`sa-input${errors.code ? ' sa-input-error' : ''}`}
                    value={code}
                    data-testid="admin-promo-code-input"
                    aria-describedby={errors.code ? 'admin-promo-code-error' : undefined}
                    disabled={isEdit}
                    maxLength={50}
                    onChange={e => { setCode(e.target.value.toUpperCase()); setErrors(prev => clearError(prev, 'code')); }}
                    onBlur={() => validateField('code')}
                  />
                  {!isPage && !isEdit && (
                    <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-promo-generate-code-btn" onClick={() => setCode(randomPromoCode())}>
                      Tạo mã ngẫu nhiên
                    </button>
                  )}
                </span>
                <FieldError id="admin-promo-code-error" testid="admin-promo-code-error" message={errors.code} />
              </>
            )}
          </div>
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-promo-description">Mô tả</label>
            {isView ? (
              <ViewInput id="admin-promo-description" testid="admin-promo-description-input" value={orDash(description)} />
            ) : (
              <input
                id="admin-promo-description"
                className="sa-input"
                value={description}
                data-testid="admin-promo-description-input"
                onChange={e => setDescription(e.target.value)}
              />
            )}
          </div>
          {isView && normInitial.statusLabel && (
            <div className="sa-field">
              <span className="sa-field-label">Trạng thái</span>
              <StatusBadge tone="blue" label={normInitial.statusLabel} testid="admin-promo-status-badge" />
            </div>
          )}
        </div>
      </FormSection>
      <FormSection title="Giá trị giảm" className="pv-card">
        {isView ? (
          <div className="sa-form-grid">
            <div className="sa-field">
              <span className="sa-field-label">Loại giảm</span>
              <ViewInput id="admin-promo-discount-type" testid="admin-promo-discount-type-value" value={DISCOUNT_TYPE_LABEL[discountType] ?? discountType} />
            </div>
            <div className="sa-field">
              <label className="sa-field-label" htmlFor="admin-promo-value">Giá trị giảm</label>
              <ViewInput
                id="admin-promo-value"
                testid="admin-promo-value-input"
                value={discountValue.trim() === '' ? '—' : discountType === 'Percentage' ? `${discountValue.replace(/\D/g, '')}%` : formatMoneyVND(discountValue)}
              />
            </div>
            <div className="sa-field">
              <label className="sa-field-label" htmlFor="admin-promo-min-order">Đơn tối thiểu</label>
              <ViewInput id="admin-promo-min-order" testid="admin-promo-min-order-input" value={minOrderAmount === '' ? '—' : formatMoneyVND(minOrderAmount)} />
            </div>
            {discountType === 'Percentage' && (
              <div className="sa-field">
                <label className="sa-field-label" htmlFor="admin-promo-max-discount">Giảm tối đa</label>
                <ViewInput id="admin-promo-max-discount" testid="admin-promo-max-discount-input" value={maxDiscountAmount === '' ? '—' : formatMoneyVND(maxDiscountAmount)} />
              </div>
            )}
            <div className="sa-field">
              <label className="sa-field-label" htmlFor="admin-promo-max-uses">Số lượt dùng tối đa</label>
              <ViewInput id="admin-promo-max-uses" testid="admin-promo-max-uses-input" value={maxUses.trim() === '' ? '—' : maxUses.replace(/\D/g, '')} />
            </div>
          </div>
        ) : (
          <div className="pv-body">
            <div className="pv-step">
              <span className="sa-field-label pv-step-title" id="admin-promo-discount-type-label">Loại giảm<Req /></span>
              <span className="pv-type-grid" role="radiogroup" aria-labelledby="admin-promo-discount-type-label" onKeyDown={onDiscountTypeKeyDown}>
                {discountTypeCard('Fixed', 'admin-promo-discount-type-fixed', 'Cố định', 'Giảm một số tiền cụ thể trên đơn hàng', <Banknote size={20} strokeWidth={2} aria-hidden="true" />)}
                {discountTypeCard('Percentage', 'admin-promo-discount-type-percent', 'Phần trăm', 'Giảm theo tỷ lệ % trên giá trị đơn hàng', <Percent size={20} strokeWidth={2} aria-hidden="true" />)}
                {discountTypeCard('FreeShip', 'admin-promo-discount-type-freeship', 'Miễn phí ship', 'Miễn phí vận chuyển cho đơn hàng', <Truck size={20} strokeWidth={2} aria-hidden="true" />)}
              </span>
            </div>
            <div className="pv-step-divider" aria-hidden="true" />
            <div className="pv-step">
              <span className="sa-field-label pv-step-title">Mức giảm</span>
              <div className="pv-amounts" key={discountType}>
                <div className="pv-amounts-grid">
                  <div className={`sa-field pv-field${errors.discountValue ? ' pv-field-error' : ''}`}>
                    <label className="sa-field-label" htmlFor="admin-promo-value">Giá trị giảm{discountType !== 'FreeShip' && <Req />}</label>
                    {discountType === 'Percentage' ? (
                      <>
                        <span className="sa-money-wrap">
                          <input
                            id="admin-promo-value"
                            className={`sa-input sa-money-input${errors.discountValue ? ' sa-input-error' : ''}`}
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            value={discountValue.replace(/\D/g, '')}
                            data-testid="admin-promo-value-input"
                            aria-describedby={errors.discountValue ? 'admin-promo-value-error' : undefined}
                            onChange={e => { setDiscountValue(e.target.value.replace(/\D/g, '')); setErrors(prev => clearError(prev, 'discountValue')); }}
                            onBlur={() => validateField('discountValue')}
                          />
                          <span className="sa-money-suffix" aria-hidden="true">%</span>
                        </span>
                        <FieldError id="admin-promo-value-error" testid="admin-promo-value-error" message={errors.discountValue} />
                      </>
                    ) : discountType === 'FreeShip' ? null : (
                      <>
                        <MoneyInput
                          id="admin-promo-value"
                          value={discountValue.replace(/\D/g, '')}
                          onChange={v => { setDiscountValue(v); setErrors(prev => clearError(prev, 'discountValue')); }}
                          testid="admin-promo-value-input"
                          errorId={errors.discountValue ? 'admin-promo-value-error' : undefined}
                          error={!!errors.discountValue}
                        />
                        <FieldError id="admin-promo-value-error" testid="admin-promo-value-error" message={errors.discountValue} />
                      </>
                    )}
                  </div>
                  <div className={`sa-field pv-field${errors.minOrderAmount ? ' pv-field-error' : ''}`}>
                    <label className="sa-field-label" htmlFor="admin-promo-min-order">Đơn tối thiểu</label>
                    <MoneyInput
                      id="admin-promo-min-order"
                      value={minOrderAmount}
                      onChange={v => { setMinOrderAmount(v); setErrors(prev => clearError(prev, 'minOrderAmount')); }}
                      testid="admin-promo-min-order-input"
                      errorId={errors.minOrderAmount ? 'admin-promo-min-order-error' : undefined}
                      error={!!errors.minOrderAmount}
                    />
                    <FieldError id="admin-promo-min-order-error" testid="admin-promo-min-order-error" message={errors.minOrderAmount} />
                  </div>
                  {discountType === 'Percentage' && (
                    <div className={`sa-field pv-field${errors.maxDiscountAmount ? ' pv-field-error' : ''}`}>
                      <label className="sa-field-label" htmlFor="admin-promo-max-discount">Giảm tối đa</label>
                      <MoneyInput
                        id="admin-promo-max-discount"
                        value={maxDiscountAmount}
                        onChange={v => { setMaxDiscountAmount(v); setErrors(prev => clearError(prev, 'maxDiscountAmount')); }}
                        testid="admin-promo-max-discount-input"
                        errorId={errors.maxDiscountAmount ? 'admin-promo-max-discount-error' : undefined}
                        error={!!errors.maxDiscountAmount}
                      />
                      <FieldError id="admin-promo-max-discount-error" testid="admin-promo-max-discount-error" message={errors.maxDiscountAmount} />
                    </div>
                  )}
                  <div className={`sa-field pv-field${errors.maxUses ? ' pv-field-error' : ''}`}>
                    <label className="sa-field-label" htmlFor="admin-promo-max-uses">Số lượt dùng tối đa</label>
                    <input
                      id="admin-promo-max-uses"
                      className={`sa-input${errors.maxUses ? ' sa-input-error' : ''}`}
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={maxUses.replace(/\D/g, '')}
                      data-testid="admin-promo-max-uses-input"
                      aria-describedby={errors.maxUses ? 'admin-promo-max-uses-error' : undefined}
                      onChange={e => { setMaxUses(e.target.value.replace(/\D/g, '')); setErrors(prev => clearError(prev, 'maxUses')); }}
                      onBlur={() => validateField('maxUses')}
                    />
                    <FieldError id="admin-promo-max-uses-error" testid="admin-promo-max-uses-error" message={errors.maxUses} />
                  </div>
                </div>
              </div>
            </div>
            <p className={`pv-preview${previewMuted ? ' pv-preview-muted' : ''}`} data-testid="admin-promo-value-preview" role="status" aria-live="polite">
              <Sparkles size={18} strokeWidth={2} aria-hidden="true" />
              <span>{previewContent}</span>
            </p>
          </div>
        )}
      </FormSection>
      <FormSection title="Thời gian & phạm vi">
        <div className="sa-form-grid">
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-promo-start">Ngày bắt đầu</label>
            {isView ? (
              <ViewInput id="admin-promo-start" testid="admin-promo-start-input" value={formatDateTimeVN(startDate)} />
            ) : (
              <input
                id="admin-promo-start"
                className="sa-input"
                type="datetime-local"
                value={startDate}
                data-testid="admin-promo-start-input"
                disabled={isEdit}
                onChange={e => { setStartDate(e.target.value); setErrors(prev => clearError(prev, 'expiryDate')); }}
              />
            )}
          </div>
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-promo-expiry">Ngày hết hạn</label>
            {isView ? (
              <ViewInput id="admin-promo-expiry" testid="admin-promo-expiry-input" value={formatDateVN(expiryDate)} />
            ) : (
              <>
                <input
                  id="admin-promo-expiry"
                  className={`sa-input${errors.expiryDate ? ' sa-input-error' : ''}`}
                  type="date"
                  value={expiryDate}
                  data-testid="admin-promo-expiry-input"
                  aria-describedby={errors.expiryDate ? 'admin-promo-expiry-error' : undefined}
                  onChange={e => { setExpiryDate(e.target.value); setErrors(prev => clearError(prev, 'expiryDate')); }}
                  onBlur={() => validateField('expiryDate')}
                />
                <FieldError id="admin-promo-expiry-error" testid="admin-promo-expiry-error" message={errors.expiryDate} />
              </>
            )}
          </div>
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-promo-max-uses-per-user">Lượt dùng / người</label>
            {isView ? (
              <ViewInput id="admin-promo-max-uses-per-user" testid="admin-promo-max-uses-per-user-input" value={maxUsesPerUser.trim() === '' ? '—' : maxUsesPerUser} />
            ) : (
              <input
                id="admin-promo-max-uses-per-user"
                className="sa-input"
                type="number"
                min={1}
                value={maxUsesPerUser}
                disabled={isEdit}
                onChange={e => setMaxUsesPerUser(e.target.value)}
              />
            )}
          </div>
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-promo-min-tier">Hạng tối thiểu</label>
            <select
              id="admin-promo-min-tier"
              className={`sa-input${isView ? ' sa-view-input' : ''}`}
              value={minTier}
              disabled={isEdit || isView}
              onChange={e => setMinTier(e.target.value)}
            >
              <option value="">Không giới hạn hạng</option>
              <option value="Member">Thường</option>
              <option value="Silver">Bạc</option>
              <option value="Gold">Vàng</option>
              <option value="Diamond">Kim cương</option>
            </select>
          </div>
          <div className="sa-field">
            <label className="sa-field-label" htmlFor="admin-promo-scope">Phạm vi áp dụng</label>
            <select
              id="admin-promo-scope"
              className={`sa-input${isView ? ' sa-view-input' : ''}`}
              value={scopeType}
              disabled={isEdit || isView}
              onChange={e => { setScopeType(e.target.value); setErrors(prev => clearError(prev, 'scope')); }}
            >
              <option value="All">Toàn sàn</option>
              <option value="Category">Theo danh mục</option>
              <option value="Product">Theo sản phẩm</option>
            </select>
          </div>
          {scopeType === 'Category' && (
            <div className="sa-field sa-field-wide">
              <label className="sa-field-label" htmlFor="admin-promo-scope-category">Danh mục áp dụng</label>
              <select
                id="admin-promo-scope-category"
                className={`sa-input${isView ? ' sa-view-input' : ''}`}
                value={scopeCategoryId}
                disabled={isView}
                onChange={e => { setScopeCategoryId(e.target.value); setErrors(prev => clearError(prev, 'scope')); }}
              >
                <option value="">— Chọn danh mục —</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          )}
          {scopeType === 'Product' && (
            <div className="sa-field sa-field-wide">
              <label className="sa-field-label" htmlFor="admin-promo-scope-products">ID sản phẩm, cách nhau bằng dấu phẩy</label>
              {isView ? (
                <ViewInput id="admin-promo-scope-products" testid="admin-promo-scope-products-input" value={orDash(scopeProductIds)} />
              ) : (
                <input
                  id="admin-promo-scope-products"
                  className="sa-input"
                  value={scopeProductIds}
                  onChange={e => { setScopeProductIds(e.target.value); setErrors(prev => clearError(prev, 'scope')); }}
                />
              )}
            </div>
          )}
          {!isPage && !isEdit && !isView && (
            <div className="sa-field sa-field-wide">
              <span className="sa-field-label">Trạng thái</span>
              <Toggle
                checked={activateNow}
                onChange={setActivateNow}
                testid="admin-promo-status-toggle"
                label={activateNow ? 'Kích hoạt ngay sau khi tạo' : 'Tạo ở trạng thái Nháp'}
              />
            </div>
          )}
        </div>
      </FormSection>
      {isView && (
        <ViewMeta prefix="admin-promo" createdAt={normInitial.createdAt} updatedAt={normInitial.updatedAt} updatedBy={normInitial.updatedBy} />
      )}
    </>
  );

  /** Trang full page (đợt 21): header sticky chứa tiêu đề + nút Lưu/Hủy ở trên
   *  cùng, form là <form> thường (không Drawer/overlay, không FormShell). */
  if (isPage) {
    return (
      <form onSubmit={isView ? undefined : handleSubmit} data-testid="admin-promo-form" data-form-mode={mode} noValidate className="sa-promo-page-form">
        <div className="sa-promo-page-head sa-page-sticky-head">
          <div className="sa-promo-page-head-text">
            <h2 data-testid="admin-promo-form-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="sa-promo-page-head-actions">
            <FormBackButton testid="admin-promo-form-back-btn" onBack={handleBack} />
            {isView ? (
              <>
                <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-promo-cancel-btn" onClick={requestClose}>
                  Đóng
                </button>
                {onSwitchToEdit && (
                  <button type="button" className="sa-btn" data-testid="admin-promo-view-edit-btn" onClick={onSwitchToEdit}>
                    Chỉnh sửa
                  </button>
                )}
              </>
            ) : (
              <>
                <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-promo-cancel-btn" onClick={requestClose}>
                  Hủy
                </button>
                <button type="submit" className="sa-btn" data-testid="admin-promo-save-btn" disabled={submitting || (isEdit && !dirty)}>
                  <Save size={16} strokeWidth={2} aria-hidden="true" /> {submitting ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Lưu'}
                </button>
              </>
            )}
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
      testid="admin-promo-form-modal"
      formTestid="admin-promo-form"
      formMode={mode}
      onClose={requestClose}
      onSubmit={isView ? undefined : handleSubmit}
      footer={isView ? (
        <>
          <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-promo-cancel-btn" onClick={requestClose}>
            Đóng
          </button>
          {onSwitchToEdit && (
            <button type="button" className="sa-btn" data-testid="admin-promo-view-edit-btn" onClick={onSwitchToEdit}>
              Chỉnh sửa
            </button>
          )}
        </>
      ) : (
        <>
          <button type="button" className="sa-btn sa-btn-ghost" data-testid="admin-promo-cancel-btn" onClick={requestClose}>
            Hủy
          </button>
          <button type="submit" className="sa-btn" data-testid="admin-promo-save-btn" disabled={submitting || (isEdit && !dirty)}>
            {submitting ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Lưu'}
          </button>
        </>
      )}
    >
      {body}
    </FormShell>
  );
}
