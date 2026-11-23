const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const { isAuthenticated } = require('../middleware/authenticate');

router.use(isAuthenticated);

router.get('/', profileController.getProfile);
router.patch('/', profileController.updateProfile);

module.exports = router;
