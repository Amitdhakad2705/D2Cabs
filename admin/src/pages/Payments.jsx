import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, qs } from '../api';
import { Badge, ErrorText, Field, Icon, Loading, Modal, Pager, downloadCsv, fmtDate, fmtDateTime, inr, istDateISO, label, useFetch, whatsappUrl } from '../components/ui';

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
  const isManual = !payment.razorpayPaymentId || payment.razorpayPaymentId.startsWith('pay_demo_');
  return (
    <Modal title="Refund payment" onClose={onClose}>
      <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Maximum refund: <strong className="text-light-on-surface dark:text-dark-on-surface">{inr(max)}</strong>.{' '}
        {isManual ? 'Recorded in D2Cabs and debited from booking.' : 'Returned through Razorpay.'}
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
  const tab = params.get('tab') === 'collections' ? 'collections' : 'transactions';
  const status = FILTERS.includes(params.get('status') || '') ? params.get('status') || '' : '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [refund, setRefund] = useState(null);
  const [remindingId, setRemindingId] = useState('');
  const [remindMsg, setRemindMsg] = useState('');
  const { data, error, loading, reload } = useFetch(() => api.get(`/admin/payments${qs({ status, page })}`), [status, page]);
  const col = useFetch(() => api.get('/admin/payments/collections'), []);

  function updateParams(patch) {
    const cur = { tab, status, page: page > 1 ? String(page) : '', ...patch };
    const next = {};
    if (cur.tab && cur.tab !== 'transactions') next.tab = cur.tab;
    if (cur.status) next.status = cur.status;
    if (cur.page && Number(cur.page) > 1) next.page = String(cur.page);
    setParams(next);
  }

  async function sendReminder(b) {
    setRemindingId(b._id);
    setRemindMsg('');
    try {
      const r = await api.post(`/admin/bookings/${b._id}/remind-payment`, {});
      setRemindMsg(r.message || `Reminder sent for ${b.bookingId}.`);
    } catch (e) {
      setRemindMsg(e.message);
    } finally {
      setRemindingId('');
    }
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
        <div className="inline-flex rounded-sm bg-light-surface-variant dark:bg-dark-surface-variant p-xs gap-xs">
          <button
            className={`px-md py-xs rounded-xs text-label-sm transition-colors ${
              tab === 'transactions'
                ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-semibold shadow-sm'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
            type="button"
            onClick={() => updateParams({ tab: 'transactions', page: '' })}
          >
            Transactions ({data?.total ?? '—'})
          </button>
          <button
            className={`px-md py-xs rounded-xs text-label-sm transition-colors ${
              tab === 'collections'
                ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-semibold shadow-sm'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
            type="button"
            onClick={() => updateParams({ tab: 'collections', page: '' })}
          >
            Pending Collections ({col.data?.collections?.length ?? 0})
          </button>
        </div>

        {tab === 'transactions' && (
          <button
            className="inline-flex items-center gap-xs px-md py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant disabled:opacity-40"
            disabled={!data?.payments?.length}
            type="button"
            onClick={handleExportCsv}
          >
            <Icon name="download" className="text-[17px]" />
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {tab === 'collections' ? (
        <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
          <div className="p-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-md">
            <div>
              <h2 className="text-title-md font-title">Pending Balance Collections</h2>
              <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Confirmed, active, and completed rides with an unpaid balance.
              </p>
            </div>
            {col.data && (
              <span className="px-md py-xs rounded-full bg-warning-container text-on-warning-container text-label-md font-semibold tabular-nums">
                Total Due: {inr(col.data.totalDue)}
              </span>
            )}
          </div>
          {remindMsg && (
            <div className="px-lg py-sm bg-info-container text-on-info-container text-body-sm font-medium">{remindMsg}</div>
          )}
          <ErrorText>{col.error}</ErrorText>
          {col.loading && !col.data ? (
            <Loading />
          ) : (col.data?.collections || []).length === 0 ? (
            <p className="p-2xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              All confirmed trips are fully paid!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-variant dark:bg-dark-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <tr>
                    <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Booking</th>
                    <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Customer</th>
                    <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Trip</th>
                    <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Balance Due</th>
                    <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {col.data.collections.map((b) => {
                    const waHref = whatsappUrl(
                      b.customerDetails?.phone,
                      `Hello ${b.customerDetails?.name || ''}, reminder for your D2Cabs booking ${b.bookingId}: remaining balance is ${inr(b.balanceDue)} (Total ${inr(b.fare?.finalAmount)}). Please pay online via your D2Cabs Dashboard.`
                    );
                    return (
                      <tr key={b._id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low">
                        <td className="px-lg py-md">
                          <Link className="font-mono font-semibold text-info dark:text-taxi-amber hover:underline" to={`/bookings/${b._id}`}>
                            {b.bookingId}
                          </Link>
                          <div className="mt-xs"><Badge status={b.bookingStatus} /></div>
                        </td>
                        <td className="px-lg py-md">
                          <div className="font-medium text-body-sm">{b.customerDetails?.name}</div>
                          <div className="text-label-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {b.customerDetails?.phone}
                          </div>
                        </td>
                        <td className="px-lg py-md text-body-sm">
                          <div>{b.pickup?.address} → {b.drop?.address}</div>
                          <div className="text-label-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {fmtDate(b.journeyDate)} {b.journeyTime} · Total {inr(b.fare?.finalAmount)} (Paid {inr(b.paidAmount)})
                          </div>
                        </td>
                        <td className="px-lg py-md text-right font-bold text-warning tabular-nums">{inr(b.balanceDue)}</td>
                        <td className="px-lg py-md text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-xs">
                            <button
                              className="px-sm py-xs rounded-xs bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-sm font-semibold disabled:opacity-50"
                              disabled={remindingId === b._id}
                              type="button"
                              onClick={() => sendReminder(b)}
                            >
                              {remindingId === b._id ? 'Sending…' : 'Remind'}
                            </button>
                            {waHref && (
                              <a
                                className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm text-success hover:border-success"
                                href={waHref}
                                rel="noreferrer"
                                target="_blank"
                              >
                                WhatsApp
                              </a>
                            )}
                            <Link
                              className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
                              to={`/bookings/${b._id}`}
                            >
                              Open
                            </Link>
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
      ) : (
        <>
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
                          {p.status === 'PAID' ? (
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
        </>
      )}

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
