import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { ErrorText, Icon, Loading, fmtDateTime, useFetch } from '../components/ui';

function iconForType(type) {
  if (String(type).includes('PAYMENT')) return 'payments';
  if (String(type).includes('CANCEL') || String(type).includes('REJECT')) return 'cancel';
  if (String(type).includes('DRIVER') || String(type).includes('TRIP')) return 'directions_car';
  return 'notifications';
}

export default function Notifications() {
  const { data, error, loading, reload } = useFetch(() => api.get('/admin/notifications'));
  const [params, setParams] = useSearchParams();
  const rawFilter = params.get('filter') || 'all';
  const filter = ['all', 'unread', 'audit'].includes(rawFilter) ? rawFilter : 'all';
  const setFilter = (k) => setParams(k === 'all' ? {} : { filter: k });
  const audit = useFetch(() => api.get('/admin/audit-logs?limit=40'), []);
  const autoReadDone = useRef(false);

  function notifyLayout() {
    window.dispatchEvent(new Event('admin-notifications-changed'));
  }

  useEffect(() => {
    if (!autoReadDone.current && data?.unread > 0) {
      autoReadDone.current = true;
      api
        .post('/admin/notifications/read-all')
        .then(() => {
          notifyLayout();
          reload();
        })
        .catch(() => {});
    }
  }, [data?.unread, reload]);

  async function readAll() {
    await api.post('/admin/notifications/read-all').catch(() => {});
    reload();
    notifyLayout();
  }

  async function read(n) {
    if (!n.isRead) {
      await api.post(`/admin/notifications/${n._id}/read`).catch(() => {});
      reload();
      notifyLayout();
    }
  }

  const list = (data?.notifications || []).filter((n) => (filter === 'unread' ? !n.isRead : true));

  return (
    <div className="flex flex-col gap-xl max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex items-center gap-sm">
          <div aria-label="Filter notifications" className="inline-flex rounded-sm bg-light-surface-variant dark:bg-dark-surface-variant p-xs gap-xs" role="tablist">
            {[
              ['all', `All (${data?.notifications?.length || 0})`],
              ['unread', `Unread (${data?.unread || 0})`],
              ['audit', 'Activity Log'],
            ].map(([k, txt]) => (
              <button
                key={k}
                className={`px-md py-xs rounded-xs text-label-sm transition-colors ${
                  filter === k
                    ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-semibold shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
                type="button"
                onClick={() => setFilter(k)}
              >
                {txt}
              </button>
            ))}
          </div>
          <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {data ? `${data.unread} unread` : 'Loading…'}
          </span>
        </div>

        <button
          className="px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-label-md font-semibold disabled:opacity-40"
          disabled={!data?.unread}
          type="button"
          onClick={readAll}
        >
          Mark all as read
        </button>
      </div>

      <ErrorText>{error || audit.error}</ErrorText>

      {filter === 'audit' ? (
        audit.loading && !audit.data ? (
          <Loading />
        ) : (
          <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant overflow-hidden">
            {(audit.data?.logs || []).length === 0 ? (
              <p className="p-xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No admin activity logged yet.
              </p>
            ) : (
              audit.data.logs.map((log) => (
                <div key={log._id} className="p-lg flex items-start justify-between gap-md">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-xs">
                      <span className="px-sm py-0.5 rounded-xs bg-light-surface-variant dark:bg-dark-surface-variant font-mono text-label-sm">
                        {log.action}
                      </span>
                      <span className="text-label-sm font-semibold">{log.actorName}</span>
                    </div>
                    <p className="text-body-sm text-light-on-surface dark:text-dark-on-surface mt-xs">{log.summary}</p>
                  </div>
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                    {fmtDateTime(log.createdAt)}
                  </span>
                </div>
              ))
            )}
          </section>
        )
      ) : loading && !data ? (
        <Loading />
      ) : (
        data && (
          <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant overflow-hidden">
            {list.length === 0 && (
              <p className="p-xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {filter === 'unread' ? 'All notifications have been read.' : 'Nothing yet.'}
              </p>
            )}
            {list.map((n) => (
              <div
                key={n._id}
                className={`p-lg flex items-start justify-between gap-md cursor-pointer transition-colors ${
                  n.isRead
                    ? 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                    : 'bg-taxi-amber-soft/35 dark:bg-dark-surface-container'
                }`}
                onClick={() => read(n)}
              >
                <div className="flex items-start gap-md min-w-0">
                  <div className="relative mt-0.5 shrink-0">
                    <Icon
                      className={`text-[20px] ${n.isRead ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant' : 'text-taxi-amber'}`}
                      name={iconForType(n.type)}
                    />
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-taxi-amber absolute -top-0.5 -right-0.5" />}
                  </div>
                  <div className="min-w-0">
                    <p className={`text-body-md ${n.isRead ? 'font-medium' : 'font-semibold'}`}>{n.title}</p>
                    <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-xs">
                      {n.message}
                    </p>
                    {n.bookingId && (
                      <Link
                        className="inline-block mt-xs text-label-md text-info dark:text-taxi-amber hover:underline"
                        to={`/bookings/${n.bookingId}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        Open booking →
                      </Link>
                    )}
                  </div>
                </div>
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                  {fmtDateTime(n.createdAt)}
                </span>
              </div>
            ))}
          </section>
        )
      )}
    </div>
  );
}
