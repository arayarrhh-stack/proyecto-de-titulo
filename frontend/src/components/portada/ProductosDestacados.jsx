import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { listarProductos } from "../../services/catalogo";
import ProductoCard from "../catalogo/ProductoCard";

export default function ProductosDestacados() {
  const [productos, setProductos] = useState([]);
  const [puedeIzq, setPuedeIzq] = useState(false);
  const [puedeDer, setPuedeDer] = useState(false);
  const pistaRef = useRef(null);

  useEffect(() => {
    listarProductos({ destacado: true })
      .then((r) => setProductos(r.productos || []))
      .catch(() => {});
  }, []);

  const usarCarrusel = productos.length > 4;

  function actualizarFlechas() {
    const el = pistaRef.current;
    if (!el) return;
    setPuedeIzq(el.scrollLeft > 4);
    setPuedeDer(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }

  useEffect(() => {
    if (!usarCarrusel) return;
    actualizarFlechas();
    window.addEventListener("resize", actualizarFlechas);
    return () => window.removeEventListener("resize", actualizarFlechas);
  }, [productos, usarCarrusel]);

  useEffect(() => {
    const el = pistaRef.current;
    if (!el || !usarCarrusel) return;

    function manejarRueda(e) {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;

      const enInicio = el.scrollLeft <= 0 && e.deltaY < 0;
      const enFin =
        el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && e.deltaY > 0;

      if (enInicio || enFin) return;

      e.preventDefault();
      el.scrollLeft += e.deltaY;
    }

    el.addEventListener("wheel", manejarRueda, { passive: false });
    return () => el.removeEventListener("wheel", manejarRueda);
  }, [productos, usarCarrusel]);

  if (productos.length === 0) return null;

  function desplazar(direccion) {
    const el = pistaRef.current;
    if (!el) return;
    const distancia = Math.max(el.clientWidth * 0.85, 300);
    el.scrollBy({ left: direccion * distancia, behavior: "smooth" });
  }

  const mostrarFlechas = usarCarrusel && (puedeIzq || puedeDer);

  return (
    <section className="w-full max-w-[1500px] mx-auto px-6 py-12">
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-[#0b192c]">
            Productos Destacados
          </h2>
          <div className="h-1 w-14 bg-[#facc15] mt-1 rounded"></div>
        </div>

        {mostrarFlechas && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => desplazar(-1)}
              disabled={!puedeIzq}
              aria-label="Desplazar destacados a la izquierda"
              className="w-10 h-10 rounded-full border border-slate-300 bg-white hover:bg-[#0b192c] hover:text-[#facc15] hover:border-[#0b192c] text-[#0b192c] font-bold flex items-center justify-center shadow-sm transition disabled:opacity-30 disabled:pointer-events-none"
            >
              {"\u{2190}"}
            </button>
            <button
              type="button"
              onClick={() => desplazar(1)}
              disabled={!puedeDer}
              aria-label="Desplazar destacados a la derecha"
              className="w-10 h-10 rounded-full border border-slate-300 bg-white hover:bg-[#0b192c] hover:text-[#facc15] hover:border-[#0b192c] text-[#0b192c] font-bold flex items-center justify-center shadow-sm transition disabled:opacity-30 disabled:pointer-events-none"
            >
              {"\u{2192}"}
            </button>
          </div>
        )}
      </div>

      {usarCarrusel ? (
        <div
          ref={pistaRef}
          onScroll={actualizarFlechas}
          className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-2 items-start w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {productos.map((p) => (
            <div
              key={p.id}
              className="shrink-0 snap-start w-[85%] sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.125rem)]"
            >
              <ProductoCard producto={p} />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 items-start w-full">
          {productos.map((p) => (
            <ProductoCard key={p.id} producto={p} />
          ))}
        </div>
      )}

      <div className="mt-8 flex justify-center">
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-2 bg-[#0b192c] hover:bg-blue-950 text-[#facc15] font-bold text-sm px-8 py-3 rounded-xl shadow-sm hover:shadow-md transition"
        >
          Ver todos los productos {"\u{2192}"}
        </Link>
      </div>
    </section>
  );
}
