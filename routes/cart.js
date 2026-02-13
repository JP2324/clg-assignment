const express = require('express');
const { body, param } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const { carts, products } = require('../data/store');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const AppError = require('../utils/AppError');

const router = express.Router();

// All cart routes require authentication
router.use(authenticate);

/**
 * Helper – get or create a cart for the current user.
 */
function getOrCreateCart(userId) {
    let cart = carts.find((c) => c.userId === userId);

    if (!cart) {
        cart = { id: uuidv4(), userId, items: [] };
        carts.push(cart);
    }

    return cart;
}

// ─── GET /cart ─────────────────────────────────────────────────────
// Get the authenticated user's cart
router.get('/', (req, res) => {
    const cart = getOrCreateCart(req.user.id);

    // Enrich items with product details
    const enrichedItems = cart.items.map((item) => {
        const product = products.find((p) => p.id === item.productId);
        return {
            ...item,
            product: product || null,
            lineTotal: product ? product.price * item.quantity : 0,
        };
    });

    const totalAmount = enrichedItems.reduce((sum, i) => sum + i.lineTotal, 0);

    res.json({
        success: true,
        data: {
            id: cart.id,
            items: enrichedItems,
            totalAmount: Math.round(totalAmount * 100) / 100,
        },
    });
});

// ─── POST /cart ────────────────────────────────────────────────────
// Add an item to the cart
router.post(
    '/',
    [
        body('productId')
            .notEmpty().withMessage('Product ID is required')
            .isUUID().withMessage('Product ID must be a valid UUID'),
        body('quantity')
            .notEmpty().withMessage('Quantity is required')
            .isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    ],
    validate,
    (req, res, next) => {
        const { productId, quantity } = req.body;

        // Verify the product exists
        const product = products.find((p) => p.id === productId);
        if (!product) {
            return next(new AppError('Product not found', 404));
        }

        // Check stock
        if (product.stock < quantity) {
            return next(new AppError(`Insufficient stock. Only ${product.stock} available.`, 400));
        }

        const cart = getOrCreateCart(req.user.id);

        // If product already in cart, increment quantity
        const existing = cart.items.find((i) => i.productId === productId);
        if (existing) {
            existing.quantity += parseInt(quantity, 10);
        } else {
            cart.items.push({
                itemId: uuidv4(),
                productId,
                quantity: parseInt(quantity, 10),
            });
        }

        res.status(201).json({ success: true, data: cart });
    }
);

// ─── PUT /cart/:itemId ─────────────────────────────────────────────
// Update the quantity of a cart item
router.put(
    '/:itemId',
    [
        param('itemId').isUUID().withMessage('Item ID must be a valid UUID'),
        body('quantity')
            .notEmpty().withMessage('Quantity is required')
            .isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    ],
    validate,
    (req, res, next) => {
        const cart = getOrCreateCart(req.user.id);
        const item = cart.items.find((i) => i.itemId === req.params.itemId);

        if (!item) {
            return next(new AppError('Cart item not found', 404));
        }

        // Check stock
        const product = products.find((p) => p.id === item.productId);
        if (product && product.stock < req.body.quantity) {
            return next(new AppError(`Insufficient stock. Only ${product.stock} available.`, 400));
        }

        item.quantity = parseInt(req.body.quantity, 10);
        res.json({ success: true, data: cart });
    }
);

// ─── DELETE /cart/:itemId ──────────────────────────────────────────
// Remove an item from the cart
router.delete(
    '/:itemId',
    [param('itemId').isUUID().withMessage('Item ID must be a valid UUID')],
    validate,
    (req, res, next) => {
        const cart = getOrCreateCart(req.user.id);
        const index = cart.items.findIndex((i) => i.itemId === req.params.itemId);

        if (index === -1) {
            return next(new AppError('Cart item not found', 404));
        }

        cart.items.splice(index, 1);
        res.json({ success: true, data: cart });
    }
);

module.exports = router;
