from django.contrib import admin
from .models import EmpresaCliente, Usuario


@admin.register(Usuario)
class UsuarioAdmin(admin.ModelAdmin):
    list_display = ("id", "email", "rol", "correo_verificado", "is_active")
    search_fields = ("email",)


@admin.register(EmpresaCliente)
class EmpresaClienteAdmin(admin.ModelAdmin):
    list_display = ("id", "rut", "razon_social", "telefono", "creado_en")
    search_fields = ("rut", "razon_social")