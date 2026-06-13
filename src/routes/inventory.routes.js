const express = require('express');
const inventoryController = require('../controllers/inventory.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { validateBody, validateWarehouseCapacity } = require('../middleware/validation.middleware');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .post(
    authorize('Tenant_Admin', 'Warehouse_Manager'),
    validateBody(['sku', 'description', 'unitPrice', 'warehouseId', 'supplierId']),
    validateWarehouseCapacity, // Semantic capacity check
    inventoryController.createInventoryItem
  )
  .get(inventoryController.getInventoryItems);

router.route('/:id')
  .get(inventoryController.getInventoryItem)
  .put(
    authorize('Tenant_Admin', 'Warehouse_Manager'),
    validateWarehouseCapacity, // Semantic capacity check on update
    inventoryController.updateInventoryItem
  )
  .delete(
    authorize('Tenant_Admin', 'Warehouse_Manager'),
    inventoryController.deleteInventoryItem
  );

module.exports = router;
