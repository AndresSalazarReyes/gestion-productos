const PDFDocument = require('pdfkit');
const { getDatabase, DB_PRODUCTS } = require('../config/database');

async function generateInventoryReport(req, res) {
  try {
    const productsDb = getDatabase(DB_PRODUCTS);
    
    // Obtener todos los productos
    const result = await productsDb.list({ include_docs: true });
    
    const products = result.rows
      .filter(row => row.doc && !row.id.startsWith('_design'))
      .map(row => row.doc);
    
    // Crear documento PDF con mejores márgenes
    const doc = new PDFDocument({ 
      margin: 40, 
      size: 'LETTER', // Carta es más común que A4
      bufferPages: true // Para numeración de páginas
    });
    
    // Configurar headers para descarga
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=inventario_${Date.now()}.pdf`);
    
    // Pipe del PDF al response
    doc.pipe(res);
    
    // ENCABEZADO PRINCIPAL
    doc.fontSize(26)
       .fillColor('#667eea')
       .font('Helvetica-Bold')
       .text('REPORTE DE INVENTARIO', { align: 'center' });
    
    doc.moveDown(0.3);
    
    // Fecha y hora
    const now = new Date();
    const fechaHora = now.toLocaleString('es-CO', { 
      dateStyle: 'full', 
      timeStyle: 'short' 
    });
    
    doc.fontSize(10)
       .fillColor('#666666')
       .font('Helvetica')
       .text(`Generado: ${fechaHora}`, { align: 'center' });
    
    doc.moveDown(0.5);
    
    // Línea separadora decorativa
    doc.moveTo(40, doc.y)
       .lineTo(572, doc.y)
       .lineWidth(2)
       .stroke('#667eea');
    
    doc.moveDown(1);
    
    // ESTADÍSTICAS GENERALES - Mejoradas con cajas
    const totalProductos = products.length;
    const valorTotal = products.reduce((sum, p) => sum + (p.precio * p.stock), 0);
    const stockTotal = products.reduce((sum, p) => sum + p.stock, 0);
    
    // Caja de estadísticas
    const statsY = doc.y;
    doc.rect(40, statsY, 532, 80)
       .fillAndStroke('#f0f4ff', '#667eea');
    
    doc.fillColor('#000000')
       .fontSize(14)
       .font('Helvetica-Bold')
       .text('RESUMEN GENERAL', 50, statsY + 15);
    
    doc.fontSize(11)
       .font('Helvetica');
    
    const col1X = 50;
    const col2X = 220;
    const col3X = 390;
    const dataY = statsY + 40;
    
    // Columna 1: Total Productos
    doc.fillColor('#667eea')
       .fontSize(10)
       .text('Total de Productos', col1X, dataY);
    doc.fillColor('#000000')
       .fontSize(16)
       .font('Helvetica-Bold')
       .text(totalProductos.toString(), col1X, dataY + 18);
    
    // Columna 2: Stock Total
    doc.fillColor('#667eea')
       .fontSize(10)
       .font('Helvetica')
       .text('Stock Total', col2X, dataY);
    doc.fillColor('#000000')
       .fontSize(16)
       .font('Helvetica-Bold')
       .text(`${stockTotal} unidades`, col2X, dataY + 18);
    
    // Columna 3: Valor Total
    doc.fillColor('#667eea')
       .fontSize(10)
       .font('Helvetica')
       .text('Valor Total Inventario', col3X, dataY);
    doc.fillColor('#000000')
       .fontSize(16)
       .font('Helvetica-Bold')
       .text(`$${formatCurrency(valorTotal)}`, col3X, dataY + 18);
    
    doc.y = statsY + 95;
    doc.moveDown(1);
    
    // TÍTULO DE DETALLE
    doc.fontSize(14)
       .fillColor('#000000')
       .font('Helvetica-Bold')
       .text('DETALLE DE PRODUCTOS', 40);
    
    doc.moveDown(1);
    
    // Si no hay productos
    if (products.length === 0) {
      doc.fontSize(11)
         .fillColor('#666666')
         .font('Helvetica')
         .text('No hay productos registrados en el inventario.', { align: 'center' });
    } else {
      // TABLA DE PRODUCTOS - Formato mejorado
      let currentY = doc.y;
      
      for (let i = 0; i < products.length; i++) {
        const product = products[i];
        
        // Verificar si necesitamos nueva página (con más espacio)
        if (currentY > 650) {
          doc.addPage();
          currentY = 40;
        }
        
        const rowHeight = 100;
        const rowY = currentY;
        
        // Fondo alternado más suave
        if (i % 2 === 0) {
          doc.rect(40, rowY, 532, rowHeight)
             .fill('#f9fafb');
        }
        
        // Borde de la fila
        doc.rect(40, rowY, 532, rowHeight)
           .lineWidth(0.5)
           .stroke('#e5e7eb');
        
        // IMAGEN (más grande)
        const imgX = 50;
        const imgY = rowY + 10;
        const imgSize = 80;
        
        let imageLoaded = false;
        if (product._attachments && product._attachments['foto.jpg']) {
          try {
            const attachment = await productsDb.attachment.get(product._id, 'foto.jpg');
            doc.image(attachment, imgX, imgY, { 
              width: imgSize, 
              height: imgSize,
              fit: [imgSize, imgSize]
            });
            imageLoaded = true;
          } catch (error) {
            console.log('Error cargando imagen:', error.message);
          }
        }
        
        // Placeholder si no hay imagen
        if (!imageLoaded) {
          doc.rect(imgX, imgY, imgSize, imgSize)
             .lineWidth(1)
             .stroke('#cccccc');
          doc.fontSize(9)
             .fillColor('#999999')
             .font('Helvetica')
             .text('Sin imagen', imgX + 15, imgY + imgSize/2 - 5);
        }
        
        // INFORMACIÓN DEL PRODUCTO (mejor espaciado)
        const infoX = imgX + imgSize + 15;
        let infoY = rowY + 12;
        const infoWidth = 390;
        
        // ID del producto (más pequeño)
        doc.fontSize(8)
           .fillColor('#999999')
           .font('Helvetica')
           .text(`ID: ${product._id}`, infoX, infoY, { width: infoWidth });
        
        infoY += 14;
        
        // Nombre del producto (más grande y destacado)
        doc.fontSize(13)
           .fillColor('#1f2937')
           .font('Helvetica-Bold')
           .text(product.nombre, infoX, infoY, { 
             width: infoWidth,
             lineGap: 2
           });
        
        infoY += 20;
        
        // Descripción (truncada mejor)
        const maxDescLength = 120;
        let descripcion = product.descripcion;
        if (descripcion.length > maxDescLength) {
          descripcion = descripcion.substring(0, maxDescLength) + '...';
        }
        
        doc.fontSize(9)
           .fillColor('#6b7280')
           .font('Helvetica')
           .text(descripcion, infoX, infoY, { 
             width: infoWidth,
             lineGap: 1
           });
        
        infoY += 28;
        
        // DATOS FINANCIEROS - En una tabla horizontal
        doc.rect(infoX, infoY, infoWidth, 24)
           .fillAndStroke('#e0e7ff', '#c7d2fe');
        
        const cellY = infoY + 5;
        
        // Precio Unitario
        doc.fontSize(8)
           .fillColor('#4338ca')
           .font('Helvetica-Bold')
           .text('PRECIO UNIT.', infoX + 5, cellY);
        doc.fontSize(11)
           .fillColor('#1f2937')
           .font('Helvetica-Bold')
           .text(`$${formatCurrency(product.precio)}`, infoX + 5, cellY + 10);
        
        // Stock
        doc.fontSize(8)
           .fillColor('#4338ca')
           .font('Helvetica-Bold')
           .text('STOCK', infoX + 130, cellY);
        doc.fontSize(11)
           .fillColor('#1f2937')
           .font('Helvetica-Bold')
           .text(`${product.stock} uds`, infoX + 130, cellY + 10);
        
        // Subtotal (con más espacio)
        doc.fontSize(8)
           .fillColor('#4338ca')
           .font('Helvetica-Bold')
           .text('SUBTOTAL', infoX + 240, cellY);
        doc.fontSize(11)
           .fillColor('#059669')
           .font('Helvetica-Bold')
           .text(`$${formatCurrency(product.precio * product.stock)}`, infoX + 240, cellY + 10, {
             width: 140,
             align: 'left'
           });
        
        currentY = rowY + rowHeight + 5;
        doc.y = currentY;
      }
    }
    
    // RESUMEN FINAL en la última página
    doc.addPage();
    
    doc.fontSize(18)
       .fillColor('#667eea')
       .font('Helvetica-Bold')
       .text('RESUMEN FINANCIERO', 40, 50);
    
    doc.moveDown(1);
    
    // Tabla de resumen
    const summaryY = doc.y;
    const summaryItems = [
      { label: 'Total de Productos Diferentes', value: totalProductos.toString() },
      { label: 'Total de Unidades en Stock', value: stockTotal.toString() },
      { label: 'Valor Promedio por Producto', value: `$${formatCurrency(valorTotal / (totalProductos || 1))}` },
      { label: 'VALOR TOTAL DEL INVENTARIO', value: `$${formatCurrency(valorTotal)}`, highlight: true }
    ];
    
    summaryItems.forEach((item, index) => {
      const itemY = summaryY + (index * 35);
      
      if (item.highlight) {
        doc.rect(40, itemY, 532, 30)
           .fill('#10b981');
        doc.fillColor('#ffffff');
      } else {
        doc.fillColor('#1f2937');
      }
      
      doc.fontSize(item.highlight ? 14 : 11)
         .font('Helvetica-Bold')
         .text(item.label, 50, itemY + 8, { width: 350 });
      
      doc.fontSize(item.highlight ? 16 : 12)
         .text(item.value, 400, itemY + 7, { align: 'right', width: 162 });
    });
    
    // Pie de página en todas las páginas
    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      
      // Línea superior del footer
      doc.moveTo(40, doc.page.height - 60)
         .lineTo(572, doc.page.height - 60)
         .lineWidth(0.5)
         .stroke('#cccccc');
      
      // Texto del footer
      doc.fontSize(8)
         .fillColor('#999999')
         .font('Helvetica')
         .text(
           `Sistema de Gestión de Productos - Página ${i + 1} de ${pages.count}`,
           40,
           doc.page.height - 45,
           { align: 'center', width: 532 }
         );
      
      doc.text(
         fechaHora,
         40,
         doc.page.height - 32,
         { align: 'center', width: 532 }
       );
    }
    
    // Finalizar PDF
    doc.end();
    
  } catch (error) {
    console.error('Error al generar reporte:', error);
    if (!res.headersSent) {
      res.status(500).json({ 
        success: false, 
        message: 'Error al generar reporte' 
      });
    }
  }
}

// Función helper para formatear moneda
function formatCurrency(amount) {
  return new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Math.round(amount));
}

module.exports = {
  generateInventoryReport
};