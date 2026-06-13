const InventoryItem = require('../models/inventory.model');
const Warehouse = require('../models/warehouse.model');
const PurchaseOrder = require('../models/purchaseOrder.model');
const Supplier = require('../models/supplier.model');

const getDashboardAnalytics = async (req, res, next) => {
  const tenantId = req.user.tenantId;

  try {
    // 1. Run facet aggregation on InventoryItem for total financial metrics and low stock alerts
    const itemAnalytics = await InventoryItem.aggregate([
      { $match: { tenantId } },
      {
        $facet: {
          financialSummary: [
            {
              $group: {
                _id: null,
                totalValuation: { $sum: { $multiply: ['$currentStock', '$unitPrice'] } },
                totalStockCount: { $sum: '$currentStock' },
                uniqueSkuCount: { $sum: 1 },
              },
            },
          ],
          lowStockItems: [
            {
              $match: {
                $expr: { $lt: ['$currentStock', '$lowStockThreshold'] },
              },
            },
            {
              $lookup: {
                from: 'warehouses',
                localField: 'warehouseId',
                foreignField: '_id',
                as: 'warehouse',
              },
            },
            {
              $lookup: {
                from: 'suppliers',
                localField: 'supplierId',
                foreignField: '_id',
                as: 'supplier',
              },
            },
            {
              $project: {
                sku: 1,
                description: 1,
                currentStock: 1,
                lowStockThreshold: 1,
                unitPrice: 1,
                warehouseName: { $arrayElemAt: ['$warehouse.name', 0] },
                supplierName: { $arrayElemAt: ['$supplier.name', 0] },
              },
            },
          ],
        },
      },
    ]);

    // Extract facet results
    const summary = itemAnalytics[0].financialSummary[0] || {
      totalValuation: 0,
      totalStockCount: 0,
      uniqueSkuCount: 0,
    };
    const lowStockItemsList = itemAnalytics[0].lowStockItems || [];

    // 2. Run warehouse capacity utilization aggregation
    const warehouseMetrics = await Warehouse.aggregate([
      { $match: { tenantId } },
      {
        $lookup: {
          from: 'inventoryitems',
          localField: '_id',
          foreignField: 'warehouseId',
          as: 'items',
        },
      },
      {
        $project: {
          name: 1,
          maxCapacity: 1,
          location: 1,
          totalStock: { $sum: '$items.currentStock' },
          itemTypesCount: { $size: '$items' },
          capacityUsageIndex: {
            $cond: {
              if: { $gt: ['$maxCapacity', 0] },
              then: {
                $multiply: [{ $divide: [{ $sum: '$items.currentStock' }, '$maxCapacity'] }, 100],
              },
              else: 0,
            },
          },
        },
      },
      {
        $project: {
          name: 1,
          maxCapacity: 1,
          location: 1,
          totalStock: 1,
          itemTypesCount: 1,
          capacityUsageIndex: { $round: ['$capacityUsageIndex', 2] },
          status: {
            $cond: {
              if: { $gte: ['$capacityUsageIndex', 90] },
              then: 'Critical',
              else: {
                $cond: {
                  if: { $gte: ['$capacityUsageIndex', 75] },
                  then: 'Warning',
                  else: 'Normal',
                },
              },
            },
          },
        },
      },
    ]);

    // 3. Count total active purchase orders
    const poStats = await PurchaseOrder.aggregate([
      { $match: { tenantId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalValuation: { $sum: '$totalCost' },
        },
      },
    ]);

    const formattedPoStats = {
      Draft: { count: 0, value: 0 },
      Sent: { count: 0, value: 0 },
      Fulfilled: { count: 0, value: 0 },
    };

    poStats.forEach(stat => {
      if (formattedPoStats[stat._id]) {
        formattedPoStats[stat._id] = {
          count: stat.count,
          value: stat.totalValuation,
        };
      }
    });

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        financialSummary: {
          totalValuation: Math.round(summary.totalValuation * 100) / 100,
          totalStockCount: summary.totalStockCount,
          uniqueSkuCount: summary.uniqueSkuCount,
        },
        warehouseMetrics,
        lowStockItems: lowStockItemsList,
        purchaseOrdersSummary: formattedPoStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

const triggerCronSimulation = async (req, res, next) => {
  try {
    // Import cron service lazily to avoid circular dependencies if any
    const cronService = require('../services/cron.service');
    const result = await cronService.runLowStockProcurement();
    
    res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Low stock scanner simulation triggered successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardAnalytics,
  triggerCronSimulation,
};
