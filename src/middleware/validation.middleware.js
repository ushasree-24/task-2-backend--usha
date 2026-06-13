const Warehouse = require('../models/warehouse.model');
const InventoryItem = require('../models/inventory.model');
const { AppError } = require('./auth.middleware');

// Syntactic validator helper for required fields
const validateBody = (requiredFields) => {
  return (req, res, next) => {
    const missingFields = [];
    requiredFields.forEach((field) => {
      if (req.body[field] === undefined || req.body[field] === null || req.body[field] === '') {
        missingFields.push(field);
      }
    });

    if (missingFields.length > 0) {
      return next(new AppError(`Missing required fields: ${missingFields.join(', ')}`, 400));
    }
    next();
  };
};

// Semantic validator: Checks that adding/modifying stock does not exceed warehouse capacity
const validateWarehouseCapacity = async (req, res, next) => {
  let { warehouseId, currentStock } = req.body;
  const tenantId = req.user.tenantId;
  const itemId = req.params.id;

  try {
    let existingItem = null;
    if (itemId) {
      existingItem = await InventoryItem.findOne({ _id: itemId, tenantId });
      if (!existingItem) {
        return next(new AppError('Inventory item not found', 404));
      }
    }

    // Resolve warehouseId
    if (!warehouseId && existingItem) {
      warehouseId = existingItem.warehouseId;
    }

    // If still no warehouseId, skip capacity validation (will be caught by database schema checks if creating)
    if (!warehouseId) {
      return next();
    }

    // Resolve stock quantity to check
    const stockToValidate = currentStock !== undefined 
      ? Number(currentStock) 
      : (existingItem ? existingItem.currentStock : 0);

    const warehouse = await Warehouse.findOne({ _id: warehouseId, tenantId });
    if (!warehouse) {
      return next(new AppError('Warehouse not found or unauthorized', 404));
    }

    // Calculate sum of stock in warehouse, excluding current item being modified
    const query = { warehouseId, tenantId };
    if (itemId) {
      query._id = { $ne: itemId };
    }

    const items = await InventoryItem.find(query);
    const existingStockSum = items.reduce((sum, item) => sum + item.currentStock, 0);

    if (existingStockSum + stockToValidate > warehouse.maxCapacity) {
      return next(
        new AppError(
          `Warehouse capacity exceeded! Adding ${stockToValidate} units would bring total stock to ${existingStockSum + stockToValidate}, which exceeds warehouse "${warehouse.name}" capacity ceiling of ${warehouse.maxCapacity}.`,
          400
        )
      );
    }

    req.warehouse = warehouse;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  validateBody,
  validateWarehouseCapacity,
};
