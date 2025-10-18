const nano = require('nano');
require('dotenv').config();

// Conexión a CouchDB
const couch = nano(process.env.COUCHDB_URL);

// Nombre de las bases de datos
const DB_USERS = 'users_db';
const DB_PRODUCTS = 'productos_db';
const DB_RESET_TOKENS = 'reset_tokens_db';

// Función para inicializar bases de datos
async function initDatabases() {
  try {
    // Listar bases de datos existentes
    const databases = await couch.db.list();
    
    // Crear base de datos de usuarios si no existe
    if (!databases.includes(DB_USERS)) {
      await couch.db.create(DB_USERS);
      console.log(`✓ Base de datos "${DB_USERS}" creada`);
      
      // Crear usuario admin por defecto
      const usersDb = couch.use(DB_USERS);
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash('admin123', 10);
      
      await usersDb.insert({
        email: 'admin@sistema.com',
        password: hashedPassword,
        nombre: 'Administrador',
        rol: 'admin',
        createdAt: new Date().toISOString()
      });
      console.log('✓ Usuario admin creado (admin@sistema.com / admin123)');
    }
    
    // Crear base de datos de productos si no existe
    if (!databases.includes(DB_PRODUCTS)) {
      await couch.db.create(DB_PRODUCTS);
      console.log(`✓ Base de datos "${DB_PRODUCTS}" creada`);
    }
    
    // Crear base de datos de tokens de reseteo si no existe
    if (!databases.includes(DB_RESET_TOKENS)) {
      await couch.db.create(DB_RESET_TOKENS);
      console.log(`✓ Base de datos "${DB_RESET_TOKENS}" creada`);
    }
    
    console.log('✓ Todas las bases de datos inicializadas correctamente');
  } catch (error) {
    console.error('Error al inicializar bases de datos:', error.message);
    throw error;
  }
}

// Obtener instancias de las bases de datos
function getDatabase(dbName) {
  return couch.use(dbName);
}

module.exports = {
  couch,
  initDatabases,
  getDatabase,
  DB_USERS,
  DB_PRODUCTS,
  DB_RESET_TOKENS
};