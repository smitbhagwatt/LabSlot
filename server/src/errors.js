export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Express recognises an error handler by its four arguments.
// eslint-disable-next-line no-unused-vars
export function handleError(error, req, res, next) {
  if (error instanceof ApiError) {
    return res.status(error.status).json({ code: error.code, message: error.message });
  }
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ code: 'INVALID_REQUEST', message: 'Check the request format and size.' });
  }
  console.error('Request failed:', error.name, error.code);
  res.status(500).json({ code: 'SERVER_ERROR', message: 'Could not reach the lab schedule. Refresh and try again.' });
}
