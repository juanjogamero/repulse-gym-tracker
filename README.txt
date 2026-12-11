REPULSE v0.7 — candidato estático PWA (NO producción validada)

Extraer en la raíz de un sitio HTTPS con GitHub Pages o alojamiento estático. No subir copias JSON ni datos de usuario al repositorio público. La instalación y el service worker necesitan una URL HTTPS; el HTML independiente no es una PWA. Primera carga con conexión, luego comprobar modo offline, cierre y recuperación. Verificar IndexedDB, backups, actualización y enlaces entre dispositivos antes de publicar estable. Las copias JSON contienen datos personales: guardar de forma privada. La versión local no sincroniza ni asegura recuperación si se borran datos del navegador.

Al actualizar, cambiar la versión de caché del service worker; cerrar otras pestañas para activar el nuevo worker. No borrar IndexedDB en migraciones.
