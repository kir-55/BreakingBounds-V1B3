const db = require('../config/db');

class User {
  static async create(userData) {
    const { name, email, password, age, gender, categoryIds } = userData;
    
    console.log('User.create called with:', {
      name: name ? 'provided' : 'missing',
      email: email ? 'provided' : 'missing',
      password: password ? 'provided (' + password.length + ' chars)' : 'MISSING',
      age,
      gender
    });
    
    if (!name || !email || !password) {
      const missing = [];
      if (!name) missing.push('name');
      if (!email) missing.push('email');
      if (!password) missing.push('password');
      throw new Error(`Missing required fields: ${missing.join(', ')}`);
    }
    
    if (typeof password !== 'string' || password.trim().length === 0) {
      throw new Error('Password must be a non-empty string');
    }
    
    console.log('Executing INSERT query with password length:', password.length);
    console.log('INSERT values:', {
      name: name ? 'provided' : 'missing',
      email: email ? 'provided' : 'missing',
      password: password ? `provided (${password.length} chars, starts with: ${password.substring(0, 10)}...)` : 'MISSING',
      age: age || null,
      gender: gender || null
    });
    
    if (!password) {
      throw new Error('Password is required but was not provided');
    }
    
    const [result] = await db.pool.query(
      'INSERT INTO users (name, email, password, age, gender) VALUES (?, ?, ?, ?, ?)',
      [name, email, String(password), age || null, gender || null]
    );
    
    console.log('INSERT successful, insertId:', result.insertId);
    
    const userId = result.insertId;
    
    if (categoryIds && categoryIds.length > 0) {
      const values = categoryIds.map(catId => [userId, catId]);
      await db.pool.query(
        'INSERT INTO user_categories (user_id, category_id) VALUES ?',
        [values]
      );
    }
    
    return userId;
  }

  static async findByEmail(email) {
    const [users] = await db.pool.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    return users[0];
  }

  static async findById(userId) {
    const [users] = await db.pool.query(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );
    return users[0];
  }

  static async update(userId, userData) {
    const { name, age, gender, categoryIds, difficultyPreference } = userData;
    const updates = [];
    const values = [];
    
    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (age !== undefined) {
      updates.push('age = ?');
      values.push(age);
    }
    if (gender !== undefined) {
      updates.push('gender = ?');
      values.push(gender);
    }
    if (difficultyPreference !== undefined) {
      updates.push('difficulty_preference = ?');
      let value = null;
      if (difficultyPreference !== 'auto' && difficultyPreference !== null && difficultyPreference !== '') {
        value = parseInt(difficultyPreference);
        if (isNaN(value)) value = null;
      }
      values.push(value);
    }
    
    if (updates.length > 0) {
      values.push(userId);
      await db.pool.query(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        values
      );
    }
    
    if (categoryIds !== undefined) {
      await db.pool.query('DELETE FROM user_categories WHERE user_id = ?', [userId]);
      if (categoryIds.length > 0) {
        const catValues = categoryIds.map(catId => [userId, catId]);
        await db.pool.query(
          'INSERT INTO user_categories (user_id, category_id) VALUES ?',
          [catValues]
        );
      }
    }
  }

  static async getCategories(userId) {
    const [categories] = await db.pool.query(
      `SELECT c.id, c.name, c.description 
       FROM categories c
       INNER JOIN user_categories uc ON c.id = uc.category_id
       WHERE uc.user_id = ?`,
      [userId]
    );
    return categories;
  }

  static async updateLevel(userId, newLevel) {
    await db.pool.query('UPDATE users SET level = ? WHERE id = ?', [newLevel, userId]);
  }

  static async updateExperience(userId, experience) {
    const expValue = Number(experience) || 0;
    await db.pool.query('UPDATE users SET experience = ? WHERE id = ?', [expValue, userId]);
  }

  static async updateStreak(userId, streak, lastDate) {
    await db.pool.query(
      'UPDATE users SET streak = ?, last_completion_date = ? WHERE id = ?',
      [streak, lastDate, userId]
    );
  }

  static async updateDifficultyPreference(userId, difficultyPreference) {
    await db.pool.query(
      'UPDATE users SET difficulty_preference = ? WHERE id = ?',
      [difficultyPreference === 'auto' ? null : difficultyPreference, userId]
    );
  }
}

module.exports = User;

