const Friendship = require('../models/Friendship');
const TaskService = require('../services/TaskService');

class FriendshipController {
  static async getInviteCode(req, res) {
    try {
      const userId = req.cookies.userId || req.query.userId;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const inviteCode = await Friendship.getOrCreateInviteCode(userId);
      res.json({ inviteCode });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  static async acceptInvite(req, res) {
    try {
      const userId = req.cookies.userId || req.body.userId;
      const { inviteCode } = req.body;
      
      if (!userId || !inviteCode) {
        return res.status(400).json({ error: 'Missing required data' });
      }
      
      const result = await Friendship.acceptInvite(userId, inviteCode);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  static async getFriends(req, res) {
    try {
      const userId = req.cookies.userId || req.query.userId;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const friends = await Friendship.getFriends(userId);
      res.json({ friends });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  static async createTaskForFriend(req, res) {
    try {
      const userId = req.cookies.userId || req.body.userId;
      const { friendId, categoryId, taskTitle, taskDescription } = req.body;
      
      if (!userId || !friendId || !categoryId || !taskTitle) {
        return res.status(400).json({ error: 'Missing required data' });
      }
      
      if (parseInt(userId) === parseInt(friendId)) {
        return res.status(400).json({ error: 'Cannot create task for yourself' });
      }
      
      const areFriends = await Friendship.areFriends(userId, friendId);
      if (!areFriends) {
        return res.status(403).json({ error: 'You are not friends with this user' });
      }
      
      const task = await TaskService.createTaskForFriend(friendId, userId, categoryId, taskTitle, taskDescription);
      
      res.json({ success: true, task });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = FriendshipController;

