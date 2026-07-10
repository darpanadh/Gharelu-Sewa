const errorHandler = (err, req, res, next) => {
  console.error('Error Stack:', err.stack || err);

  // Handle Zod validation errors
  if (err.name === 'ZodError' || (err.issues && Array.isArray(err.issues))) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors ? err.errors.map(e => ({ path: e.path.join('.'), message: e.message })) 
                           : err.issues.map(e => ({ path: e.path.join('.'), message: e.message }))
    });
  }

  // Handle Prisma Database Errors
  if (err.code && err.code.startsWith('P')) {
    // P2002: Unique constraint failed
    if (err.code === 'P2002') {
      const targetField = err.meta && err.meta.target ? err.meta.target.join(', ') : 'field';
      return res.status(409).json({
        error: `Conflict: A record with this ${targetField} already exists.`
      });
    }

    // P2003: Foreign key constraint failed
    if (err.code === 'P2003') {
      return res.status(400).json({
        error: 'Database constraint failed: Referenced record was not found.'
      });
    }

    // P2025: Record to update not found
    if (err.code === 'P2025') {
      return res.status(404).json({
        error: 'Record not found.'
      });
    }
  }

  // Default internal server error
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
};

module.exports = errorHandler;
