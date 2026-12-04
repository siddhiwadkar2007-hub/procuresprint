function errorHandler(err, req, res, next) {
  console.error('[API Error]', err);

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'A duplicate record already exists.' });
  }
  if (err.name === 'MulterError') {
    return res.status(400).json({ message: `File upload error: ${err.message}` });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || 'An unexpected internal server error occurred.',
  });
}

module.exports = errorHandler;
