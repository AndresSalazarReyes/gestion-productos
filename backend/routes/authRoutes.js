const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// POST /api/auth/login - Login de usuario
router.post('/login', authController.login);

// POST /api/auth/register - Registro de usuario
router.post('/register', authController.register);

// POST /api/auth/forgot-password - Solicitar recuperación de contraseña
router.post('/forgot-password', authController.forgotPassword);

// POST /api/auth/reset-password - Resetear contraseña
router.post('/reset-password', authController.resetPassword);

module.exports = router;