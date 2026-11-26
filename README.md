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

3. **Configura Supabase** siguiendo la sección de abajo.

4. **Inicia el servidor de desarrollo**
   ```bash
   pnpm dev
   # o
   npm run dev
   ```

5. **¡Listo!** 🎉
   - Abre [http://localhost:3000](http://localhost:3000)
   - Crea una cuenta o inicia sesión
   - Gestiona tus rutinas desde `/admin`

### Supabase (Auth + API + base de datos)

La aplicación usa Supabase Auth para las cuentas y el Data API de Supabase para leer y guardar rutinas y ejercicios. Las cuentas se almacenan en Supabase Auth (no se guarda la contraseña en tablas propias); las rutinas apuntan al ID de Auth del propietario. Row Level Security (RLS) limita cada operación a los datos del usuario autenticado.

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard).
2. En **SQL Editor**, crea una consulta, pega el contenido de [`supabase/schema.sql`](./supabase/schema.sql) y pulsa **Run**.
3. En otra consulta, ejecuta [`supabase/admin_and_invites.sql`](./supabase/admin_and_invites.sql). Añade perfiles, invitaciones, administración y protección de usuarios desactivados.
4. En **Authentication → URL Configuration**, configura `http://localhost:3000` como Site URL y añade `http://localhost:3000/reset-password/` a Redirect URLs. Añade también la URL de producción y su ruta `/reset-password/` cuando publiques la aplicación.
5. En **Project Settings → API** copia el Project URL (solo la raíz, por ejemplo `https://<project-ref>.supabase.co`, sin `/rest/v1`) y la clave pública **Publishable** (o la antigua `anon`).
6. Copia `.env.example` a `.env.local` y completa los valores:

   ```env
   PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   PUBLIC_SUPABASE_KEY=tu-clave-publica
   ```

   Reinicia `pnpm dev` después de crear o cambiar variables de entorno.
7. En Supabase Auth, mantén habilitado el registro de usuarios; el control para exigir invitación lo aplica la base de datos. Abre la aplicación y crea tu cuenta inicial con correo y contraseña. El requisito de invitación empieza desactivado. Si Supabase pide confirmar el correo, confírmalo desde el email antes de iniciar sesión.
8. Promueve esa cuenta a administradora desde **SQL Editor**, sustituyendo el correo:

   ```sql
   update public.profiles
   set role = 'admin'
   where lower(email) = lower('tu-correo@ejemplo.com');
   ```

   Cierra sesión y vuelve a entrar. En el panel aparecerá **Administrar usuarios**. Desde ahí podrás activar o desactivar cuentas, crear y revocar invitaciones y activar o desactivar el requisito de invitación.

La clave pública se usa en el navegador; **no** pongas nunca la `service_role` ni una clave `secret` en `.env.local` del frontend. La seguridad de los datos depende de las políticas RLS del esquema. Supabase expone las tablas como endpoints REST bajo `/rest/v1`; el proyecto los consume con `@supabase/supabase-js`. Por ejemplo, con la clave pública y el JWT de la sesión:

```http
GET https://<project-ref>.supabase.co/rest/v1/routines?select=id,name,exercises(id,title,work_seconds,rest_seconds,start_seconds,music,position)
apikey: <clave-publica>
Authorization: Bearer <jwt-del-usuario>
```

Al entrar por primera vez, si hay rutinas locales y la cuenta de Supabase aún no tiene ninguna, el panel permite importarlas. La importación conserva una copia local. Si eliges empezar sin importar, esas rutinas locales no se borran, pero no se sincronizan con Supabase.

No necesitas crear una tabla `users` manualmente: Supabase Auth gestiona las cuentas. El campo `routines.user_id` enlaza cada rutina con `auth.users`, y las políticas RLS protegen tanto las rutinas como sus ejercicios.

El registro puede permanecer abierto o exigir invitación; el administrador cambia esta opción en **Administrar usuarios**. Los códigos duran 7 días, se muestran una sola vez y en la base de datos solo se guarda su hash. La recuperación de contraseña envía un enlace por correo; la ruta `/reset-password/` debe permanecer en Redirect URLs.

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
│   │   ├── manage-users.astro   # Administración de cuentas e invitaciones
│   │   ├── play.astro           # Área de ejercicio
│   │   └── reset-password.astro # Recuperación de contraseña
│   ├── scripts/
│   │   ├── store.js             # Auth y operaciones con Supabase
│   │   └── supabase.js          # Cliente Supabase
│   └── styles/
│       └── global.css           # Estilos globales
├── supabase/
│   ├── schema.sql               # Tablas de rutinas/ejercicios y RLS
│   └── admin_and_invites.sql    # Perfiles, administración e invitaciones
├── public/                       # Archivos estáticos
├── astro.config.mjs             # Configuración de Astro
├── components.json              # Configuración de componentes
├── package.json                 # Dependencias del proyecto
└── tsconfig.json                # Configuración de TypeScript
```

---

## 🎮 Uso

### Página Principal
Permite crear una cuenta e iniciar sesión con Supabase Auth.

### Panel de Administración
- **URL**: `/admin`
- **Acceso**: Cuenta de Supabase Auth
- **Funcionalidades**: 
  - Crear, seleccionar y eliminar rutinas
  - Editar el nombre de una rutina
  - Crear nuevos ejercicios
  - Configurar duraciones y descansos
  - Gestionar rutinas de entrenamiento

### Administración de usuarios
- **URL**: `/manage-users` (solo para la cuenta con rol `admin`)
- Crear y revocar códigos de invitación
- Activar o desactivar el requisito de invitación
- Consultar y activar/desactivar cuentas

### Recuperar contraseña
- **URL**: `/reset-password/` (se abre desde el enlace enviado al correo)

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
- La comunicación con Supabase está centralizada en `src/scripts/store.js`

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
