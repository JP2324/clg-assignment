const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

// ─── Products ────────────────────────────────────────────────────────
const products = [
    {
        id: uuidv4(),
        name: 'Wireless Bluetooth Headphones',
        description: 'Premium noise-cancelling over-ear headphones with 30-hour battery life.',
        price: 79.99,
        category: 'electronics',
        stock: 150,
        createdAt: new Date().toISOString(),
    },
    {
        id: uuidv4(),
        name: 'Organic Green Tea (100 bags)',
        description: 'Certified organic Japanese green tea, individually wrapped.',
        price: 14.99,
        category: 'grocery',
        stock: 500,
        createdAt: new Date().toISOString(),
    },
    {
        id: uuidv4(),
        name: 'Running Shoes – Men',
        description: 'Lightweight mesh running shoes with responsive cushioning.',
        price: 109.99,
        category: 'footwear',
        stock: 85,
        createdAt: new Date().toISOString(),
    },
    {
        id: uuidv4(),
        name: 'Stainless Steel Water Bottle',
        description: 'Double-wall vacuum insulated, keeps drinks cold 24h / hot 12h.',
        price: 24.99,
        category: 'accessories',
        stock: 300,
        createdAt: new Date().toISOString(),
    },
    {
        id: uuidv4(),
        name: 'Mechanical Keyboard',
        description: 'RGB backlit mechanical keyboard with Cherry MX Blue switches.',
        price: 129.99,
        category: 'electronics',
        stock: 60,
        createdAt: new Date().toISOString(),
    },
];

// ─── Users ───────────────────────────────────────────────────────────
// Demo user  — email: demo@example.com / password: demo1234
const users = [
    {
        id: uuidv4(),
        name: 'Demo User',
        email: 'demo@example.com',
        password: bcrypt.hashSync('demo1234', 10),
        createdAt: new Date().toISOString(),
    },
];

// ─── Carts ───────────────────────────────────────────────────────────
// Each cart: { id, userId, items: [{ itemId, productId, quantity }] }
const carts = [];

// ─── Orders ──────────────────────────────────────────────────────────
// Each order: { id, userId, items, totalAmount, shippingAddress, status, createdAt }
const orders = [];

module.exports = { products, users, carts, orders };
