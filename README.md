# 🏝️ Villa Moche - Sistema de Gestión Restaurantera

Sistema ERP/POS para restaurante con gestión de menú, inventario, pedidos y cocina.

## Características

- **Gestión de Mesas**: Selección de mesas y control de pedidos por mesa
- **Menú**: Navegación por categorías con control de stock
- **Carrito**: Pedidos con notas para cocina
- **Cocina**: Visualización en tiempo real de pedidos pendientes con alerta sonora
- **Admin**: Panel con gestión de menú, inventario, compras e historial de ventas
- **Sincronización**: Sincronización entre pestañas del mismo navegador vía BroadcastChannel
- **Persistencia**: Datos guardados en localStorage
- **Responsive**: Adaptado para tablets, PCs y laptops

## Administración

Contraseña de administrador: `villa2025`

## Uso

1. Abrir `index.html` en el navegador
2. Seleccionar una mesa
3. Agregar platos del menú al carrito
4. Enviar pedido a cocina
5. Ver pedidos en la vista de cocina (#cocina)
6. Administrar en panel de admin (#admin)

## Tecnologías

- HTML5 + CSS3 + JavaScript vanilla
- localStorage para persistencia
- BroadcastChannel API para sincronización entre pestañas
- Diseño responsive sin dependencias externas
