const express = require('express');
const router = express.Router();
const UserController = require('../controllers/UserController');

router.post('/create', UserController.create);
router.post('/login', UserController.login);
router.post('/logout', UserController.logout);
router.get('/profile', UserController.getProfile);
router.put('/update', UserController.update);
router.get('/categories', UserController.getCategories);
router.get('/difficulty', UserController.getDifficulty);

module.exports = router;

