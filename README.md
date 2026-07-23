# Academia LMS

LMS avanzado en **React + Vite + Tailwind CSS + Supabase** (conexión directa, sin backend intermedio).

## Funcionalidades

- **3 roles** con enrutado protegido: `admin`, `profesor`, `estudiante`
- **Cursos** organizados en módulos y lecciones (texto + video embed)
- **Progreso por lección** con barra de avance por curso
- **Quizzes** de opción múltiple con % de aprobación e intentos máximos configurables
- **Certificados** emitidos automáticamente por trigger de Postgres al completar
  todas las lecciones y aprobar todas las evaluaciones — descargables en **PDF** (jsPDF)
- **Analytics** (admin): inscritos vs. completaron, tasa de aprobación por quiz,
  inscripciones mensuales (Recharts sobre vistas SQL)
- **Gestión de usuarios** (admin): cambio de rol en línea
- **RLS completo** en las 11 tablas

## Puesta en marcha

### 1. Base de datos

1. Crea un proyecto en [supabase.com](https://supabase.com)
2. En **SQL Editor**, ejecuta el contenido completo de `supabase/schema.sql`
3. En **Authentication → Providers → Email**, desactiva "Confirm email" para pruebas
4. Recomendado: en **Authentication → Policies**, activa **"Enable RLS on new tables"**
5. Si tu proyecto es nuevo (creado después de mayo 2026, con grants explícitos),
   agrega los grants para el rol autenticado:

```sql
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.v_course_stats, public.v_quiz_stats, public.v_enrollments_mensual to authenticated;
-- Opcional (recomendado): evita lectura anónima de las vistas de analytics
revoke all on public.v_course_stats, public.v_quiz_stats, public.v_enrollments_mensual from anon;
```

### 2. Frontend

```bash
cp .env.example .env   # y completa tu URL + anon key (Settings → API)
npm install
npm run dev
```

### 3. Usuarios de prueba

Regístrate desde la app (rol `estudiante` por defecto) y promueve roles:

```sql
update profiles set rol = 'admin'    where email = 'admin@demo.com';
update profiles set rol = 'profesor' where email = 'profe@demo.com';
```

## Estructura

```
supabase/schema.sql        # Tablas, RLS, triggers de certificados, vistas analytics
src/
  context/AuthContext.jsx  # Sesión + perfil + rol
  components/              # Layout con sidebar por rol, ProtectedRoute, etc.
  pages/
    auth/                  # Login, Registro
    estudiante/            # Dashboard, Catálogo, Curso, Quiz, Certificados
    profesor/              # Dashboard, Mis cursos, Editor (módulos/lecciones/quizzes)
    admin/                 # Analytics (Recharts), Usuarios
  utils/certificadoPdf.js  # Certificado A4 horizontal con jsPDF
```

## Notas técnicas

- El certificado lo emite la función `emitir_certificado_si_completo()` (security definer),
  disparada por triggers en `lesson_progress` y `quiz_attempts`. El cliente nunca inserta
  en `certificates` (la tabla solo tiene política de lectura).
- Las vistas de analytics corren con privilegios del owner (bypass de RLS); por eso el
  `revoke ... from anon` recomendado arriba.
- Los videos usan URL de embed (`https://www.youtube.com/embed/ID`).
