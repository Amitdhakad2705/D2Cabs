import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { ErrorText, Icon, Loading, Pager, fmtDateTime, useFetch } from '../components/ui';

export default function Feedback() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useFetch(() => api.get(`/admin/feedback?page=${page}`), [page]);
  const [msg, setMsg] = useState('');

  async function toggle(f) {
    setMsg('');
    try {
      await api.patch(`/admin/feedback/${f._id}/visibility`, { isVisible: !f.isVisible });
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  return (
    <div className="flex flex-col gap-xl">
      <ErrorText>{error || msg}</ErrorText>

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
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Date</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Customer</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Booking ID</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Rating</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Comment</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Visibility</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {data.feedback.length === 0 && (
                      <tr>
                        <td className="p-xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" colSpan={6}>
                          No feedback yet.
                        </td>
                      </tr>
                    )}
                    {data.feedback.map((f) => (
                      <tr key={f._id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low">
                        <td className="px-lg py-md tabular-nums text-body-sm">{fmtDateTime(f.createdAt)}</td>
                        <td className="px-lg py-md font-medium">{f.customerId?.name || '—'}</td>
                        <td className="px-lg py-md font-mono text-mono-md font-semibold">
                          {f.bookingId ? (
                            <Link className="text-info dark:text-taxi-amber hover:underline" to={`/bookings/${f.bookingId._id}`}>
                              {f.bookingId.bookingId}
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-lg py-md">
                          <div aria-label={`${f.rating} out of 5 stars`} className="flex items-center text-taxi-amber">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Icon key={n} fill={n <= f.rating} name="star" />
                            ))}
                          </div>
                        </td>
                        <td className="px-lg py-md text-body-sm max-w-md">{f.comment || '—'}</td>
                        <td className="px-lg py-md text-right">
                          <button
                            className={`px-md py-xs rounded-full text-label-sm font-semibold ${
                              f.isVisible
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                            type="button"
                            onClick={() => toggle(f)}
                          >
                            {f.isVisible ? 'Shown' : 'Hidden'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={data.page} pages={data.pages} onPage={setPage} />
            </>
          )
        )}
      </section>
    </div>
  );
}
