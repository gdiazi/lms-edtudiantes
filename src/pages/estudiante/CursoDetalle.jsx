import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import ProgressBar from '../../components/ProgressBar'
import { CheckCircle2, Circle, PlayCircle, FileQuestion, Award } from 'lucide-react'
import { toEmbedUrl } from '../../utils/videoUrl'

export default function CursoDetalle() {
  const { id } = useParams()
  const { profile } = useAuth()
  const [curso, setCurso] = useState(null)
  const [quizzes, setQuizzes] = useState([])
  const [hechas, setHechas] = useState(new Set())
  const [aprobados, setAprobados] = useState(new Set())
  const [cert, setCert] = useState(null)
  const [leccion, setLeccion] = useState(null)
  const [loading, setLoading] = useState(true)

  const cargar = async () => {
    const [{ data: c }, { data: qs }, { data: prog }, { data: att }, { data: ct }] = await Promise.all([
      supabase.from('courses')
        .select('id, titulo, descripcion, portada_url, modules(id, titulo, orden, lessons(id, titulo, contenido, video_url, duracion_min, orden))')
        .eq('id', id).single(),
      supabase.from('quizzes').select('id, titulo, aprobacion_pct, intentos_max').eq('course_id', id),
      supabase.from('lesson_progress').select('lesson_id').eq('estudiante_id', profile.id).eq('completado', true),
      supabase.from('quiz_attempts').select('quiz_id, aprobado').eq('estudiante_id', profile.id),
      supabase.from('certificates').select('id, codigo, issued_at').eq('estudiante_id', profile.id).eq('course_id', id).maybeSingle(),
    ])
    c?.modules?.sort((a, b) => a.orden - b.orden)
    c?.modules?.forEach(m => m.lessons.sort((a, b) => a.orden - b.orden))
    setCurso(c)
    setQuizzes(qs ?? [])
    setHechas(new Set((prog ?? []).map(p => p.lesson_id)))
    setAprobados(new Set((att ?? []).filter(a => a.aprobado).map(a => a.quiz_id)))
    setCert(ct)
    setLoading(false)
  }

  useEffect(() => { if (profile) cargar() }, [id, profile])

  const marcarCompletada = async (lessonId) => {
    await supabase.from('lesson_progress').upsert(
      { estudiante_id: profile.id, lesson_id: lessonId, completado: true },
      { onConflict: 'estudiante_id,lesson_id' },
    )
    await cargar()
  }

  if (loading) return <p className="text-tinta-500">Cargando curso…</p>
  if (!curso) return <p className="text-tinta-500">No se encontró el curso.</p>

  const lecciones = curso.modules.flatMap(m => m.lessons)
  const pct = lecciones.length
    ? Math.round((lecciones.filter(l => hechas.has(l.id)).length / lecciones.length) * 100)
    : 0

  return (
    <div className="space-y-8">
      {/* Banner del curso */}
      <header
        className="flex min-h-[240px] items-end overflow-hidden rounded-xl bg-tinta-900 bg-cover bg-center p-6 md:min-h-[300px] md:p-8"
        style={curso.portada_url ? { backgroundImage: `linear-gradient(to top, rgba(20,30,27,.8), rgba(20,30,27,.15)), url(${curso.portada_url})` } : undefined}
      >
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-semibold leading-tight text-white md:text-4xl">{curso.titulo}</h1>
          <div className="mt-3 max-w-xs space-y-1">
            <ProgressBar value={pct} />
            <p className="text-xs text-tinta-200">{pct}% completado</p>
          </div>
        </div>
      </header>

    <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
      {/* Índice del curso */}
      <aside className="space-y-5">

        {cert && (
          <Link to="/certificados"
            className="card flex items-center gap-3 border-ambar-500/40 bg-ambar-500/10 p-4 transition hover:shadow-md">
            <Award className="h-6 w-6 shrink-0 text-ambar-600" />
            <div>
              <p className="text-sm font-semibold">¡Curso completado!</p>
              <p className="text-xs text-tinta-500">Certificado {cert.codigo} — descárgalo aquí</p>
            </div>
          </Link>
        )}

        <div className="space-y-4">
          {curso.modules.map((m, i) => (
            <div key={m.id} className="card overflow-hidden">
              <p className="border-b border-tinta-100 bg-tinta-50 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-tinta-500">
                Módulo {i + 1} · {m.titulo}
              </p>
              <ul>
                {m.lessons.map(l => (
                  <li key={l.id}>
                    <button
                      onClick={() => setLeccion(l)}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition hover:bg-tinta-50 ${
                        leccion?.id === l.id ? 'bg-tinta-50 font-semibold' : ''}`}
                    >
                      {hechas.has(l.id)
                        ? <CheckCircle2 className="h-4 w-4 shrink-0 text-tinta-600" />
                        : <Circle className="h-4 w-4 shrink-0 text-tinta-300" />}
                      <span className="flex-1">{l.titulo}</span>
                      <span className="text-xs text-tinta-400">{l.duracion_min}m</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {quizzes.length > 0 && (
            <div className="card overflow-hidden">
              <p className="border-b border-tinta-100 bg-tinta-50 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-tinta-500">
                Evaluaciones
              </p>
              <ul>
                {quizzes.map(q => (
                  <li key={q.id}>
                    <Link to={`/quiz/${q.id}`}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm transition hover:bg-tinta-50">
                      {aprobados.has(q.id)
                        ? <CheckCircle2 className="h-4 w-4 shrink-0 text-tinta-600" />
                        : <FileQuestion className="h-4 w-4 shrink-0 text-ambar-600" />}
                      <span className="flex-1">{q.titulo}</span>
                      <span className="text-xs text-tinta-400">Aprueba con {q.aprobacion_pct}%</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </aside>

      {/* Visor de lección */}
      <section>
        {!leccion ? (
          <div className="card flex h-full min-h-[300px] flex-col items-center justify-center gap-2 p-8 text-center">
            <PlayCircle className="h-10 w-10 text-tinta-300" />
            <p className="font-display text-lg font-semibold">Elige una lección para empezar</p>
            <p className="max-w-sm text-sm text-tinta-500">{curso.descripcion}</p>
          </div>
        ) : (
          <article className="card p-6 md:p-8">
            <h2 className="font-display text-2xl font-semibold">{leccion.titulo}</h2>
            {leccion.video_url && (
              <div className="mt-4 aspect-video overflow-hidden rounded-lg bg-tinta-950">
                <iframe
                  src={toEmbedUrl(leccion.video_url)} title={leccion.titulo}
                  className="h-full w-full" allowFullScreen
                />
              </div>
            )}
            <div className="prose mt-4 max-w-none whitespace-pre-wrap text-sm leading-relaxed text-tinta-800">
              {leccion.contenido}
            </div>
            <div className="mt-6 flex justify-end">
              {hechas.has(leccion.id) ? (
                <span className="badge gap-1 bg-tinta-100 px-3 py-1.5 text-tinta-700">
                  <CheckCircle2 className="h-4 w-4" /> Lección completada
                </span>
              ) : (
                <button className="btn-primary" onClick={() => marcarCompletada(leccion.id)}>
                  Marcar como completada
                </button>
              )}
            </div>
          </article>
        )}
      </section>
    </div>
    </div>
  )
}
