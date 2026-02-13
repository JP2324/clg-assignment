const { validationResult } = require('express-validator');

/**
 * Middleware that checks the result of express-validator chains.
 * If there are errors, responds with 400 and a detailed error list.
 */
const validate = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            error: {
                message: 'Validation failed',
                details: errors.array().map((e) => ({
                    field: e.path,
                    message: e.msg,
                    value: e.value,
                })),
            },
        });
    }

    next();
};

module.exports = validate;
