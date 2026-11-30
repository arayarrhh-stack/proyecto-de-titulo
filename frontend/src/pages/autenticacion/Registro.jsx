import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatearRut, validarRut } from "../../utils/rut";
import { registrarCuenta } from "../../services/auth";

const campoBase =
  "w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 transition";
const campoNormal = `${campoBase} border-slate-300 focus:ring-blue-500`;
const campoError = `${campoBase} border-red-500 focus:ring-red-400 bg-red-50/30`;
const etiqueta = "block text-sm font-medium text-slate-600 mb-1";

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
const REGEX_SOLO_LETRAS = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/;

// Nombre del campo en el servidor -> nombre del campo en este formulario
const CAMPOS_SERVIDOR = {
  rut_empresa: "rut",
  razon_social: "razonSocial",
  nombre_contacto: "nombre",
  cargo: "cargo",
  correo: "email",
  telefono: "telefono",
  password: "password",
  acepta_politica: "politica",
};

function limpiarSoloLetras(valor) {
  return valor.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, "");
}

function limpiarTelefono(valor) {
  // Permite un '+' opcional al inicio, dígitos y espacios; bloquea cualquier letra o símbolo
  return valor.replace(/(?!^\+)[^\d\s]/g, "");
}

function evaluarPassword(pwd) {
  return {
    largo: pwd.length >= 8,
    mayuscula: /[A-Z]/.test(pwd),
    minuscula: /[a-z]/.test(pwd),
    numero: /[0-9]/.test(pwd),
    especial: /[^A-Za-z0-9\s]/.test(pwd),
  };
}

function MensajeError({ texto }) {
  return texto ? <p className="text-xs font-medium text-red-600 mt-1">{texto}</p> : null;
}

function interpretarErrorServidor(err) {
  const campos = {};
  let general = "";
  const datos = err.detalle;

  if (datos && typeof datos === "object") {
    for (const [clave, valor] of Object.entries(datos)) {
      const texto = Array.isArray(valor) ? valor.join(" ") : String(valor);
      if (CAMPOS_SERVIDOR[clave]) {
        campos[CAMPOS_SERVIDOR[clave]] = texto;
      } else if (clave === "detalle") {
        if (/RUT/.test(texto)) campos.rut = texto;
        else if (/correo/i.test(texto)) campos.email = texto;
        else general = texto;
      } else {
        general = texto;
      }
    }
  }
  if (Object.keys(campos).length === 0 && !general) general = err.message;
  return { campos, general };
}

function Registro() {
  const [tipo, setTipo] = useState("persona");
  const [razonSocial, setRazonSocial] = useState("");
  const [rut, setRut] = useState("");
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [cargo, setCargo] = useState("");
  const [email, setEmail] = useState("");
  const [telefono, setTelefono] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [aceptaPolitica, setAceptaPolitica] = useState(false);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();

  const esEmpresa = tipo === "empresa";
  const reglasPwd = evaluarPassword(password);
  const passwordValida = Object.values(reglasPwd).every(Boolean);

  function limpiarError(clave) {
    if (errores[clave]) {
      setErrores((prev) => ({ ...prev, [clave]: "" }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nuevos = {};

    if (esEmpresa && razonSocial.trim().length < 2) {
      nuevos.razonSocial = "Ingresa una razón social válida (mínimo 2 caracteres).";
    }

    if (!validarRut(rut)) {
      nuevos.rut = "El RUT no es válido. Revisa el número y el dígito verificador.";
    }

    if (nombre.trim().length < 2 || !REGEX_SOLO_LETRAS.test(nombre.trim())) {
      nuevos.nombre = "Ingresa tu nombre (solo letras, mínimo 2 caracteres).";
    }

    if (apellido.trim().length < 2 || !REGEX_SOLO_LETRAS.test(apellido.trim())) {
      nuevos.apellido = "Ingresa tu apellido (solo letras, mínimo 2 caracteres).";
    }

    if (esEmpresa && cargo.trim().length < 2) {
      nuevos.cargo = "Indica tu cargo dentro de la empresa.";
    }

    if (!REGEX_CORREO.test(email.trim())) {
      nuevos.email = "Ingresa un correo electrónico válido (ej: nombre@empresa.cl).";
    }

    const soloDigitos = telefono.replace(/\D/g, "");
    if (soloDigitos.length < 8 || soloDigitos.length > 15) {
      nuevos.telefono = "Ingresa un teléfono válido de 8 a 15 dígitos (solo números).";
    }

    if (!passwordValida) {
      nuevos.password =
        "La contraseña debe cumplir todos los requisitos de seguridad indicados arriba.";
    } else if (password !== confirmPassword) {
      nuevos.confirmPassword = "Las contraseñas no coinciden.";
    }

    if (!aceptaPolitica) {
      nuevos.politica = "Debes aceptar la política de privacidad para registrarte.";
    }

    setErrores(nuevos);
    setErrorGeneral("");
    if (Object.keys(nuevos).length > 0) return;

    setEnviando(true);
    try {
      await registrarCuenta({
        tipo_cliente: tipo,
        razon_social: esEmpresa ? razonSocial.trim() : "",
        rut_empresa: rut,
        nombre_contacto: `${nombre.trim()} ${apellido.trim()}`,
        cargo: esEmpresa ? cargo.trim() : "",
        correo: email.trim(),
        telefono: telefono.trim(),
        password,
        acepta_politica: aceptaPolitica,
      });
      navigate("/verificar-correo", { state: { email: email.trim() } });
    } catch (err) {
      const { campos, general } = interpretarErrorServidor(err);
      setErrores(campos);
      setErrorGeneral(general);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 p-4">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white p-8 rounded-lg shadow w-full max-w-lg space-y-4"
      >
        <h1 className="text-2xl font-bold text-slate-800 text-center">
          Crear cuenta
        </h1>

        <div className="grid grid-cols-2 gap-2">
          {[
            { valor: "persona", texto: "Persona" },
            { valor: "empresa", texto: "Empresa" },
          ].map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              onClick={() => {
                setTipo(opcion.valor);
                setErrores({});
              }}
              className={`py-2 rounded-md text-sm font-medium border transition ${
                tipo === opcion.valor
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
              }`}
            >
              {opcion.texto}
            </button>
          ))}
        </div>

        {esEmpresa && (
          <div>
            <label className={etiqueta}>Razón social</label>
            <input
              type="text"
              value={razonSocial}
              onChange={(e) => {
                setRazonSocial(e.target.value);
                limpiarError("razonSocial");
              }}
              className={errores.razonSocial ? campoError : campoNormal}
              placeholder="Eléctrica del Norte SpA"
            />
            <MensajeError texto={errores.razonSocial} />
          </div>
        )}

        <div>
          <label className={etiqueta}>
            {esEmpresa ? "RUT de la empresa" : "RUT"}
          </label>
          <input
            type="text"
            value={rut}
            onChange={(e) => {
              setRut(formatearRut(e.target.value));
              limpiarError("rut");
            }}
            className={errores.rut ? campoError : campoNormal}
            placeholder={esEmpresa ? "76.123.456-0" : "12.345.678-5"}
            maxLength={12}
          />
          <MensajeError texto={errores.rut} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={etiqueta}>Nombre</label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => {
                setNombre(limpiarSoloLetras(e.target.value));
                limpiarError("nombre");
              }}
              className={errores.nombre ? campoError : campoNormal}
              placeholder="Juan"
            />
            <MensajeError texto={errores.nombre} />
          </div>
          <div>
            <label className={etiqueta}>Apellido</label>
            <input
              type="text"
              value={apellido}
              onChange={(e) => {
                setApellido(limpiarSoloLetras(e.target.value));
                limpiarError("apellido");
              }}
              className={errores.apellido ? campoError : campoNormal}
              placeholder="Pérez"
            />
            <MensajeError texto={errores.apellido} />
          </div>
        </div>

        {esEmpresa && (
          <div>
            <label className={etiqueta}>Cargo</label>
            <input
              type="text"
              value={cargo}
              onChange={(e) => {
                setCargo(limpiarSoloLetras(e.target.value));
                limpiarError("cargo");
              }}
              className={errores.cargo ? campoError : campoNormal}
              placeholder="Jefe de compras"
            />
            <MensajeError texto={errores.cargo} />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={etiqueta}>Correo</label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                limpiarError("email");
              }}
              className={errores.email ? campoError : campoNormal}
              placeholder="correo@ejemplo.com"
            />
            <MensajeError texto={errores.email} />
          </div>
          <div>
            <label className={etiqueta}>Teléfono</label>
            <input
              type="tel"
              inputMode="tel"
              value={telefono}
              onChange={(e) => {
                setTelefono(limpiarTelefono(e.target.value));
                limpiarError("telefono");
              }}
              className={errores.telefono ? campoError : campoNormal}
              placeholder="+56 9 1234 5678"
              maxLength={18}
            />
            <MensajeError texto={errores.telefono} />
          </div>
        </div>

        <div>
          <label className={etiqueta}>Contraseña</label>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              limpiarError("password");
            }}
            className={errores.password ? campoError : campoNormal}
            placeholder="••••••••"
          />
          <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs">
            {[
              { ok: reglasPwd.largo, texto: "Mínimo 8 caracteres" },
              { ok: reglasPwd.mayuscula, texto: "Al menos 1 mayúscula (A-Z)" },
              { ok: reglasPwd.minuscula, texto: "Al menos 1 minúscula (a-z)" },
              { ok: reglasPwd.numero, texto: "Al menos 1 número (0-9)" },
              { ok: reglasPwd.especial, texto: "Al menos 1 símbolo (. , ! @ # $)" },
            ].map((item) => (
              <li
                key={item.texto}
                className={item.ok ? "text-emerald-600 font-medium" : "text-slate-500"}
              >
                {item.ok ? "✓" : "○"} {item.texto}
              </li>
            ))}
          </ul>
          <MensajeError texto={errores.password} />
        </div>

        <div>
          <label className={etiqueta}>Confirmar contraseña</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              limpiarError("confirmPassword");
            }}
            className={errores.confirmPassword ? campoError : campoNormal}
            placeholder="••••••••"
          />
          {confirmPassword && password === confirmPassword && (
            <p className="text-xs font-medium text-emerald-600 mt-1">
              ✓ Las contraseñas coinciden
            </p>
          )}
          <MensajeError texto={errores.confirmPassword} />
        </div>

        <div>
          <label className="flex items-start gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={aceptaPolitica}
              onChange={(e) => {
                setAceptaPolitica(e.target.checked);
                limpiarError("politica");
              }}
              className="mt-1"
            />
            <span>Acepto la política de privacidad de ACOMSE.</span>
          </label>
          <MensajeError texto={errores.politica} />
        </div>

        {errorGeneral && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md p-3">
            {errorGeneral}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="w-full bg-blue-600 text-white font-semibold py-2 rounded-md hover:bg-blue-700 transition disabled:opacity-60"
        >
          {enviando ? "Registrando…" : "Registrarse"}
        </button>

        <p className="text-sm text-slate-500 text-center">
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" className="text-blue-600 font-medium hover:underline">
            Inicia sesión
          </Link>
        </p>
      </form>
    </div>
  );
}

export default Registro;
