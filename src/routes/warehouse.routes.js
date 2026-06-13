const express = require('express');
const warehouseController = require('../controllers/warehouse.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { validateBody } = require('../middleware/validation.middleware');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .post(
    authorize('Tenant_Admin', 'Warehouse_Manager'),
    validateBody(['name', 'maxCapacity', 'location']),
    warehouseController.createWarehouse
  )
  .get(warehouseController.getWarehouses);

router.route('/:id')
  .get(warehouseController.getWarehouse)
  .put(
    authorize('Tenant_Admin', 'Warehouse_Manager'),
    warehouseController.updateWarehouse
  )
  .delete(
    authorize('Tenant_Admin'),
    warehouseController.deleteWarehouse
  );

module.exports = router;
