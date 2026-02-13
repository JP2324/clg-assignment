/**
 * Centralized error-handling middleware.
 * Must have 4 parameters so Express recognises it as an error handler.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
    const statusCode = err.statusCode || 500;
    const message = err.isOperational ? err.message : 'Internal server error';

    // Log full error in development
    if (process.env.NODE_ENV !== 'production') {
        console.error('❌ Error:', err);
    }

    res.status(statusCode).json({
        success: false,
        error: {
            message,
            status: statusCode,
            ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
        },
    });
};

module.exports = errorHandler;
