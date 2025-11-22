const Task = require('../models/Task');
const User = require('../models/User');
const db = require('../config/db');

class TaskService {
  static async getDailyTask(userId) {
    const today = new Date().toISOString().split('T')[0];
    
    const activeNormalTask = await Task.getActiveNormalTask(userId);
    if (activeNormalTask) {
      return activeNormalTask;
    }
    
    const [todayNormalTasks] = await db.pool.query(
      `SELECT tc.*, t.id as task_id, t.title, t.description, t.difficulty, c.name as category_name,
              CASE WHEN tc.difficulty_at_completion IS NOT NULL THEN 1 ELSE 0 END as is_completed,
              COALESCE(tc.rerolled, FALSE) as rerolled,
              tc.given_by_friend_id,
              u.name as given_by_friend_name
       FROM task_completions tc
       INNER JOIN tasks t ON tc.task_id = t.id
       INNER JOIN categories c ON t.category_id = c.id
       LEFT JOIN users u ON tc.given_by_friend_id = u.id
       WHERE tc.user_id = ? AND tc.completion_date = ? AND tc.given_by_friend_id IS NULL
       ORDER BY tc.id DESC
       LIMIT 1`,
      [userId, today]
    );
    
    if (todayNormalTasks.length > 0) {
      return todayNormalTasks[0];
    }
    
    try {
      return await this.createNewTask(userId);
    } catch (error) {
      console.error('Auto-assignment failed:', error.message);
      return null;
    }
  }

  static async createNewTask(userId) {
    const hasActive = await Task.hasActiveNormalTask(userId);
    if (hasActive) {
      throw new Error('You cannot create a new task until you complete the current one');
    }
    
    // Get user categories
    const categories = await User.getCategories(userId);
    if (categories.length === 0) {
      throw new Error('No categories selected. Check your settings.');
    }
    
    const categoryIds = categories.map(c => c.id);
    const user = await User.findById(userId);
    
    // Determine difficulty level
    let difficultyLevel = 1; // Default: łatwy
    if (user.difficulty_preference === null) {
      // Auto mode: calculate based on completed tasks
      const [completionCount] = await db.pool.query(
        'SELECT COUNT(*) as count FROM task_completions WHERE user_id = ? AND difficulty_at_completion IS NOT NULL',
        [userId]
      );
      const completedCount = completionCount[0].count;
      if (completedCount >= 90) {
        difficultyLevel = 3;
      } else if (completedCount >= 30) {
        difficultyLevel = 2;
      } else {
        difficultyLevel = 1;
      }
    } else {
      difficultyLevel = user.difficulty_preference;
    }
    
    const task = await Task.getRandomTask(categoryIds, difficultyLevel, user.age, user.gender);
    if (!task) {
      throw new Error('No suitable task found. Check your category settings.');
    }
    
    const today = new Date().toISOString().split('T')[0];
    await db.pool.query(
      `INSERT INTO task_completions (user_id, task_id, completion_date, difficulty_at_completion, rerolled, given_by_friend_id)
       VALUES (?, ?, ?, NULL, FALSE, NULL)`,
      [userId, task.id, today]
    );
    
    return await Task.getActiveNormalTask(userId);
  }

  static async completeTask(userId, taskId) {
    return await Task.completeTask(userId, taskId);
  }

  static async rerollTask(userId) {
    const activeTask = await Task.getActiveNormalTask(userId);
    if (!activeTask) {
      throw new Error('No active task to reroll');
    }
    
    if (activeTask.difficulty_at_completion !== null) {
      throw new Error('Cannot change a task that has already been completed');
    }
    
    if (activeTask.rerolled) {
      throw new Error('You cannot reroll this task again');
    }
    
    // Get user categories
    const categories = await User.getCategories(userId);
    if (categories.length === 0) {
      throw new Error('No categories selected. Check your settings.');
    }
    
    const categoryIds = categories.map(c => c.id);
    const user = await User.findById(userId);
    
    // Determine difficulty level
    let difficultyLevel = 1; // Default: łatwy
    if (user.difficulty_preference === null) {
      // Auto mode: calculate based on completed tasks
      const [completionCount] = await db.pool.query(
        'SELECT COUNT(*) as count FROM task_completions WHERE user_id = ? AND difficulty_at_completion IS NOT NULL',
        [userId]
      );
      const completedCount = completionCount[0].count;
      if (completedCount >= 90) {
        difficultyLevel = 3;
      } else if (completedCount >= 30) {
        difficultyLevel = 2;
      } else {
        difficultyLevel = 1;
      }
    } else {
      difficultyLevel = user.difficulty_preference;
    }
    
    const task = await Task.getRandomTask(categoryIds, difficultyLevel, user.age, user.gender);
    if (!task) {
      throw new Error('No suitable task found. Check your category settings.');
    }
    
    await db.pool.query(
      `UPDATE task_completions 
       SET task_id = ?, rerolled = TRUE 
       WHERE id = ?`,
      [task.id, activeTask.id]
    );
    
    return await Task.getActiveNormalTask(userId);
  }

  static async createTaskForFriend(friendId, givenByUserId, categoryId, taskTitle, taskDescription) {
    const hasActive = await Task.hasActiveFriendTask(friendId);
    if (hasActive) {
      throw new Error('Your friend already has an active friend task for today');
    }
    
    const [result] = await db.pool.query(
      `INSERT INTO tasks (category_id, title, description, difficulty) 
       VALUES (?, ?, ?, 1)`,
      [categoryId, taskTitle, taskDescription || '']
    );
    
    const customTaskId = result.insertId;
    
    const today = new Date().toISOString().split('T')[0];
    await db.pool.query(
      `INSERT INTO task_completions (user_id, task_id, completion_date, difficulty_at_completion, rerolled, given_by_friend_id)
       VALUES (?, ?, ?, NULL, FALSE, ?)`,
      [friendId, customTaskId, today, givenByUserId]
    );
    
    return await Task.getActiveFriendTask(friendId);
  }

  static async getFriendTasks(userId) {
    const today = new Date().toISOString().split('T')[0];
    const [tasks] = await db.pool.query(
      `SELECT tc.*, t.id as task_id, t.title, t.description, t.difficulty, c.name as category_name,
              CASE WHEN tc.difficulty_at_completion IS NOT NULL THEN 1 ELSE 0 END as is_completed,
              tc.given_by_friend_id,
              u.name as given_by_friend_name
       FROM task_completions tc
       INNER JOIN tasks t ON tc.task_id = t.id
       INNER JOIN categories c ON t.category_id = c.id
       LEFT JOIN users u ON tc.given_by_friend_id = u.id
       WHERE tc.user_id = ? AND tc.completion_date = ? AND tc.given_by_friend_id IS NOT NULL
       ORDER BY tc.id DESC`,
      [userId, today]
    );
    return tasks;
  }
}

module.exports = TaskService;

