"""Rutas públicas del módulo de orientación normativa con IA (M6)."""
from django.urls import path

from .views import ConfiguracionAsistenteView, ConsultarOrientadorView

urlpatterns = [
    path("consultar/", ConsultarOrientadorView.as_view(), name="consultar-orientador"),
    path("configuracion/", ConfiguracionAsistenteView.as_view(), name="configuracion-asistente"),
]