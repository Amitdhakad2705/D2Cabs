import { useState } from 'react';
import { api } from '../api';
import { ErrorText, Field, Icon, Loading, Modal, fmtDate, inr, useFetch } from '../components/ui';

const EMPTY = {
  code: '',
  description: '',
  discountType: 'percent',
  discountValue: 10,
  minOrderAmount: 0,
  maxDiscount: 200,
  expiresAt: '',
  usageLimit: 0,
  active: true,
};

function CouponModal({ coupon, onClose, onSaved }) {
  const editing = Boolean(coupon);
  const [f, setF] = useState(
    coupon
      ? {
          code: coupon.code,
          description: coupon.description || '',
          discountType: coupon.discountType || 'percent',
          discountValue: coupon.discountValue || 10,
          minOrderAmount: coupon.minOrderAmount || 0,
          maxDiscount: coupon.maxDiscount || 0,
          expiresAt: coupon.expiresAt ? String(coupon.expiresAt).slice(0, 10) : '',
          usageLimit: coupon.usageLimit || 0,
          active: coupon.active !== false,
        }
      : EMPTY
  );
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const body = {
      code: f.code.trim().toUpperCase(),
      description: f.description.trim(),
      discountType: f.discountType,
      discountValue: Number(f.discountValue),
      minOrderAmount: Number(f.minOrderAmount) || 0,
      maxDiscount: f.discountType === 'percent' ? Number(f.maxDiscount) || 0 : 0,
      expiresAt: f.expiresAt || null,
      usageLimit: Number(f.usageLimit) || 0,
      active: f.active,
    };
    try {
      if (editing) await api.put(`/admin/coupons/${coupon._id}`, body);
      else await api.post('/admin/coupons', body);
      onSaved();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={editing ? `Edit ${coupon.code}` : 'New promo code'} onClose={onClose}>
      <form className="flex flex-col gap-md" onSubmit={submit}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Field label="Promo code">
            <input
              className="font-mono uppercase"
              maxLength={24}
              placeholder="FIRST10"
              required
              value={f.code}
              onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })}
            />
          </Field>
          <Field label="Discount type">
            <select value={f.discountType} onChange={(e) => setF({ ...f, discountType: e.target.value })}>
              <option value="percent">Percentage (%)</option>
              <option value="flat">Flat amount (₹)</option>
            </select>
          </Field>
        </div>

        <Field label="Description (shown to customer)">
          <input
            maxLength={160}
            placeholder="10% off up to ₹200 on Indore trips"
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
          <Field label={f.discountType === 'percent' ? 'Discount (%)' : 'Discount (₹)'}>
            <input
              max={f.discountType === 'percent' ? 90 : 50000}
              min="1"
              required
              type="number"
              value={f.discountValue}
              onChange={(e) => setF({ ...f, discountValue: e.target.value })}
            />
          </Field>
          <Field label="Min fare (₹)">
            <input
              min="0"
              type="number"
              value={f.minOrderAmount}
              onChange={(e) => setF({ ...f, minOrderAmount: e.target.value })}
            />
          </Field>
          {f.discountType === 'percent' ? (
            <Field hint="0 = no cap" label="Max cap (₹)">
              <input
                min="0"
                type="number"
                value={f.maxDiscount}
                onChange={(e) => setF({ ...f, maxDiscount: e.target.value })}
              />
            </Field>
          ) : (
            <Field hint="0 = unlimited" label="Max uses">
              <input
                min="0"
                type="number"
                value={f.usageLimit}
                onChange={(e) => setF({ ...f, usageLimit: e.target.value })}
              />
            </Field>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Field hint="Leave blank for no expiry" label="Expiry date">
            <input type="date" value={f.expiresAt} onChange={(e) => setF({ ...f, expiresAt: e.target.value })} />
          </Field>
          {f.discountType === 'percent' && (
            <Field hint="0 = unlimited" label="Total usage limit">
              <input
                min="0"
                type="number"
                value={f.usageLimit}
                onChange={(e) => setF({ ...f, usageLimit: e.target.value })}
              />
            </Field>
          )}
        </div>

        <label className="flex items-center gap-sm text-body-sm cursor-pointer">
          <input checked={f.active} type="checkbox" onChange={(e) => setF({ ...f, active: e.target.checked })} />
          <span>Active (customers can apply on checkout)</span>
        </label>

        <ErrorText>{err}</ErrorText>
        <div className="flex justify-end gap-sm pt-sm">
          <button
            className="px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-lg"
            type="button"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold disabled:opacity-50"
            disabled={busy}
            type="submit"
          >
            {busy ? 'Saving…' : 'Save promo code'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Coupons() {
  const { data, error, loading, reload } = useFetch(() => api.get('/admin/coupons'));
  const [modal, setModal] = useState(null);
  const [msg, setMsg] = useState('');

  async function toggleActive(c) {
    setMsg('');
    try {
      await api.put(`/admin/coupons/${c._id}`, { active: !c.active });
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function remove(c) {
    if (!window.confirm(`Delete promo code ${c.code}?`)) return;
    setMsg('');
    try {
      await api.del(`/admin/coupons/${c._id}`);
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  const list = data?.coupons || [];

  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Create discount codes for Indore outstation, local, and airport bookings.
          </p>
        </div>
        <button
          className="inline-flex items-center gap-xs px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold"
          type="button"
          onClick={() => setModal('new')}
        >
          <Icon name="add" className="text-[18px]" />
          <span>New promo code</span>
        </button>
      </div>

      <ErrorText>{error || msg}</ErrorText>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
        {loading && !data ? (
          <Loading />
        ) : list.length === 0 ? (
          <div className="p-2xl text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No promo codes yet. Click &ldquo;New promo code&rdquo; to add one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-variant dark:bg-dark-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Code</th>
                  <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Offer</th>
                  <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Rules</th>
                  <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Used</th>
                  <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Status</th>
                  <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {list.map((c) => {
                  const expired = c.expiresAt && new Date(c.expiresAt).getTime() < Date.now();
                  return (
                    <tr key={c._id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low">
                      <td className="px-lg py-md">
                        <div className="font-mono font-bold text-body-md">{c.code}</div>
                        {c.description && (
                          <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {c.description}
                          </div>
                        )}
                      </td>
                      <td className="px-lg py-md text-body-sm font-semibold tabular-nums">
                        {c.discountType === 'flat' ? `${inr(c.discountValue)} OFF` : `${c.discountValue}% OFF`}
                        {c.discountType === 'percent' && c.maxDiscount > 0 && (
                          <span className="text-label-sm font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {' '}
                            (max {inr(c.maxDiscount)})
                          </span>
                        )}
                      </td>
                      <td className="px-lg py-md text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        <div>Min fare: {c.minOrderAmount > 0 ? inr(c.minOrderAmount) : 'None'}</div>
                        <div>Expiry: {c.expiresAt ? fmtDate(c.expiresAt) : 'No expiry'}</div>
                      </td>
                      <td className="px-lg py-md text-body-sm tabular-nums">
                        {c.usedCount || 0} / {c.usageLimit > 0 ? c.usageLimit : '∞'}
                      </td>
                      <td className="px-lg py-md">
                        <span
                          className={`inline-flex px-md py-xs rounded-full text-label-sm font-semibold ${
                            !c.active || expired
                              ? 'bg-error-container text-on-error-container'
                              : 'bg-success-container text-on-success-container'
                          }`}
                        >
                          {expired ? 'Expired' : c.active ? 'Active' : 'Paused'}
                        </span>
                      </td>
                      <td className="px-lg py-md text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-xs">
                          <button
                            className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
                            type="button"
                            onClick={() => setModal(c)}
                          >
                            Edit
                          </button>
                          <button
                            className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
                            type="button"
                            onClick={() => toggleActive(c)}
                          >
                            {c.active ? 'Pause' : 'Enable'}
                          </button>
                          <button
                            className="px-sm py-xs rounded-xs text-error text-label-sm hover:bg-error-container"
                            type="button"
                            onClick={() => remove(c)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal && (
        <CouponModal
          coupon={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
