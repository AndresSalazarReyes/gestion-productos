const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { verifyToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

// ⚠️ IMPORTANTE: Esta ruta NO requiere autenticación para que las imágenes se carguen en el HTML
// GET /api/products/:id/image - Obtener imagen (SIN autenticación)
router.get('/:id/image', productController.getProductImage);

// Todas las demás rutas SÍ requieren autenticación
router.use(verifyToken);

// POST /api/products - Crear producto
router.post('/', upload.single('foto'), productController.createProduct);

// GET /api/products - Obtener todos los productos
router.get('/', productController.getAllProducts);

// GET /api/products/:id - Obtener un producto por ID
router.get('/:id', productController.getProductById);

// PUT /api/products/:id - Actualizar producto
router.put('/:id', upload.single('foto'), productController.updateProduct);

// DELETE /api/products/:id - Eliminar producto
router.delete('/:id', productController.deleteProduct);

module.exports = router;