const db = require('../config/db');

class Category {
  static async getAll() {
    try {
      const pool = db.getPool();
      
      if (!pool) {
        throw new Error('Database pool is not initialized');
      }
      
      console.log('Category.getAll() - executing query...');
      const [categories] = await pool.query('SELECT * FROM categories ORDER BY name');
      console.log(`Category.getAll() returned ${categories.length} categories`);
      
      if (categories.length > 0) {
        console.log('First category:', { id: categories[0].id, name: categories[0].name });
      }
      
      return categories;
    } catch (error) {
      console.error('Error in Category.getAll():', error);
      console.error('Error message:', error.message);
      console.error('Error code:', error.code);
      console.error('Error sqlState:', error.sqlState);
      console.error('Error stack:', error.stack);
      throw error;
    }
  }
}

module.exports = Category;

