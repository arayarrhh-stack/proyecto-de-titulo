import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  crearProducto,
  actualizarProducto,
  obtenerProductoPorId,
  listarCategorias,
  marcarImagenPrincipal,
  eliminarImagen,
} from "../../services/catalogo";

const CLAVE_CATEGORIAS = "acomse_categorias_portada";

const CATEGORIAS_DEFECTO = [
  { id: "1", nombre: "Guantes dieléctricos", imagen: "/img/portada/cat-1.png" },
  { id: "2", nombre: "Calzado dieléctrico", imagen: "/img/portada/cat-2.png" },
  { id: "3", nombre: "Cascos y protección facial", imagen: "/img/portada/cat-3.png" },
  { id: "4", nombre: "Ropa de protección", imagen: "/img/portada/cat-4.png" },
  { id: "5", nombre: "Herramientas aisladas", imagen: "/img/portada/cat-5.png" },
  { id: "6", nombre: "Instrumentos de medición", imagen: "/img/portada/cat-6.png" },
];

const TALLAS_CHILENAS = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];
const TALLAS_CALZADO = Array.from({ length: 19 }, (_, i) => String(34 + i));
const TALLAS_STANDAR = ["STANDAR"];

const COLORES_DISPONIBLES = [
  { nombre: "Negro", hex: "#111827" },
  { nombre: "Blanco", hex: "#ffffff" },
  { nombre: "Rojo", hex: "#dc2626" },
  { nombre: "Amarillo", hex: "#facc15" },
  { nombre: "Azul", hex: "#2563eb" },
  { nombre: "Naranja", hex: "#f97316" },
  { nombre: "Verde", hex: "#16a34a" },
  { nombre: "Beige", hex: "#d6c5a7" },
  { nombre: "Gris", hex: "#6b7280" },
  { nombre: "Café", hex: "#78350f" },
  { nombre: "Celeste", hex: "#38bdf8" },
];

function leerCategoriasLocales() {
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

function dividirSku(codigo = "") {
  const limpio = String(codigo || "").trim().toUpperCase();
  if (!limpio) return { letras: "", numero: "" };
  if (limpio.includes("-")) {
    const [parteLetras, ...resto] = limpio.split("-");
    return {
      letras: parteLetras.replace(/[^A-Z]/g, "").slice(0, 3),
      numero: resto.join("").replace(/\D/g, "").slice(0, 6),
    };
  }
  const match = limpio.match(/^([A-Z]{1,3})(\d*)/);
  return {
    letras: match ? match[1] : "",
    numero: match ? match[2].slice(0, 6) : "",
  };
}

function SelectorVariantes({ tallas, setTallas, colores, setColores }) {
  const [pestana, setPestana] = useState("ropa");

  function alternarTalla(talla) {
    setTallas((prev) =>
      prev.includes(talla) ? prev.filter((v) => v !== talla) : [...prev, talla]
    );
  }

  function alternarColor(color) {
    setColores((prev) =>
      prev.includes(color) ? prev.filter((v) => v !== color) : [...prev, color]
    );
  }

  const cantRopa = tallas.filter((t) => TALLAS_CHILENAS.includes(t)).length;
  const cantCalzado = tallas.filter((t) => TALLAS_CALZADO.includes(t)).length;
  const cantStandar = tallas.filter((t) => TALLAS_STANDAR.includes(t)).length;
  const cantColores = colores.length;

  const tabs = [
    { id: "ropa", etiqueta: "Tallas ropa / guantes", cuenta: cantRopa },
    { id: "calzado", etiqueta: "Tallas calzado (34–52)", cuenta: cantCalzado },
    { id: "standar", etiqueta: "Standar", cuenta: cantStandar },
    { id: "colores", etiqueta: "Colores", cuenta: cantColores },
  ];

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/60">
      <div className="flex flex-wrap border-b border-slate-200 bg-white">
        {tabs.map((tab) => {
          const activa = pestana === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPestana(tab.id)}
              className={`flex-1 min-w-[140px] px-3 py-2.5 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition ${
                activa
                  ? "border-[#0b192c] text-[#0b192c] bg-slate-50/80"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              <span>{tab.etiqueta}</span>
              {tab.cuenta > 0 && (
                <span className="bg-[#0b192c] text-[#facc15] text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                  {tab.cuenta}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="p-4">
        {pestana === "ropa" && (
          <div className="flex flex-wrap gap-1.5" translate="no">
            {TALLAS_CHILENAS.map((t) => {
              const activa = tallas.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  translate="no"
                  onClick={() => alternarTalla(t)}
                  className={`notranslate px-3 py-1.5 rounded-lg text-xs font-extrabold border transition ${
                    activa
                      ? "bg-[#0b192c] text-[#facc15] border-[#0b192c]"
                      : "bg-white text-slate-700 border-slate-300 hover:border-[#0b192c]"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        )}

        {pestana === "calzado" && (
          <div className="flex flex-wrap gap-1.5" translate="no">
            {TALLAS_CALZADO.map((t) => {
              const activa = tallas.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  translate="no"
                  onClick={() => alternarTalla(t)}
                  className={`notranslate w-11 py-1.5 rounded-lg text-xs font-extrabold border transition ${
                    activa
                      ? "bg-[#0b192c] text-[#facc15] border-[#0b192c]"
                      : "bg-white text-slate-700 border-slate-300 hover:border-[#0b192c]"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        )}

        {pestana === "standar" && (
          <div className="flex flex-wrap gap-1.5" translate="no">
            {TALLAS_STANDAR.map((t) => {
              const activa = tallas.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  translate="no"
                  onClick={() => alternarTalla(t)}
                  className={`notranslate px-4 py-1.5 rounded-lg text-xs font-extrabold border transition ${
                    activa
                      ? "bg-[#0b192c] text-[#facc15] border-[#0b192c]"
                      : "bg-white text-slate-700 border-slate-300 hover:border-[#0b192c]"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        )}

        {pestana === "colores" && (
          <div className="flex flex-wrap gap-1.5">
            {COLORES_DISPONIBLES.map((c) => {
              const activo = colores.includes(c.nombre);
              return (
                <button
                  key={c.nombre}
                  type="button"
                  onClick={() => alternarColor(c.nombre)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                    activo
                      ? "bg-[#0b192c] text-[#facc15] border-[#0b192c]"
                      : "bg-white text-slate-700 border-slate-300 hover:border-[#0b192c]"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.nombre}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function NuevoProducto() {
  const { id } = useParams();
  const modoEdicion = Boolean(id);
  const navigate = useNavigate();

  const [categorias, setCategorias] = useState(leerCategoriasLocales);

  const [skuLetras, setSkuLetras] = useState("");
  const [skuNumero, setSkuNumero] = useState("");
  const [nombre, setNombre] = useState("");
  const [categoriaId, setCategoriaId] = useState(() => leerCategoriasLocales()[0]?.id || "1");
  const [descripcion, setDescripcion] = useState("");
  const [claseDielectrica, setClaseDielectrica] = useState("0");
  const [tensionMaxUso, setTensionMaxUso] = useState("");
  const [tallas, setTallas] = useState([]);
  const [colores, setColores] = useState([]);
  const [fotos, setFotos] = useState([]);
  const [imagenesActuales, setImagenesActuales] = useState([]);
  const [ficha, setFicha] = useState(null);
  const [imagenActual, setImagenActual] = useState(null);
  const [fichaActual, setFichaActual] = useState(null);

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [guardado, setGuardado] = useState(false);

  const previas = useMemo(() => fotos.map((f) => URL.createObjectURL(f)), [fotos]);
  useEffect(() => () => previas.forEach((u) => URL.revokeObjectURL(u)), [previas]);

  const inputFichaRef = useRef(null);

  // Sincroniza categorías locales con las del backend si existen
  useEffect(() => {
    listarCategorias()
      .then((remotas) => {
        if (!Array.isArray(remotas) || remotas.length === 0) return;
        const normalizadas = remotas.map((r) => ({
          id: String(r.id),
          nombre: r.nombre,
          imagen: r.imagen || "/img/portada/cat-1.png",
        }));
        setCategorias(normalizadas);
        setCategoriaId((actual) => {
          const existe = normalizadas.some((c) => String(c.id) === String(actual));
          return existe ? String(actual) : String(normalizadas[0].id);
        });
      })
      .catch(() => {});
  }, []);

  // En modo edición, carga los datos actuales del producto
  useEffect(() => {
    if (!modoEdicion) return;
    obtenerProductoPorId(id).then((prod) => {
      if (!prod) {
        setError("No se encontró el producto solicitado.");
        return;
      }
      const { letras, numero } = dividirSku(prod.codigo);
      setSkuLetras(letras);
      setSkuNumero(numero);
      setNombre((prod.nombre || "").toUpperCase());
      setCategoriaId(String(prod.categoriaId || "1"));
      setDescripcion(prod.ficha?.descripcion || "");
      setClaseDielectrica(prod.ficha?.claseDielectrica || "0");
      setTensionMaxUso(
        prod.ficha?.tensionMaxUso != null ? String(Math.abs(prod.ficha.tensionMaxUso)) : ""
      );
      setTallas(Array.isArray(prod.tallas) ? prod.tallas : []);
      setColores(Array.isArray(prod.colores) ? prod.colores : []);
      setImagenesActuales(prod.imagenes || []);
      setImagenActual(prod.imagenes?.length ? null : prod.imagen || null);
      setFichaActual(prod.fichaImagen || null);
    });
  }, [id, modoEdicion]);

  const MAX_FOTOS = 8;

  function agregarFotos(e) {
    const nuevas = Array.from(e.target.files || []);
    e.target.value = "";
    const espacio = MAX_FOTOS - imagenesActuales.length - fotos.length;
    if (nuevas.length > espacio) {
      setError(`Un producto admite hasta ${MAX_FOTOS} fotografías.`);
    }
    setFotos((prev) => [...prev, ...nuevas.slice(0, Math.max(0, espacio))]);
  }

  function quitarPendiente(indice) {
    setFotos((prev) => prev.filter((_, i) => i !== indice));
  }

  async function hacerPrincipal(imagenId) {
    try {
      setImagenesActuales(await marcarImagenPrincipal(id, imagenId));
    } catch (err) {
      setError(err.message);
    }
  }

  async function borrarImagen(imagenId) {
    if (!window.confirm("¿Eliminar esta fotografía?")) return;
    try {
      setImagenesActuales(await eliminarImagen(id, imagenId));
    } catch (err) {
      setError(err.message);
    }
  }

  function quitarFicha() {
    setFicha(null);
    if (inputFichaRef.current) inputFichaRef.current.value = "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const letrasLimpias = skuLetras.trim().toUpperCase();
    const numeroLimpio = skuNumero.trim();

    if (!letrasLimpias || !numeroLimpio) {
      setError("Completa las letras (m\u00e1x. 3) y el n\u00famero del c\u00f3digo SKU.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (!nombre.trim()) {
      setError("Ingresa el nombre del producto.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (!descripcion.trim()) {
      setError("Ingresa la descripci\u00f3n t\u00e9cnica del producto.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const totalFotos = imagenesActuales.length + fotos.length + (imagenActual ? 1 : 0);
    if (totalFotos === 0) {
      setError("Agrega al menos una fotograf\u00eda del producto.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setEnviando(true);

    try {
      const catObj = categorias.find((c) => String(c.id) === String(categoriaId));
      const payload = {
        codigo: `${letrasLimpias}-${numeroLimpio}`,
        nombre: nombre.trim().toUpperCase(),
        categoriaId,
        categoriaNombre: catObj ? catObj.nombre : "Guantes dieléctricos",
        descripcion,
        claseDielectrica,
        tensionMaxUso: tensionMaxUso ? Math.abs(Number(tensionMaxUso)) : "",
        tallasTexto: tallas.join(", "),
        coloresTexto: colores.join(", "),
        fotos,
        ficha,
      };

      if (modoEdicion) {
        const resultado = await actualizarProducto(id, payload);
        if (resultado.errorFotos) {
          setError(`Los datos se guardaron, pero las fotos no se subieron: ${resultado.errorFotos}`);
          return;
        }
        navigate("/admin/productos");
        return;
      } else {
        const resultado = await crearProducto(payload);
        setGuardado(true);
        if (resultado.errorFotos) {
          setError(
            `El producto se creó, pero las fotos no se subieron: ${resultado.errorFotos}. Edítalo para subirlas de nuevo.`
          );
        }
        setSkuLetras("");
        setSkuNumero("");
        setNombre("");
        setDescripcion("");
        setTensionMaxUso("");
        setTallas([]);
        setColores([]);
        setFotos([]);
        quitarFicha();
      }
    } catch (err) {
      const raw = err?.message || "";
      const esDuplicado = /already exists|unique|ya existe|duplicad/i.test(raw);
      const mensajeFinal = esDuplicado
        ? `Ya existe un producto registrado con el c\u00f3digo SKU ${letrasLimpias}-${numeroLimpio}.`
        : raw || "No se pudo guardar el producto.";
      setError(mensajeFinal);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setEnviando(false);
    }
  }

  const campo =
    "w-full border border-slate-300 rounded-lg px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#facc15]";

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center bg-slate-50 p-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white border border-slate-200 p-8 rounded-2xl shadow-sm w-full max-w-2xl space-y-5"
      >
        <div>
          <h1 className="text-2xl font-extrabold text-[#0b192c] text-center">
            {modoEdicion ? "Editar producto del catálogo" : "Agregar producto al catálogo"}
          </h1>
          <div className="h-1 w-14 bg-[#facc15] mx-auto mt-1.5 rounded"></div>
        </div>

        {guardado && (
          <div className="bg-green-50 border border-green-300 text-green-900 rounded-xl p-4 text-sm text-center space-y-2">
            <p className="font-bold">
              {"\u{2713}"} ¡Producto guardado y publicado en el catálogo!
            </p>
            <div className="flex justify-center gap-4 text-xs font-bold pt-1">
              <button
                type="button"
                onClick={() => setGuardado(false)}
                className="underline hover:text-green-950"
              >
                Agregar otro producto
              </button>
              <button
                type="button"
                onClick={() => navigate("/admin/productos")}
                className="bg-green-700 text-white px-4 py-1.5 rounded-full hover:bg-green-800 transition"
              >
                Ver en gestión de productos {"\u{2192}"}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm text-center">
            {error}
          </div>
        )}

        {/* SKU dividido en dos celdas (máx. 3 letras + guion automático + código) y Nombre en mayúsculas */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Código SKU
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={skuLetras}
                onChange={(e) =>
                  setSkuLetras(e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 3))
                }
                maxLength={3}
                className={`${campo} uppercase text-center font-bold tracking-wider`}
                placeholder="ABC"
                aria-label="Letras del SKU"
                required
              />
              <span className="text-slate-400 font-extrabold select-none">-</span>
              <input
                type="text"
                inputMode="numeric"
                value={skuNumero}
                onChange={(e) =>
                  setSkuNumero(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className={`${campo} text-center font-bold`}
                placeholder="001"
                aria-label="Número del SKU"
                required
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Nombre del producto
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value.toUpperCase())}
              className={`${campo} uppercase`}
              placeholder="EJ: GUANTES DIELÉCTRICOS CLASE 0"
              required
            />
          </div>
        </div>

        {/* Categoría, Clase dieléctrica y Tensión */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Categoría
            </label>
            <select
              value={categoriaId}
              onChange={(e) => setCategoriaId(e.target.value)}
              className={campo}
            >
              {categorias.map((c, i) => (
                <option key={`${c.id}-${i}`} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Clase dieléctrica
            </label>
            <select
              value={claseDielectrica}
              onChange={(e) => setClaseDielectrica(e.target.value)}
              className={campo}
            >
              <option value="00">Clase 00 (500 V)</option>
              <option value="0">Clase 0 (1.000 V)</option>
              <option value="1">Clase 1 (7.500 V)</option>
              <option value="2">Clase 2 (17.000 V)</option>
              <option value="3">Clase 3 (26.500 V)</option>
              <option value="4">Clase 4 (36.000 V)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Tensión máx. uso (V)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={tensionMaxUso}
              onKeyDown={(e) => {
                if (["-", "+", "e", "E", ".", ","].includes(e.key)) e.preventDefault();
              }}
              onChange={(e) => {
                const soloDigitos = e.target.value.replace(/\D/g, "");
                setTensionMaxUso(soloDigitos);
              }}
              className={campo}
              placeholder="Ej: 1000"
            />
          </div>
        </div>

        {/* Pestañas ordenadas para Tallas (ropa/guantes + calzado 34–52) y Colores */}
        <SelectorVariantes
          tallas={tallas}
          setTallas={setTallas}
          colores={colores}
          setColores={setColores}
        />

        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">
            Descripción técnica
          </label>
          <input
            type="text"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            className={campo}
            placeholder="Ej: Protección eléctrica certificada bajo norma IEC 60903."
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">
            Fotografías del producto (hasta 8, JPG, PNG o WebP de máx. 5 MB)
          </label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={agregarFotos}
            className="w-full text-xs text-slate-600"
          />

          {(imagenesActuales.length > 0 || fotos.length > 0 || imagenActual) && (
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {imagenesActuales.map((img) => (
                <div key={img.id} className="relative border border-slate-200 rounded-xl p-2 bg-slate-50">
                  {img.principal && (
                    <span className="absolute top-1.5 left-1.5 bg-[#facc15] text-[#0b192c] text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                      Principal
                    </span>
                  )}
                  <img src={img.url} alt="Fotografía del producto" className="w-full h-24 object-contain" />
                  <div className="flex justify-between mt-1.5 text-[11px] font-bold">
                    {!img.principal ? (
                      <button type="button" onClick={() => hacerPrincipal(img.id)} className="text-blue-700 hover:underline">
                        Hacer principal
                      </button>
                    ) : (
                      <span />
                    )}
                    <button type="button" onClick={() => borrarImagen(img.id)} className="text-red-600 hover:underline">
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}

              {fotos.map((f, i) => (
                <div key={`${f.name}-${i}`} className="relative border border-dashed border-slate-300 rounded-xl p-2 bg-white">
                  <span className="absolute top-1.5 left-1.5 bg-slate-200 text-slate-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                    Nueva
                  </span>
                  <img src={previas[i]} alt={f.name} className="w-full h-24 object-contain" />
                  <button
                    type="button"
                    onClick={() => quitarPendiente(i)}
                    className="mt-1.5 text-[11px] font-bold text-red-600 hover:underline"
                  >
                    Quitar
                  </button>
                </div>
              ))}

              {imagenesActuales.length === 0 && imagenActual && (
                <div className="border border-slate-200 rounded-xl p-2 bg-slate-50">
                  <img src={imagenActual} alt="Foto anterior" className="w-full h-24 object-contain" />
                  <p className="mt-1.5 text-[10px] text-slate-500">
                    Foto anterior, solo visible en este navegador. Súbela de nuevo para que se vea en todos.
                  </p>
                </div>
              )}
            </div>
          )}
          <p className="text-[11px] text-slate-500 mt-2">
            La primera fotografía que subas queda como principal; puedes cambiarla después.
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">
            Ficha técnica (imagen) {modoEdicion && "(opcional)"}
          </label>
          <input
            ref={inputFichaRef}
            type="file"
            accept="image/*"
            onChange={(e) => setFicha(e.target.files[0] || null)}
            className="w-full text-xs text-slate-600"
            required={!modoEdicion && !fichaActual}
          />
          {(ficha || fichaActual) && (
            <div className="mt-2">
              <img
                src={ficha ? URL.createObjectURL(ficha) : fichaActual}
                alt="Vista previa de la ficha técnica"
                className="w-full h-36 object-contain bg-slate-50 rounded-xl border border-slate-200 p-2"
              />
              {ficha && (
                <button
                  type="button"
                  onClick={quitarFicha}
                  className="mt-1 text-xs text-red-600 hover:text-red-800 font-bold underline"
                >
                  Restaurar ficha anterior
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          {modoEdicion && (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-1/3 border border-slate-300 text-slate-700 font-bold py-3 rounded-full hover:bg-slate-100 transition text-sm"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            disabled={enviando}
            className="flex-1 bg-[#facc15] hover:bg-yellow-300 text-[#0b192c] font-extrabold py-3 rounded-full shadow-sm transition disabled:opacity-50 text-sm"
          >
            {enviando
              ? "Guardando cambios…"
              : modoEdicion
              ? "Guardar cambios del producto"
              : "Guardar producto"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default NuevoProducto;
