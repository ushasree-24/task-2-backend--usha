const Supplier = require('../models/supplier.model');
const { AppError } = require('../middleware/auth.middleware');

const createSupplier = async (req, res, next) => {
  const { name, contactInfo, metadata } = req.body;
  const tenantId = req.user.tenantId;

  try {
    const supplier = await Supplier.create({
      name,
      contactInfo,
      metadata,
      tenantId,
    });

    res.status(201).json({
      status: 'success',
      statusCode: 201,
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
};

const getSuppliers = async (req, res, next) => {
  const tenantId = req.user.tenantId;

  try {
    const suppliers = await Supplier.find({ tenantId });

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      results: suppliers.length,
      data: suppliers,
    });
  } catch (error) {
    next(error);
  }
};

const getSupplier = async (req, res, next) => {
  const { id } = req.params;
  const tenantId = req.user.tenantId;

  try {
    const supplier = await Supplier.findOne({ _id: id, tenantId });
    if (!supplier) {
      return next(new AppError('Supplier not found or access denied', 404));
    }

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
};

const updateSupplier = async (req, res, next) => {
  const { id } = req.params;
  const { name, contactInfo, metadata } = req.body;
  const tenantId = req.user.tenantId;

  try {
    const supplier = await Supplier.findOneAndUpdate(
      { _id: id, tenantId },
      { name, contactInfo, metadata },
      { new: true, runValidators: true }
    );

    if (!supplier) {
      return next(new AppError('Supplier not found or access denied', 404));
    }

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: supplier,
    });
  } catch (error) {
    next(error);
  }
};

const deleteSupplier = async (req, res, next) => {
  const { id } = req.params;
  const tenantId = req.user.tenantId;

  try {
    const supplier = await Supplier.findOneAndDelete({ _id: id, tenantId });
    if (!supplier) {
      return next(new AppError('Supplier not found or access denied', 404));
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
  createSupplier,
  getSuppliers,
  getSupplier,
  updateSupplier,
  deleteSupplier,
};
