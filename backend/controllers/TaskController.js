const TaskService = require('../services/TaskService');

class TaskController {
  static async getDaily(req, res) {
    try {
      const userId = req.cookies.userId || req.query.userId;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const task = await TaskService.getDailyTask(userId);
      const hasActiveNormalTask = await require('../models/Task').hasActiveNormalTask(userId);
      
      if (task) {
        task.hasActiveTask = hasActiveNormalTask;
        task.canReroll = hasActiveNormalTask && !task.rerolled;
        task.canCreate = !hasActiveNormalTask;
      } else {
        return res.json({
          hasActiveTask: false,
          canReroll: false,
          canCreate: true
        });
      }
      
      res.json(task);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  static async complete(req, res) {
    try {
      const userId = req.cookies.userId || req.body.userId;
      const { taskId } = req.body;
      
      if (!userId || !taskId) {
        return res.status(400).json({ error: 'Missing required data' });
      }
      
      const result = await TaskService.completeTask(userId, taskId);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  static async create(req, res) {
    try {
      const userId = req.cookies.userId || req.query.userId || req.body.userId;
      
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const task = await TaskService.createNewTask(userId);
      
      if (!task) {
        return res.status(200).json({ error: 'No suitable task found. Check your category settings.' });
      }
      
      task.hasActiveTask = true;
      task.canReroll = !task.rerolled;
      task.canCreate = false;
      
      res.json(task);
    } catch (error) {
      console.error('Error creating task:', error);
      res.status(500).json({ error: error.message || 'Error creating task' });
    }
  }

  static async reroll(req, res) {
    try {
      const userId = req.cookies.userId || req.query.userId || req.body.userId;
      
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const task = await TaskService.rerollTask(userId);
      
      if (!task) {
        return res.status(200).json({ error: 'No suitable task found. Check your category settings.' });
      }
      
      task.hasActiveTask = true;
      task.canReroll = false; // Already rerolled
      task.canCreate = false;
      
      res.json(task);
    } catch (error) {
      console.error('Error rerolling task:', error);
      res.status(500).json({ error: error.message || 'Error rerolling task' });
    }
  }

  static async getFriendTasks(req, res) {
    try {
      const userId = req.cookies.userId || req.query.userId;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const tasks = await TaskService.getFriendTasks(userId);
      res.json({ tasks });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = TaskController;

