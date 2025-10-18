document.addEventListener('DOMContentLoaded', () => {
    const resetPasswordForm = document.getElementById('resetPasswordForm');
    
    // Obtener token de la URL
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (!token) {
        showMessage('resetMessage', 'Token no válido o expirado', 'error');
        resetPasswordForm.querySelector('button[type="submit"]').disabled = true;
        return;
    }
    
    resetPasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        // Validar que las contraseñas coincidan
        if (newPassword !== confirmPassword) {
            showMessage('resetMessage', 'Las contraseñas no coinciden', 'error');
            return;
        }
        
        const submitBtn = resetPasswordForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Cambiando contraseña...';
        
        try {
            const response = await fetch(API_ENDPOINTS.RESET_PASSWORD, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ token, newPassword })
            });
            
            const data = await response.json();
            
            if (data.success) {
                showMessage('resetMessage', '✅ Contraseña actualizada. Redirigiendo al login...', 'success');
                
                // Redirigir al login después de 2 segundos
                setTimeout(() => {
                    window.location.href = '../index.html';
                }, 2000);
            } else {
                showMessage('resetMessage', data.message || 'Error al cambiar la contraseña', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Cambiar Contraseña';
            }
        } catch (error) {
            console.error('Error:', error);
            showMessage('resetMessage', 'Error de conexión con el servidor', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Cambiar Contraseña';
        }
    });
});