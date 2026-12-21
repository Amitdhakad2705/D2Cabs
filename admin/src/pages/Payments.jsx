import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, qs } from '../api';
import { Badge, ErrorText, Field, Icon, Loading, Modal, Pager, downloadCsv, fmtDateTime, inr, istDateISO, label, useFetch } from '../components/ui';

function RefundModal({ payment, onClose, onDone }) {
  const max = payment.amount - (payment.refund?.amount || 0);
  const [amount, setAmount] = useState(String(max));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go() {
    setBusy(true);
    setErr('');
    try {
      await api.post(`/admin/payments/${payment._id}/refund`, { amount: Number(amount), reason });
      onDone();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal title="Refund payment" onClose={onClose}>
      <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Maximum refund: <strong className="text-light-on-surface dark:text-dark-on-surface">{inr(max)}</strong>. It is returned through Razorpay.
      </p>
      <Field label="Amount (₹)"><input max={max} min="1" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      <Field label="Reason"><input value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      <ErrorText>{err}</ErrorText>
      <div className="flex justify-end gap-sm pt-sm">
        <button className="px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-lg" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className="px-lg py-sm rounded-sm bg-error text-on-error text-label-lg font-semibold disabled:opacity-50"
          disabled={busy}
          type="button"
          onClick={go}
        >
          {busy ? 'Refunding…' : 'Refund'}
        </button>
      </div>
    </Modal>
  );
}

const FILTERS = ['', 'PAID', 'PENDING', 'FAILED', 'REFUNDED'];

export default function Payments() {
  const [params, setParams] = useSearchParams();
  const status = FILTERS.includes(params.get('status') || '') ? params.get('status') || '' : '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [refund, setRefund] = useState(null);
  const { data, error, loading, reload } = useFetch(() => api.get(`/admin/payments${qs({ status, page })}`), [status, page]);

  function updateParams(patch) {
    const cur = { status, page: page > 1 ? String(page) : '', ...patch };
    const next = {};
    if (cur.status) next.status = cur.status;
    if (cur.page && Number(cur.page) > 1) next.page = String(cur.page);
    setParams(next);
  }

  const summary = data?.summary;

  function handleExportCsv() {
    if (!data?.payments?.length) return;
    downloadCsv(
      `d2cabs-payments-${istDateISO(0)}.csv`,
      ['Date & Time', 'Booking ID', 'Customer', 'Phone', 'Amount (INR)', 'Refunded (INR)', 'Method', 'Status'],
      data.payments.map((p) => [
        fmtDateTime(p.paidAt || p.createdAt),
        p.bookingId?.bookingId || '',
        p.bookingId?.customerDetails?.name || '',
        p.bookingId?.customerDetails?.phone || '',
        Math.round(p.amount || 0),
        Math.round(p.refund?.amount || 0),
        p.method || '',
        label(p.status),
      ])
    );
  }

  return (
    <div className="flex flex-col gap-xl">
      {summary && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-lg">
          <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-lg shadow-sm">
            <div className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Net Collected</div>
            <div className="text-headline-md font-headline font-bold text-success tabular-nums mt-xs">
              {inr(summary.collected)}
            </div>
            <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-xs tabular-nums">
              {summary.paidCount} completed payments
            </div>
          </article>
          <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-lg shadow-sm">
            <div className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Total Refunded</div>
            <div className="text-headline-md font-headline font-bold text-info tabular-nums mt-xs">
              {inr(summary.refunded)}
            </div>
          </article>
          <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-lg shadow-sm">
            <div className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Incomplete Checkouts</div>
            <div className="text-headline-md font-headline font-bold text-warning tabular-nums mt-xs">
              {inr(summary.pendingAmount)}
            </div>
          </article>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-wrap items-center gap-sm">
          {FILTERS.map((s) => {
            const active = status === s;
            return (
              <button
                key={s || 'ALL'}
                className={`px-md py-sm rounded-full text-label-sm transition-colors ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                    : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                }`}
                type="button"
                onClick={() => {
                  updateParams({ status: s, page: '' });
                }}
              >
                {s ? s[0] + s.slice(1).toLowerCase() : 'All'}
              </button>
            );
          })}
        </div>

        <button
          className="inline-flex items-center gap-xs px-md py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant disabled:opacity-40"
          disabled={!data?.payments?.length}
          type="button"
          onClick={handleExportCsv}
        >
          <Icon name="download" className="text-[17px]" />
          <span>Export CSV</span>
        </button>
      </div>

      <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        &ldquo;Pending&rdquo; rows are payment attempts that were started but not completed.
      </p>

      <ErrorText>{error}</ErrorText>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
        {loading && !data ? (
          <Loading />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-variant dark:bg-dark-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <tr>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">When</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Booking</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Customer</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Amount</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Method</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Status</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {data.payments.length === 0 && (
                      <tr>
                        <td className="p-xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" colSpan={7}>
                          No payments.
                        </td>
                      </tr>
                    )}
                    {data.payments.map((p) => (
                      <tr key={p._id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low">
                        <td className="px-lg py-md tabular-nums text-body-sm">{fmtDateTime(p.paidAt || p.createdAt)}</td>
                        <td className="px-lg py-md font-mono text-mono-md font-semibold">
                          {p.bookingId ? (
                            <Link className="text-info dark:text-taxi-amber hover:underline" to={`/bookings/${p.bookingId._id}`}>
                              {p.bookingId.bookingId}
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-lg py-md">
                          <div className="font-medium">{p.bookingId?.customerDetails?.name || '—'}</div>
                          <div className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {p.bookingId?.customerDetails?.phone}
                          </div>
                        </td>
                        <td className="px-lg py-md text-right tabular-nums">
                          <div className="font-semibold">{inr(p.amount)}</div>
                          {p.refund?.amount > 0 && (
                            <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              refunded {inr(p.refund.amount)}
                            </div>
                          )}
                        </td>
                        <td className="px-lg py-md text-body-sm">{p.method || '—'}</td>
                        <td className="px-lg py-md"><Badge status={p.status} /></td>
                        <td className="px-lg py-md text-right">
                          {p.status === 'PAID' && p.razorpayPaymentId ? (
                            <button
                              className="px-md py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
                              type="button"
                              onClick={() => setRefund(p)}
                            >
                              Refund
                            </button>
                          ) : (
                            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={data.page} pages={data.pages} onPage={(p) => updateParams({ page: p > 1 ? String(p) : '' })} />
            </>
          )
        )}
      </section>

      {refund && (
        <RefundModal
          payment={refund}
          onClose={() => setRefund(null)}
          onDone={() => {
            setRefund(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
