# 🔧 Mantenimiento — Pretty Room

Tareas a revisar cada cierto tiempo, y temas que quedaron pendientes después
de la entrega al cliente.

---

## ⚠️ Reglas que NO hay que olvidar

### Cada vez que cambies un CSS o un JS: sube el número `?v=`
Desde octubre 2026 el sitio le dice al navegador que guarde los CSS y JS
**por un año** (configurado en `firebase.json`). Eso hace que las visitas
repetidas carguen al instante, pero tiene una condición:

> Si cambias `styles.css` (o cualquier CSS/JS) y **no** cambias el `?v=`
> en los HTML, los visitantes van a seguir viendo la versión vieja por
> hasta un año.

El `?v=` es la fecha (ej. `?v=20261029`). Al cambiar algo, ponle la fecha
del día a todos. En VS Code: Buscar y reemplazar en la carpeta (`Ctrl+Shift+H`)
`?v=20261029` → `?v=<fecha de hoy>`.

Los HTML no tienen este problema: se revisan en cada visita, así que un
deploy se ve de inmediato.

### Las imágenes se guardan 7 días
Si reemplazas una imagen **manteniendo el mismo nombre de archivo**, algunos
visitantes pueden ver la anterior hasta por una semana. Si es urgente,
súbela con otro nombre.

### Si agregas un ícono nuevo y sale un cuadrito vacío
La fuente de íconos está recortada a los 66 que usa el sitio (pasó de 760 KB
a 12 KB). Un ícono nuevo no va a estar hasta que se regenere:

```
py -m pip install fonttools brotli      (solo la primera vez)
py _herramientas/iconos/regenerar_iconos.py
```

Después sube el `?v=` de `iconos.css` y haz `firebase deploy`. Los nombres
disponibles están en https://tabler.io/icons (versión 2.47.0). La carpeta
`_herramientas/` no se publica.

### Reglas de Firestore: copia completa en `_herramientas/firestore.rules`
Clientes, proveedores, cotizaciones, ventas, costos, deudas y gastos son
**privados** (solo el admin). Las reglas que mandan están en Firebase Console
→ Firestore → Reglas; la copia completa y comentada está en
`_herramientas/firestore.rules` (no se publica). Si se cambian en la consola,
actualizar también esa copia.

Si una sección del panel dice "No se pudo cargar... revisa las reglas", falta
la línea de esa colección en el bloque "NEGOCIO (solo admin)". Esas líneas
van **fuera** del bloque final `match /{document=**}` (el que niega todo).

### Clientes automáticos
Cada vez que se abre Clientes (o Cotizaciones), el panel pasa a la lista a
toda persona registrada en la página, con su celular y correo. Los 67
clientes de Treinta se importaron una sola vez (marca en
`config/importaciones`), sin celular porque Treinta no lo exporta.

### Eliminar clientes y suscriptores
- La papelera de cada fila borra de Firebase **solo en esa sección**:
  borrar un cliente no lo saca de Suscriptores ni borra su cuenta de la
  página (ni sus pedidos o puntos), y viceversa.
- Si el cliente venía de una cuenta web, su `uid` se anota en
  `config/clientesExcluidos` para que la sincronización no lo vuelva a crear.
  Para que vuelva a aparecer, borrar su `uid` de ese documento.
- Al borrar un suscriptor se borran también sus registros duplicados (mismo
  correo). Si esa persona vuelve a suscribirse o actualiza su perfil con
  teléfono, reaparece (es un registro nuevo).

### Ventas, costos y facturas
- **Costos:** viven en la colección privada `costos` (nunca en `productos`,
  que es pública). Los de Treinta (195 productos, con código de barras) se
  copiaron una sola vez (`config/importaciones.costosTreinta`).
- **Vender:** al registrar una venta, en una sola transacción se guarda la
  venta, se descuenta el stock y se anota el movimiento. Anularla devuelve
  el stock. Cada venta guarda el costo del momento, así la ganancia no
  cambia si después se actualiza un costo.
- **Factura:** número consecutivo `PR-0001` (`config/contadores.venta`).
  Las cotizaciones usan `COT-0001` (`config/contadores.cotizacion`).
- **Historial de Treinta:** las 114 ventas del Excel (15 may – 4 sep 2026)
  se copiarían una sola vez a `ventas` con id `treinta-<número>` y etiqueta
  `T-238` (`config/importaciones.ventasTreinta`). No tocan el stock y no se
  pueden anular. ⚠ Sus montos salen ~10% más altos que las estadísticas de
  Treinta (junio: RD$104,918 vs RD$95,213): el Excel parece calcular con
  precios actuales. Si se consigue el reporte de ventas real de Treinta, se
  pueden reemplazar: al reimportar con los mismos ids se sobrescriben.
  **Por ahora está DESACTIVADO** (comentado en `admin.html`) hasta confirmar
  los montos o recibir el reporte real de Treinta.
- **Deudas:** no tienen colección propia. "Me deben" = ventas a crédito con
  saldo; "Debo" = gastos en deuda. Así nunca se desincronizan.
- **Velocidad del catálogo e inicio:** el navegador de cada visitante guarda
  la última lista de productos de Firestore (`localStorage`, clave
  `pr_productos_v1`, vence en 7 días). Desde la segunda visita el catálogo y
  Destacados salen al instante con sus fotos, y cuando Firestore responde se
  actualizan solos (solo si algo cambió). En la primera visita se usa la
  semilla `Js/productos-data.js`. Las dos consultas a Firestore van en
  paralelo y las primeras 6 fotos se piden con prioridad.
- **Imágenes externas (rescatadas el 2026-10-19):** Sesderma Liposomal
  Serum y Tanit Serum Despigmentante ya tienen su foto propia en
  `Img/productos/` (`sesderma-liposomal-serum.webp`,
  `tanit-serum-despigmentante.webp`). Falta cambiar su "URL de imagen" en
  el panel; mientras tanto la tienda sigue usando la de la página externa.
- **Agotados:** no se muestran en el catálogo, el buscador ni Destacados
  (sí en su propia página `producto.html?id=...` y en Favoritos, marcados
  como agotados). Vuelven solos cuando se les sube el stock.
- **Destacados de la página principal:** primero los marcados en el panel
  ("Mostrar en Destacados" al editar un producto); se completan hasta 8 con
  los más vendidos (`PRODUCTOS_DESTACADOS_IDS` en `index.html`, ranking del
  historial de Treinta). Ninguno agotado.
- **Lector de código de barras:** en Vender, escanear con el cursor en el
  buscador agrega el producto (el lector "escribe" el código y da Enter).

---

## 🔁 Mantenimiento periódico

### 1. Rescatar imágenes externas al proyecto
**Cada 1–2 meses, o después de cargar varios productos nuevos.**

Cuando Eliana agrega un producto desde el panel admin, pega una URL externa
(imgbb). Esa imagen vive en un servidor de un tercero: si esa cuenta se cierra
o el servicio cae, la foto desaparece del catálogo.

El script de mantenimiento:
1. Lee todos los productos de Firestore.
2. Detecta los que tienen `imagen` apuntando a un dominio externo.
3. Descarga cada una, la convierte a webp (máx. 800 px) y la guarda en `Img/productos/`.
4. Reescribe el campo `imagen` en Firestore a la ruta propia (`Img/productos/<id>.webp`).
5. Queda hacer `firebase deploy` para publicar las imágenes nuevas.

> Mateo borra la carpeta/archivo anterior después de confirmar que todo cargó bien.

**Por qué hace falta:** el navegador no puede escribir dentro del proyecto
desplegado, así que una imagen subida desde la página no puede ir sola a
`Img/productos/`. Este paso manual es el puente.

### 2. Revisar productos sin stock
El catálogo marca agotado automáticamente cuando `stock <= 0`, pero conviene
revisar cada tanto si hay productos agotados hace mucho que convenga ocultar
o dar de baja.

### 3. Revisar imágenes rotas
Comprobar que ninguna tarjeta quedó sin foto (productos nuevos sin imagen
cargada, o URLs externas caídas).

---

## ⏳ Pendientes técnicos (post-entrega)

### Seguridad
- [ ] **Firebase App Check** — no está activado. Protege contra el abuso de la
      API desde fuera del sitio. Requiere registrar el sitio con reCAPTCHA v3
      en Firebase Console.
- [ ] **Custom Claims para admin** *(opcional)* — hoy el admin se valida por
      email dentro de las reglas de Firestore, que **sí es seguro** (el token
      viene firmado por Firebase). Custom Claims sería más prolijo pero exige
      Cloud Functions (plan de pago). No es urgente.
- [ ] **Rotar la API key de Brevo del proyecto Vis-web** — está escrita en texto
      plano en `Vis-web/Js/brevo.js`, visible en el código fuente del sitio.
      No es de Pretty Room, pero quedó anotado para no perderlo.

### Funcionalidad
- [ ] **Doble opt-in del newsletter** — hoy guarda el correo en Firestore sin
      confirmación por email. Aplica la Ley 172-13 de protección de datos de
      Rep. Dom. Falta decidir el servicio (Brevo u otro) y redactar el correo.
- [ ] **Firebase Storage** — no está habilitado en el proyecto. Si en el futuro
      se quiere subir imágenes directo desde el panel admin (sin el paso de
      mantenimiento), hay que activarlo; puede requerir el plan Blaze (tarjeta).
- [ ] **Firestore Lite** — el sitio solo lee, escribe y borra (nada en tiempo
      real), así que puede usar `firebase-firestore-lite.js` (29 KB) en vez
      de `firebase-firestore.js` (109 KB): ~80 KB menos en la primera visita.
      Es cambiar una línea de `import` en `Js/firebase.js`, pero toca todo el
      manejo de datos: probarlo con sesión real (login, pedido, favoritos,
      canje de puntos y el panel admin) antes de publicarlo.
- [ ] **Google Analytics** — el `measurementId` (`G-R6VFBWYK5B`) ya está en la
      config de Firebase pero **no se está usando**. Falta cargar el script de
      GA4 para tener estadísticas reales de visitas.

### Contenido
- [ ] **Logos reales de las marcas** — hoy se muestran los nombres dentro de
      círculos. Conseguir los SVG de La Roche-Posay, CeraVe, Eucerin, etc.
- [ ] **Productos en el sitemap** — `sitemap.xml` tiene el home, el catálogo y
      las categorías, pero no las páginas individuales (`producto.html?id=...`).
      Se pueden generar con un script si se quiere que Google las indexe.

---

## 📒 Notas sobre los datos

- La base de datos real de productos es **Firestore**, y **manda sobre todo lo
  demás**: si Firestore responde bien, el catálogo muestra exactamente su lista.
  Un producto borrado desde el panel admin desaparece de la tienda aunque siga
  en `Js/productos-data.js`.
- `Js/productos-data.js` es solo la **semilla de respaldo**: se usa únicamente
  si Firestore falla o devuelve una lista vacía, para que la tienda no quede en
  blanco. No hace falta mantenerlo al día.
- El inventario se llevaba en **Treinta**, pero esa cuenta se va a cerrar. Desde
  la migración de octubre 2026, el registro de productos se lleva **desde la
  propia página** (panel admin).
- **Prettypoints:** el cliente gana **1 punto por cada RD$1,000** del pedido,
  y se acreditan cuando el pedido se marca "confirmado" en el panel
  (`adminActualizarEstadoPedido` en `Js/firebase.js`).
- **Panel admin:** `admin.html` + `Css/admin-panel.css`. El código está
  dividido por sección: `Js/admin-ui.js` (navegación y utilidades) y un
  `Js/admin-<seccion>.js` por cada sección del menú.
- Hay productos en Treinta con nombres casi idénticos que **no** son duplicados,
  sino presentaciones de distinto tamaño (ej. Bariéderm CICA, y el gel
  post-imperfecciones Eucerin de 400 ml vs. el pequeño). Al revisar inventario,
  no unificarlos por error.
