document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('registerForm');
    
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const nombre = document.getElementById('nombre').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        // Validar que las contraseñas coincidan
        if (password !== confirmPassword) {
            showMessage('registerMessage', 'Las contraseñas no coinciden', 'error');
            return;
        }
        
        const submitBtn = registerForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Registrando...';
        
        try {
            const response = await fetch(API_ENDPOINTS.REGISTER, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ nombre, email, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                showMessage('registerMessage', '¡Registro exitoso! Redirigiendo al login...', 'success');
                
                // Redirigir al login después de 2 segundos
                setTimeout(() => {
                    window.location.href = '../index.html';
                }, 2000);
            } else {
                showMessage('registerMessage', data.message || 'Error al registrarse', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Registrarse';
            }
        } catch (error) {
            console.error('Error:', error);
            showMessage('registerMessage', 'Error de conexión con el servidor', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Registrarse';
        }
    });
});