const express = require('express');
const supplierController = require('../controllers/supplier.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { validateBody } = require('../middleware/validation.middleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .post(
    authorize('Tenant_Admin', 'Warehouse_Manager'),
    validateBody(['name', 'contactInfo']),
    supplierController.createSupplier
  )
  .get(supplierController.getSuppliers);

router.route('/:id')
  .get(supplierController.getSupplier)
  .put(
    authorize('Tenant_Admin', 'Warehouse_Manager'),
    supplierController.updateSupplier
  )
  .delete(
    authorize('Tenant_Admin'),
    supplierController.deleteSupplier
  );

module.exports = router;
