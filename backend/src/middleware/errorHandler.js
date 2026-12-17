export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'Image exceeds the maximum compressed size limit of 500 KB',
    });
  }
  if (err?.code === 11000) {
    const key = Object.keys(err.keyPattern || {})[0] || 'record';
    const message =
      key === 'entrepreneur' || err.keyPattern?.scheduledDate
        ? 'This time slot is already booked for the selected date. Please pick another slot.'
        : `Duplicate ${key} already exists`;
    return res.status(409).json({ success: false, message });
  }
  if (err?.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid resource identifier' });
  }
  if (err?.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: err.message });
  }
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
  });
}
