let allProducts = [];
let currentEditId = null;

document.addEventListener('DOMContentLoaded', () => {
    // Verificar autenticación
    const user = getUserData();
    if (user) {
        document.getElementById('userName').textContent = user.nombre;
    }
    
    // Cargar productos
    loadProducts();
    
    // Event Listeners
    setupEventListeners();
});

function setupEventListeners() {
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', logout);
    
    // Menú lateral
    document.querySelectorAll('.menu-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = e.target.dataset.section;
            showSection(section);
        });
    });
    
    // Formulario de agregar producto
    document.getElementById('productForm').addEventListener('submit', handleAddProduct);
    
    // Formulario de editar producto
    document.getElementById('editProductForm').addEventListener('submit', handleEditProduct);
    
    // Preview de imagen en formulario de agregar
    document.getElementById('foto').addEventListener('change', (e) => {
        previewImage(e.target.files[0], 'imagePreview');
    });
    
    // Preview de imagen en formulario de editar
    document.getElementById('editFoto').addEventListener('change', (e) => {
        previewImage(e.target.files[0], 'editImagePreview');
    });
    
    // Búsqueda de productos
    document.getElementById('searchInput').addEventListener('input', (e) => {
        filterProducts(e.target.value);
    });
    
    // Cerrar modal
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', closeModal);
    });
    
    // Cerrar modal al hacer click fuera
    document.getElementById('editModal').addEventListener('click', (e) => {
        if (e.target.id === 'editModal') {
            closeModal();
        }
    });
    
    // Generar reporte
    document.getElementById('generateReportBtn').addEventListener('click', generateReport);
}

function showSection(sectionName) {
    // Ocultar todas las secciones
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Mostrar la sección seleccionada
    document.getElementById(`${sectionName}-section`).classList.add('active');
    
    // Actualizar menú activo
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.section === sectionName) {
            item.classList.add('active');
        }
    });
    
    // Si es la sección de productos, recargar
    if (sectionName === 'products') {
        loadProducts();
    }
}

async function loadProducts() {
    const container = document.getElementById('productsContainer');
    container.innerHTML = '<div class="loading">Cargando productos...</div>';
    
    try {
        const response = await fetchAPI(API_ENDPOINTS.PRODUCTS);
        const data = await response.json();
        
        if (data.success) {
            allProducts = data.products;
            displayProducts(allProducts);
        } else {
            container.innerHTML = `<div class="loading">Error al cargar productos: ${data.message}</div>`;
        }
    } catch (error) {
        console.error('Error:', error);
        container.innerHTML = '<div class="loading">Error de conexión con el servidor</div>';
    }
}

function displayProducts(products) {
    const container = document.getElementById('productsContainer');
    
    if (products.length === 0) {
        container.innerHTML = '<div class="loading">No hay productos registrados</div>';
        return;
    }
    
    container.innerHTML = products.map(product => {
        // Crear URL de imagen con token y timestamp para evitar cache
        const imageUrl = product.hasImage 
            ? `${API_ENDPOINTS.PRODUCT_IMAGE(product.id)}?t=${Date.now()}`
            : '';
        
        const placeholderSvg = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200'%3E%3Crect fill='%23e5e7eb' width='300' height='200'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='14' fill='%236b7280'%3ESin imagen%3C/text%3E%3C/svg%3E`;
        
        return `
            <div class="product-card">
                <img src="${imageUrl || placeholderSvg}" 
                     alt="${product.nombre}" 
                     class="product-image"
                     onerror="this.src='${placeholderSvg}'">
                <div class="product-info">
                    <h3 class="product-name">${product.nombre}</h3>
                    <p class="product-description">${product.descripcion}</p>
                    <div class="product-details">
                        <span class="product-price">${product.precio.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                        <span class="product-stock ${product.stock < 10 ? 'low-stock' : ''}">
                            Stock: ${product.stock}
                        </span>
                    </div>
                    <div class="product-actions">
                        <button class="btn btn-primary" onclick="openEditModal('${product.id}')">
                            ✏️ Editar
                        </button>
                        <button class="btn btn-danger" onclick="deleteProduct('${product.id}')">
                            🗑️ Eliminar
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function filterProducts(searchTerm) {
    const filtered = allProducts.filter(product => 
        product.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.descripcion.toLowerCase().includes(searchTerm.toLowerCase())
    );
    displayProducts(filtered);
}

async function handleAddProduct(e) {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('nombre', document.getElementById('nombre').value);
    formData.append('precio', document.getElementById('precio').value);
    formData.append('descripcion', document.getElementById('descripcion').value);
    formData.append('stock', document.getElementById('stock').value);
    
    const fotoInput = document.getElementById('foto');
    if (fotoInput.files[0]) {
        formData.append('foto', fotoInput.files[0]);
    }
    
    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = '💾 Guardando...';
    
    try {
        const response = await fetchAPI(API_ENDPOINTS.PRODUCTS, {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('formMessage', '✅ Producto agregado exitosamente', 'success');
            document.getElementById('productForm').reset();
            document.getElementById('imagePreview').innerHTML = '';
            
            // Recargar productos
            await loadProducts();
            
            // Cambiar a la sección de productos
            setTimeout(() => {
                showSection('products');
            }, 1500);
        } else {
            showMessage('formMessage', data.message || 'Error al agregar producto', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('formMessage', 'Error de conexión con el servidor', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = '💾 Guardar Producto';
    }
}

async function openEditModal(productId) {
    currentEditId = productId;
    
    try {
        const response = await fetchAPI(API_ENDPOINTS.PRODUCT_BY_ID(productId));
        const data = await response.json();
        
        if (data.success) {
            const product = data.product;
            
            // Llenar formulario
            document.getElementById('editProductId').value = product.id;
            document.getElementById('editNombre').value = product.nombre;
            document.getElementById('editPrecio').value = product.precio;
            document.getElementById('editStock').value = product.stock;
            document.getElementById('editDescripcion').value = product.descripcion;
            
            // Mostrar imagen actual si existe
            const previewDiv = document.getElementById('editImagePreview');
            if (product.hasImage) {
                previewDiv.innerHTML = `<img src="${API_ENDPOINTS.PRODUCT_IMAGE(product.id)}" alt="Imagen actual">`;
            } else {
                previewDiv.innerHTML = '';
            }
            
            // Mostrar modal
            document.getElementById('editModal').classList.add('active');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al cargar el producto');
    }
}

function closeModal() {
    document.getElementById('editModal').classList.remove('active');
    document.getElementById('editProductForm').reset();
    document.getElementById('editImagePreview').innerHTML = '';
    currentEditId = null;
}

async function handleEditProduct(e) {
    e.preventDefault();
    
    if (!currentEditId) return;
    
    const formData = new FormData();
    formData.append('nombre', document.getElementById('editNombre').value);
    formData.append('precio', document.getElementById('editPrecio').value);
    formData.append('descripcion', document.getElementById('editDescripcion').value);
    formData.append('stock', document.getElementById('editStock').value);
    
    const fotoInput = document.getElementById('editFoto');
    if (fotoInput.files[0]) {
        formData.append('foto', fotoInput.files[0]);
    }
    
    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = '💾 Guardando...';
    
    try {
        const response = await fetchAPI(API_ENDPOINTS.PRODUCT_BY_ID(currentEditId), {
            method: 'PUT',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('editFormMessage', '✅ Producto actualizado exitosamente', 'success');
            
            // Recargar productos
            await loadProducts();
            
            // Cerrar modal después de 1 segundo
            setTimeout(() => {
                closeModal();
            }, 1500);
        } else {
            showMessage('editFormMessage', data.message || 'Error al actualizar producto', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('editFormMessage', 'Error de conexión con el servidor', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = '💾 Guardar Cambios';
    }
}

async function deleteProduct(productId) {
    if (!confirm('¿Estás seguro de eliminar este producto?')) {
        return;
    }
    
    try {
        const response = await fetchAPI(API_ENDPOINTS.PRODUCT_BY_ID(productId), {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('✅ Producto eliminado exitosamente');
            await loadProducts();
        } else {
            alert('Error al eliminar producto: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión con el servidor');
    }
}

function previewImage(file, previewElementId) {
    const previewDiv = document.getElementById(previewElementId);
    
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            previewDiv.innerHTML = `<img src="${e.target.result}" alt="Vista previa">`;
        };
        reader.readAsDataURL(file);
    } else {
        previewDiv.innerHTML = '';
    }
}

async function generateReport() {
    const btn = document.getElementById('generateReportBtn');
    btn.disabled = true;
    btn.textContent = '📄 Generando reporte...';
    
    try {
        const response = await fetchAPI(API_ENDPOINTS.INVENTORY_REPORT);
        
        if (response.ok) {
            // Descargar el PDF
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `inventario_${Date.now()}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            
            showMessage('reportMessage', '✅ Reporte generado y descargado exitosamente', 'success');
        } else {
            showMessage('reportMessage', 'Error al generar el reporte', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('reportMessage', 'Error de conexión con el servidor', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = '📄 Generar Reporte PDF';
    }
}