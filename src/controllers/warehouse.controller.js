const Warehouse = require('../models/warehouse.model');
const InventoryItem = require('../models/inventory.model');
const { AppError } = require('../middleware/auth.middleware');

const createWarehouse = async (req, res, next) => {
  const { name, maxCapacity, location } = req.body;
  const tenantId = req.user.tenantId;

  try {
    const warehouse = await Warehouse.create({
      name,
      maxCapacity,
      location,
      tenantId,
    });

    res.status(201).json({
      status: 'success',
      statusCode: 201,
      data: warehouse,
    });
  } catch (error) {
    next(error);
  }
};

const getWarehouses = async (req, res, next) => {
  const tenantId = req.user.tenantId;

  try {
    const warehouses = await Warehouse.find({ tenantId });
    
    // Supplement with current stock usage calculated in real-time
    const enrichedWarehouses = await Promise.all(
      warehouses.map(async (wh) => {
        const items = await InventoryItem.find({ warehouseId: wh._id, tenantId });
        const currentCapacityUsed = items.reduce((sum, item) => sum + item.currentStock, 0);
        return {
          ...wh.toObject(),
          currentCapacityUsed,
        };
      })
    );

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      results: enrichedWarehouses.length,
      data: enrichedWarehouses,
    });
  } catch (error) {
    next(error);
  }
};

const getWarehouse = async (req, res, next) => {
  const { id } = req.params;
  const tenantId = req.user.tenantId;

  try {
    const warehouse = await Warehouse.findOne({ _id: id, tenantId });
    if (!warehouse) {
      return next(new AppError('Warehouse not found or access denied', 404));
    }

    const items = await InventoryItem.find({ warehouseId: id, tenantId });
    const currentCapacityUsed = items.reduce((sum, item) => sum + item.currentStock, 0);

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        ...warehouse.toObject(),
        currentCapacityUsed,
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateWarehouse = async (req, res, next) => {
  const { id } = req.params;
  const { name, maxCapacity, location } = req.body;
  const tenantId = req.user.tenantId;

  try {
    // Check if new capacity is smaller than current stock occupancy
    if (maxCapacity !== undefined) {
      const items = await InventoryItem.find({ warehouseId: id, tenantId });
      const currentCapacityUsed = items.reduce((sum, item) => sum + item.currentStock, 0);
      if (maxCapacity < currentCapacityUsed) {
        return next(
          new AppError(
            `Cannot reduce max capacity to ${maxCapacity} because the current inventory occupies ${currentCapacityUsed} slots.`,
            400
          )
        );
      }
    }

    const warehouse = await Warehouse.findOneAndUpdate(
      { _id: id, tenantId },
      { name, maxCapacity, location },
      { new: true, runValidators: true }
    );

    if (!warehouse) {
      return next(new AppError('Warehouse not found or access denied', 404));
    }

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: warehouse,
    });
  } catch (error) {
    next(error);
  }
};

const deleteWarehouse = async (req, res, next) => {
  const { id } = req.params;
  const tenantId = req.user.tenantId;

  try {
    // Prevent deletion if warehouse has stock/items
    const hasItems = await InventoryItem.exists({ warehouseId: id, tenantId });
    if (hasItems) {
      return next(new AppError('Cannot delete a warehouse that contains inventory items.', 400));
    }

    const warehouse = await Warehouse.findOneAndDelete({ _id: id, tenantId });
    if (!warehouse) {
      return next(new AppError('Warehouse not found or access denied', 404));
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
  createWarehouse,
  getWarehouses,
  getWarehouse,
  updateWarehouse,
  deleteWarehouse,
};
