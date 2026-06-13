const Tenant = require('../models/tenant.model');
const User = require('../models/user.model');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { AppError } = require('../middleware/auth.middleware');

const signToken = (id) => {
  return jwt.sign({ id }, config.jwtSecret, {
    expiresIn: '24h',
  });
};

const registerTenant = async (req, res, next) => {
  const { companyName, companyAddress, companyPhone, industry, userName, email, password } = req.body;

  try {
    // 1. Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new AppError('User with this email already exists', 400));
    }

    // 2. Create Tenant
    const tenant = await Tenant.create({
      name: companyName,
      companyDetails: {
        address: companyAddress,
        phone: companyPhone,
        industry: industry || 'Logistics',
      },
      settings: {
        currency: 'USD',
        timezone: 'UTC',
      },
      status: 'Active',
    });

    // 3. Create Tenant Admin User
    const user = await User.create({
      name: userName,
      email,
      password,
      role: 'Tenant_Admin',
      tenantId: tenant._id,
    });

    // 4. Generate token
    const token = signToken(user._id);

    // Remove password from response
    user.password = undefined;

    res.status(201).json({
      status: 'success',
      statusCode: 201,
      data: {
        token,
        user,
        tenant,
      },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    // 1. Check if email and password exist
    if (!email || !password) {
      return next(new AppError('Please provide email and password', 400));
    }

    // 2. Find user & select password explicitly
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError('Incorrect email or password', 401));
    }

    // 3. Generate token
    const token = signToken(user._id);

    // Fetch tenant details
    const tenant = await Tenant.findById(user.tenantId);

    // Remove password from output
    user.password = undefined;

    res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        token,
        user,
        tenant,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerTenant,
  login,
};
