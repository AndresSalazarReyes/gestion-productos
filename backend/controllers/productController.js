const { getDatabase, DB_PRODUCTS } = require('../config/database');

// Crear producto
async function createProduct(req, res) {
  try {
    const { nombre, precio, descripcion, stock } = req.body;
    
    if (!nombre || !precio || !descripcion || stock === undefined) {
      return res.status(400).json({ 
        success: false, 
        message: 'Todos los campos son requeridos' 
      });
    }
    
    const productsDb = getDatabase(DB_PRODUCTS);
    
    // Preparar datos del producto
    const productData = {
      nombre,
      precio: parseFloat(precio),
      descripcion,
      stock: parseInt(stock),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    // Si hay imagen, agregarla como adjunto
    if (req.file) {
      const imageBase64 = req.file.buffer.toString('base64');
      productData._attachments = {
        'foto.jpg': {
          content_type: req.file.mimetype,
          data: imageBase64
        }
      };
    }
    
    const result = await productsDb.insert(productData);
    
    res.status(201).json({ 
      success: true, 
      message: 'Producto creado exitosamente',
      productId: result.id
    });
    
  } catch (error) {
    console.error('Error al crear producto:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al crear producto' 
    });
  }
}

// Obtener todos los productos
async function getAllProducts(req, res) {
  try {
    const productsDb = getDatabase(DB_PRODUCTS);
    
    const result = await productsDb.list({ include_docs: true });
    
    const products = result.rows
      .filter(row => row.doc && !row.id.startsWith('_design'))
      .map(row => ({
        id: row.doc._id,
        nombre: row.doc.nombre,
        precio: row.doc.precio,
        descripcion: row.doc.descripcion,
        stock: row.doc.stock,
        hasImage: row.doc._attachments ? true : false,
        createdAt: row.doc.createdAt,
        updatedAt: row.doc.updatedAt
      }));
    
    res.json({ 
      success: true, 
      products 
    });
    
  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener productos' 
    });
  }
}

// Obtener un producto por ID
async function getProductById(req, res) {
  try {
    const { id } = req.params;
    const productsDb = getDatabase(DB_PRODUCTS);
    
    const product = await productsDb.get(id);
    
    const productData = {
      id: product._id,
      nombre: product.nombre,
      precio: product.precio,
      descripcion: product.descripcion,
      stock: product.stock,
      hasImage: product._attachments ? true : false,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt
    };
    
    res.json({ 
      success: true, 
      product: productData 
    });
    
  } catch (error) {
    if (error.statusCode === 404) {
      return res.status(404).json({ 
        success: false, 
        message: 'Producto no encontrado' 
      });
    }
    console.error('Error al obtener producto:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener producto' 
    });
  }
}

// Obtener imagen de un producto - VERSIÓN CORREGIDA
async function getProductImage(req, res) {
  try {
    const { id } = req.params;
    const productsDb = getDatabase(DB_PRODUCTS);
    
    // Obtener el producto
    const product = await productsDb.get(id);
    
    // Verificar si tiene imagen
    if (!product._attachments || !product._attachments['foto.jpg']) {
      return res.status(404).json({ 
        success: false, 
        message: 'Imagen no encontrada' 
      });
    }
    
    // Obtener el adjunto
    const attachment = await productsDb.attachment.get(id, 'foto.jpg');
    
    // Establecer el tipo de contenido correcto
    const contentType = product._attachments['foto.jpg'].content_type || 'image/jpeg';
    res.set('Content-Type', contentType);
    res.set('Cache-Control', 'public, max-age=86400'); // Cache por 1 día
    
    // Enviar la imagen
    res.send(attachment);
    
  } catch (error) {
    if (error.statusCode === 404) {
      return res.status(404).json({ 
        success: false, 
        message: 'Producto o imagen no encontrado' 
      });
    }
    console.error('Error al obtener imagen:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al obtener imagen' 
    });
  }
}

// Actualizar producto
async function updateProduct(req, res) {
  try {
    const { id } = req.params;
    const { nombre, precio, descripcion, stock } = req.body;
    
    const productsDb = getDatabase(DB_PRODUCTS);
    
    // Obtener producto actual
    const product = await productsDb.get(id);
    
    // Actualizar campos
    const updatedProduct = {
      ...product,
      nombre: nombre || product.nombre,
      precio: precio ? parseFloat(precio) : product.precio,
      descripcion: descripcion || product.descripcion,
      stock: stock !== undefined ? parseInt(stock) : product.stock,
      updatedAt: new Date().toISOString()
    };
    
    // Si hay nueva imagen, actualizar adjunto
    if (req.file) {
      const imageBase64 = req.file.buffer.toString('base64');
      updatedProduct._attachments = {
        'foto.jpg': {
          content_type: req.file.mimetype,
          data: imageBase64
        }
      };
    }
    
    await productsDb.insert(updatedProduct);
    
    res.json({ 
      success: true, 
      message: 'Producto actualizado exitosamente' 
    });
    
  } catch (error) {
    if (error.statusCode === 404) {
      return res.status(404).json({ 
        success: false, 
        message: 'Producto no encontrado' 
      });
    }
    console.error('Error al actualizar producto:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al actualizar producto' 
    });
  }
}

// Eliminar producto
async function deleteProduct(req, res) {
  try {
    const { id } = req.params;
    const productsDb = getDatabase(DB_PRODUCTS);
    
    // Obtener producto para tener el _rev
    const product = await productsDb.get(id);
    
    // Eliminar producto
    await productsDb.destroy(id, product._rev);
    
    res.json({ 
      success: true, 
      message: 'Producto eliminado exitosamente' 
    });
    
  } catch (error) {
    if (error.statusCode === 404) {
      return res.status(404).json({ 
        success: false, 
        message: 'Producto no encontrado' 
      });
    }
    console.error('Error al eliminar producto:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error al eliminar producto' 
    });
  }
}

module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  getProductImage,
  updateProduct,
  deleteProduct
};