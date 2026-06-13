const PurchaseOrder = require('../models/purchaseOrder.model');
const InventoryItem = require('../models/inventory.model');
const Supplier = require('../models/supplier.model');
const { AppError } = require('../middleware/auth.middleware');

const createPurchaseOrder = async (req, res, next) => {
  const { supplierId, items } = req.body;
  const tenantId = req.user.tenantId;

  try {
    // 1. Verify supplier exists
    const supplier = await Supplier.findOne({ _id: supplierId, tenantId });
    if (!supplier) {
      return next(new AppError('Supplier not found or unauthorized', 404));
    }

    // 2. Validate items array
    if (!items || items.length === 0) {
      return next(new AppError('Purchase order must contain at least one item', 400));
    }

    // Verify all items belong to this tenant
    for (const item of items) {
      const dbItem = await InventoryItem.findOne({ _id: item.inventoryItemId, tenantId });
      if (!dbItem) {
        return next(new AppError(`Inventory item ${item.inventoryItemId} not found or unauthorized`, 404));
      }
    }

    const po = await PurchaseOrder.create({
      supplierId,
      items,
      tenantId,
      status: 'Draft',
    });

    res.status(201).json({
      status: 'success',
      statusCode: 201,
      data: po,
    });
  } catch (error) {
    next(error);
  }
};

const getPurchaseOrders = async (req, res, next) => {
  const tenantId = req.user.tenantId;

  try {
    const orders = await PurchaseOrder.find({ tenantId })
      .populate('supplierId', 'name contactInfo')
      .populate('items.inventoryItemId', 'sku description unitPrice');

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      results: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req, res, next) => {
  const { id } = req.params;
  const { status } = req.body;
  const tenantId = req.user.tenantId;

  if (!['Draft', 'Sent', 'Fulfilled'].includes(status)) {
    return next(new AppError('Invalid status value', 400));
  }

  try {
    const po = await PurchaseOrder.findOne({ _id: id, tenantId });
    if (!po) {
      return next(new AppError('Purchase order not found or unauthorized', 404));
    }

    if (po.status === 'Fulfilled') {
      return next(new AppError('Cannot update status of a fulfilled purchase order', 400));
    }

    // Fulfill inventory update logic
    if (status === 'Fulfilled') {
      // For each item in the purchase order, increment stock in the respective warehouse
      for (const poItem of po.items) {
        const item = await InventoryItem.findOne({ _id: poItem.inventoryItemId, tenantId });
        if (item) {
          item.currentStock += poItem.quantity;
          await item.save();
        }
      }
    }

    po.status = status;
    await po.save();

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: po,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPurchaseOrder,
  getPurchaseOrders,
  updateOrderStatus,
};
