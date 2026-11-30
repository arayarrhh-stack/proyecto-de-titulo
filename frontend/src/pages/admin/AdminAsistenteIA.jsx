import { useEffect, useState } from "react";
import {
  obtenerAnaliticaAsistente,
  obtenerConfiguracionAsistente,
  guardarConfiguracionAsistente,
} from "../../services/asistente";

function TarjetaKpi({ titulo, valor, detalle }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{titulo}</p>
      <p className="text-3xl font-black text-[#0b192c] my-2">{valor}</p>
      <p className="text-xs text-slate-500">{detalle}</p>
    </div>
  );
}

const BADGE_DECISION = {
  orientar: "bg-green-100 text-green-800",
  derivar: "bg-amber-100 text-amber-800",
  abstener: "bg-red-100 text-red-800",
  declinar: "bg-slate-200 text-slate-700",
};

export default function AdminAsistenteIA() {
  const [analitica, setAnalitica] = useState(null);
  const [instrucciones, setInstrucciones] = useState("");
  const [actualizadoEn, setActualizadoEn] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [pagina, setPagina] = useState(1);

  useEffect(() => {
    Promise.all([
      obtenerAnaliticaAsistente().catch(() => null),
      obtenerConfiguracionAsistente().catch(() => null),
    ]).then(([ana, cfg]) => {
      if (ana) setAnalitica(ana);
      if (cfg) {
        setInstrucciones(cfg.instrucciones_adicionales || "");
        setActualizadoEn(cfg.actualizado_en || null);
      }
      setCargando(false);
    });
  }, []);

  async function manejarGuardar(e) {
    e.preventDefault();
    setGuardando(true);
    setMensaje("");
    setError("");
    try {
      const res = await guardarConfiguracionAsistente(instrucciones);
      setActualizadoEn(res.actualizado_en || null);
      setMensaje(res.mensaje || "Instrucciones actualizadas correctamente.");
    } catch (err) {
      setError(err?.message || "No se pudieron guardar las instrucciones.");
    } finally {
      setGuardando(false);
    }
  }

  const reglas = analitica?.reglas_mas_aplicadas || [];
  const maxRegla = Math.max(1, ...reglas.map((r) => r.frecuencia || 0));
  const bitacora = analitica?.bitacora_reciente || [];
  const POR_PAGINA = 6;
  const totalPaginas = Math.max(1, Math.ceil(bitacora.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const bitacoraVisible = bitacora.slice(inicio, inicio + POR_PAGINA);

  return (
    <div className="max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b192c]">
          Asistente IA y Analítica
        </h1>
        <div className="h-1 w-14 bg-[#facc15] mt-1 rounded"></div>
        <p className="text-sm text-slate-600 mt-2">
          Revisa la bitácora anonimizada de consultas (RF 041) y ajusta las instrucciones de comportamiento del asistente (RF 042).
        </p>
      </div>

      {/* KPIs principales (RF 041) */}
      <div className="grid gap-5 sm:grid-cols-3">
        <TarjetaKpi
          titulo="Conversaciones"
          valor={cargando ? "..." : analitica?.total_conversaciones ?? 0}
          detalle="Consultas registradas en bitácora anonimizada"
        />
        <TarjetaKpi
          titulo="Derivaciones"
          valor={cargando ? "..." : analitica?.total_derivaciones ?? 0}
          detalle="Casos derivados a una asesora"
        />
        <TarjetaKpi
          titulo="Tasa de derivación"
          valor={cargando ? "..." : `${analitica?.tasa_derivacion_porcentaje ?? 0}%`}
          detalle="Porcentaje de consultas complejas"
        />
      </div>

      {/* RF 042: Panel de texto para instrucciones de comportamiento */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <h2 className="font-extrabold text-[#0b192c] text-base">
              Instrucciones de comportamiento del asistente (RF 042)
            </h2>
            <p className="text-xs text-slate-500">
              Se inyectan en cada consulta junto con las reglas normativas del motor determinístico.
            </p>
          </div>
          {actualizadoEn && (
            <span className="text-xs text-slate-400">
              Última actualización: {new Date(actualizadoEn).toLocaleString("es-CL")}
            </span>
          )}
        </div>

        <form onSubmit={manejarGuardar} className="space-y-4">
          <textarea
            rows={5}
            value={instrucciones}
            onChange={(e) => setInstrucciones(e.target.value)}
            placeholder="Ej: Mantén un tono técnico y cercano. Recuerda siempre mencionar que los guantes dieléctricos requieren revisión periódica..."
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#facc15] focus:border-[#0b192c]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              {mensaje && <p className="text-xs font-semibold text-green-700">{mensaje}</p>}
              {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
            </div>
            <button
              type="submit"
              disabled={guardando}
              className="bg-[#0b192c] text-white text-xs font-bold px-5 py-2.5 rounded-full hover:bg-slate-800 disabled:opacity-50 transition"
            >
              {guardando ? "Guardando..." : "Guardar instrucciones"}
            </button>
          </div>
        </form>
      </section>

      {/* RF 041: Requerimientos / reglas mas frecuentes */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        <h2 className="font-extrabold text-[#0b192c] text-base mb-1">
          Requerimientos normativos más frecuentes
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Reglas del motor aplicadas con mayor frecuencia en el asistente
        </p>

        {reglas.length === 0 ? (
          <p className="text-sm text-slate-500">Aún no hay suficientes consultas registradas.</p>
        ) : (
          <div className="space-y-3">
            {reglas.map((r) => (
              <div key={r.regla_codigo} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0b192c]">{r.regla_codigo}</span>
                  <span className="font-semibold text-slate-700">{r.frecuencia} consulta(s)</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#facc15] rounded-full"
                    style={{ width: `${Math.max(10, (r.frecuencia / maxRegla) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RF 041: Bitacora anonimizada reciente */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-extrabold text-[#0b192c] text-base">
              Bitácora anonimizada de conversaciones
            </h2>
            <p className="text-xs text-slate-500">
              Últimas interacciones sin datos personales identificables
            </p>
          </div>
          {bitacora.length > 0 && (
            <span className="text-xs font-semibold text-slate-500">
              Página {paginaActual} de {totalPaginas}
            </span>
          )}
        </div>

        {bitacora.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            Aún no hay conversaciones registradas en la bitácora.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3">Sesión</th>
                  <th className="px-6 py-3">Regla</th>
                  <th className="px-6 py-3">Decisión</th>
                  <th className="px-6 py-3">Resumen consulta</th>
                  <th className="px-6 py-3">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bitacoraVisible.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-mono text-xs text-slate-600">{b.sesion}</td>
                    <td className="px-6 py-3 font-bold text-[#0b192c]">{b.regla_codigo}</td>
                    <td className="px-6 py-3">
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                          BADGE_DECISION[b.decision] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {b.decision}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-700 max-w-md truncate">
                      {b.resumen || "—"}
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {b.creado_en ? new Date(b.creado_en).toLocaleDateString("es-CL") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {bitacora.length > POR_PAGINA && (
          <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-500">
              Mostrando {inicio + 1}–{Math.min(inicio + POR_PAGINA, bitacora.length)} de {bitacora.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={paginaActual <= 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-sm transition"
              >
                ← Anterior
              </button>
              <button
                type="button"
                disabled={paginaActual >= totalPaginas}
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-sm transition"
              >
                Siguiente →
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
