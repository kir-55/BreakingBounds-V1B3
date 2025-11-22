const express = require('express');
const router = express.Router();
const FriendshipController = require('../controllers/FriendshipController');

router.get('/invite', FriendshipController.getInviteCode);
router.post('/accept', FriendshipController.acceptInvite);
router.get('/friends', FriendshipController.getFriends);
router.post('/create-task', FriendshipController.createTaskForFriend);

module.exports = router;


