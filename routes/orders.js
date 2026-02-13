const express = require('express');
const { body, param } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const { orders, carts, products } = require('../data/store');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const AppError = require('../utils/AppError');

const router = express.Router();

// All order routes require authentication
router.use(authenticate);

// ─── GET /orders ──────────────────────────────────────────────────
// List all orders for the authenticated user
router.get('/', (req, res) => {
    const userOrders = orders.filter((o) => o.userId === req.user.id);

    res.json({
        success: true,
        count: userOrders.length,
        data: userOrders,
    });
});

// ─── GET /orders/:id ─────────────────────────────────────────────
// Get a single order by ID (must belong to the user)
router.get(
    '/:id',
    [param('id').isUUID().withMessage('Order ID must be a valid UUID')],
    validate,
    (req, res, next) => {
        const order = orders.find(
            (o) => o.id === req.params.id && o.userId === req.user.id
        );

        if (!order) {
            return next(new AppError('Order not found', 404));
        }

        res.json({ success: true, data: order });
    }
);

// ─── POST /orders ─────────────────────────────────────────────────
// Place an order from the user's current cart
router.post(
    '/',
    [
        body('shippingAddress')
            .notEmpty().withMessage('Shipping address is required'),
        body('shippingAddress.street')
            .notEmpty().withMessage('Street is required'),
        body('shippingAddress.city')
            .notEmpty().withMessage('City is required'),
        body('shippingAddress.state')
            .notEmpty().withMessage('State is required'),
        body('shippingAddress.zipCode')
            .notEmpty().withMessage('Zip code is required'),
        body('shippingAddress.country')
            .notEmpty().withMessage('Country is required'),
    ],
    validate,
    (req, res, next) => {
        // Find the user's cart
        const cartIndex = carts.findIndex((c) => c.userId === req.user.id);

        if (cartIndex === -1 || carts[cartIndex].items.length === 0) {
            return next(new AppError('Cart is empty. Add items before placing an order.', 400));
        }

        const cart = carts[cartIndex];

        // Calculate totals and verify stock
        let totalAmount = 0;
        const orderItems = [];

        for (const item of cart.items) {
            const product = products.find((p) => p.id === item.productId);

            if (!product) {
                return next(
                    new AppError(`Product ${item.productId} no longer exists`, 400)
                );
            }

            if (product.stock < item.quantity) {
                return next(
                    new AppError(
                        `Insufficient stock for "${product.name}". Only ${product.stock} available.`,
                        400
                    )
                );
            }

            const lineTotal = product.price * item.quantity;
            totalAmount += lineTotal;

            orderItems.push({
                productId: product.id,
                name: product.name,
                price: product.price,
                quantity: item.quantity,
                lineTotal: Math.round(lineTotal * 100) / 100,
            });

            // Deduct stock
            product.stock -= item.quantity;
        }

        // Create the order
        const order = {
            id: uuidv4(),
            userId: req.user.id,
            items: orderItems,
            totalAmount: Math.round(totalAmount * 100) / 100,
            shippingAddress: req.body.shippingAddress,
            status: 'confirmed',
            createdAt: new Date().toISOString(),
        };

        orders.push(order);

        // Clear the cart
        carts.splice(cartIndex, 1);

        res.status(201).json({ success: true, data: order });
    }
);

module.exports = router;
