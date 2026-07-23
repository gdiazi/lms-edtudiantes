import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import EmptyState from '../../components/EmptyState'
import { Library, Search } from 'lucide-react'

export default function Catalogo() {
  const { profile } = useAuth()
  const [cursos, setCursos] = useState([])
  const [inscritos, setInscritos] = useState(new Set())
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    const cargar = async () => {
      const [{ data: cs }, { data: es }] = await Promise.all([
        supabase.from('courses')
          .select('id, titulo, descripcion, categoria, nivel, portada_url, profiles(nombre)')
          .eq('publicado', true)
          .order('created_at', { ascending: false }),
        supabase.from('enrollments').select('course_id').eq('estudiante_id', profile.id),
      ])
      setCursos(cs ?? [])
      setInscritos(new Set((es ?? []).map(e => e.course_id)))
      setLoading(false)
    }
    cargar()
  }, [profile])

  const inscribirse = async (courseId) => {
    const { error } = await supabase.from('enrollments')
      .insert({ estudiante_id: profile.id, course_id: courseId })
    if (!error) setInscritos(new Set([...inscritos, courseId]))
  }

  const filtrados = cursos.filter(c =>
    (c.titulo + c.categoria + c.descripcion).toLowerCase().includes(q.toLowerCase()))

  if (loading) return <p className="text-tinta-500">Cargando catálogo…</p>

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Catálogo</h1>
          <p className="mt-1 text-tinta-500">{cursos.length} cursos publicados</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-tinta-400" />
          <input className="input pl-9" placeholder="Buscar por título o categoría"
            value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </header>

      {filtrados.length === 0 ? (
        <EmptyState icon={Library} title="Sin resultados"
          hint="Prueba con otra búsqueda o vuelve más tarde." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtrados.map(c => {
            const ya = inscritos.has(c.id)
            return (
              <div key={c.id} className="card flex flex-col overflow-hidden">
                {c.portada_url ? (
                  <img src={c.portada_url} alt="" className="h-64 w-full object-cover" loading="lazy" />
                ) : (
                  <div className="h-64 w-full bg-gradient-to-br from-tinta-700 to-tinta-900" />
                )}
                <div className="flex flex-1 flex-col p-5">
                <div className="mb-2 flex items-center gap-2 text-xs text-tinta-500">
                  <span className="badge bg-tinta-100 text-tinta-700">{c.categoria}</span>
                  <span className="badge bg-ambar-500/20 text-ambar-600">{c.nivel}</span>
                </div>
                <p className="font-display text-lg font-semibold leading-snug">{c.titulo}</p>
                <p className="mt-1 line-clamp-3 flex-1 text-sm text-tinta-500">{c.descripcion}</p>
                <p className="mt-3 text-xs text-tinta-400">Por {c.profiles?.nombre}</p>
                <div className="mt-4">
                  {ya ? (
                    <Link to={`/curso/${c.id}`} className="btn-ghost w-full justify-center border border-tinta-200">
                      Continuar curso
                    </Link>
                  ) : (
                    <button className="btn-primary w-full justify-center" onClick={() => inscribirse(c.id)}>
                      Inscribirme
                    </button>
                  )}
                </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
