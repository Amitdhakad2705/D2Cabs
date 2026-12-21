import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, qs } from '../api';
import { ErrorText, Icon, Loading, Pager, downloadCsv, fmtDateTime, istDateISO, useFetch } from '../components/ui';

export default function Feedback() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const rating = params.get('rating') || '';
  const visible = params.get('visible') || '';
  const { data, error, loading, reload } = useFetch(
    () => api.get(`/admin/feedback${qs({ page, rating, visible })}`),
    [page, rating, visible]
  );
  const [msg, setMsg] = useState('');

  function updateParams(patch) {
    const cur = { rating, visible, page: page > 1 ? String(page) : '', ...patch };
    const next = {};
    if (cur.rating) next.rating = cur.rating;
    if (cur.visible) next.visible = cur.visible;
    if (cur.page && Number(cur.page) > 1) next.page = String(cur.page);
    setParams(next);
  }

  async function toggle(f) {
    setMsg('');
    try {
      await api.patch(`/admin/feedback/${f._id}/visibility`, { isVisible: !f.isVisible });
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  const s = data?.summary || { total: 0, avgRating: 0, visibleCount: 0, hiddenCount: 0 };

  return (
    <div className="flex flex-col gap-xl">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-lg shadow-sm flex items-center justify-between gap-md">
          <div>
            <div className="text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Average Rating
            </div>
            <div className="text-headline-sm font-title font-bold tabular-nums mt-xs">
              {s.avgRating ? `${s.avgRating} / 5` : '—'}
            </div>
          </div>
          <div className="w-10 h-10 rounded-sm bg-warning-container text-taxi-amber flex items-center justify-center shrink-0">
            <Icon fill name="star" className="text-title-lg" />
          </div>
        </article>

        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-lg shadow-sm flex items-center justify-between gap-md">
          <div>
            <div className="text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total Reviews
            </div>
            <div className="text-headline-sm font-title font-bold tabular-nums mt-xs">{s.total}</div>
          </div>
          <div className="w-10 h-10 rounded-sm bg-info-container text-on-info-container flex items-center justify-center shrink-0">
            <Icon name="reviews" className="text-title-lg" />
          </div>
        </article>

        <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-lg shadow-sm flex items-center justify-between gap-md">
          <div>
            <div className="text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Shown / Hidden
            </div>
            <div className="text-headline-sm font-title font-bold tabular-nums mt-xs">
              <span className="text-success">{s.visibleCount}</span>{' '}
              <span className="text-body-md font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                / {s.hiddenCount} hidden
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-sm bg-success-container text-on-success-container flex items-center justify-center shrink-0">
            <Icon name="visibility" className="text-title-lg" />
          </div>
        </article>
      </div>

      <ErrorText>{error || msg}</ErrorText>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
        <div className="p-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-md">
          <div className="flex flex-wrap items-center gap-sm">
            <select
              aria-label="Filter by star rating"
              className="w-auto min-w-[130px] py-sm px-md"
              value={rating}
              onChange={(e) => {
                updateParams({ rating: e.target.value, page: '' });
              }}
            >
              <option value="">All ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>

            <select
              aria-label="Filter by visibility"
              className="w-auto min-w-[140px] py-sm px-md"
              value={visible}
              onChange={(e) => {
                updateParams({ visible: e.target.value, page: '' });
              }}
            >
              <option value="">All visibility</option>
              <option value="true">Shown on site</option>
              <option value="false">Hidden</option>
            </select>
          </div>

          <div className="flex items-center gap-md shrink-0">
            {data && (
              <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                Showing {data.feedback.length} of {data.total}
              </span>
            )}
            <button
              className="inline-flex items-center gap-xs px-md py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant disabled:opacity-40"
              disabled={!data?.feedback?.length}
              type="button"
              onClick={() =>
                downloadCsv(
                  `d2cabs-feedback-${istDateISO(0)}.csv`,
                  ['Date', 'Customer', 'Booking ID', 'Rating', 'Comment', 'Visible'],
                  data.feedback.map((f) => [
                    fmtDateTime(f.createdAt),
                    f.customerId?.name || '',
                    f.bookingId?.bookingId || '',
                    f.rating,
                    f.comment || '',
                    f.isVisible ? 'Shown' : 'Hidden',
                  ])
                )
              }
            >
              <Icon name="download" className="text-[17px]" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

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
                          No feedback matches this filter.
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
              <Pager page={data.page} pages={data.pages} onPage={(p) => updateParams({ page: p > 1 ? String(p) : '' })} />
            </>
          )
        )}
      </section>
    </div>
  );
}
