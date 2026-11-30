const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { DEMO_USERS } = require('../config/demoStore');

// Helper to generate JWT Token
const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'campuscart_super_secret_jwt_key_2026_ci1',
    { expiresIn: '30d' }
  );
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword, campus } = req.body;

    // Validation
    if (!name || !email || !password || !campus) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: name, email, password, and campus',
      });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters in length',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (!normalizedEmail.endsWith('@rvu.edu.in')) {
      return res.status(400).json({
        success: false,
        message: 'Only official RV University emails (@rvu.edu.in) are allowed to register.',
      });
    }

    if (mongoose.connection.readyState === 1) {
      const userExists = await User.findOne({ email: normalizedEmail });
      if (userExists) {
        return res.status(400).json({
          success: false,
          message: 'A user account with this email address already exists',
        });
      }

      const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password,
        campus: campus.trim(),
        role: 'student',
      });

      const token = generateToken(user._id);

      return res.status(201).json({
        success: true,
        message: 'Account registered successfully',
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          campus: user.campus,
          role: user.role,
          createdAt: user.createdAt,
          token,
        },
      });
    }

    // Fallback for serverless demo mode without external DB
    const demoExists = DEMO_USERS.find((u) => u.email === normalizedEmail);
    if (demoExists) {
      return res.status(400).json({
        success: false,
        message: 'A user account with this email address already exists',
      });
    }

    const newDemoUser = {
      _id: new mongoose.Types.ObjectId().toString(),
      name: name.trim(),
      email: normalizedEmail,
      password,
      campus: campus.trim(),
      role: 'student',
      createdAt: new Date(),
    };
    DEMO_USERS.push(newDemoUser);

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      data: {
        _id: newDemoUser._id,
        name: newDemoUser.name,
        email: newDemoUser.email,
        campus: newDemoUser.campus,
        role: newDemoUser.role,
        createdAt: newDemoUser.createdAt,
        token: generateToken(newDemoUser._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email address and password',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (!normalizedEmail.endsWith('@rvu.edu.in')) {
      return res.status(400).json({
        success: false,
        message: 'Only official RV University emails (@rvu.edu.in) are allowed to register.',
      });
    }

    if (mongoose.connection.readyState === 1) {
      const user = await User.findOne({ email: normalizedEmail }).select('+password');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials. User not found.',
        });
      }

      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials. Please verify your password.',
        });
      }

      const token = generateToken(user._id);

      return res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          campus: user.campus,
          role: user.role,
          createdAt: user.createdAt,
          token,
        },
      });
    }

    // Fallback for serverless demo mode without external DB
    const demoUser = DEMO_USERS.find((u) => u.email === normalizedEmail);
    if (!demoUser) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User not found.',
      });
    }

    if (demoUser.password !== password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please verify your password.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        _id: demoUser._id,
        name: demoUser.name,
        email: demoUser.email,
        campus: demoUser.campus,
        role: demoUser.role,
        createdAt: demoUser.createdAt,
        token: generateToken(demoUser._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current authenticated user profile
// @route   GET /api/auth/me
// @access  Private (Requires JWT)
const getMe = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const user = await User.findById(req.user._id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User profile not found',
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          campus: user.campus,
          role: user.role,
          createdAt: user.createdAt,
        },
      });
    }

    const demoUser = DEMO_USERS.find((u) => u._id === req.user._id);
    if (!demoUser) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        _id: demoUser._id,
        name: demoUser.name,
        email: demoUser.email,
        campus: demoUser.campus,
        role: demoUser.role,
        createdAt: demoUser.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
};
