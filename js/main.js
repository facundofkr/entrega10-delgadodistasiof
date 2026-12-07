// Configuración general, ruta JSON y claves de persistencia
const urlCatalogoJson = "./data/instrumentos.json";
const claveCatalogo = "bateroLocoCatalogoFinal";
const claveCarrito = "bateroLocoCarritoFinal";
const claveHistorial = "bateroLocoHistorialFinal";
const codigoCuponValido = "BATERO10";
const porcentajeCupon = 10;
const cotizacionDolarHoy = 1700;
const limiteHistorial = 20;

// Definición de la clase Instrumento
class Instrumento {
    constructor(id, nombre, categoria, precio, stock) {
        this.id = id;
        this.nombre = nombre;
        this.categoria = categoria;
        this.precio = precio;
        this.stock = stock;
        this.estadoStock = "Sin evaluar";
    }

    actualizarEstadoStock() {
        this.estadoStock = evaluarEstadoStock(this.stock);
    }

    agregarStock(cantidadNueva) {
        this.stock += cantidadNueva;
        this.actualizarEstadoStock();
    }

    descontarStock(cantidad) {
        if (this.stock < cantidad) {
            return false;
        }

        this.stock -= cantidad;
        this.actualizarEstadoStock();
        return true;
    }

    obtenerResumen() {
        const { id, nombre, categoria, precio, stock, estadoStock } = this;

        return (
            "ID: " + id +
            " | Instrumento: " + nombre +
            " | Categoría: " + categoria +
            " | Precio: " + formatearPrecio(precio) +
            " | Stock: " + stock +
            " | Estado: " + estadoStock
        );
    }
}

// Funciones auxiliares, validaciones y notificaciones con librerías
function obtenerCategoria(opcionCategoria) {
    let categoria = "";

    switch (opcionCategoria) {
        case 1:
            categoria = "Batería";
            break;
        case 2:
            categoria = "Bajo";
            break;
        case 3:
            categoria = "Guitarra";
            break;
        case 4:
            categoria = "Violín";
            break;
        default:
            categoria = "Instrumento general";
            break;
    }

    return categoria;
}

const formatearPrecio = (monto) => "$" + Math.round(monto).toLocaleString("es-AR");

const evaluarEstadoStock = (stock) =>
    stock >= 5 ? "Disponible" : stock >= 1 ? "Últimas unidades" : "Sin stock";

const obtenerClaseEstado = (estadoStock) =>
    estadoStock === "Disponible"
        ? "estado-disponible"
        : estadoStock === "Últimas unidades"
            ? "estado-pocas"
            : "estado-agotado";

const buscarInstrumentoObjeto = (listaObjetos, nombreBuscado) =>
    listaObjetos.find((instrumento) => instrumento.nombre.toLowerCase() === nombreBuscado.toLowerCase()) ?? null;

const instanciarCatalogo = (listaPlana) =>
    listaPlana.map(({ id, nombre, categoria, precio, stock }) => {
        const instrumento = new Instrumento(id, nombre, categoria, precio, stock);
        instrumento.actualizarEstadoStock();
        return instrumento;
    });

const obtenerProximoId = (listaObjetos) =>
    listaObjetos.reduce((maximo, { id }) => (id > maximo ? id : maximo), 0) + 1;

const mostrarToast = (texto, tipo) => {
    const fondo =
        tipo === "exito"
            ? "linear-gradient(to right, #059669, #10b981)"
            : tipo === "error"
                ? "linear-gradient(to right, #dc2626, #ef4444)"
                : "linear-gradient(to right, #2563eb, #3b82f6)";

    Toastify({
        text: texto,
        duration: 3000,
        close: true,
        gravity: "top",
        position: "right",
        style: {
            background: fondo,
            borderRadius: "8px"
        }
    }).showToast();
};

const mostrarAlertaModal = (titulo, texto, icono) =>
    Swal.fire({
        title: titulo,
        text: texto,
        icon: icono,
        confirmButtonText: "Aceptar",
        confirmButtonColor: "#3b82f6",
        background: "#e6e3e3",
        color: "#000407"
    });

const confirmarAccionModal = (titulo, texto, textoConfirmar) =>
    Swal.fire({
        title: titulo,
        text: texto,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: textoConfirmar,
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#ef4444",
        cancelButtonColor: "#475569",
        background: "#e6e3e3",
        color: "#000407"
    });

// Consumo de JSON local con Fetch API, promesas y persistencia en localStorage
const leerStorageSeguro = (clave, valorPorDefecto) => {
    try {
        const contenido = localStorage.getItem(clave);
        return contenido !== null ? JSON.parse(contenido) ?? valorPorDefecto : valorPorDefecto;
    } catch (error) {
        return valorPorDefecto;
    }
};

async function obtenerCatalogoDesdeJson() {
    const response = await fetch(urlCatalogoJson);

    if (!response.ok) {
        throw new Error(`No se pudo cargar la base de datos (HTTP ${response.status}).`);
    }

    const datosJson = await response.json();
    return instanciarCatalogo(datosJson);
}

const validarCuponAsincrono = (codigoIngresado) =>
    new Promise((resolve, reject) => {
        setTimeout(() => {
            const codigoLimpio = codigoIngresado.trim().toUpperCase();

            if (codigoLimpio === "") {
                reject(new Error("Ingresá un código de cupón antes de validar."));
                return;
            }

            if (codigoLimpio !== codigoCuponValido) {
                reject(new Error(`El cupón "${codigoLimpio}" no es válido. Probá con ${codigoCuponValido}.`));
                return;
            }

            resolve({ codigo: codigoLimpio, porcentaje: porcentajeCupon });
        }, 500);
    });

const procesarCompraAsincrona = (listaCarrito, porcentajeDescuento) =>
    new Promise((resolve, reject) => {
        setTimeout(() => {
            if (listaCarrito.length === 0) {
                reject(new Error("El carrito está vacío. Agregá al menos un instrumento para comprar."));
                return;
            }

            const subtotal = listaCarrito.reduce((acumulador, { precio, cantidad }) => acumulador + precio * cantidad, 0);
            const unidades = listaCarrito.reduce((acumulador, { cantidad }) => acumulador + cantidad, 0);
            const descuento = subtotal * (porcentajeDescuento / 100);
            const totalFinal = subtotal - descuento;
            const numeroOrden = "BL-" + Math.floor(1000 + Math.random() * 9000);
            const detalleProductos = listaCarrito
                .map(({ nombre, cantidad }) => `${cantidad}x ${nombre}`)
                .join(", ");

            resolve({ numeroOrden, unidades, totalFinal, descuento, detalleProductos });
        }, 900);
    });

function guardarEstadoEnStorage() {
    localStorage.setItem(claveCatalogo, JSON.stringify(catalogoInstrumentos));
    localStorage.setItem(claveHistorial, JSON.stringify(historialInstrumentos));

    carritoCompras.length > 0
        ? localStorage.setItem(claveCarrito, JSON.stringify(carritoCompras))
        : localStorage.removeItem(claveCarrito);
}

// Estado en memoria de la aplicación
let catalogoInstrumentos = [];
let carritoCompras = [];
let historialInstrumentos = [];
let proximoId = 1;
let descuentoActivo = 0;

// Selección de elementos del DOM
const bannerPromo = document.getElementById("banner-promo");
const tituloPromo = document.getElementById("titulo-promo");
const textoPromo = document.getElementById("texto-promo");
const btnCerrarPromo = document.getElementById("btn-cerrar-promo");
const formularioInstrumento = document.getElementById("formulario-instrumento");
const inputNombre = document.querySelector("#input-nombre");
const selectCategoria = document.querySelector("#select-categoria");
const inputPrecio = document.querySelector("#input-precio");
const inputStock = document.querySelector("#input-stock");
const mensajeFeedback = document.getElementById("mensaje-feedback");
const panelEstadisticas = document.getElementById("panel-estadisticas");
const btnRestablecer = document.getElementById("btn-restablecer");
const inputBusqueda = document.getElementById("input-busqueda");
const inputPrecioMaximo = document.getElementById("input-precio-maximo");
const btnLimpiarFiltros = document.getElementById("btn-limpiar-filtros");
const estadoCarga = document.getElementById("estado-carga");
const contenedorInstrumentos = document.getElementById("contenedor-instrumentos");
const contenedorCarrito = document.getElementById("contenedor-carrito");
const resumenCarrito = document.getElementById("resumen-carrito");
const inputCupon = document.getElementById("input-cupon");
const btnAplicarCupon = document.getElementById("btn-aplicar-cupon");
const btnFinalizarCompra = document.getElementById("btn-finalizar-compra");
const btnVaciarCarrito = document.getElementById("btn-vaciar-carrito");
const listaHistorial = document.getElementById("lista-historial");

// Funciones de feedback visual y renderizado dinámico
function mostrarFeedback(texto, tipo) {
    mensajeFeedback.textContent = texto;
    mensajeFeedback.className = `feedback feedback-${tipo}`;
}

function programarAvisoPromocional() {
    setTimeout(() => {
        tituloPromo.textContent = `Beneficio del día | Dólar ref.: ${formatearPrecio(cotizacionDolarHoy)}`;
        textoPromo.textContent = `Usá el cupón "${codigoCuponValido}" en el carrito para obtener ${porcentajeCupon}% OFF en tu compra.`;
        bannerPromo.classList.remove("oculto");
    }, 3000);
}

function registrarEnHistorial(textoRegistro, prefijoAgrupable = "") {
    if (prefijoAgrupable !== "" && historialInstrumentos[0]?.startsWith(prefijoAgrupable)) {
        historialInstrumentos.splice(0, 1, textoRegistro);
        return { estadoRegistro: "Registro actualizado", elementoEliminado: null };
    }

    const estadoRegistro = historialInstrumentos.includes(textoRegistro)
        ? "Registro previo en posición " + historialInstrumentos.indexOf(textoRegistro)
        : "Nuevo registro";

    historialInstrumentos.unshift(textoRegistro);
    const elementoEliminado = historialInstrumentos.length > limiteHistorial
        ? historialInstrumentos.pop()
        : null;

    return { estadoRegistro, elementoEliminado };
}

function renderizarHistorial(listaRegistros) {
    if (listaRegistros.length === 0) {
        listaHistorial.innerHTML = `<li class="mensaje-vacio">Todavía no hay compras ni movimientos registrados.</li>`;
        return;
    }

    let contenido = "";

    for (const registro of listaRegistros) {
        contenido += `<li>${registro}</li>`;
    }

    listaHistorial.innerHTML = contenido;
}

function renderizarEstadisticas(listaObjetos, listaCarrito) {
    const totalInstrumentos = listaObjetos.length;
    const stockTotal = listaObjetos.reduce((acumulador, { stock }) => acumulador + stock, 0);
    const valorInventario = listaObjetos.reduce((acumulador, { precio, stock }) => acumulador + precio * stock, 0);
    const unidadesEnCarrito = listaCarrito.reduce((acumulador, { cantidad }) => acumulador + cantidad, 0);

    panelEstadisticas.innerHTML = `
        <div class="dato-estadistica">
            <span>Instrumentos</span>
            <strong>${totalInstrumentos}</strong>
        </div>
        <div class="dato-estadistica">
            <span>Stock total</span>
            <strong>${stockTotal}</strong>
        </div>
        <div class="dato-estadistica">
            <span>Valor inventario</span>
            <strong>${formatearPrecio(valorInventario)}</strong>
        </div>
        <div class="dato-estadistica">
            <span>En carrito</span>
            <strong>${unidadesEnCarrito}</strong>
        </div>
    `;
}

function renderizarCatalogo(listaObjetos) {
    contenedorInstrumentos.innerHTML = "";

    if (listaObjetos.length === 0) {
        contenedorInstrumentos.innerHTML = `<p class="mensaje-vacio">No hay instrumentos disponibles para mostrar.</p>`;
        return;
    }

    const tarjetasHtml = listaObjetos.map(({ id, nombre, categoria, precio, stock, estadoStock }) => {
        const claseEstado = obtenerClaseEstado(estadoStock);
        const atributoDeshabilitado = stock === 0 ? "disabled" : "";

        return `
            <article class="tarjeta-instrumento">
                <div class="cabecera-instrumento">
                    <h3>${nombre}</h3>
                    <span class="etiqueta-estado ${claseEstado}">${estadoStock}</span>
                </div>
                <div class="datos-instrumento">
                    <p>ID: <strong>#${id}</strong></p>
                    <p>Categoría: <strong>${categoria}</strong></p>
                    <p>Stock disponible: <strong>${stock}</strong></p>
                    <p class="precio-destacado">${formatearPrecio(precio)}</p>
                </div>
                <div class="acciones-instrumento">
                    <button type="button" class="btn-primario btn-agregar-carrito" data-id="${id}" ${atributoDeshabilitado}>
                        + Carrito
                    </button>
                    <button type="button" class="btn-peligro btn-eliminar" data-id="${id}">
                        Eliminar
                    </button>
                </div>
            </article>
        `;
    });

    contenedorInstrumentos.innerHTML = tarjetasHtml.join("");
    vincularEventosTarjetas();
}

function renderizarCarrito(listaCarrito) {
    contenedorCarrito.innerHTML = "";

    if (listaCarrito.length === 0) {
        contenedorCarrito.innerHTML = `<p class="mensaje-vacio">Tu carrito está vacío. Agregá instrumentos desde el catálogo.</p>`;
        resumenCarrito.innerHTML = `<span>Total a pagar (0 unidades):</span><strong>$0</strong>`;
        return;
    }

    const itemsHtml = listaCarrito.map(({ id, nombre, categoria, precio, cantidad }) => {
        const subtotal = precio * cantidad;

        return `
            <div class="item-carrito">
                <div class="info-item-carrito">
                    <h3>${nombre}</h3>
                    <p>${categoria} | Precio unitario: ${formatearPrecio(precio)} | Cantidad: ${cantidad}</p>
                </div>
                <div class="acciones-item-carrito">
                    <span class="subtotal-item">${formatearPrecio(subtotal)}</span>
                    <button type="button" class="btn-peligro btn-quitar-carrito" data-id="${id}">Quitar 1</button>
                </div>
            </div>
        `;
    });

    const totalUnidades = listaCarrito.reduce((acumulador, { cantidad }) => acumulador + cantidad, 0);
    const subtotalPagar = listaCarrito.reduce((acumulador, { precio, cantidad }) => acumulador + precio * cantidad, 0);
    const montoDescuento = subtotalPagar * (descuentoActivo / 100);
    const totalPagar = subtotalPagar - montoDescuento;
    const detalleDescuento = descuentoActivo > 0
        ? ` | Cupón ${codigoCuponValido} (-${formatearPrecio(montoDescuento)})`
        : "";

    contenedorCarrito.innerHTML = itemsHtml.join("");
    resumenCarrito.innerHTML = `
        <span>Total a pagar (${totalUnidades} unidades${detalleDescuento}):</span>
        <strong>${formatearPrecio(totalPagar)}</strong>
    `;

    vincularEventosCarrito();
}

function vincularEventosTarjetas() {
    const botonesAgregar = document.querySelectorAll(".btn-agregar-carrito");
    const botonesEliminar = document.querySelectorAll(".btn-eliminar");

    botonesAgregar.forEach((boton) => {
        boton.addEventListener("click", (event) => {
            const idInstrumento = Number(event.target.dataset.id);
            agregarAlCarrito(idInstrumento);
        });
    });

    botonesEliminar.forEach((boton) => {
        boton.addEventListener("click", (event) => {
            const idInstrumento = Number(event.target.dataset.id);
            eliminarInstrumento(idInstrumento);
        });
    });
}

function vincularEventosCarrito() {
    const botonesQuitar = document.querySelectorAll(".btn-quitar-carrito");

    botonesQuitar.forEach((boton) => {
        boton.addEventListener("click", (event) => {
            const idInstrumento = Number(event.target.dataset.id);
            quitarDelCarrito(idInstrumento);
        });
    });
}

// Lógica de interacción, filtros y flujos asíncronos con Fetch
function obtenerInstrumentosFiltrados() {
    const consulta = inputBusqueda.value.trim().toLowerCase();
    const precioTexto = inputPrecioMaximo.value.trim();
    const precioMaximo = Number(precioTexto);

    return catalogoInstrumentos.filter(({ id, nombre, categoria, precio }) => {
        const coincideTexto =
            consulta === "" ||
            nombre.toLowerCase().includes(consulta) ||
            categoria.toLowerCase().includes(consulta) ||
            String(id) === consulta;

        const coincidePrecio =
            precioTexto === "" ||
            isNaN(precioMaximo) ||
            precio <= precioMaximo;

        return coincideTexto && coincidePrecio;
    });
}

function actualizarVista() {
    renderizarEstadisticas(catalogoInstrumentos, carritoCompras);
    renderizarHistorial(historialInstrumentos);
    renderizarCatalogo(obtenerInstrumentosFiltrados());
    renderizarCarrito(carritoCompras);
}

async function inicializarTienda() {
    estadoCarga.classList.remove("oculto");
    contenedorInstrumentos.innerHTML = "";
    mostrarFeedback("Cargando productos desde la base de datos...", "info");

    try {
        const catalogoRemoto = await obtenerCatalogoDesdeJson();
        const catalogoGuardado = leerStorageSeguro(claveCatalogo, null);

        catalogoInstrumentos = catalogoGuardado !== null
            ? instanciarCatalogo(catalogoGuardado)
            : [...catalogoRemoto];

        carritoCompras = leerStorageSeguro(claveCarrito, []);
        historialInstrumentos = leerStorageSeguro(claveHistorial, []);
        proximoId = obtenerProximoId(catalogoInstrumentos);

        guardarEstadoEnStorage();
        mostrarFeedback(`Productos cargados con éxito (${catalogoInstrumentos.length} instrumentos).`, "exito");
        mostrarToast(`Catálogo cargado con éxito (${catalogoInstrumentos.length} instrumentos)`, "exito");
    } catch (error) {
        catalogoInstrumentos = [];
        carritoCompras = [];
        historialInstrumentos = [];
        proximoId = 1;

        mostrarFeedback(`Error al cargar los productos: ${error.message}`, "error");
        mostrarToast("Error al conectar con la base de datos de instrumentos", "error");
        mostrarAlertaModal("Error de carga", error.message, "error");
    } finally {
        estadoCarga.classList.add("oculto");
        actualizarVista();
    }
}

function manejarEnvioFormulario(event) {
    event.preventDefault();

    const nombreInstrumento = inputNombre.value.trim();
    const opcionCategoria = Number(selectCategoria.value);
    const precioValor = inputPrecio.value.trim();
    const stockValor = inputStock.value.trim();
    const precio = Number(precioValor);
    const stock = Number(stockValor);

    if (nombreInstrumento === "") {
        mostrarFeedback("Error: debés ingresar un nombre válido para el instrumento.", "error");
        mostrarToast("Ingresá un nombre válido para el instrumento", "error");
        return;
    }

    if (precioValor === "" || isNaN(precio) || precio <= 0) {
        mostrarFeedback("Error: ingresá un precio numérico mayor a 0.", "error");
        mostrarToast("Ingresá un precio numérico mayor a 0", "error");
        return;
    }

    if (stockValor === "" || isNaN(stock) || stock % 1 !== 0 || stock < 1 || stock > 100) {
        mostrarFeedback("Error: ingresá un stock entero entre 1 y 100.", "error");
        mostrarToast("Ingresá un stock entero entre 1 y 100", "error");
        return;
    }

    const instrumentoExistente = buscarInstrumentoObjeto(catalogoInstrumentos, nombreInstrumento);

    if (instrumentoExistente !== null) {
        instrumentoExistente.precio = precio;
        instrumentoExistente.agregarStock(stock);

        const itemEnCarrito = carritoCompras.find((item) => item.id === instrumentoExistente.id);
        if (itemEnCarrito) {
            itemEnCarrito.precio = precio;
        }

        const { estadoRegistro, elementoEliminado } = registrarEnHistorial(
            `Stock actualizado: ${instrumentoExistente.nombre} (${formatearPrecio(precio)})`
        );
        const detalleEliminado = elementoEliminado ? ` | Salió del historial: ${elementoEliminado}` : "";

        mostrarFeedback(
            `Actualizado: ${instrumentoExistente.obtenerResumen()} | ${estadoRegistro}${detalleEliminado}.`,
            "exito"
        );
        mostrarToast(`Stock actualizado: ${instrumentoExistente.nombre}`, "exito");
    } else {
        const categoria = obtenerCategoria(opcionCategoria);
        const nuevoInstrumento = new Instrumento(
            proximoId,
            nombreInstrumento,
            categoria,
            precio,
            stock
        );
        nuevoInstrumento.actualizarEstadoStock();
        proximoId++;

        catalogoInstrumentos.push(nuevoInstrumento);
        const { estadoRegistro, elementoEliminado } = registrarEnHistorial(
            `Nuevo: ${nuevoInstrumento.nombre} (${formatearPrecio(precio)})`
        );
        const detalleEliminado = elementoEliminado ? ` | Salió del historial: ${elementoEliminado}` : "";

        mostrarFeedback(
            `Agregado: ${nuevoInstrumento.obtenerResumen()} | ${estadoRegistro}${detalleEliminado}.`,
            "exito"
        );
        mostrarToast(`Agregado al catálogo: ${nuevoInstrumento.nombre}`, "exito");
    }

    guardarEstadoEnStorage();
    formularioInstrumento.reset();
    actualizarVista();
}

function agregarAlCarrito(idInstrumento) {
    const instrumento = catalogoInstrumentos.find((item) => item.id === idInstrumento);

    if (!instrumento) {
        return;
    }

    const stockDescontado = instrumento.descontarStock(1);

    if (!stockDescontado) {
        mostrarFeedback(`No queda stock disponible de ${instrumento.nombre}.`, "error");
        mostrarToast(`Sin stock de ${instrumento.nombre}`, "error");
        return;
    }

    const itemExistente = carritoCompras.find((item) => item.id === idInstrumento);
    const { id, nombre, categoria, precio } = instrumento;
    let cantidadActual = 1;

    if (itemExistente) {
        itemExistente.cantidad++;
        cantidadActual = itemExistente.cantidad;
    } else {
        carritoCompras.push({ id, nombre, categoria, precio, cantidad: 1 });
    }

    registrarEnHistorial(
        `Al carrito: ${nombre} x${cantidadActual} (${formatearPrecio(precio * cantidadActual)})`,
        `Al carrito: ${nombre}`
    );
    guardarEstadoEnStorage();
    mostrarFeedback(`Se agregó "${nombre}" (${formatearPrecio(precio)}) al carrito.`, "exito");
    mostrarToast(`+1 ${nombre} añadido al carrito`, "exito");
    actualizarVista();
}

function quitarDelCarrito(idInstrumento) {
    const itemCarrito = carritoCompras.find((item) => item.id === idInstrumento);

    if (!itemCarrito) {
        return;
    }

    catalogoInstrumentos.find((item) => item.id === idInstrumento)?.agregarStock(1);

    itemCarrito.cantidad > 1
        ? itemCarrito.cantidad--
        : carritoCompras.splice(carritoCompras.indexOf(itemCarrito), 1);

    if (carritoCompras.length === 0) {
        descuentoActivo = 0;
        inputCupon.value = "";
    }

    guardarEstadoEnStorage();
    mostrarFeedback(`Se quitó 1 unidad de "${itemCarrito.nombre}" del carrito.`, "info");
    mostrarToast(`Se quitó 1 unidad de ${itemCarrito.nombre}`, "info");
    actualizarVista();
}

async function vaciarCarrito() {
    if (carritoCompras.length === 0) {
        mostrarFeedback("El carrito ya está vacío.", "info");
        mostrarToast("El carrito ya está vacío", "info");
        return;
    }

    const resultado = await confirmarAccionModal(
        "¿Vaciar el carrito?",
        "Se devolverán todas las unidades al stock disponible.",
        "Sí, vaciar"
    );

    if (!resultado.isConfirmed) {
        return;
    }

    carritoCompras.forEach(({ id, cantidad }) => {
        catalogoInstrumentos.find((prod) => prod.id === id)?.agregarStock(cantidad);
    });

    carritoCompras.splice(0, carritoCompras.length);
    descuentoActivo = 0;
    inputCupon.value = "";

    guardarEstadoEnStorage();
    mostrarFeedback("Carrito vaciado. Se restauró el stock al catálogo.", "info");
    mostrarToast("Carrito vaciado y stock restaurado", "info");
    actualizarVista();
}

async function aplicarCupon() {
    btnAplicarCupon.disabled = true;
    btnAplicarCupon.textContent = "Validando...";
    mostrarFeedback("Validando cupón de descuento...", "info");

    try {
        const { codigo, porcentaje } = await validarCuponAsincrono(inputCupon.value);
        descuentoActivo = porcentaje;
        mostrarFeedback(`Cupón ${codigo} aplicado: tenés un ${porcentaje}% de descuento en tu carrito.`, "exito");
        mostrarToast(`Cupón ${codigo} aplicado (${porcentaje}% OFF)`, "exito");
    } catch (error) {
        descuentoActivo = 0;
        mostrarFeedback(error.message, "error");
        mostrarToast(error.message, "error");
    } finally {
        btnAplicarCupon.disabled = false;
        btnAplicarCupon.textContent = "Aplicar cupón";
        renderizarCarrito(carritoCompras);
    }
}

async function finalizarCompra() {
    btnFinalizarCompra.disabled = true;
    btnFinalizarCompra.textContent = "Procesando...";
    mostrarFeedback("Procesando tu operación de compra...", "info");

    try {
        const { numeroOrden, unidades, totalFinal, descuento, detalleProductos } = await procesarCompraAsincrona(
            carritoCompras,
            descuentoActivo
        );
        const detalleAhorro = descuento > 0 ? ` (ahorraste ${formatearPrecio(descuento)})` : "";
        const mensajeExito = `Orden ${numeroOrden}: ${unidades} instrumento(s) por ${formatearPrecio(totalFinal)}${detalleAhorro}.`;

        registrarEnHistorial(
            `Compra ${numeroOrden}: ${detalleProductos} | Total: ${formatearPrecio(totalFinal)}`
        );

        carritoCompras.splice(0, carritoCompras.length);
        descuentoActivo = 0;
        inputCupon.value = "";
        guardarEstadoEnStorage();

        mostrarFeedback(`¡Compra confirmada! ${mensajeExito}`, "exito");
        await mostrarAlertaModal("¡Compra confirmada!", mensajeExito, "success");
    } catch (error) {
        mostrarFeedback(`No se pudo procesar la operación: ${error.message}`, "error");
        await mostrarAlertaModal("No se pudo finalizar", error.message, "error");
    } finally {
        btnFinalizarCompra.disabled = false;
        btnFinalizarCompra.textContent = "Finalizar compra";
        actualizarVista();
    }
}

async function eliminarInstrumento(idInstrumento) {
    const instrumento = catalogoInstrumentos.find((item) => item.id === idInstrumento);

    if (!instrumento) {
        return;
    }

    const { id, nombre } = instrumento;
    const resultado = await confirmarAccionModal(
        `¿Eliminar "${nombre}"?`,
        "El instrumento se quitará del catálogo y del almacenamiento local.",
        "Sí, eliminar"
    );

    if (!resultado.isConfirmed) {
        return;
    }

    catalogoInstrumentos.splice(catalogoInstrumentos.indexOf(instrumento), 1);

    const indiceCarrito = carritoCompras.findIndex((item) => item.id === idInstrumento);
    indiceCarrito !== -1 && carritoCompras.splice(indiceCarrito, 1);

    if (carritoCompras.length === 0) {
        descuentoActivo = 0;
        inputCupon.value = "";
    }

    registrarEnHistorial(`Eliminado: ${nombre} (ID #${id})`);
    guardarEstadoEnStorage();
    mostrarFeedback(`Se eliminó "${nombre}" (ID #${id}) del catálogo y del almacenamiento local.`, "info");
    mostrarToast(`Eliminado: ${nombre}`, "info");
    actualizarVista();
}

async function restablecerTienda() {
    const resultado = await confirmarAccionModal(
        "¿Restablecer la tienda?",
        "Se borrarán los cambios guardados y se volverá a cargar el catálogo original desde JSON.",
        "Sí, restablecer"
    );

    if (!resultado.isConfirmed) {
        return;
    }

    localStorage.removeItem(claveCatalogo);
    localStorage.removeItem(claveCarrito);
    localStorage.removeItem(claveHistorial);

    descuentoActivo = 0;
    inputCupon.value = "";
    inputBusqueda.value = "";
    inputPrecioMaximo.value = "";

    inicializarTienda();
}

function manejarFiltroTeclado() {
    const filtrados = obtenerInstrumentosFiltrados();
    const hayResultados = filtrados.some((instrumento) => instrumento.id > 0);

    renderizarCatalogo(filtrados);

    if (inputBusqueda.value.trim() === "" && inputPrecioMaximo.value.trim() === "") {
        mostrarFeedback(`Mostrando todos los instrumentos (${catalogoInstrumentos.length}).`, "info");
    } else if (hayResultados) {
        mostrarFeedback(`Filtro activo: se encontraron ${filtrados.length} instrumento(s).`, "info");
    } else {
        mostrarFeedback("Filtro activo: ningún instrumento coincide con la búsqueda.", "error");
    }
}

function limpiarFiltros() {
    inputBusqueda.value = "";
    inputPrecioMaximo.value = "";
    renderizarCatalogo(catalogoInstrumentos);
    mostrarFeedback(`Filtros limpiados. Mostrando ${catalogoInstrumentos.length} instrumento(s).`, "info");
}

// Registro de eventos globales e inicialización con Fetch API
btnCerrarPromo.addEventListener("click", () => {
    bannerPromo.classList.add("oculto");
});
formularioInstrumento.addEventListener("submit", manejarEnvioFormulario);
inputBusqueda.addEventListener("keyup", manejarFiltroTeclado);
inputBusqueda.addEventListener("keydown", (event) => {
    event.key === "Escape" && limpiarFiltros();
});
inputPrecioMaximo.addEventListener("keyup", manejarFiltroTeclado);
inputPrecioMaximo.addEventListener("change", manejarFiltroTeclado);
btnLimpiarFiltros.addEventListener("click", limpiarFiltros);
btnAplicarCupon.addEventListener("click", aplicarCupon);
btnVaciarCarrito.addEventListener("click", vaciarCarrito);
btnFinalizarCompra.addEventListener("click", finalizarCompra);
btnRestablecer.addEventListener("click", restablecerTienda);

inicializarTienda();
programarAvisoPromocional();