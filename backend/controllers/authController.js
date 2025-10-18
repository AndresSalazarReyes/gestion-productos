const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { getDatabase, DB_USERS, DB_RESET_TOKENS } = require('../config/database');
const { sendResetPasswordEmail } = require('../config/email');

// Login de usuario
async function login(req, res) {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email y contraseña son requeridos' 
      });
    }
    
    const usersDb = getDatabase(DB_USERS);
    
    // Buscar usuario por email
    const result = await usersDb.find({
      selector: { email: email }
    });
    
    if (result.docs.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Credenciales inválidas' 
      });
    }
    
    const user = result.docs[0];
    
    // Verificar contraseña
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      return res.status(401).json({ 
        success: false, 
        message: 'Credenciales inválidas' 
      });
    }
    
    // Generar token JWT
    const token = jwt.sign(
      { 
        id: user._id, 
        email: user.email, 
        rol: user.rol 
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({ 
      success: true, 
      message: 'Login exitoso',
      token,
      user: {
        id: user._id,
        email: user.email,
        nombre: user.nombre,
        rol: user.rol
      }
    });
    
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error en el servidor' 
    });
  }
}

// Registro de usuario
async function register(req, res) {
  try {
    const { email, password, nombre } = req.body;
    
    if (!email || !password || !nombre) {
      return res.status(400).json({ 
        success: false, 
        message: 'Todos los campos son requeridos' 
      });
    }
    
    const usersDb = getDatabase(DB_USERS);
    
    // Verificar si el usuario ya existe
    const existingUser = await usersDb.find({
      selector: { email: email }
    });
    
    if (existingUser.docs.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'El email ya está registrado' 
      });
    }
    
    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Crear nuevo usuario
    const newUser = await usersDb.insert({
      email,
      password: hashedPassword,
      nombre,
      rol: 'user',
      createdAt: new Date().toISOString()
    });
    
    res.status(201).json({ 
      success: true, 
      message: 'Usuario registrado exitosamente',
      userId: newUser.id
    });
    
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error en el servidor' 
    });
  }
}

// Solicitar recuperación de contraseña
async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email es requerido' 
      });
    }
    
    const usersDb = getDatabase(DB_USERS);
    
    // Buscar usuario
    const result = await usersDb.find({
      selector: { email: email }
    });
    
    if (result.docs.length === 0) {
      // Por seguridad, no revelar si el email existe o no
      return res.json({ 
        success: true, 
        message: 'Si el email existe, recibirás un correo con instrucciones' 
      });
    }
    
    const user = result.docs[0];
    
    // Generar token de recuperación
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    
    // Guardar token en base de datos
    const tokensDb = getDatabase(DB_RESET_TOKENS);
    await tokensDb.insert({
      userId: user._id,
      token: hashedToken,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 3600000).toISOString() // 1 hora
    });
    
    // Enviar email
    await sendResetPasswordEmail(email, resetToken);
    
    res.json({ 
      success: true, 
      message: 'Si el email existe, recibirás un correo con instrucciones' 
    });
    
  } catch (error) {
    console.error('Error en forgot password:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error en el servidor' 
    });
  }
}

// Resetear contraseña
async function resetPassword(req, res) {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      return res.status(400).json({ 
        success: false, 
        message: 'Token y nueva contraseña son requeridos' 
      });
    }
    
    // Hash del token recibido
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    
    const tokensDb = getDatabase(DB_RESET_TOKENS);
    
    // Buscar token
    const result = await tokensDb.find({
      selector: { token: hashedToken }
    });
    
    if (result.docs.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Token inválido o expirado' 
      });
    }
    
    const resetToken = result.docs[0];
    
    // Verificar expiración
    if (new Date(resetToken.expiresAt) < new Date()) {
      await tokensDb.destroy(resetToken._id, resetToken._rev);
      return res.status(400).json({ 
        success: false, 
        message: 'Token expirado' 
      });
    }
    
    // Actualizar contraseña del usuario
    const usersDb = getDatabase(DB_USERS);
    const user = await usersDb.get(resetToken.userId);
    
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    await usersDb.insert({
      ...user,
      password: hashedPassword,
      updatedAt: new Date().toISOString()
    });
    
    // Eliminar token usado
    await tokensDb.destroy(resetToken._id, resetToken._rev);
    
    res.json({ 
      success: true, 
      message: 'Contraseña actualizada exitosamente' 
    });
    
  } catch (error) {
    console.error('Error en reset password:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error en el servidor' 
    });
  }
}

module.exports = {
  login,
  register,
  forgotPassword,
  resetPassword
};