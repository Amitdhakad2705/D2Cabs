import { Link } from 'react-router-dom';
import { api } from '../api';
import { ErrorText, Loading, fmtDateTime, useFetch } from '../components/ui';

export default function Notifications() {
  const { data, error, loading, reload } = useFetch(() => api.get('/admin/notifications'));

  function notifyLayout() {
    window.dispatchEvent(new Event('admin-notifications-changed'));
  }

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

  return (
    <div className="flex flex-col gap-xl max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {data ? `${data.unread} unread ${data.unread === 1 ? 'notification' : 'notifications'}` : 'Loading notifications…'}
        </span>
        <button
          className="px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-label-md font-semibold"
          type="button"
          onClick={readAll}
        >
          Mark all as read
        </button>
      </div>

      <ErrorText>{error}</ErrorText>

      {loading && !data ? (
        <Loading />
      ) : (
        data && (
          <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm divide-y divide-light-outline-variant dark:divide-dark-outline-variant overflow-hidden">
            {data.notifications.length === 0 && (
              <p className="p-xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Nothing yet.
              </p>
            )}
            {data.notifications.map((n) => (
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
                  <span
                    className={`w-2.5 h-2.5 rounded-full mt-2 shrink-0 ${n.isRead ? 'bg-transparent' : 'bg-taxi-amber'}`}
                  />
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
