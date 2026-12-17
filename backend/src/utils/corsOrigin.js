const LOCAL_DEV_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/**
 * Allows configured client origins in all environments, and any localhost / 127.0.0.1 port
 * in non-production so Vite port fallback (e.g. 3002/3003) does not trigger 403 CORS errors.
 */
export function isAllowedOrigin(origin, { isProd = false, clientUrls = [] } = {}) {
  if (!origin || clientUrls.includes(origin)) return true;
  if (!isProd && LOCAL_DEV_ORIGIN_RE.test(origin)) return true;
  return false;
}
