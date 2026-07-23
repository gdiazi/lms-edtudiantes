import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import ProgressBar from '../../components/ProgressBar'
import EmptyState from '../../components/EmptyState'
import {
  ArrowLeft, Users, ChevronDown, ChevronRight, CheckCircle2, Circle, Award, XCircle,
} from 'lucide-react'

export default function CursoEstudiantes() {
  const { id } = useParams()
  const [curso, setCurso] = useState(null)
  const [filas, setFilas] = useState([])
  const [abierto, setAbierto] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const cargar = async () => {
      const { data: c } = await supabase.from('courses')
        .select('id, titulo, modules(id, titulo, orden, lessons(id, titulo, orden))')
        .eq('id', id).single()
      if (!c) { setLoading(false); return }
      c.modules.sort((a, b) => a.orden - b.orden)
      c.modules.forEach(m => m.lessons.sort((a, b) => a.orden - b.orden))
      const lecciones = c.modules.flatMap(m => m.lessons)
      const leccionIds = lecciones.map(l => l.id)

      const [{ data: enrolls }, { data: qs }, { data: certs }] = await Promise.all([
        supabase.from('enrollments')
          .select('estudiante_id, created_at, profiles(nombre, email)')
          .eq('course_id', id),
        supabase.from('quizzes').select('id, titulo, aprobacion_pct').eq('course_id', id),
        supabase.from('certificates').select('estudiante_id, codigo, issued_at').eq('course_id', id),
      ])

      const estudianteIds = (enrolls ?? []).map(e => e.estudiante_id)
      const quizIds = (qs ?? []).map(q => q.id)

      const [{ data: prog }, { data: atts }] = await Promise.all([
        leccionIds.length && estudianteIds.length
          ? supabase.from('lesson_progress')
              .select('estudiante_id, lesson_id, completed_at')
              .in('lesson_id', leccionIds).in('estudiante_id', estudianteIds)
          : { data: [] },
        quizIds.length && estudianteIds.length
          ? supabase.from('quiz_attempts')
              .select('estudiante_id, quiz_id, puntaje, aprobado, created_at')
              .in('quiz_id', quizIds).in('estudiante_id', estudianteIds)
              .order('created_at', { ascending: true })
          : { data: [] },
      ])

      const certPorEst = Object.fromEntries((certs ?? []).map(x => [x.estudiante_id, x]))

      const lista = (enrolls ?? []).map(e => {
        const misProg = (prog ?? []).filter(p => p.estudiante_id === e.estudiante_id)
        const hechas = new Map(misProg.map(p => [p.lesson_id, p.completed_at]))
        const misAtts = (atts ?? []).filter(a => a.estudiante_id === e.estudiante_id)
        const porQuiz = (qs ?? []).map(q => {
          const intentos = misAtts.filter(a => a.quiz_id === q.id)
          const mejor = intentos.length ? Math.max(...intentos.map(a => Number(a.puntaje))) : null
          return { ...q, intentos, mejor, aprobado: intentos.some(a => a.aprobado) }
        })
        return {
          id: e.estudiante_id,
          nombre: e.profiles?.nombre ?? '—',
          email: e.profiles?.email ?? '',
          inscrito: e.created_at,
          hechas,
          completadas: hechas.size,
          pct: lecciones.length ? Math.round((hechas.size / lecciones.length) * 100) : 0,
          quizzes: porQuiz,
          cert: certPorEst[e.estudiante_id] ?? null,
        }
      }).sort((a, b) => b.pct - a.pct)

      setCurso({ ...c, lecciones })
      setFilas(lista)
      setLoading(false)
    }
    cargar()
  }, [id])

  if (loading) return <p className="text-tinta-500">Cargando estudiantes…</p>
  if (!curso) return <p className="text-tinta-500">No se encontró el curso.</p>

  return (
    <div className="space-y-6">
      <Link to="/mis-cursos" className="inline-flex items-center gap-1 text-sm text-tinta-500 hover:text-tinta-700">
        <ArrowLeft className="h-4 w-4" /> Mis cursos
      </Link>

      <header>
        <h1 className="font-display text-3xl font-semibold">{curso.titulo}</h1>
        <p className="mt-1 text-tinta-500">
          {filas.length} {filas.length === 1 ? 'estudiante inscrito' : 'estudiantes inscritos'} · {curso.lecciones.length} lecciones
        </p>
      </header>

      {filas.length === 0 ? (
        <EmptyState icon={Users} title="Aún no hay inscritos"
          hint="Cuando los estudiantes se inscriban, aquí verás su avance individual." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-tinta-100 text-left text-xs uppercase tracking-wide text-tinta-400">
                <th className="w-8 px-3 py-3"></th>
                <th className="px-3 py-3">Estudiante</th>
                <th className="w-48 px-3 py-3">Progreso</th>
                <th className="px-3 py-3">Evaluaciones</th>
                <th className="px-3 py-3">Certificado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tinta-50">
              {filas.map(f => (
                <FilaEstudiante key={f.id} f={f} curso={curso}
                  abierto={abierto === f.id}
                  toggle={() => setAbierto(abierto === f.id ? null : f.id)} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function FilaEstudiante({ f, curso, abierto, toggle }) {
  return (
    <>
      <tr className="cursor-pointer hover:bg-tinta-50/60" onClick={toggle}>
        <td className="px-3 py-3 text-tinta-400">
          {abierto ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </td>
        <td className="px-3 py-3">
          <p className="font-semibold">{f.nombre}</p>
          <p className="text-xs text-tinta-400">{f.email}</p>
        </td>
        <td className="px-3 py-3">
          <ProgressBar value={f.pct} />
          <p className="mt-1 text-xs text-tinta-500">{f.completadas}/{curso.lecciones.length} lecciones · {f.pct}%</p>
        </td>
        <td className="px-3 py-3">
          {f.quizzes.length === 0 ? (
            <span className="text-xs text-tinta-400">Sin evaluaciones</span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {f.quizzes.map(q => (
                <span key={q.id}
                  title={`${q.titulo} · ${q.intentos.length} intento(s)`}
                  className={`badge ${
                    q.aprobado ? 'bg-tinta-100 text-tinta-700'
                    : q.mejor !== null ? 'bg-red-50 text-red-600'
                    : 'bg-tinta-50 text-tinta-400'}`}>
                  {q.mejor !== null ? `${q.mejor}%` : '—'}
                </span>
              ))}
            </div>
          )}
        </td>
        <td className="px-3 py-3">
          {f.cert ? (
            <span className="badge gap-1 bg-ambar-500/20 text-ambar-600">
              <Award className="h-3.5 w-3.5" /> {f.cert.codigo}
            </span>
          ) : (
            <span className="text-xs text-tinta-400">Pendiente</span>
          )}
        </td>
      </tr>

      {abierto && (
        <tr>
          <td colSpan={5} className="bg-tinta-50/40 px-6 py-4">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-tinta-400">Lecciones</p>
                <div className="space-y-2">
                  {curso.modules.map(m => (
                    <div key={m.id}>
                      <p className="text-xs font-semibold text-tinta-500">{m.titulo}</p>
                      <ul className="mt-1 space-y-1">
                        {m.lessons.map(l => {
                          const fecha = f.hechas.get(l.id)
                          return (
                            <li key={l.id} className="flex items-center gap-2 text-sm">
                              {fecha
                                ? <CheckCircle2 className="h-4 w-4 shrink-0 text-tinta-600" />
                                : <Circle className="h-4 w-4 shrink-0 text-tinta-300" />}
                              <span className={fecha ? '' : 'text-tinta-400'}>{l.titulo}</span>
                              {fecha && (
                                <span className="ml-auto text-xs text-tinta-400">
                                  {new Date(fecha).toLocaleDateString('es-PE')}
                                </span>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-tinta-400">Intentos de evaluación</p>
                {f.quizzes.every(q => q.intentos.length === 0) ? (
                  <p className="text-sm text-tinta-400">Aún no rinde ninguna evaluación.</p>
                ) : (
                  <div className="space-y-3">
                    {f.quizzes.filter(q => q.intentos.length > 0).map(q => (
                      <div key={q.id}>
                        <p className="text-xs font-semibold text-tinta-500">{q.titulo} (aprueba con {q.aprobacion_pct}%)</p>
                        <ul className="mt-1 space-y-1">
                          {q.intentos.map((a, i) => (
                            <li key={i} className="flex items-center gap-2 text-sm">
                              {a.aprobado
                                ? <CheckCircle2 className="h-4 w-4 shrink-0 text-tinta-600" />
                                : <XCircle className="h-4 w-4 shrink-0 text-red-400" />}
                              Intento {i + 1}: {Number(a.puntaje)}%
                              <span className="ml-auto text-xs text-tinta-400">
                                {new Date(a.created_at).toLocaleDateString('es-PE')}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
