import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, qs } from '../api';
import { ErrorText, Icon, Loading, Pager, downloadCsv, fmtDateTime, istDateISO, telUrl, useFetch, whatsappUrl } from '../components/ui';

const STATUS_OPTS = [
  ['', 'All'],
  ['NEW', 'New'],
  ['IN_PROGRESS', 'In progress'],
  ['RESOLVED', 'Resolved'],
];

const STATUS_STYLES = {
  NEW: 'bg-warning-container text-on-warning-container',
  IN_PROGRESS: 'bg-info-container text-on-info-container',
  RESOLVED: 'bg-success-container text-on-success-container',
};

export default function Inquiries() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'subscribers' ? 'subscribers' : 'inquiries';
  const status = params.get('status') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const inq = useFetch(() => api.get(`/admin/inquiries${qs({ status, page })}`), [status, page]);
  const subs = useFetch(() => api.get(`/admin/subscribers${qs({ page })}`), [page]);
  const [busyId, setBusyId] = useState('');
  const [msg, setMsg] = useState('');

  function updateParams(patch) {
    const cur = { tab, status, page: page > 1 ? String(page) : '', ...patch };
    const next = {};
    if (cur.tab && cur.tab !== 'inquiries') next.tab = cur.tab;
    if (cur.status) next.status = cur.status;
    if (cur.page && Number(cur.page) > 1) next.page = String(cur.page);
    setParams(next);
  }

  async function changeStatus(item, nextStatus) {
    setBusyId(item._id);
    setMsg('');
    try {
      await api.patch(`/admin/inquiries/${item._id}`, { status: nextStatus });
      inq.reload();
      window.dispatchEvent(new Event('admin-notifications-changed'));
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="inline-flex rounded-sm bg-light-surface-variant dark:bg-dark-surface-variant p-xs gap-xs">
          <button
            className={`px-md py-xs rounded-xs text-label-sm transition-colors ${
              tab === 'inquiries'
                ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-semibold shadow-sm'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
            type="button"
            onClick={() => updateParams({ tab: 'inquiries', page: '' })}
          >
            Support Inquiries ({inq.data?.total ?? '—'})
          </button>
          <button
            className={`px-md py-xs rounded-xs text-label-sm transition-colors ${
              tab === 'subscribers'
                ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-semibold shadow-sm'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
            type="button"
            onClick={() => updateParams({ tab: 'subscribers', page: '' })}
          >
            Newsletter Subscribers ({subs.data?.total ?? '—'})
          </button>
        </div>

        {tab === 'subscribers' && (
          <button
            className="inline-flex items-center gap-xs px-md py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant disabled:opacity-40"
            disabled={!subs.data?.subscribers?.length}
            type="button"
            onClick={() =>
              downloadCsv(
                `d2cabs-subscribers-${istDateISO(0)}.csv`,
                ['Email', 'Subscribed At'],
                subs.data.subscribers.map((s) => [s.email, fmtDateTime(s.createdAt)])
              )
            }
          >
            <Icon name="download" className="text-[17px]" />
            <span>Export CSV</span>
          </button>
        )}
      </div>

      <ErrorText>{inq.error || subs.error || msg}</ErrorText>

      {tab === 'inquiries' ? (
        <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
          <div className="p-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center gap-sm">
            {STATUS_OPTS.map(([k, txt]) => (
              <button
                key={k || 'ALL'}
                className={`px-md py-xs rounded-full text-label-sm transition-colors ${
                  status === k
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                    : 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
                type="button"
                onClick={() => updateParams({ status: k, page: '' })}
              >
                {txt}
              </button>
            ))}
          </div>

          {inq.loading && !inq.data ? (
            <Loading />
          ) : inq.data?.inquiries?.length === 0 ? (
            <p className="p-2xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No support inquiries yet. Customer Contact Us messages appear here automatically.
            </p>
          ) : (
            <>
              <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {(inq.data?.inquiries || []).map((item) => {
                  const phoneHref = telUrl(item.phone);
                  const waHref = whatsappUrl(item.phone, `Hello ${item.name}, thank you for contacting D2Cabs Indore regarding: "${item.message.slice(0, 80)}"`);
                  return (
                    <article key={item._id} className="p-lg flex flex-col md:flex-row md:items-start justify-between gap-md">
                      <div className="space-y-xs min-w-0">
                        <div className="flex flex-wrap items-center gap-sm">
                          <span className="font-semibold text-body-md">{item.name}</span>
                          <span className="text-body-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {item.phone}
                          </span>
                          {item.email && (
                            <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              · {item.email}
                            </span>
                          )}
                          <span className={`px-sm py-0.5 rounded-full text-label-sm font-semibold ${STATUS_STYLES[item.status] || ''}`}>
                            {item.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-body-sm text-light-on-surface dark:text-dark-on-surface">{item.message}</p>
                        <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {fmtDateTime(item.createdAt)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-xs shrink-0">
                        {phoneHref && (
                          <a
                            className="inline-flex items-center gap-xs px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:border-taxi-amber"
                            href={phoneHref}
                          >
                            <Icon name="call" className="text-[15px]" />
                            <span>Call</span>
                          </a>
                        )}
                        {waHref && (
                          <a
                            className="inline-flex items-center gap-xs px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm text-success hover:border-success"
                            href={waHref}
                            rel="noreferrer"
                            target="_blank"
                          >
                            <Icon name="chat" className="text-[15px]" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                        <select
                          aria-label={`Status for ${item.name}`}
                          className="w-auto py-xs px-sm text-label-sm"
                          disabled={busyId === item._id}
                          value={item.status}
                          onChange={(e) => changeStatus(item, e.target.value)}
                        >
                          <option value="NEW">New</option>
                          <option value="IN_PROGRESS">In progress</option>
                          <option value="RESOLVED">Resolved</option>
                        </select>
                      </div>
                    </article>
                  );
                })}
              </div>
              <Pager
                page={inq.data.page}
                pages={inq.data.pages}
                onPage={(p) => updateParams({ page: p > 1 ? String(p) : '' })}
              />
            </>
          )}
        </section>
      ) : (
        <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
          {subs.loading && !subs.data ? (
            <Loading />
          ) : subs.data?.subscribers?.length === 0 ? (
            <p className="p-2xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No newsletter subscribers yet.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-variant dark:bg-dark-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <tr>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Email</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Source</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Subscribed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {(subs.data?.subscribers || []).map((s) => (
                      <tr key={s._id}>
                        <td className="px-lg py-md font-medium text-body-sm">{s.email}</td>
                        <td className="px-lg py-md text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{s.source || 'website'}</td>
                        <td className="px-lg py-md text-body-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {fmtDateTime(s.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager
                page={subs.data.page}
                pages={subs.data.pages}
                onPage={(p) => updateParams({ page: p > 1 ? String(p) : '' })}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}
