async function request(path, options = {}) {
  const timeout = AbortSignal.timeout(12000);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  const response = await fetch('/api' + path, { ...options, signal });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const error = new Error(body?.message || 'The lab server is unavailable. Refresh to check the schedule.');
    error.code = body?.code;
    throw error;
  }
  return body;
}

export const getSchedule = (date, signal) =>
  request('/schedule' + (date ? '?date=' + encodeURIComponent(date) : ''), { signal });

export const reserve = booking => request('/bookings', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(booking)
});

export const cancel = id => request('/bookings/' + id + '/cancel', { method: 'PATCH' });
