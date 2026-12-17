/**
 * Recursively sanitize incoming objects against NoSQL $-operator injection,
 * prototype pollution keys, and basic inline script tags.
 */
function cleanValue(val) {
  if (typeof val === 'string') {
    return val.replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '').trim();
  }
  if (Array.isArray(val)) {
    return val.map(cleanValue);
  }
  if (val && typeof val === 'object' && !(val instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (k.startsWith('$') || k === '__proto__' || k === 'constructor' || k === 'prototype') {
        continue;
      }
      out[k] = cleanValue(v);
    }
    return out;
  }
  return val;
}

export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') req.body = cleanValue(req.body);
  if (req.query && typeof req.query === 'object') {
    const cleanedQuery = cleanValue(req.query);
    Object.keys(req.query).forEach((k) => {
      if (!(k in cleanedQuery)) delete req.query[k];
      else req.query[k] = cleanedQuery[k];
    });
  }
  if (req.params && typeof req.params === 'object') req.params = cleanValue(req.params);
  next();
}
