const express = require('express');
const { body } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const { users } = require('../data/store');
const { authenticate, JWT_SECRET } = require('../middleware/auth');
const validate = require('../middleware/validate');
const AppError = require('../utils/AppError');

const router = express.Router();

// ─── POST /users/register ─────────────────────────────────────────
router.post(
    '/register',
    [
        body('name')
            .notEmpty().withMessage('Name is required')
            .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
        body('email')
            .notEmpty().withMessage('Email is required')
            .isEmail().withMessage('Must be a valid email address'),
        body('password')
            .notEmpty().withMessage('Password is required')
            .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    ],
    validate,
    async (req, res, next) => {
        try {
            const { name, email, password } = req.body;

            // Check for duplicate email
            if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
                return next(new AppError('A user with this email already exists', 409));
            }

            const hashedPassword = await bcrypt.hash(password, 10);

            const newUser = {
                id: uuidv4(),
                name,
                email: email.toLowerCase(),
                password: hashedPassword,
                createdAt: new Date().toISOString(),
            };

            users.push(newUser);

            // Return user without password
            const { password: _, ...userWithoutPassword } = newUser;

            res.status(201).json({ success: true, data: userWithoutPassword });
        } catch (err) {
            next(err);
        }
    }
);

// ─── POST /users/login ───────────────────────────────────────────
router.post(
    '/login',
    [
        body('email').notEmpty().withMessage('Email is required').isEmail(),
        body('password').notEmpty().withMessage('Password is required'),
    ],
    validate,
    async (req, res, next) => {
        try {
            const { email, password } = req.body;

            const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
            if (!user) {
                return next(new AppError('Invalid email or password', 401));
            }

            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                return next(new AppError('Invalid email or password', 401));
            }

            const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
                expiresIn: '24h',
            });

            res.json({
                success: true,
                data: {
                    token,
                    user: {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                    },
                },
            });
        } catch (err) {
            next(err);
        }
    }
);

// ─── GET /users/profile ──────────────────────────────────────────
// Protected
router.get('/profile', authenticate, (req, res, next) => {
    const user = users.find((u) => u.id === req.user.id);

    if (!user) {
        return next(new AppError('User not found', 404));
    }

    const { password: _, ...userWithoutPassword } = user;
    res.json({ success: true, data: userWithoutPassword });
});

// ─── PUT /users/profile ──────────────────────────────────────────
// Protected – update name or password
router.put(
    '/profile',
    authenticate,
    [
        body('name')
            .optional()
            .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
        body('password')
            .optional()
            .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    ],
    validate,
    async (req, res, next) => {
        try {
            const user = users.find((u) => u.id === req.user.id);

            if (!user) {
                return next(new AppError('User not found', 404));
            }

            if (req.body.name) user.name = req.body.name;

            if (req.body.password) {
                user.password = await bcrypt.hash(req.body.password, 10);
            }

            const { password: _, ...userWithoutPassword } = user;
            res.json({ success: true, data: userWithoutPassword });
        } catch (err) {
            next(err);
        }
    }
);

module.exports = router;
