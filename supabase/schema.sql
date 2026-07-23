-- ============================================================
-- ACADEMIA LMS — Esquema completo para Supabase
-- Ejecutar en: SQL Editor de tu proyecto Supabase
-- Incluye: tablas, RLS, triggers, emisión automática de
-- certificados y vistas de analytics.
-- ============================================================

-- ---------- 1. PERFILES ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nombre text not null default '',
  rol text not null default 'estudiante' check (rol in ('admin','profesor','estudiante')),
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Trigger: crear perfil al registrarse
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, nombre, rol)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email,'@',1)),
    coalesce(new.raw_user_meta_data->>'rol', 'estudiante')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper: rol del usuario actual (evita recursión en políticas RLS)
create or replace function public.mi_rol()
returns text language sql stable security definer set search_path = public as $$
  select rol from public.profiles where id = auth.uid()
$$;

-- ---------- 2. CURSOS / MÓDULOS / LECCIONES ----------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descripcion text not null default '',
  categoria text not null default 'General',
  nivel text not null default 'Básico' check (nivel in ('Básico','Intermedio','Avanzado')),
  portada_url text,
  profesor_id uuid not null references public.profiles(id) on delete cascade,
  publicado boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  titulo text not null,
  orden int not null default 0
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  titulo text not null,
  contenido text not null default '',
  video_url text,
  duracion_min int not null default 0,
  orden int not null default 0
);

-- ---------- 3. INSCRIPCIONES Y PROGRESO ----------
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (estudiante_id, course_id)
);

create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completado boolean not null default true,
  completed_at timestamptz not null default now(),
  unique (estudiante_id, lesson_id)
);

-- ---------- 4. QUIZZES ----------
create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  titulo text not null,
  aprobacion_pct int not null default 70,
  intentos_max int not null default 3
);

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  pregunta text not null,
  orden int not null default 0
);

create table public.quiz_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  texto text not null,
  es_correcta boolean not null default false
);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  estudiante_id uuid not null references public.profiles(id) on delete cascade,
  puntaje numeric(5,2) not null,
  aprobado boolean not null,
  created_at timestamptz not null default now()
);

-- ---------- 5. CERTIFICADOS ----------
create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  codigo text not null unique default upper(substr(md5(random()::text),1,10)),
  issued_at timestamptz not null default now(),
  unique (estudiante_id, course_id)
);

-- Función: verifica si el curso está completo y emite certificado.
-- Completo = todas las lecciones marcadas + todos los quizzes aprobados.
create or replace function public.emitir_certificado_si_completo(p_estudiante uuid, p_course uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  total_lecciones int;
  lecciones_ok int;
  total_quizzes int;
  quizzes_ok int;
begin
  select count(*) into total_lecciones
  from lessons l join modules m on m.id = l.module_id
  where m.course_id = p_course;

  select count(*) into lecciones_ok
  from lesson_progress lp
  join lessons l on l.id = lp.lesson_id
  join modules m on m.id = l.module_id
  where m.course_id = p_course and lp.estudiante_id = p_estudiante and lp.completado;

  select count(*) into total_quizzes from quizzes where course_id = p_course;

  select count(distinct q.id) into quizzes_ok
  from quizzes q
  join quiz_attempts a on a.quiz_id = q.id
  where q.course_id = p_course and a.estudiante_id = p_estudiante and a.aprobado;

  if total_lecciones > 0
     and lecciones_ok = total_lecciones
     and quizzes_ok = total_quizzes then
    insert into certificates (estudiante_id, course_id)
    values (p_estudiante, p_course)
    on conflict (estudiante_id, course_id) do nothing;
    return true;
  end if;
  return false;
end $$;

-- Triggers que intentan emitir el certificado tras cada avance
create or replace function public.trg_check_certificado_leccion()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_course uuid;
begin
  select m.course_id into v_course
  from lessons l join modules m on m.id = l.module_id
  where l.id = new.lesson_id;
  perform public.emitir_certificado_si_completo(new.estudiante_id, v_course);
  return new;
end $$;

create trigger check_cert_on_progress
  after insert or update on public.lesson_progress
  for each row execute function public.trg_check_certificado_leccion();

create or replace function public.trg_check_certificado_quiz()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_course uuid;
begin
  if new.aprobado then
    select course_id into v_course from quizzes where id = new.quiz_id;
    perform public.emitir_certificado_si_completo(new.estudiante_id, v_course);
  end if;
  return new;
end $$;

create trigger check_cert_on_quiz
  after insert on public.quiz_attempts
  for each row execute function public.trg_check_certificado_quiz();

-- ---------- 6. VISTAS DE ANALYTICS ----------
create or replace view public.v_course_stats as
select
  c.id as course_id,
  c.titulo,
  c.categoria,
  p.nombre as profesor,
  count(distinct e.estudiante_id) as inscritos,
  count(distinct cert.estudiante_id) as completaron,
  case when count(distinct e.estudiante_id) = 0 then 0
       else round(100.0 * count(distinct cert.estudiante_id) / count(distinct e.estudiante_id), 1)
  end as tasa_finalizacion
from courses c
join profiles p on p.id = c.profesor_id
left join enrollments e on e.course_id = c.id
left join certificates cert on cert.course_id = c.id
group by c.id, c.titulo, c.categoria, p.nombre;

create or replace view public.v_quiz_stats as
select
  q.id as quiz_id,
  q.titulo,
  c.titulo as curso,
  count(a.id) as intentos,
  round(avg(a.puntaje), 1) as promedio,
  case when count(a.id) = 0 then 0
       else round(100.0 * count(*) filter (where a.aprobado) / count(a.id), 1)
  end as tasa_aprobacion
from quizzes q
join courses c on c.id = q.course_id
left join quiz_attempts a on a.quiz_id = q.id
group by q.id, q.titulo, c.titulo;

create or replace view public.v_enrollments_mensual as
select date_trunc('month', created_at)::date as mes, count(*) as inscripciones
from enrollments group by 1 order by 1;

-- ---------- 7. ROW LEVEL SECURITY ----------
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_options enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.certificates enable row level security;

-- profiles
create policy "leer perfiles" on public.profiles for select using (true);
create policy "editar mi perfil" on public.profiles for update using (id = auth.uid());
create policy "admin gestiona perfiles" on public.profiles for all
  using (public.mi_rol() = 'admin');

-- courses
create policy "ver cursos publicados o propios" on public.courses for select
  using (publicado or profesor_id = auth.uid() or public.mi_rol() = 'admin');
create policy "profesor crea cursos" on public.courses for insert
  with check (profesor_id = auth.uid() and public.mi_rol() in ('profesor','admin'));
create policy "profesor edita sus cursos" on public.courses for update
  using (profesor_id = auth.uid() or public.mi_rol() = 'admin');
create policy "profesor borra sus cursos" on public.courses for delete
  using (profesor_id = auth.uid() or public.mi_rol() = 'admin');

-- modules / lessons: visibles si el curso es visible; editables por dueño/admin
create policy "ver modulos" on public.modules for select using (
  exists (select 1 from courses c where c.id = course_id
          and (c.publicado or c.profesor_id = auth.uid() or public.mi_rol() = 'admin')));
create policy "gestionar modulos" on public.modules for all using (
  exists (select 1 from courses c where c.id = course_id
          and (c.profesor_id = auth.uid() or public.mi_rol() = 'admin')));

create policy "ver lecciones" on public.lessons for select using (
  exists (select 1 from modules m join courses c on c.id = m.course_id
          where m.id = module_id
          and (c.publicado or c.profesor_id = auth.uid() or public.mi_rol() = 'admin')));
create policy "gestionar lecciones" on public.lessons for all using (
  exists (select 1 from modules m join courses c on c.id = m.course_id
          where m.id = module_id
          and (c.profesor_id = auth.uid() or public.mi_rol() = 'admin')));

-- enrollments
create policy "ver inscripciones" on public.enrollments for select using (
  estudiante_id = auth.uid()
  or public.mi_rol() = 'admin'
  or exists (select 1 from courses c where c.id = course_id and c.profesor_id = auth.uid()));
create policy "inscribirme" on public.enrollments for insert
  with check (estudiante_id = auth.uid());
create policy "anular mi inscripcion" on public.enrollments for delete
  using (estudiante_id = auth.uid() or public.mi_rol() = 'admin');

-- lesson_progress
create policy "ver progreso" on public.lesson_progress for select using (
  estudiante_id = auth.uid()
  or public.mi_rol() = 'admin'
  or exists (select 1 from lessons l join modules m on m.id = l.module_id
             join courses c on c.id = m.course_id
             where l.id = lesson_id and c.profesor_id = auth.uid()));
create policy "registrar mi progreso" on public.lesson_progress for insert
  with check (estudiante_id = auth.uid());
create policy "actualizar mi progreso" on public.lesson_progress for update
  using (estudiante_id = auth.uid());

-- quizzes / preguntas / opciones
create policy "ver quizzes" on public.quizzes for select using (
  exists (select 1 from courses c where c.id = course_id
          and (c.publicado or c.profesor_id = auth.uid() or public.mi_rol() = 'admin')));
create policy "gestionar quizzes" on public.quizzes for all using (
  exists (select 1 from courses c where c.id = course_id
          and (c.profesor_id = auth.uid() or public.mi_rol() = 'admin')));

create policy "ver preguntas" on public.quiz_questions for select using (
  exists (select 1 from quizzes q join courses c on c.id = q.course_id
          where q.id = quiz_id
          and (c.publicado or c.profesor_id = auth.uid() or public.mi_rol() = 'admin')));
create policy "gestionar preguntas" on public.quiz_questions for all using (
  exists (select 1 from quizzes q join courses c on c.id = q.course_id
          where q.id = quiz_id
          and (c.profesor_id = auth.uid() or public.mi_rol() = 'admin')));

create policy "ver opciones" on public.quiz_options for select using (
  exists (select 1 from quiz_questions qq join quizzes q on q.id = qq.quiz_id
          join courses c on c.id = q.course_id
          where qq.id = question_id
          and (c.publicado or c.profesor_id = auth.uid() or public.mi_rol() = 'admin')));
create policy "gestionar opciones" on public.quiz_options for all using (
  exists (select 1 from quiz_questions qq join quizzes q on q.id = qq.quiz_id
          join courses c on c.id = q.course_id
          where qq.id = question_id
          and (c.profesor_id = auth.uid() or public.mi_rol() = 'admin')));

-- quiz_attempts
create policy "ver intentos" on public.quiz_attempts for select using (
  estudiante_id = auth.uid()
  or public.mi_rol() = 'admin'
  or exists (select 1 from quizzes q join courses c on c.id = q.course_id
             where q.id = quiz_id and c.profesor_id = auth.uid()));
create policy "registrar mi intento" on public.quiz_attempts for insert
  with check (estudiante_id = auth.uid());

-- certificates (solo lectura; los emite el sistema vía security definer)
create policy "ver certificados" on public.certificates for select using (
  estudiante_id = auth.uid()
  or public.mi_rol() = 'admin'
  or exists (select 1 from courses c where c.id = course_id and c.profesor_id = auth.uid()));

-- ---------- 8. DATOS DE PRUEBA (opcional) ----------
-- Después de registrar usuarios desde la app, puedes promoverlos:
-- update profiles set rol = 'admin'    where email = 'admin@demo.com';
-- update profiles set rol = 'profesor' where email = 'profe@demo.com';
