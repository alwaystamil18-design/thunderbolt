export function sendSuccess(res, data, statusCode = 200, meta) {
  const payload = {
    success: true,
    data,
    ...(meta !== undefined ? { meta } : {}),
  };
  return res.status(statusCode).json(payload);
}

export function sendError(res, statusCode, code, message, details, requestId) {
  const error = {
    code,
    message,
    ...(details !== undefined ? { details } : {}),
  };
  return res.status(statusCode).json({
    success: false,
    error,
    ...(requestId ? { requestId } : {}),
  });
}
