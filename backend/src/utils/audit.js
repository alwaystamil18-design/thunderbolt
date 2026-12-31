const SENSITIVE_KEYS = new Set([
  'password',
  'currentpassword',
  'newpassword',
  'passwordhash',
  'refreshtoken',
  'refreshtokenhash',
  'accesstoken',
  'token',
  'authorization',
  'cookie',
  'set-cookie',
  'secret',
  'jwt',
]);

export function redactSensitiveData(value, seen = new WeakSet()) {
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString();
  if (seen.has(value)) return '[Circular]';
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item, seen));
  }

  const out = {};
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = redactSensitiveData(val, seen);
    }
  }
  return out;
}

export function getRequestContext(req) {
  if (!req) return {};
  return {
    method: req.method,
    path: req.originalUrl?.split('?')[0] ?? req.path,
    ipAddress: req.ip || req.socket?.remoteAddress || null,
    userAgent: typeof req.headers?.['user-agent'] === 'string'
      ? req.headers['user-agent'].slice(0, 512)
      : null,
  };
}
