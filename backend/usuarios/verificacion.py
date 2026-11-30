from html import escape
"""Activación de cuenta por correo con enlace firmado y de vigencia limitada (HU-02, RF-02)."""
import os

from django.contrib.auth import get_user_model
from django.core import signing

from utils.email_service import enviar_correo_transaccional

SAL = "acomse-verificacion-correo"
VIGENCIA_SEGUNDOS = 48 * 60 * 60  # el enlace caduca a las 48 horas (HU-02)


def generar_token(usuario):
    return signing.dumps({"uid": usuario.pk, "email": usuario.email}, salt=SAL)


def usuario_desde_token(token):
    """Devuelve el usuario del enlace o lanza ValueError con un mensaje para mostrar."""
    try:
        datos = signing.loads(str(token), salt=SAL, max_age=VIGENCIA_SEGUNDOS)
    except signing.SignatureExpired:
        raise ValueError("El enlace de activación venció. Solicita uno nuevo.")
    except signing.BadSignature:
        raise ValueError("El enlace de activación no es válido.")

    usuario = (
        get_user_model()
        .objects.filter(pk=datos.get("uid"), email=datos.get("email"))
        .first()
    )
    if usuario is None:
        raise ValueError("El enlace de activación no es válido.")
    return usuario


def enviar_correo_verificacion(usuario):
    """Envía el enlace de activación en formato HTML profesional y texto plano."""
    frontend = os.environ.get("ACOMSE_FRONTEND_URL", "http://localhost:5173").rstrip("/")
    enlace = f"{frontend}/verificar-correo?token={generar_token(usuario)}"
    nombre = (usuario.first_name or "cliente").strip().title()
    nombre_html = escape(nombre)
    enlace_html = escape(enlace)

    contenido_texto = (
        f"Hola {nombre},\n\n"
        "Bienvenido a ACOMSE SpA - Soluciones en Seguridad Industrial.\n"
        "Para activar tu cuenta e ingresar a la plataforma, abre el siguiente enlace (v\u00e1lido por 48 horas):\n"
        f"{enlace}\n\n"
        "Si no creaste esta cuenta, puedes ignorar este correo de forma segura.\n\n"
        "Saludos,\nEquipo ACOMSE SpA"
    )

    contenido_html = f"""<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0; padding:0; background-color:#f3f4f6; font-family:Arial, Helvetica, sans-serif; color:#1f2937;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px; width:100%; background-color:#ffffff; border-radius:10px; overflow:hidden; border:1px solid #e5e7eb;">
          <tr>
            <td style="background-color:#0f172a; padding:24px 32px; border-bottom:4px solid #facc15;">
              <div style="font-size:22px; font-weight:bold; color:#ffffff; letter-spacing:1px;">ACOMSE</div>
              <div style="font-size:12px; color:#cbd5e1; margin-top:4px;">Soluciones en Seguridad Industrial</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h2 style="margin:0 0 16px 0; font-size:20px; color:#0f172a;">Hola, {nombre_html}</h2>
              <p style="margin:0 0 16px 0; font-size:15px; line-height:1.6; color:#374151;">
                Gracias por registrarte en la plataforma B2B de <strong>ACOMSE SpA</strong>. Para completar tu registro y comenzar a solicitar cotizaciones de equipamiento de protecci&oacute;n personal, activa tu cuenta haciendo clic en el siguiente bot&oacute;n:
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:28px 0;">
                <tr>
                  <td align="center" style="border-radius:6px; background-color:#facc15;">
                    <a href="{enlace_html}" target="_blank" style="display:inline-block; padding:14px 28px; font-size:15px; font-weight:bold; color:#0f172a; text-decoration:none; border-radius:6px;">
                      Activar mi cuenta
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 20px 0; font-size:13px; color:#6b7280;">
                Este enlace tiene una vigencia de <strong>48 horas</strong>.
              </p>
              <hr style="border:none; border-top:1px solid #e5e7eb; margin:24px 0;">
              <p style="margin:0; font-size:12px; color:#9ca3af;">
                Si no solicitaste la creaci&oacute;n de esta cuenta, puedes ignorar este mensaje de forma segura.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc; padding:16px 32px; text-align:center; font-size:12px; color:#64748b; border-top:1px solid #e5e7eb;">
              &copy; 2026 ACOMSE SpA &middot; Correo autom&aacute;tico, por favor no responder a esta direcci&oacute;n.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

    resultado = enviar_correo_transaccional(
        destinatario_email=usuario.email,
        asunto="Activa tu cuenta en ACOMSE",
        contenido_texto=contenido_texto,
        contenido_html=contenido_html,
        tipo_notificacion="verificacion_correo",
    )
    if not os.environ.get("BREVO_API_KEY"):
        print(f"[ACOMSE] Enlace de activación para {usuario.email}: {enlace}")
    return resultado
