const express = require('express');
const router = express.Router();
const db = require('../config/db');
const Task = require('../models/Task');

router.get('/weekly', async (req, res) => {
  try {
    const userId = req.cookies.userId || req.query.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    weekStart.setHours(0, 0, 0, 0);
    
    const [completions] = await db.pool.query(
      `SELECT COUNT(*) as count 
       FROM task_completions 
       WHERE user_id = ? AND completion_date >= ?`,
      [userId, weekStart.toISOString().split('T')[0]]
    );
    
    res.json({ count: completions[0].count });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/hardest', async (req, res) => {
  try {
    const userId = req.cookies.userId || req.query.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const hardest = await Task.getHardestCompleted(userId);
    res.json(hardest || { title: 'None', description: 'No tasks completed yet' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/level-trend', async (req, res) => {
  try {
    const userId = req.cookies.userId || req.query.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const [trend] = await db.pool.query(
      `SELECT 
        DATE(completion_date) as date,
        COUNT(*) as completions
       FROM task_completions
       WHERE user_id = ?
       GROUP BY DATE(completion_date)
       ORDER BY date DESC
       LIMIT 30`,
      [userId]
    );
    
    res.json(trend);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/calendar', async (req, res) => {
  try {
    const userId = req.cookies.userId || req.query.userId;
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const month = parseInt(req.query.month) || new Date().getMonth() + 1;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const CalendarService = require('../services/CalendarService');
    const completions = await CalendarService.getMonthlyCompletions(userId, year, month);
    res.json(completions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/weekly-chart', async (req, res) => {
  try {
    const userId = req.cookies.userId || req.query.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - 6); // Last 7 days including today
    weekStart.setHours(0, 0, 0, 0);
    
    const [completions] = await db.pool.query(
      `SELECT 
        DATE(completion_date) as date,
        COUNT(*) as count
       FROM task_completions
       WHERE user_id = ? 
       AND completion_date >= ?
       AND difficulty_at_completion IS NOT NULL
       GROUP BY DATE(completion_date)
       ORDER BY date ASC`,
      [userId, weekStart.toISOString().split('T')[0]]
    );
    
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayName = date.toLocaleDateString('pl-PL', { weekday: 'short' });
      
      const completion = completions.find(c => {
        let compDateStr;
        if (c.date instanceof Date) {
          compDateStr = c.date.toISOString().split('T')[0];
        } else {
          const dateStr = String(c.date);
          compDateStr = dateStr.split('T')[0].split(' ')[0];
        }
        return compDateStr === dateStr;
      });
      
      chartData.push({
        date: dateStr,
        day: dayName.charAt(0).toUpperCase() + dayName.slice(1),
        count: completion ? parseInt(completion.count, 10) : 0
      });
    }
    
    res.json(chartData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/by-category', async (req, res) => {
  try {
    const userId = req.cookies.userId || req.query.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const [categoryStats] = await db.pool.query(
      `SELECT 
        c.id,
        c.name,
        COUNT(tc.id) as count
       FROM categories c
       LEFT JOIN tasks t ON c.id = t.category_id
       LEFT JOIN task_completions tc ON t.id = tc.task_id 
         AND tc.user_id = ?
         AND tc.difficulty_at_completion IS NOT NULL
       GROUP BY c.id, c.name
       HAVING count > 0
       ORDER BY count DESC`,
      [userId]
    );
    
    res.json(categoryStats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/by-difficulty', async (req, res) => {
  try {
    const userId = req.cookies.userId || req.query.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const [difficultyStats] = await db.pool.query(
      `SELECT 
        tc.difficulty_at_completion as difficulty,
        COUNT(*) as count
       FROM task_completions tc
       WHERE tc.user_id = ?
       AND tc.difficulty_at_completion IS NOT NULL
       GROUP BY tc.difficulty_at_completion
       ORDER BY difficulty ASC`,
      [userId]
    );
    
    const difficultyNames = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
    const result = difficultyStats.map(stat => ({
      difficulty: stat.difficulty,
      name: difficultyNames[stat.difficulty] || `Poziom ${stat.difficulty}`,
      count: parseInt(stat.count)
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

