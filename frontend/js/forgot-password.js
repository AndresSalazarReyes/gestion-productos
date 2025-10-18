document.addEventListener('DOMContentLoaded', () => {
    const forgotPasswordForm = document.getElementById('forgotPasswordForm');
    
    forgotPasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const submitBtn = forgotPasswordForm.querySelector('button[type="submit"]');
        
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';
        
        try {
            const response = await fetch(API_ENDPOINTS.FORGOT_PASSWORD, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email })
            });
            
            const data = await response.json();
            
            if (data.success) {
                showMessage('forgotMessage', '✅ Correo enviado. Revisa tu bandeja de entrada.', 'success');
                forgotPasswordForm.reset();
            } else {
                showMessage('forgotMessage', data.message || 'Error al enviar el correo', 'error');
            }
            
            submitBtn.disabled = false;
            submitBtn.textContent = 'Enviar Enlace de Recuperación';
            
        } catch (error) {
            console.error('Error:', error);
            showMessage('forgotMessage', 'Error de conexión con el servidor', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Enviar Enlace de Recuperación';
        }
    });
});