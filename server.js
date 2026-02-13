const express = require('express');
const cors = require('cors');

const productRoutes = require('./routes/products');
const userRoutes = require('./routes/users');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const errorHandler = require('./middleware/errorHandler');
const AppError = require('./utils/AppError');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Global Middleware ───────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logger (development)
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()}  ${req.method}  ${req.originalUrl}`);
    next();
});

// ─── API Routes ──────────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'E-Commerce REST API',
        version: '1.0.0',
        endpoints: {
            products: '/api/products',
            users: '/api/users',
            cart: '/api/cart',
            orders: '/api/orders',
        },
    });
});

app.use('/api/products', productRoutes);
app.use('/api/users', userRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────
app.use((req, res, next) => {
    next(new AppError(`Cannot find ${req.method} ${req.originalUrl}`, 404));
});

// ─── Centralized Error Handler ──────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ───────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`\n🚀  Server running on http://localhost:${PORT}`);
    console.log(`📦  Products  →  http://localhost:${PORT}/api/products`);
    console.log(`👤  Users     →  http://localhost:${PORT}/api/users`);
    console.log(`🛒  Cart      →  http://localhost:${PORT}/api/cart`);
    console.log(`📋  Orders    →  http://localhost:${PORT}/api/orders\n`);
});

module.exports = app;
