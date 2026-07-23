import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import ProgressBar from '../../components/ProgressBar'
import EmptyState from '../../components/EmptyState'
import { BookOpen, Award } from 'lucide-react'

export default function DashboardEstudiante() {
  const { profile } = useAuth()
  const [cursos, setCursos] = useState([])
  const [certs, setCerts] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    const cargar = async () => {
      const { data: enrolls } = await supabase
        .from('enrollments')
        .select('course_id, courses(id, titulo, categoria, nivel, portada_url, modules(id, lessons(id)))')
        .eq('estudiante_id', profile.id)

      const { data: progreso } = await supabase
        .from('lesson_progress')
        .select('lesson_id')
        .eq('estudiante_id', profile.id)
        .eq('completado', true)

      const { count } = await supabase
        .from('certificates')
        .select('id', { count: 'exact', head: true })
        .eq('estudiante_id', profile.id)

      const hechas = new Set((progreso ?? []).map(p => p.lesson_id))
      const lista = (enrolls ?? []).map(({ courses: c }) => {
        const lecciones = c.modules.flatMap(m => m.lessons)
        const total = lecciones.length
        const ok = lecciones.filter(l => hechas.has(l.id)).length
        return { ...c, total, ok, pct: total ? Math.round((ok / total) * 100) : 0 }
      })
      setCursos(lista)
      setCerts(count ?? 0)
      setLoading(false)
    }
    cargar()
  }, [profile])

  if (loading) return <p className="text-tinta-500">Cargando tu panel…</p>

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold">Hola, {profile?.nombre?.split(' ')[0]}</h1>
        <p className="mt-1 text-tinta-500">
          {cursos.length} {cursos.length === 1 ? 'curso en progreso' : 'cursos en progreso'} · {certs} {certs === 1 ? 'certificado' : 'certificados'}
        </p>
      </header>

      {cursos.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Aún no tienes cursos"
          hint="Explora el catálogo y comienza tu primer curso hoy."
          action={<Link to="/catalogo" className="btn-primary mt-2">Ver catálogo</Link>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cursos.map(c => (
            <Link key={c.id} to={`/curso/${c.id}`} className="card group overflow-hidden transition hover:shadow-md">
              <div
                className="flex h-56 items-end bg-tinta-800 bg-cover bg-center p-4"
                style={c.portada_url ? { backgroundImage: `linear-gradient(to top, rgba(20,30,27,.65), rgba(20,30,27,.1)), url(${c.portada_url})` } : undefined}
              >
                <span className="badge bg-ambar-500/90 text-tinta-950">{c.nivel}</span>
              </div>
              <div className="space-y-3 p-4">
                <p className="font-display text-lg font-semibold leading-snug group-hover:text-tinta-600">{c.titulo}</p>
                <ProgressBar value={c.pct} />
                <p className="text-xs text-tinta-500">{c.ok} de {c.total} lecciones · {c.pct}%</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
