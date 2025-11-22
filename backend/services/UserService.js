const User = require('../models/User');
const Task = require('../models/Task');

class UserService {
  static async createUser(userData) {
    return await User.create(userData);
  }

  static async getUserProfile(userId) {
    const user = await User.findById(userId);
    if (!user) return null;
    
    const categories = await User.getCategories(userId);
    return { ...user, categories };
  }

  static async updateUser(userId, userData) {
    await User.update(userId, userData);
    return await this.getUserProfile(userId);
  }

  static async getDifficultyLevel(userId) {
    const user = await User.findById(userId);
    if (!user) return 1;
    
    if (user.difficulty_preference === null) {
      const db = require('../config/db');
      const [completionCount] = await db.pool.query(
        'SELECT COUNT(*) as count FROM task_completions WHERE user_id = ? AND difficulty_at_completion IS NOT NULL',
        [userId]
      );
      const completedCount = completionCount[0].count;
      if (completedCount >= 90) return 3;
      if (completedCount >= 30) return 2;
      return 1;
    } else {
      return user.difficulty_preference;
    }
  }
}

module.exports = UserService;

