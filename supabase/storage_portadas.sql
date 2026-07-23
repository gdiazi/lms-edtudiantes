-- ============================================================
-- Storage: bucket público para portadas de cursos
-- Ejecutar en el SQL Editor (una sola vez)
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portadas', 'portadas', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Cualquiera puede ver las portadas (bucket público)
create policy "leer portadas" on storage.objects
  for select using (bucket_id = 'portadas');

-- Solo profesores y admins pueden subir/reemplazar/borrar
create policy "subir portadas" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portadas' and public.mi_rol() in ('profesor','admin'));

create policy "actualizar portadas" on storage.objects
  for update to authenticated
  using (bucket_id = 'portadas' and public.mi_rol() in ('profesor','admin'));

create policy "borrar portadas" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portadas' and public.mi_rol() in ('profesor','admin'));
