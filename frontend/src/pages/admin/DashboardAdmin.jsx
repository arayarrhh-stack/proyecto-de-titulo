import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarSolicitudes, listarPedidos } from "../../services/solicitudes";
import { listarProductos, leerProductosLocales } from "../../services/catalogo";
import { listarMensajes } from "../../services/mensajes";
import { estadoDesdeBackend, coloresEstado } from "../../utils/estados";

function TarjetaKpi({ titulo, valor, detalle, to, destacado = false }) {
  return (
    <Link
      to={to}
      className={`bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-[#facc15] transition flex flex-col justify-between ${
        destacado ? "border-[#facc15] ring-1 ring-[#facc15]/40" : "border-slate-200"
      }`}
    >
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
        {titulo}
      </p>
      <p className="text-3xl font-black text-[#0b192c] my-2">{valor}</p>
      <p className="text-xs text-slate-500">{detalle}</p>
    </Link>
  );
}

export default function DashboardAdmin() {
  // Inicializamos con datos inmediatos (0 ms) para que nunca se quede pegado en "..."
  const [solicitudes, setSolicitudes] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [totalProductos, setTotalProductos] = useState(() => leerProductosLocales().length);
  const [mensajesNoLeidos, setMensajesNoLeidos] = useState(0);

  // Cada consulta se actualiza de forma independiente en segundo plano
  useEffect(() => {
    listarSolicitudes()
      .then((sols) => setSolicitudes(Array.isArray(sols) ? sols : []))
      .catch(() => {});

    listarPedidos()
      .then((peds) => setPedidos(Array.isArray(peds) ? peds : []))
      .catch(() => {});

    listarProductos({ pagina: 1 })
      .then((prods) =>
        setTotalProductos(prods.total ?? prods.productos?.length ?? leerProductosLocales().length)
      )
      .catch(() => {});

    listarMensajes()
      .then((ms) => setMensajesNoLeidos(ms.filter((m) => !m.leido).length))
      .catch(() => {});
  }, []);

  const pendientes = solicitudes.filter(
    (s) => s.estado === "recibida" || s.estado === "Recibida"
  ).length;

  const ultimasSolicitudes = solicitudes.slice(0, 5);

    // RF 006: cotizaciones solicitadas en los últimos 30 días, por día
  const DIAS = 30;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const porDia = Array.from({ length: DIAS }, (_, i) => {
    const fecha = new Date(hoy);
    fecha.setDate(hoy.getDate() - (DIAS - 1 - i));
    return { fecha, cantidad: 0 };
  });
  solicitudes.forEach((s) => {
    const creada = new Date(s.creado_en);
    if (Number.isNaN(creada.getTime())) return;
    creada.setHours(0, 0, 0, 0);
    const indice = DIAS - 1 - Math.round((hoy - creada) / 86400000);
    if (indice >= 0 && indice < DIAS) porDia[indice].cantidad += 1;
  });
  const total30 = porDia.reduce((suma, d) => suma + d.cantidad, 0);
  const maximo30 = Math.max(1, ...porDia.map((d) => d.cantidad));
  const formatoDia = (f) => f.toLocaleDateString("es-CL", { day: "2-digit", month: "short" });

  // Separar ranking de productos mas vendidos (aceptadas) vs mas solicitados (todas)
  const conteoProductos = {};
  solicitudes.forEach((s) => {
    const items = s.items || s.lineas || s.detalles || [];
    const esAceptada = s.estado === "aceptada" || s.estado === "Aceptada";
    items.forEach((it) => {
      const nombre = it.producto_nombre || it.producto?.nombre || it.nombre || "Producto sin nombre";
      const codigo = it.producto_codigo || it.producto?.codigo || it.codigo || "";
      const clave = codigo || nombre;
      const cant = Number(it.cantidad) || 1;
      if (!conteoProductos[clave]) {
        conteoProductos[clave] = { nombre, codigo, total: 0, vendidas: 0 };
      }
      conteoProductos[clave].total += cant;
      if (esAceptada) conteoProductos[clave].vendidas += cant;
    });
  });

  const topVendidos = Object.values(conteoProductos)
    .filter((x) => x.vendidas > 0)
    .sort((a, b) => b.vendidas - a.vendidas)
    .slice(0, 6);
  const maxVendidos = Math.max(1, ...topVendidos.map((x) => x.vendidas));

  return (
    <div className="max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b192c]">
          Resumen de Administración
        </h1>
        <div className="h-1 w-14 bg-[#facc15] mt-1 rounded"></div>
      </div>

      {/* 5 Tarjetas de métricas instantáneas */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
        <TarjetaKpi
          titulo="Solicitudes Totales"
          valor={solicitudes.length}
          detalle="Ver historial completo"
          to="/admin/cotizaciones"
        />
        <TarjetaKpi
          titulo="Pendientes"
          valor={pendientes}
          detalle="En estado Recibida"
          to="/admin/cotizaciones"
        />

        <TarjetaKpi
          titulo="Últimos 30 días"
          valor={total30}
          detalle="Cotizaciones solicitadas"
          to="/admin/cotizaciones"
        />
        <TarjetaKpi
          titulo="Pedidos Activos"
          valor={pedidos.length}
          detalle="Órdenes aceptadas"
          to="/admin/pedidos"
        />
        <TarjetaKpi
          titulo="Productos"
          valor={totalProductos}
          detalle="Editar en panel"
          to="/admin/productos"
        />
        <TarjetaKpi
          titulo="Consultas"
          valor={mensajesNoLeidos}
          detalle="Mensajes sin leer"
          to="/admin/mensajes"
          destacado={mensajesNoLeidos > 0}
        />
      </div>

      {/* RF 006: resumen visual de los últimos 30 días */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="font-extrabold text-[#0b192c] text-base">
            Cotizaciones solicitadas en los últimos 30 días
          </h2>
          <p className="text-xs text-slate-500">
            <span className="font-black text-[#0b192c] text-lg">{total30}</span> en total
          </p>
        </div>
        {total30 === 0 ? (
          <p className="text-sm text-slate-500">
            Aún no hay solicitudes en este período.
          </p>
        ) : (
          <>
            <div className="flex items-end gap-1 h-36 pt-5">
              {porDia.map((d, i) => (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center justify-end h-full"
                  title={`${formatoDia(d.fecha)}: ${d.cantidad}`}
                >
                  {d.cantidad > 0 && (
                    <span className="text-[11px] font-bold text-[#0b192c] leading-none mb-1">
                      {d.cantidad}
                    </span>
                  )}
                  <div
                    className={`w-full rounded-t ${
                      d.cantidad > 0 ? "bg-[#facc15]" : "bg-slate-100"
                    }`}
                    style={{ height: `${d.cantidad > 0 ? Math.max(10, (d.cantidad / maximo30) * 100) : 4}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 mt-2">
              <span>{formatoDia(porDia[0].fecha)}</span>
              <span>Hoy</span>
            </div>
          </>
        )}
      </section>

      {/* Tabla de últimas solicitudes */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="font-extrabold text-[#0b192c] text-base">
                Productos más vendidos
              </h2>
              <p className="text-xs text-slate-500">
                Unidades en cotizaciones aceptadas (ideal para destacar)
              </p>
            </div>
            <Link
              to="/admin/productos"
              className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-sm transition"
            >
              Destacar →
            </Link>
          </div>

          {topVendidos.length === 0 ? (
            <p className="text-sm text-slate-500">
              Aún no hay productos con ventas cerradas.
            </p>
          ) : (
            <div className="space-y-3">
              {topVendidos.map((prod) => (
                <div key={prod.codigo || prod.nombre} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0b192c] truncate pr-2">
                      {prod.nombre}
                      {prod.codigo && (
                        <span className="ml-1.5 font-normal text-slate-400">
                          ({prod.codigo})
                        </span>
                      )}
                    </span>
                    <span className="font-bold text-green-700 shrink-0">
                      {prod.vendidas} unid.
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-600 rounded-full transition-all"
                      style={{ width: `${Math.max(8, (prod.vendidas / maxVendidos) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-extrabold text-[#0b192c] text-base">
            Últimas solicitudes recibidas
          </h2>
          <Link
            to="/admin/cotizaciones"
            className="text-xs font-bold text-blue-700 hover:underline"
          >
            Ver todas
          </Link>
        </div>

        {ultimasSolicitudes.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            Aún no hay solicitudes registradas en el sistema.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3">Folio</th>
                  <th className="px-6 py-3">Cliente / Empresa</th>
                  <th className="px-6 py-3">Canal</th>
                  <th className="px-6 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ultimasSolicitudes.map((s) => {
                  const estadoLegible = estadoDesdeBackend[s.estado] ?? s.estado;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3 font-bold text-[#0b192c]">{s.folio}</td>
                      <td className="px-6 py-3 text-slate-700">
                        {s.cliente_nombre || s.cliente_correo}
                        {s.empresa_nombre && (
                          <span className="block text-xs text-slate-400">
                            {s.empresa_nombre}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3 capitalize text-slate-600">
                        {s.canal_origen || "portal"}
                      </td>
                      <td className="px-6 py-3">
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                            coloresEstado[estadoLegible] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {estadoLegible}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
