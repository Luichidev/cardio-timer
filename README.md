# 💪 CardioTimer

> Un temporizador interactivo para ejercicios cardiovasculares, construido con Astro y diseñado para mantener tus sesiones de entrenamiento organizadas y emocionantes.

![Astro](https://img.shields.io/badge/Astro-FF5D01?style=flat-square&logo=astro&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Status](https://img.shields.io/badge/Status-En%20Desarrollo-yellow?style=flat-square)

---

## ✨ Características

- 🎯 **Temporizador Intuitivo** - Interfaz limpia y fácil de usar para tus entrenamientos
- 🔐 **Sistema de Administración** - Panel de control seguro para gestionar ejercicios
- ⚡ **Súper Rápido** - Construido con Astro para máximo rendimiento
- 📱 **Responsive** - Funciona perfectamente en cualquier dispositivo
- 🎮 **Interactivo** - Experiencia de usuario fluida y dinámica
- 💾 **Gestión de Estado** - Sistema de almacenamiento persistente para tus datos
- 🗂️ **Varias rutinas** - Crea y administra rutinas independientes desde tu cuenta

---

## 🚀 Inicio Rápido

### Requisitos Previos

- Node.js 18+ o superior
- pnpm (recomendado) o npm

### Instalación

1. **Clona o descarga el proyecto**
   ```bash
   cd cardio-exercise-timer
   ```

2. **Instala las dependencias**
   ```bash
   pnpm install
   # o
   npm install
   ```

3. **Inicia el servidor de desarrollo**
   ```bash
   pnpm dev
   # o
   npm run dev
   ```

4. **¡Listo!** 🎉
   - Abre [http://localhost:3000](http://localhost:3000)
   - Accede al panel de administración en `/admin`
   - Comienza tu sesión de entrenamiento en `/play`

---

## 📦 Scripts Disponibles

```bash
# Desarrollo - Inicia servidor con hot reload
pnpm dev

# Producción - Compila el proyecto
pnpm build

# Preview - Vista previa del build de producción
pnpm preview

# Astro CLI - Acceso directo a comandos de Astro
pnpm astro
```

---

## 📁 Estructura del Proyecto

```
cardio-exercise-timer/
├── src/
│   ├── layouts/
│   │   └── Base.astro           # Layout principal
│   ├── pages/
│   │   ├── index.astro          # Página de inicio
│   │   ├── admin.astro          # Panel de administración
│   │   └── play.astro           # Área de ejercicio
│   ├── scripts/
│   │   └── store.js             # Gestión de estado
│   └── styles/
│       └── global.css           # Estilos globales
├── public/                       # Archivos estáticos
├── astro.config.mjs             # Configuración de Astro
├── components.json              # Configuración de componentes
├── package.json                 # Dependencias del proyecto
└── tsconfig.json                # Configuración de TypeScript
```

---

## 🎮 Uso

### Página Principal
La landing page te da acceso rápido a todas las funciones de la aplicación.

### Panel de Administración
- **URL**: `/admin`
- **Acceso**: Sistema de login seguro
- **Funcionalidades**: 
  - Crear, seleccionar y eliminar rutinas
  - Crear nuevos ejercicios
  - Configurar duraciones y descansos
  - Gestionar rutinas de entrenamiento

### Área de Juego
- **URL**: `/play`
- **Características**:
  - Temporizador interactivo
  - Contador de series
  - Retroalimentación visual
  - Control de ritmo personalizado

---

## 🛠️ Tecnologías

- **[Astro](https://astro.build/)** - Framework moderno y rápido
- **JavaScript/HTML/CSS** - Tecnologías web estándar
- **TypeScript** - Tipado opcional para mayor confiabilidad

---

## 📝 Notas de Desarrollo

- El puerto por defecto es **3000**
- Se utiliza **pnpm** como gestor de paquetes (opcional pero recomendado)
- El proyecto incluye un sistema de almacenamiento en `store.js`

---

## 🤝 Contribuciones

¡Las contribuciones son bienvenidas! Si tienes ideas para mejorar CardioTimer:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo LICENSE para más detalles.

---

## 💡 Próximas Mejoras

- [ ] Integración con base de datos
- [ ] Sistema de usuarios múltiples
- [ ] Estadísticas y análisis
- [ ] Exportar datos de entrenamientos
- [ ] Temas personalizables
- [ ] Soporte para aplicación móvil

---

## 📞 Soporte

Si tienes dudas o encuentras problemas, abre un issue en el repositorio.

---

**Hecho con 💪 y ☕ para mejorar tus entrenamientos**
