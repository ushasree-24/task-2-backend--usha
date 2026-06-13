const InventoryItem = require('../models/inventory.model');
const Warehouse = require('../models/warehouse.model');
const Supplier = require('../models/supplier.model');
const { AppError } = require('../middleware/auth.middleware');

const createInventoryItem = async (req, res, next) => {
  const { sku, description, currentStock, lowStockThreshold, unitPrice, warehouseId, supplierId } = req.body;
  const tenantId = req.user.tenantId;

  try {
    // 1. Verify supplier belongs to tenant
    const supplierExists = await Supplier.findOne({ _id: supplierId, tenantId });
    if (!supplierExists) {
      return next(new AppError('Supplier not found or unauthorized', 404));
    }

    // 2. Create item (capacity has been validated by middleware already!)
    const item = await InventoryItem.create({
      sku,
      description,
      currentStock: currentStock || 0,
      lowStockThreshold: lowStockThreshold || 10,
      unitPrice,
      warehouseId,
      supplierId,
      tenantId,
    });

    res.status(201).json({
      status: 'success',
      statusCode: 201,
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

const getInventoryItems = async (req, res, next) => {
  const tenantId = req.user.tenantId;
  const { warehouseId, supplierId, lowStock } = req.query;

  try {
    const query = { tenantId };
    
    if (warehouseId) query.warehouseId = warehouseId;
    if (supplierId) query.supplierId = supplierId;
    
    // Filter items below low-stock threshold
    if (lowStock === 'true') {
      query.$expr = { $lt: ['$currentStock', '$lowStockThreshold'] };
    }

    const items = await InventoryItem.find(query)
      .populate('warehouseId', 'name location')
      .populate('supplierId', 'name contactInfo');

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      results: items.length,
      data: items,
    });
  } catch (error) {
    next(error);
  }
};

const getInventoryItem = async (req, res, next) => {
  const { id } = req.params;
  const tenantId = req.user.tenantId;

  try {
    const item = await InventoryItem.findOne({ _id: id, tenantId })
      .populate('warehouseId', 'name location maxCapacity')
      .populate('supplierId', 'name contactInfo');

    if (!item) {
      return next(new AppError('Inventory item not found or access denied', 404));
    }

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

const updateInventoryItem = async (req, res, next) => {
  const { id } = req.params;
  const { description, currentStock, lowStockThreshold, unitPrice, warehouseId, supplierId } = req.body;
  const tenantId = req.user.tenantId;

  try {
    // If supplier is being updated, verify it exists and is authorized
    if (supplierId) {
      const supplierExists = await Supplier.findOne({ _id: supplierId, tenantId });
      if (!supplierExists) {
        return next(new AppError('Supplier not found or unauthorized', 404));
      }
    }

    // Capacity checks are handled in the validation middleware!
    const item = await InventoryItem.findOneAndUpdate(
      { _id: id, tenantId },
      { description, currentStock, lowStockThreshold, unitPrice, warehouseId, supplierId },
      { new: true, runValidators: true }
    );

    if (!item) {
      return next(new AppError('Inventory item not found or access denied', 404));
    }

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

const deleteInventoryItem = async (req, res, next) => {
  const { id } = req.params;
  const tenantId = req.user.tenantId;

  try {
    const item = await InventoryItem.findOneAndDelete({ _id: id, tenantId });
    if (!item) {
      return next(new AppError('Inventory item not found or access denied', 404));
    }

    res.status(204).json({
      status: 'success',
      statusCode: 204,
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createInventoryItem,
  getInventoryItems,
  getInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
};
