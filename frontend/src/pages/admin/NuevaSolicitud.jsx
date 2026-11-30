import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listarClientes } from "../../services/clientes";
import { listarProductosAdmin, listarProductos } from "../../services/catalogo";
import { enviarSolicitud } from "../../services/solicitudes";
import { validarRut } from "../../utils/rut";

const CANALES = [
  { valor: "telefono", etiqueta: "Teléfono" },
  { valor: "correo", etiqueta: "Correo" },
  { valor: "whatsapp", etiqueta: "WhatsApp" },
  { valor: "presencial", etiqueta: "Visita presencial" },
];

const campo =
  "w-full border border-slate-300 rounded-md px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500";
const etiqueta = "block text-sm font-medium text-slate-600 mb-1";
const tarjeta = "bg-white border border-slate-200 rounded-xl shadow-sm p-5 space-y-4";

const clienteVacio = { nombre: "", empresa: "", rut: "", email: "", telefono: "" };
const MAX_PRODUCTOS = 30;
const MAX_CANTIDAD = 30;

function crearLineaDesdeProducto(p) {
  return {
    lineaId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    productoId: p ? p.id : "",
    talla: p?.tallas?.[0] ?? "",
    color: p?.colores?.[0] ?? "",
    cantidad: 1,
  };
}

function esCuentaAdmin(c) {
  if (!c || typeof c !== "object") return false;
  if (c.is_staff || c.is_superuser) return true;
  const rol = String(c.rol || c.role || c.tipo_usuario || "").toLowerCase();
  if (rol.includes("admin")) return true;
  const correo = String(c.correo || c.email || "").toLowerCase();
  if (correo.startsWith("admin@")) return true;
  return false;
}

function etiquetaCliente(c) {
  const contacto = (c.contacto || c.nombre || "").trim();
  const razon = (c.razon_social || "").trim();
  const correo = (c.correo || c.email || "").trim();

  const principal = contacto || razon || correo || `Cliente #${c.id}`;
  const detalle = [
    razon && razon.toLowerCase() !== principal.toLowerCase() ? razon : "",
    correo && correo.toLowerCase() !== principal.toLowerCase() ? correo : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return detalle ? `${principal} (${detalle})` : principal;
}

function NuevaSolicitud() {
  const [canal, setCanal] = useState(CANALES[0].valor);
  const [modoCliente, setModoCliente] = useState("existente");
  const [clientes, setClientes] = useState([]);
  const [cargandoClientes, setCargandoClientes] = useState(true);
  const [clienteId, setClienteId] = useState("");
  const [cliente, setCliente] = useState(clienteVacio);

  const [productos, setProductos] = useState([]);
  const [cargandoProductos, setCargandoProductos] = useState(true);
  const [busquedaCatalogo, setBusquedaCatalogo] = useState("");
  const [productoElegidoId, setProductoElegidoId] = useState("");
  const [lineas, setLineas] = useState([]);

  const [observaciones, setObservaciones] = useState("");
  const [errores, setErrores] = useState({});
  const [errorEnvio, setErrorEnvio] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    let activo = true;

    listarClientes()
      .then((data) => {
        if (!activo) return;
        const lista = Array.isArray(data) ? data : data?.results || [];
        setClientes(lista.filter((c) => !esCuentaAdmin(c)));
      })
      .catch(() => {
        if (!activo) return;
        setClientes([]);
      })
      .finally(() => {
        if (activo) setCargandoClientes(false);
      });

    (async () => {
      try {
        let listaProd = [];
        try {
          listaProd = await listarProductosAdmin();
        } catch {
          const resp = await listarProductos({ pagina: 1 });
          listaProd = resp?.productos || [];
        }
        if (!activo) return;
        const activos = (listaProd || []).filter((p) => p.activo !== false);
        setProductos(activos);
        if (activos.length > 0) {
          setProductoElegidoId(String(activos[0].id));
          setLineas([crearLineaDesdeProducto(activos[0])]);
        }
      } catch {
        if (!activo) return;
        setProductos([]);
      } finally {
        if (activo) setCargandoProductos(false);
      }
    })();

    return () => {
      activo = false;
    };
  }, []);

  const productosFiltrados = useMemo(() => {
    const q = busquedaCatalogo.trim().toLowerCase();
    if (!q) return productos;
    return productos.filter((p) => {
      const texto = `${p.codigo || ""} ${p.nombre || ""} ${p.categoria || ""}`.toLowerCase();
      return texto.includes(q);
    });
  }, [productos, busquedaCatalogo]);

  const productoSeleccionadoCatalogo = useMemo(() => {
    if (productosFiltrados.length === 0) return null;
    return (
      productosFiltrados.find((p) => String(p.id) === String(productoElegidoId)) ||
      productosFiltrados[0]
    );
  }, [productosFiltrados, productoElegidoId]);

  function actualizarCliente(nombreCampo, valor) {
    setCliente((actual) => ({ ...actual, [nombreCampo]: valor }));
  }

  function cambiarLinea(lineaId, cambios) {
    setLineas((actuales) =>
      actuales.map((l) => (l.lineaId === lineaId ? { ...l, ...cambios } : l))
    );
  }

  function agregarDesdeCatalogo(productoAAgregar) {
    const prod = productoAAgregar || productoSeleccionadoCatalogo || productos[0];
    if (!prod) return;
    setErrorEnvio("");
    setLineas((actuales) => {
      if (actuales.length >= MAX_PRODUCTOS) {
        setErrorEnvio(`Solo puedes agregar hasta ${MAX_PRODUCTOS} productos por solicitud.`);
        return actuales;
      }
      return [...actuales, crearLineaDesdeProducto(prod)];
    });
  }

  function quitarLinea(lineaId) {
    setLineas((actuales) => actuales.filter((l) => l.lineaId !== lineaId));
  }

  function reiniciar() {
    setCanal(CANALES[0].valor);
    setModoCliente("existente");
    setClienteId("");
    setCliente(clienteVacio);
    setBusquedaCatalogo("");
    if (productos.length > 0) {
      setProductoElegidoId(String(productos[0].id));
      setLineas([crearLineaDesdeProducto(productos[0])]);
    } else {
      setProductoElegidoId("");
      setLineas([]);
    }
    setObservaciones("");
    setErrores({});
    setErrorEnvio("");
    setResultado(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorEnvio("");
    const nuevos = {};

    if (modoCliente === "existente" && !clienteId) {
      nuevos.cliente = "Selecciona un cliente.";
    }
    if (modoCliente === "nuevo") {
      if (!cliente.nombre.trim()) {
        nuevos.cliente = "Ingresa el nombre del cliente.";
      } else if (!cliente.email.trim() && !cliente.telefono.trim()) {
        nuevos.cliente = "Ingresa al menos un correo o un teléfono de contacto.";
      } else if (cliente.rut && !validarRut(cliente.rut)) {
        nuevos.cliente = "El RUT no es válido. Revisa el número y el dígito verificador.";
      } else {
        nuevos.cliente =
          "Para registrar un cliente nuevo con cuenta, créalo primero en Clientes o selecciona un cliente existente.";
      }
    }
    if (lineas.length === 0 || lineas.some((l) => !l.productoId)) {
      nuevos.lineas = "Agrega al menos un producto desde el catálogo.";
    } else if (lineas.length > MAX_PRODUCTOS) {
      nuevos.lineas = `La solicitud no puede superar los ${MAX_PRODUCTOS} productos.`;
    }

    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    setEnviando(true);
    try {
      const creada = await enviarSolicitud({
        cliente_id: Number(clienteId),
        canal_origen: canal,
        observaciones: observaciones.trim(),
        items: lineas.map((l) => ({
          producto_id: Number(l.productoId),
          talla: l.talla || "",
          color: l.color || "",
          cantidad: Math.max(1, Number(l.cantidad) || 1),
        })),
      });

      const canalLabel = CANALES.find((c) => c.valor === canal)?.etiqueta || canal;
      setResultado({
        folio: creada?.folio || creada?.codigo || "Registrada",
        estado: creada?.estado_display || creada?.estado || "Recibida",
        canal: canalLabel,
      });
    } catch (err) {
      setErrorEnvio(err?.message || "No se pudo registrar la solicitud en el servidor.");
    } finally {
      setEnviando(false);
    }
  }

  if (resultado) {
    return (
      <div className="p-8 max-w-xl">
        <h1 className="text-3xl font-bold text-slate-800 mb-4">Solicitud registrada</h1>
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 space-y-2">
          <p className="text-slate-600">
            La solicitud quedó registrada con el folio{" "}
            <span className="font-bold text-slate-800">{resultado.folio}</span>, estado{" "}
            <span className="font-semibold">{resultado.estado}</span> y canal de origen{" "}
            <span className="font-semibold">{resultado.canal}</span>.
          </p>
        </div>
        <div className="mt-4 flex gap-4 text-sm font-medium">
          <button type="button" onClick={reiniciar} className="text-blue-600 hover:underline">
            Registrar otra solicitud
          </button>
          <Link to="/admin/cotizaciones" className="text-blue-600 hover:underline">
            Volver a las solicitudes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-3xl font-bold text-slate-800 mb-6">
        Registrar solicitud recibida
      </h1>

      {errorEnvio && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
          {errorEnvio}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className={tarjeta}>
          <h2 className="font-semibold text-slate-800">Canal de origen</h2>
          <select
            value={canal}
            onChange={(e) => setCanal(e.target.value)}
            className={campo}
            aria-label="Canal de origen"
          >
            {CANALES.map((c) => (
              <option key={c.valor} value={c.valor}>
                {c.etiqueta}
              </option>
            ))}
          </select>
        </div>

        <div className={tarjeta}>
          <h2 className="font-semibold text-slate-800">Cliente</h2>

          <div className="grid grid-cols-2 gap-2">
            {[
              { valor: "existente", texto: "Cliente existente" },
              { valor: "nuevo", texto: "Cliente nuevo" },
            ].map((opcion) => (
              <button
                key={opcion.valor}
                type="button"
                onClick={() => setModoCliente(opcion.valor)}
                className={`py-2 rounded-lg text-sm font-medium border transition ${
                  modoCliente === opcion.valor
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
                }`}
              >
                {opcion.texto}
              </button>
            ))}
          </div>

          {modoCliente === "existente" ? (
            <select
              value={clienteId}
              onChange={(e) => setClienteId(e.target.value)}
              className={campo}
              aria-label="Cliente existente"
              disabled={cargandoClientes}
            >
              <option value="">
                {cargandoClientes ? "Cargando clientes..." : "Selecciona un cliente..."}
              </option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {etiquetaCliente(c)}
                </option>
              ))}
            </select>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={etiqueta}>Nombre</label>
                  <input
                    type="text"
                    value={cliente.nombre}
                    onChange={(e) => actualizarCliente("nombre", e.target.value)}
                    className={campo}
                    placeholder="Juan Pérez"
                  />
                </div>
                <div>
                  <label className={etiqueta}>Empresa (opcional)</label>
                  <input
                    type="text"
                    value={cliente.empresa}
                    onChange={(e) => actualizarCliente("empresa", e.target.value)}
                    className={campo}
                    placeholder="Razón social"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={etiqueta}>RUT (opcional)</label>
                  <input
                    type="text"
                    value={cliente.rut}
                    onChange={(e) => actualizarCliente("rut", e.target.value)}
                    className={campo}
                    placeholder="12.345.678-5"
                    maxLength={12}
                  />
                </div>
                <div>
                  <label className={etiqueta}>Correo</label>
                  <input
                    type="email"
                    value={cliente.email}
                    onChange={(e) => actualizarCliente("email", e.target.value)}
                    className={campo}
                    placeholder="correo@ejemplo.com"
                  />
                </div>
                <div>
                  <label className={etiqueta}>Teléfono</label>
                  <input
                    type="tel"
                    value={cliente.telefono}
                    onChange={(e) => actualizarCliente("telefono", e.target.value)}
                    className={campo}
                    placeholder="+56 9 1234 5678"
                  />
                </div>
              </div>
            </div>
          )}

          {errores.cliente && <p className="text-sm text-red-600">{errores.cliente}</p>}
        </div>

        <div className={tarjeta}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-slate-800">Productos desde el catálogo</h2>
              <p className="text-xs text-slate-500">
                Busca y añade productos registrados en el catálogo a la solicitud.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
              {lineas.length}/{MAX_PRODUCTOS} {lineas.length === 1 ? "producto" : "productos"}
            </span>
          </div>

          {cargandoProductos ? (
            <p className="text-sm text-slate-500">Cargando catálogo...</p>
          ) : productos.length === 0 ? (
            <p className="text-sm text-slate-500">No hay productos activos en el catálogo.</p>
          ) : (
            <>
              <div className="border border-slate-200 bg-slate-50/70 rounded-xl p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className={etiqueta}>Buscar en catálogo</label>
                    <input
                      type="text"
                      value={busquedaCatalogo}
                      onChange={(e) => setBusquedaCatalogo(e.target.value)}
                      className={campo}
                      placeholder="Código o nombre..."
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={etiqueta}>Producto del catálogo</label>
                    <select
                      value={productoSeleccionadoCatalogo?.id || ""}
                      onChange={(e) => setProductoElegidoId(e.target.value)}
                      className={campo}
                      aria-label="Seleccionar producto del catálogo"
                    >
                      {productosFiltrados.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.codigo} · {x.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {productoSeleccionadoCatalogo && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/80">
                    <div className="flex items-center gap-3 min-w-0">
                      {productoSeleccionadoCatalogo.imagen && (
                        <img
                          src={productoSeleccionadoCatalogo.imagen}
                          alt={productoSeleccionadoCatalogo.nombre}
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">
                          {productoSeleccionadoCatalogo.codigo} ·{" "}
                          {productoSeleccionadoCatalogo.nombre}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {[
                            productoSeleccionadoCatalogo.categoria,
                            productoSeleccionadoCatalogo.ficha?.normativa,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Producto activo de catálogo"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={lineas.length >= MAX_PRODUCTOS}
                      onClick={() => agregarDesdeCatalogo(productoSeleccionadoCatalogo)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition shrink-0 disabled:opacity-40"
                    >
                      {lineas.length >= MAX_PRODUCTOS ? `Máx. ${MAX_PRODUCTOS} productos` : "+ Añadir a la solicitud"}
                    </button>
                  </div>
                )}
              </div>

              {lineas.length > 0 && (
                <div className="space-y-3">
                  {lineas.map((l, idx) => {
                    const p =
                      productos.find((x) => String(x.id) === String(l.productoId)) || productos[0];
                    const tallas = p?.tallas || [];
                    const colores = p?.colores || [];

                    return (
                      <div
                        key={l.lineaId}
                        className="border border-slate-200 bg-white rounded-xl p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded shrink-0">
                              #{idx + 1}
                            </span>
                            <span className="text-sm font-semibold text-slate-800 truncate">
                              {p.codigo} · {p.nombre}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => quitarLinea(l.lineaId)}
                            className="text-xs font-medium text-red-600 hover:underline shrink-0"
                          >
                            Quitar
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          {tallas.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-slate-500">Talla:</span>
                              <select
                                value={l.talla}
                                onChange={(e) => cambiarLinea(l.lineaId, { talla: e.target.value })}
                                className="border border-slate-300 rounded-md px-2.5 py-1 text-xs bg-white font-medium"
                                aria-label="Talla"
                              >
                                {tallas.map((t) => (
                                  <option key={t} value={t}>
                                    {t}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          {colores.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-slate-500">Color:</span>
                              <select
                                value={l.color}
                                onChange={(e) => cambiarLinea(l.lineaId, { color: e.target.value })}
                                className="border border-slate-300 rounded-md px-2.5 py-1 text-xs bg-white font-medium"
                                aria-label="Color"
                              >
                                {colores.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          <div className="ml-auto flex items-center gap-1.5">
                            <span className="text-xs text-slate-500">Cantidad:</span>
                            <button
                              type="button"
                              onClick={() =>
                                cambiarLinea(l.lineaId, {
                                  cantidad: Math.max(1, (Number(l.cantidad) || 1) - 1),
                                })
                              }
                              className="w-7 h-7 rounded-md border border-slate-300 bg-slate-50 text-slate-700 font-semibold hover:bg-slate-100"
                              aria-label="Disminuir cantidad"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              value={l.cantidad}
                              onChange={(e) =>
                                cambiarLinea(l.lineaId, {
                                  cantidad: Math.min(MAX_CANTIDAD, Math.max(1, Number(e.target.value) || 1)),
                                })
                              }
                              className="w-16 border border-slate-300 rounded-md px-2 py-1 text-xs text-center font-semibold"
                              aria-label="Cantidad"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                cambiarLinea(l.lineaId, {
                                  cantidad: Math.min(MAX_CANTIDAD, (Number(l.cantidad) || 1) + 1),
                                })
                              }
                              className="w-7 h-7 rounded-md border border-slate-300 bg-slate-50 text-slate-700 font-semibold hover:bg-slate-100"
                              aria-label="Aumentar cantidad"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {errores.lineas && <p className="text-sm text-red-600">{errores.lineas}</p>}
        </div>

        <div className={tarjeta}>
          <h2 className="font-semibold text-slate-800">Observaciones (opcional)</h2>
          <textarea
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value.slice(0, 1000))}
            rows={3}
            className={campo}
            placeholder="Lo que el cliente indicó: plazo, lugar de entrega, consultas..."
          />
          <p className="text-xs text-slate-400 text-right">{observaciones.length}/1000</p>
        </div>

        <button
          type="submit"
          disabled={enviando || productos.length === 0}
          className="w-full bg-blue-600 text-white font-semibold py-2.5 rounded-lg hover:bg-blue-700 transition disabled:opacity-40"
        >
          {enviando ? "Registrando solicitud..." : "Registrar solicitud"}
        </button>
      </form>
    </div>
  );
}

export default NuevaSolicitud;
