const express = require('express');
const purchaseOrderController = require('../controllers/purchaseOrder.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { validateBody } = require('../middleware/validation.middleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .post(
    authorize('Tenant_Admin', 'Warehouse_Manager'),
    validateBody(['supplierId', 'items']),
    purchaseOrderController.createPurchaseOrder
  )
  .get(purchaseOrderController.getPurchaseOrders);

router.route('/:id/status')
  .put(
    authorize('Tenant_Admin', 'Warehouse_Manager'),
    validateBody(['status']),
    purchaseOrderController.updateOrderStatus
  );

module.exports = router;
