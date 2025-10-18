// Verificar si el usuario está autenticado
function checkAuth() {
    const token = localStorage.getItem('token');
    const currentPage = window.location.pathname;
    
    // Si no hay token y no está en páginas públicas, redirigir a login
    const publicPages = ['/index.html', '/pages/register.html', '/pages/forgot-password.html', '/pages/reset-password.html', '/'];
    
    if (!token && !publicPages.includes(currentPage)) {
        window.location.href = '/index.html';
        return false;
    }
    
    // Si hay token y está en login, redirigir a dashboard
    if (token && (currentPage === '/index.html' || currentPage === '/')) {
        window.location.href = '/pages/dashboard.html';
        return true;
    }
    
    return !!token;
}

// Obtener datos del usuario del localStorage
function getUserData() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

// Cerrar sesión
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/index.html';
}

// Ejecutar verificación al cargar la página
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAuth);
} else {
    checkAuth();
}