const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { initDatabases } = require('./config/database');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const reportRoutes = require('./routes/reportRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos del frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Rutas API
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/reports', reportRoutes);

// Ruta para servir el index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Manejo de rutas no encontradas
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'Ruta no encontrada' 
  });
});

// Manejo de errores
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    success: false, 
    message: 'Error interno del servidor',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Inicializar bases de datos y arrancar servidor
async function startServer() {
  try {
    console.log('🚀 Iniciando servidor...');
    
    // Inicializar bases de datos
    await initDatabases();
    
    // Iniciar servidor
    app.listen(PORT, () => {
      console.log('');
      console.log('='.repeat(50));
      console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
      console.log(`📊 CouchDB en ${process.env.COUCHDB_URL.split('@')[1]}`);
      console.log(`🌐 Frontend: http://localhost:${PORT}`);
      console.log(`🔐 Usuario admin: admin@sistema.com / admin123`);
      console.log('='.repeat(50));
      console.log('');
    });
    
  } catch (error) {
    console.error('❌ Error al iniciar servidor:', error);
    process.exit(1);
  }
}

startServer();