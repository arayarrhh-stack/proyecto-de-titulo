import { pedir } from "./api";

export async function consultarAsistente(datos) {
  return pedir("/api/asistente/consultar/", { metodo: "POST", cuerpo: datos });
}

export async function obtenerAnaliticaAsistente() {
  return pedir("/api/analitica/asistente/");
}

export async function obtenerConfiguracionAsistente() {
  return pedir("/api/asistente/configuracion/");
}

export async function guardarConfiguracionAsistente(instrucciones_adicionales) {
  return pedir("/api/asistente/configuracion/", {
    metodo: "PUT",
    cuerpo: { instrucciones_adicionales },
  });
}
