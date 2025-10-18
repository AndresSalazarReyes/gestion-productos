// Configuración de la API
const API_URL = window.location.origin;

const API_ENDPOINTS = {
    // Auth
    LOGIN: `${API_URL}/api/auth/login`,
    REGISTER: `${API_URL}/api/auth/register`,
    FORGOT_PASSWORD: `${API_URL}/api/auth/forgot-password`,
    RESET_PASSWORD: `${API_URL}/api/auth/reset-password`,
    
    // Products
    PRODUCTS: `${API_URL}/api/products`,
    PRODUCT_BY_ID: (id) => `${API_URL}/api/products/${id}`,
    PRODUCT_IMAGE: (id) => `${API_URL}/api/products/${id}/image`,
    
    // Reports
    INVENTORY_REPORT: `${API_URL}/api/reports/inventory`
};

// Función para mostrar mensajes
function showMessage(elementId, message, type) {
    const messageEl = document.getElementById(elementId);
    if (messageEl) {
        messageEl.textContent = message;
        messageEl.className = `message ${type}`;
        messageEl.style.display = 'block';
        
        // Ocultar después de 5 segundos si es éxito
        if (type === 'success') {
            setTimeout(() => {
                messageEl.style.display = 'none';
            }, 5000);
        }
    }
}

// Función para hacer peticiones HTTP
async function fetchAPI(url, options = {}) {
    try {
        const token = localStorage.getItem('token');
        
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` })
            }
        };
        
        // Si hay FormData, eliminar Content-Type para que el navegador lo establezca
        if (options.body instanceof FormData) {
            delete defaultOptions.headers['Content-Type'];
        }
        
        const response = await fetch(url, {
            ...defaultOptions,
            ...options,
            headers: {
                ...defaultOptions.headers,
                ...options.headers
            }
        });
        
        // Si es 401, redirigir a login
        if (response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/index.html';
            return null;
        }
        
        return response;
    } catch (error) {
        console.error('Error en petición:', error);
        throw error;
    }
}