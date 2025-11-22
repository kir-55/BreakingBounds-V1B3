const express = require('express');
const router = express.Router();
const TaskController = require('../controllers/TaskController');

router.get('/daily', TaskController.getDaily);
router.get('/friends', TaskController.getFriendTasks);
router.post('/create', TaskController.create);
router.post('/reroll', TaskController.reroll);
router.post('/complete', TaskController.complete);

module.exports = router;

