const express = require('express');
const { body, param, query } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const { products } = require('../data/store');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const AppError = require('../utils/AppError');

const router = express.Router();

// ─── GET /products ─────────────────────────────────────────────────
// Public – list all products, optionally filter by category
router.get(
    '/',
    [query('category').optional().isString().withMessage('Category must be a string')],
    validate,
    (req, res) => {
        let result = products;

        if (req.query.category) {
            result = result.filter(
                (p) => p.category.toLowerCase() === req.query.category.toLowerCase()
            );
        }

        res.json({
            success: true,
            count: result.length,
            data: result,
        });
    }
);

// ─── GET /products/:id ────────────────────────────────────────────
// Public – get a single product by ID
router.get(
    '/:id',
    [param('id').isUUID().withMessage('Product ID must be a valid UUID')],
    validate,
    (req, res, next) => {
        const product = products.find((p) => p.id === req.params.id);

        if (!product) {
            return next(new AppError('Product not found', 404));
        }

        res.json({ success: true, data: product });
    }
);

// ─── POST /products ───────────────────────────────────────────────
// Protected – create a new product
router.post(
    '/',
    authenticate,
    [
        body('name')
            .notEmpty().withMessage('Product name is required')
            .isLength({ min: 2, max: 200 }).withMessage('Name must be 2-200 characters'),
        body('description')
            .optional()
            .isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters'),
        body('price')
            .notEmpty().withMessage('Price is required')
            .isFloat({ min: 0.01 }).withMessage('Price must be a positive number'),
        body('category')
            .notEmpty().withMessage('Category is required')
            .isString(),
        body('stock')
            .notEmpty().withMessage('Stock is required')
            .isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
    ],
    validate,
    (req, res) => {
        const newProduct = {
            id: uuidv4(),
            name: req.body.name,
            description: req.body.description || '',
            price: parseFloat(req.body.price),
            category: req.body.category,
            stock: parseInt(req.body.stock, 10),
            createdAt: new Date().toISOString(),
        };

        products.push(newProduct);

        res.status(201).json({ success: true, data: newProduct });
    }
);

// ─── PUT /products/:id ────────────────────────────────────────────
// Protected – update an existing product
router.put(
    '/:id',
    authenticate,
    [
        param('id').isUUID().withMessage('Product ID must be a valid UUID'),
        body('name')
            .optional()
            .isLength({ min: 2, max: 200 }).withMessage('Name must be 2-200 characters'),
        body('price')
            .optional()
            .isFloat({ min: 0.01 }).withMessage('Price must be a positive number'),
        body('stock')
            .optional()
            .isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
    ],
    validate,
    (req, res, next) => {
        const index = products.findIndex((p) => p.id === req.params.id);

        if (index === -1) {
            return next(new AppError('Product not found', 404));
        }

        const allowedFields = ['name', 'description', 'price', 'category', 'stock'];
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                products[index][field] = req.body[field];
            }
        });

        res.json({ success: true, data: products[index] });
    }
);

// ─── DELETE /products/:id ─────────────────────────────────────────
// Protected – delete a product
router.delete(
    '/:id',
    authenticate,
    [param('id').isUUID().withMessage('Product ID must be a valid UUID')],
    validate,
    (req, res, next) => {
        const index = products.findIndex((p) => p.id === req.params.id);

        if (index === -1) {
            return next(new AppError('Product not found', 404));
        }

        const deleted = products.splice(index, 1);
        res.json({ success: true, data: deleted[0] });
    }
);

module.exports = router;
