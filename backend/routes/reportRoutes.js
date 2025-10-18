const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { verifyToken } = require('../middleware/auth');

// Todas las rutas requieren autenticación
router.use(verifyToken);

// GET /api/reports/inventory - Generar reporte de inventario en PDF
router.get('/inventory', reportController.generateInventoryReport);

module.exports = router;