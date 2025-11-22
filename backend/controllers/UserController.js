const UserService = require('../services/UserService');
const Category = require('../models/Category');
const User = require('../models/User');
const bcrypt = require('bcrypt');

class UserController {
  static async create(req, res) {
    try {
      const { name, email, password, age, gender, categoryIds } = req.body;
      
      console.log('Registration attempt:', { 
        name: name ? 'provided' : 'missing', 
        email: email ? 'provided' : 'missing', 
        password: password ? 'provided' : 'missing',
        passwordLength: password ? password.length : 0,
        categoryIds: categoryIds ? categoryIds.length : 0
      });
      
      if (!name || !email || !password || !categoryIds || categoryIds.length === 0) {
        return res.status(400).json({ error: 'Name, email, password and category selection are required' });
      }
      
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: 'Email already registered' });
      }
      
      if (!password || typeof password !== 'string' || password.trim().length === 0) {
        return res.status(400).json({ error: 'Password cannot be empty' });
      }
      
      console.log('Hashing password...');
      const hashedPassword = await bcrypt.hash(password, 10);
      
      if (!hashedPassword || typeof hashedPassword !== 'string') {
        console.error('Password hashing failed - result:', hashedPassword);
        return res.status(500).json({ error: 'Failed to hash password' });
      }
      
      console.log('Password hashed successfully, length:', hashedPassword.length);
      
      const passwordToSave = String(hashedPassword);
      if (!passwordToSave || passwordToSave.length === 0) {
        console.error('Password is empty after hashing!');
        return res.status(500).json({ error: 'Password hash is empty' });
      }
      
      console.log('Creating user with data:', { 
        name, 
        email, 
        password: passwordToSave ? 'hashed (' + passwordToSave.length + ' chars, starts with: ' + passwordToSave.substring(0, 10) + '...)' : 'MISSING',
        age, 
        gender, 
        categoryIds 
      });
      
      const userId = await UserService.createUser({ 
        name, 
        email, 
        password: passwordToSave, 
        age, 
        gender, 
        categoryIds 
      });
      console.log('User created successfully with ID:', userId);
      
      res.cookie('userId', userId, { maxAge: 365 * 24 * 60 * 60 * 1000 });
      res.json({ success: true, userId });
    } catch (error) {
      console.error('Error in UserController.create:', error);
      console.error('Error stack:', error.stack);
      res.status(500).json({ error: error.message });
    }
  }

  static async login(req, res) {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }
      
      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      
      const passwordMatch = await bcrypt.compare(password, user.password);
      if (!passwordMatch) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      
      res.cookie('userId', user.id, { maxAge: 365 * 24 * 60 * 60 * 1000 });
      res.json({ success: true, userId: user.id });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  static async logout(req, res) {
    res.clearCookie('userId');
    res.json({ success: true });
  }

  static async getProfile(req, res) {
    try {
      const userId = req.cookies.userId || req.query.userId;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const profile = await UserService.getUserProfile(userId);
      if (!profile) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  static async update(req, res) {
    try {
      const userId = req.cookies.userId || req.body.userId;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const { name, age, gender, categoryIds, difficultyPreference } = req.body;
      const updated = await UserService.updateUser(userId, { name, age, gender, categoryIds, difficultyPreference });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  static async getCategories(req, res) {
    try {
      console.log('=== getCategories called ===');
      console.log('Request URL:', req.originalUrl);
      console.log('Request method:', req.method);
      
      const db = require('../config/db');
      if (!db.pool) {
        console.error('Database pool is not initialized!');
        return res.status(503).json({ error: 'Database not initialized. Please wait and try again.' });
      }
      
      console.log('Fetching categories...');
      const categories = await Category.getAll();
      console.log(`Found ${categories.length} categories`);
      
      if (!categories || !Array.isArray(categories)) {
        console.error('Categories is not an array:', categories);
        console.error('Categories type:', typeof categories);
        return res.status(500).json({ error: 'Invalid categories data' });
      }
      
      if (categories.length === 0) {
        console.warn('No categories found in database');
      }
      
      console.log('Sending categories response...');
      res.json(categories);
    } catch (error) {
      console.error('=== Error in getCategories ===');
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      console.error('Error code:', error.code);
      console.error('Error sqlState:', error.sqlState);
      res.status(500).json({ 
        error: error.message || 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  static async getDifficulty(req, res) {
    try {
      const userId = req.cookies.userId || req.query.userId;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const User = require('../models/User');
      const level = await UserService.getDifficultyLevel(userId);
      const user = await User.findById(userId);
      
      res.json({
        level,
        isAuto: user.difficulty_preference === null
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = UserController;

