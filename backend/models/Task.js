const db = require('../config/db');

class Task {
  static async getRandomTask(categoryIds, difficultyLevel = 1, userAge = null, userGender = null) {
    const placeholders = categoryIds.map(() => '?').join(',');
    const params = [...categoryIds];
    
    let difficultyFilter = '';
    if (difficultyLevel === 1) {
      difficultyFilter = 'AND t.difficulty = 1';
    } else if (difficultyLevel === 2) {
      difficultyFilter = 'AND t.difficulty <= 2';
    } else {
      difficultyFilter = 'AND t.difficulty >= 2';
    }
    
    let ageFilter = '';
    if (userAge !== null) {
      ageFilter = 'AND (t.age_min IS NULL OR t.age_min <= ?) AND (t.age_max IS NULL OR t.age_max >= ?)';
      params.push(userAge, userAge);
    } else {
      ageFilter = 'AND t.age_min IS NULL AND t.age_max IS NULL';
    }
    
    let genderFilter = '';
    if (userGender !== null) {
      genderFilter = 'AND (t.gender IS NULL OR t.gender = ?)';
      params.push(userGender);
    } else {
      genderFilter = 'AND t.gender IS NULL';
    }
    
    let [tasks] = await db.pool.query(
      `SELECT t.*, c.name as category_name 
       FROM tasks t
       INNER JOIN categories c ON t.category_id = c.id
       WHERE t.category_id IN (${placeholders}) ${difficultyFilter} ${ageFilter} ${genderFilter}
       ORDER BY RAND()
       LIMIT 1`,
      params
    );
    
    if (tasks.length === 0 && (userAge !== null || userGender !== null)) {
      const params2 = [...categoryIds];
      [tasks] = await db.pool.query(
        `SELECT t.*, c.name as category_name 
         FROM tasks t
         INNER JOIN categories c ON t.category_id = c.id
         WHERE t.category_id IN (${placeholders}) ${difficultyFilter}
         ORDER BY RAND()
         LIMIT 1`,
        params2
      );
    }
    
    if (tasks.length === 0) {
      const params3 = [...categoryIds];
      [tasks] = await db.pool.query(
        `SELECT t.*, c.name as category_name 
         FROM tasks t
         INNER JOIN categories c ON t.category_id = c.id
         WHERE t.category_id IN (${placeholders})
         ORDER BY RAND()
         LIMIT 1`,
        params3
      );
    }
    
    return tasks[0] || null;
  }

  static async getTodayTask(userId) {
    const today = new Date().toISOString().split('T')[0];
    const [completions] = await db.pool.query(
      `SELECT tc.*, t.id as task_id, t.title, t.description, t.difficulty, c.name as category_name,
              CASE WHEN tc.difficulty_at_completion IS NOT NULL THEN 1 ELSE 0 END as is_completed,
              COALESCE(tc.rerolled, FALSE) as rerolled,
              tc.given_by_friend_id,
              u.name as given_by_friend_name
       FROM task_completions tc
       INNER JOIN tasks t ON tc.task_id = t.id
       INNER JOIN categories c ON t.category_id = c.id
       LEFT JOIN users u ON tc.given_by_friend_id = u.id
       WHERE tc.user_id = ? AND tc.completion_date = ?
       ORDER BY tc.id DESC
       LIMIT 1`,
      [userId, today]
    );
    return completions[0] || null;
  }

  static async getActiveTask(userId) {
    const today = new Date().toISOString().split('T')[0];
    const [completions] = await db.pool.query(
      `SELECT tc.*, t.id as task_id, t.title, t.description, t.difficulty, c.name as category_name,
              CASE WHEN tc.difficulty_at_completion IS NOT NULL THEN 1 ELSE 0 END as is_completed,
              COALESCE(tc.rerolled, FALSE) as rerolled,
              tc.given_by_friend_id,
              u.name as given_by_friend_name
       FROM task_completions tc
       INNER JOIN tasks t ON tc.task_id = t.id
       INNER JOIN categories c ON t.category_id = c.id
       LEFT JOIN users u ON tc.given_by_friend_id = u.id
       WHERE tc.user_id = ? AND tc.completion_date = ? AND tc.difficulty_at_completion IS NULL
       ORDER BY tc.id DESC
       LIMIT 1`,
      [userId, today]
    );
    return completions[0] || null;
  }

  static async hasActiveTask(userId) {
    const activeTask = await this.getActiveTask(userId);
    return activeTask !== null;
  }

  static async getActiveNormalTask(userId) {
    const today = new Date().toISOString().split('T')[0];
    const [completions] = await db.pool.query(
      `SELECT tc.*, t.id as task_id, t.title, t.description, t.difficulty, c.name as category_name,
              CASE WHEN tc.difficulty_at_completion IS NOT NULL THEN 1 ELSE 0 END as is_completed,
              COALESCE(tc.rerolled, FALSE) as rerolled,
              tc.given_by_friend_id,
              u.name as given_by_friend_name
       FROM task_completions tc
       INNER JOIN tasks t ON tc.task_id = t.id
       INNER JOIN categories c ON t.category_id = c.id
       LEFT JOIN users u ON tc.given_by_friend_id = u.id
       WHERE tc.user_id = ? AND tc.completion_date = ? AND tc.difficulty_at_completion IS NULL AND tc.given_by_friend_id IS NULL
       ORDER BY tc.id DESC
       LIMIT 1`,
      [userId, today]
    );
    return completions[0] || null;
  }

  static async hasActiveNormalTask(userId) {
    const activeTask = await this.getActiveNormalTask(userId);
    return activeTask !== null;
  }

  static async getActiveFriendTask(userId) {
    const today = new Date().toISOString().split('T')[0];
    const [completions] = await db.pool.query(
      `SELECT tc.*, t.id as task_id, t.title, t.description, t.difficulty, c.name as category_name,
              CASE WHEN tc.difficulty_at_completion IS NOT NULL THEN 1 ELSE 0 END as is_completed,
              COALESCE(tc.rerolled, FALSE) as rerolled,
              tc.given_by_friend_id,
              u.name as given_by_friend_name
       FROM task_completions tc
       INNER JOIN tasks t ON tc.task_id = t.id
       INNER JOIN categories c ON t.category_id = c.id
       LEFT JOIN users u ON tc.given_by_friend_id = u.id
       WHERE tc.user_id = ? AND tc.completion_date = ? AND tc.difficulty_at_completion IS NULL AND tc.given_by_friend_id IS NOT NULL
       ORDER BY tc.id DESC
       LIMIT 1`,
      [userId, today]
    );
    return completions[0] || null;
  }

  static async hasActiveFriendTask(userId) {
    const activeTask = await this.getActiveFriendTask(userId);
    return activeTask !== null;
  }

  static async completeTask(userId, taskId) {
    const today = new Date().toISOString().split('T')[0];
    
    const [todayCompletionsBefore] = await db.pool.query(
      `SELECT COUNT(*) as count FROM task_completions 
       WHERE user_id = ? AND completion_date = ? AND difficulty_at_completion IS NOT NULL`,
      [userId, today]
    );
    
    const isFirstCompletionToday = todayCompletionsBefore[0].count === 0;
    
    const [tasks] = await db.pool.query('SELECT difficulty FROM tasks WHERE id = ?', [taskId]);
    const difficulty = tasks[0]?.difficulty || 1;
    
    const [existing] = await db.pool.query(
      `SELECT id, task_id, given_by_friend_id FROM task_completions 
       WHERE user_id = ? AND task_id = ? AND completion_date = ? AND difficulty_at_completion IS NULL`,
      [userId, taskId, today]
    );
    
    const isFriendTask = existing.length > 0 && existing[0].given_by_friend_id !== null;
    
    if (existing.length > 0) {
      if (isFriendTask) {
        await db.pool.query(
          `DELETE FROM task_completions WHERE id = ?`,
          [existing[0].id]
        );
        const [taskUsage] = await db.pool.query(
          `SELECT COUNT(*) as count FROM task_completions WHERE task_id = ?`,
          [taskId]
        );
        
        if (taskUsage[0].count === 0) {
          await db.pool.query(
            `DELETE FROM tasks WHERE id = ?`,
            [taskId]
          );
        }
      } else {
        await db.pool.query(
          `UPDATE task_completions 
           SET difficulty_at_completion = ?
           WHERE id = ?`,
          [difficulty, existing[0].id]
        );
      }
    } else {
      const [friendTaskCheck] = await db.pool.query(
        `SELECT given_by_friend_id FROM task_completions 
         WHERE user_id = ? AND task_id = ? AND completion_date = ?`,
        [userId, taskId, today]
      );
      
      const isFriendTaskFromCheck = friendTaskCheck.length > 0 && friendTaskCheck[0].given_by_friend_id !== null;
      
      if (!isFriendTaskFromCheck) {
        await db.pool.query(
          `INSERT INTO task_completions (user_id, task_id, completion_date, difficulty_at_completion)
           VALUES (?, ?, ?, ?)`,
          [userId, taskId, today, difficulty]
        );
      }
    }
    
    const user = await require('./User').findById(userId);
    let newStreak = user.streak || 0;
    
    const currentStreak = user.streak || 0;
    
    const baseExp = difficulty === 1 ? 10 : (difficulty === 2 ? 15 : 25);
    
    const streakMultiplier = currentStreak > 0 ? 1 + (currentStreak * 0.04333) : 1;
    const awardedExp = Math.round(baseExp * streakMultiplier);
    
    const currentExp = Number(user.experience) || 0;
    const newExp = currentExp + awardedExp;
    await require('./User').updateExperience(userId, newExp);
    
    if (isFirstCompletionToday) {
      const lastDate = user.last_completion_date ? new Date(user.last_completion_date) : null;
      const todayDate = new Date(today);
      const yesterday = new Date(todayDate);
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (!lastDate || lastDate.toISOString().split('T')[0] === yesterday.toISOString().split('T')[0]) {
        newStreak += 1;
      } else if (lastDate.toISOString().split('T')[0] !== today) {
        newStreak = 1;
      }
      
      await require('./User').updateStreak(userId, newStreak, today);
    }
    
    const newLevel = Math.floor(newExp / 50) + 1;
    
    await require('./User').updateLevel(userId, newLevel);
    
    const [completionCount] = await db.pool.query(
      'SELECT COUNT(*) as count FROM task_completions WHERE user_id = ? AND difficulty_at_completion IS NOT NULL',
      [userId]
    );
    
    let difficultyLevel = 1;
    if (user.difficulty_preference === null) {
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
    
    const updatedUser = await require('./User').findById(userId);
    return { 
      streak: updatedUser.streak || newStreak, 
      level: newLevel, 
      difficultyLevel,
      experience: newExp,
      expGained: awardedExp
    };
  }

  static async getHardestCompleted(userId) {
    const [tasks] = await db.pool.query(
      `SELECT t.title, t.description, tc.difficulty_at_completion, tc.completion_date
       FROM task_completions tc
       INNER JOIN tasks t ON tc.task_id = t.id
       WHERE tc.user_id = ?
       ORDER BY tc.difficulty_at_completion DESC, tc.completion_date DESC
       LIMIT 1`,
      [userId]
    );
    return tasks[0] || null;
  }
}

module.exports = Task;

