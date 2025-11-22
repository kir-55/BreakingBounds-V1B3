const db = require('../config/db');

class CalendarService {
  static async getMonthlyCompletions(userId, year, month) {
    const [completions] = await db.pool.query(
      `SELECT 
         DAY(tc.completion_date) as day,
         COUNT(*) as count,
         GROUP_CONCAT(t.title SEPARATOR '|||') as task_titles
       FROM task_completions tc
       INNER JOIN tasks t ON tc.task_id = t.id
       WHERE tc.user_id = ? 
       AND YEAR(tc.completion_date) = ?
       AND MONTH(tc.completion_date) = ?
       AND tc.difficulty_at_completion IS NOT NULL
       GROUP BY DAY(tc.completion_date)
       ORDER BY day`,
      [userId, year, month]
    );
    
    const completionMap = {};
    completions.forEach(comp => {
      const day = parseInt(comp.day, 10); // Ensure day is a number
      if (!isNaN(day) && day > 0 && day <= 31) {
        completionMap[day] = {
          count: parseInt(comp.count, 10),
          tasks: comp.task_titles ? comp.task_titles.split('|||') : []
        };
      }
    });
    
    return completionMap;
  }
}

module.exports = CalendarService;

