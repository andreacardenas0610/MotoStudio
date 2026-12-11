const express = require('express');
const authController = require('../controllers/authController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const {
  validateRegisterBody,
  validateLoginBody,
  validateRecoverBody
} = require('../validators/authValidator');

const router = express.Router();

router.post('/register', validateRegisterBody, authController.register);
router.post('/login', validateLoginBody, authController.login);
router.post('/logout', authMiddleware, authController.logout);
router.post('/recover', validateRecoverBody, authController.recover);
router.get('/me', authMiddleware, authController.me);

module.exports = router;
