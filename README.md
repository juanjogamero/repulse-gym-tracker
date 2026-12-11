# REPULSE | Gym Tracker

Beta de evaluación v0.7. Plataforma gratuita de gestión y seguimiento de entrenamientos de gimnasio en español. Rutinas ilimitadas, biblioteca ilustrada, estadísticas avanzadas y PWA.

## Estado
Candidato estático de la v0.7. No es una versión estable. Pendiente validar IndexedDB real, copias restaurables, instalación, offline, accesibilidad y revisión técnica de ejercicios. No sincroniza entre dispositivos. No incluir datos personales, fotografías, backups o credenciales en Git.

## Uso local
Servir los archivos desde un servidor HTTP local (por ejemplo, `python -m http.server 8000`). El service worker del candidato se registra en HTTPS; verificar instalación en GitHub Pages.

## Despliegue
GitHub Pages, rama main. Consultar Actions y Settings > Pages para comprobar publicación. Mantener el origen de la aplicación para conservar los registros del navegador. Antes de actualizar, exportar una copia privada.
