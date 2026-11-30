import { useState } from "react";
import { Link } from "react-router-dom";

const CLAVE_CATEGORIAS = "acomse_categorias_portada";

const CATEGORIAS_DEFECTO = [
  { id: "1", nombre: "Guantes dieléctricos", imagen: "/img/portada/cat-1.png" },
  { id: "2", nombre: "Calzado dieléctrico", imagen: "/img/portada/cat-2.png" },
  { id: "3", nombre: "Cascos y protección facial", imagen: "/img/portada/cat-3.png" },
  { id: "4", nombre: "Ropa de protección", imagen: "/img/portada/cat-4.png" },
  { id: "5", nombre: "Herramientas aisladas", imagen: "/img/portada/cat-5.png" },
  { id: "6", nombre: "Instrumentos de medición", imagen: "/img/portada/cat-6.png" },
];

function leerCategorias() {
  try {
    const raw = localStorage.getItem(CLAVE_CATEGORIAS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // usa defecto
  }
  return CATEGORIAS_DEFECTO;
}

export default function SeccionCategorias() {
  const [categorias] = useState(leerCategorias);

  return (
    <section id="categorias" className="max-w-[1500px] mx-auto px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-[#0b192c]">
            Nuestras Categorías
          </h2>
          <div className="h-1 w-14 bg-[#facc15] mt-1 rounded"></div>
        </div>
      </div>

            <div className="flex flex-wrap justify-center gap-5">
        {categorias.map((c, i) => (
          <Link
            key={`${c.id}-${i}`}
            to={`/catalogo?categoria=${encodeURIComponent(c.id)}`}
            className="group w-[calc(50%-0.625rem)] sm:w-[calc(33.333%-0.85rem)] lg:w-[calc(25%-0.95rem)] bg-white border border-slate-200/80 hover:border-[#facc15] rounded-2xl p-4 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col items-center text-center gap-3"
          >
            <div className="w-full h-32 bg-slate-50 group-hover:bg-amber-50/40 rounded-xl p-3 flex items-center justify-center overflow-hidden transition">
              <img
                src={c.imagen || "/img/portada/cat-1.png"}
                alt={c.nombre}
                className="max-h-full max-w-full object-contain group-hover:scale-105 transition duration-200"
              />
            </div>
            <p className="text-sm font-bold text-[#0b192c] leading-snug capitalize group-hover:text-blue-900 transition">
              {c.nombre}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}

