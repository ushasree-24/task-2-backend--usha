const express = require('express');
const cors = require('cors');
const path = require('path');
const errorMiddleware = require('./middleware/error.middleware');

// Import routes
const authRoutes = require('./routes/auth.routes');
const warehouseRoutes = require('./routes/warehouse.routes');
const inventoryRoutes = require('./routes/inventory.routes');
const supplierRoutes = require('./routes/supplier.routes');
const purchaseOrderRoutes = require('./routes/purchaseOrder.routes');
const analyticsRoutes = require('./routes/analytics.routes');

const app = express();

// Enable Cross-Origin Resource Sharing
app.use(cors());

// Parse JSON payloads
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Mount API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/warehouses', warehouseRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/suppliers', supplierRoutes);
app.use('/api/v1/purchase-orders', purchaseOrderRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

// Fallback HTML router for single-page dashboard routing
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({
      status: 'fail',
      statusCode: 404,
      message: `Endpoint ${req.originalUrl} not found on this server.`
    });
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Centralized error middleware
app.use(errorMiddleware);

module.exports = app;
