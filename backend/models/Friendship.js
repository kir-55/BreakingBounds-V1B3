const db = require('../config/db');
const crypto = require('crypto');

class Friendship {
  static async getOrCreateInviteCode(userId) {
    const [users] = await db.pool.query(
      'SELECT friendship_invite_code FROM users WHERE id = ?',
      [userId]
    );
    
    if (users[0] && users[0].friendship_invite_code) {
      return users[0].friendship_invite_code;
    }
    
    let inviteCode;
    let isUnique = false;
    let attempts = 0;
    
    while (!isUnique && attempts < 10) {
      inviteCode = crypto.randomBytes(16).toString('hex');
      const [existing] = await db.pool.query(
        'SELECT id FROM users WHERE friendship_invite_code = ?',
        [inviteCode]
      );
      
      if (existing.length === 0) {
        isUnique = true;
      }
      attempts++;
    }
    
    if (!isUnique) {
      throw new Error('Failed to generate unique invite code');
    }
    
    await db.pool.query(
      'UPDATE users SET friendship_invite_code = ? WHERE id = ?',
      [inviteCode, userId]
    );
    
    return inviteCode;
  }

  static async acceptInvite(userId, inviteCode) {
    const [users] = await db.pool.query(
      'SELECT id FROM users WHERE friendship_invite_code = ?',
      [inviteCode]
    );
    
    if (users.length === 0) {
      throw new Error('Invalid invite code');
    }
    
    const friendId = users[0].id;
    
    if (friendId === userId) {
      throw new Error('Cannot be friends with yourself');
    }
    
    const user1Id = Math.min(userId, friendId);
    const user2Id = Math.max(userId, friendId);
    
    const [existing] = await db.pool.query(
      'SELECT id FROM friendships WHERE user1_id = ? AND user2_id = ?',
      [user1Id, user2Id]
    );
    
    if (existing.length > 0) {
      throw new Error('Friendship already exists');
    }
    
    await db.pool.query(
      'INSERT INTO friendships (user1_id, user2_id) VALUES (?, ?)',
      [user1Id, user2Id]
    );
    
    return { success: true, friendId };
  }

  static async getFriends(userId) {
    const [friends] = await db.pool.query(
      `SELECT 
        CASE 
          WHEN f.user1_id = ? THEN f.user2_id 
          ELSE f.user1_id 
        END as friend_id,
        u.name as friend_name,
        u.email as friend_email,
        f.created_at
      FROM friendships f
      INNER JOIN users u ON (
        CASE 
          WHEN f.user1_id = ? THEN u.id = f.user2_id 
          ELSE u.id = f.user1_id 
        END
      )
      WHERE f.user1_id = ? OR f.user2_id = ?
      ORDER BY f.created_at DESC`,
      [userId, userId, userId, userId]
    );
    
    return friends;
  }

  static async areFriends(userId1, userId2) {
    const user1Id = Math.min(userId1, userId2);
    const user2Id = Math.max(userId1, userId2);
    
    const [friendships] = await db.pool.query(
      'SELECT id FROM friendships WHERE user1_id = ? AND user2_id = ?',
      [user1Id, user2Id]
    );
    
    return friendships.length > 0;
  }
}

module.exports = Friendship;


