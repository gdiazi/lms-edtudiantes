import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import {
  ArrowLeft, Plus, Trash2, ChevronDown, ChevronRight, ChevronUp, Save, FileQuestion, CheckCircle2,
} from 'lucide-react'

const NIVELES = ['Básico', 'Intermedio', 'Avanzado']

export default function CursoEditor() {
  const { id } = useParams()
  const [curso, setCurso] = useState(null)
  const [quizzes, setQuizzes] = useState([])
  const [abierto, setAbierto] = useState({})
  const [leccionEdit, setLeccionEdit] = useState(null)
  const [guardado, setGuardado] = useState(false)
  const [loading, setLoading] = useState(true)

  const cargar = async () => {
    const [{ data: c }, { data: qs }] = await Promise.all([
      supabase.from('courses')
        .select('*, modules(id, titulo, orden, lessons(id, titulo, contenido, video_url, duracion_min, orden))')
        .eq('id', id).single(),
      supabase.from('quizzes')
        .select('id, titulo, aprobacion_pct, intentos_max, quiz_questions(id, pregunta, orden, quiz_options(id, texto, es_correcta))')
        .eq('course_id', id),
    ])
    c?.modules?.sort((a, b) => a.orden - b.orden)
    c?.modules?.forEach(m => m.lessons.sort((a, b) => a.orden - b.orden))
    qs?.forEach(q => q.quiz_questions.sort((a, b) => a.orden - b.orden))
    setCurso(c); setQuizzes(qs ?? []); setLoading(false)
  }

  useEffect(() => { cargar() }, [id])

  const flash = () => { setGuardado(true); setTimeout(() => setGuardado(false), 1500) }

  // --- Portada ---
  const [subiendo, setSubiendo] = useState(false)
  const subirPortada = async (file) => {
    if (!file) return
    if (file.size > 2 * 1024 * 1024) return alert('La imagen no debe superar 2 MB.')
    setSubiendo(true)
    const ext = file.name.split('.').pop().toLowerCase()
    const path = `${id}/portada-${Date.now()}.${ext}`
    const { error } = await supabase.storage.from('portadas')
      .upload(path, file, { upsert: true, cacheControl: '3600' })
    if (error) { setSubiendo(false); return alert(`Error al subir: ${error.message}`) }
    const { data } = supabase.storage.from('portadas').getPublicUrl(path)
    await supabase.from('courses').update({ portada_url: data.publicUrl }).eq('id', id)
    setCurso(prev => ({ ...prev, portada_url: data.publicUrl }))
    setSubiendo(false); flash()
  }
  const quitarPortada = async () => {
    await supabase.from('courses').update({ portada_url: null }).eq('id', id)
    setCurso(prev => ({ ...prev, portada_url: null }))
    flash()
  }

  const guardarCurso = async () => {
    const { titulo, descripcion, categoria, nivel, publicado } = curso
    await supabase.from('courses').update({ titulo, descripcion, categoria, nivel, publicado }).eq('id', id)
    flash()
  }

  // --- Módulos ---
  /** Mueve un ítem y reasigna `orden` completo según posición (autorrepara duplicados). */
  const reordenar = async (tabla, items, itemId, dir) => {
    const i = items.findIndex(x => x.id === itemId)
    const j = i + dir
    if (i < 0 || j < 0 || j >= items.length) return
    const nuevos = [...items]
    ;[nuevos[i], nuevos[j]] = [nuevos[j], nuevos[i]]
    await Promise.all(
      nuevos.map((x, idx) => supabase.from(tabla).update({ orden: idx + 1 }).eq('id', x.id))
    )
    await cargar()
  }
  const moverModulo = (m, dir) => reordenar('modules', curso.modules, m.id, dir)
  const moverLeccion = (mod, l, dir) => reordenar('lessons', mod.lessons, l.id, dir)

  const addModulo = async () => {
    const orden = (curso.modules?.length ?? 0) + 1
    await supabase.from('modules').insert({ course_id: id, titulo: `Módulo ${orden}`, orden })
    await cargar()
  }
  const renameModulo = async (m, titulo) => {
    await supabase.from('modules').update({ titulo }).eq('id', m.id)
  }
  const delModulo = async (m) => {
    if (!confirm(`¿Eliminar "${m.titulo}" y todas sus lecciones?`)) return
    await supabase.from('modules').delete().eq('id', m.id)
    await cargar()
  }

  // --- Lecciones ---
  const addLeccion = async (m) => {
    const orden = (m.lessons?.length ?? 0) + 1
    const { data } = await supabase.from('lessons')
      .insert({ module_id: m.id, titulo: 'Nueva lección', orden }).select().single()
    await cargar()
    if (data) setLeccionEdit(data)
  }
  const guardarLeccion = async () => {
    const { id: lid, titulo, contenido, video_url, duracion_min } = leccionEdit
    await supabase.from('lessons').update({ titulo, contenido, video_url, duracion_min }).eq('id', lid)
    setLeccionEdit(null); await cargar(); flash()
  }
  const delLeccion = async (l) => {
    if (!confirm(`¿Eliminar la lección "${l.titulo}"?`)) return
    await supabase.from('lessons').delete().eq('id', l.id)
    await cargar()
  }

  // --- Quizzes ---
  const addQuiz = async () => {
    await supabase.from('quizzes').insert({ course_id: id, titulo: 'Nueva evaluación' })
    await cargar()
  }
  const updateQuiz = async (q, campos) => {
    await supabase.from('quizzes').update(campos).eq('id', q.id)
  }
  const delQuiz = async (q) => {
    if (!confirm(`¿Eliminar "${q.titulo}" y todos sus intentos?`)) return
    await supabase.from('quizzes').delete().eq('id', q.id)
    await cargar()
  }
  const addPregunta = async (q) => {
    const { data: p } = await supabase.from('quiz_questions')
      .insert({ quiz_id: q.id, pregunta: 'Nueva pregunta', orden: q.quiz_questions.length + 1 })
      .select().single()
    if (p) await supabase.from('quiz_options').insert([
      { question_id: p.id, texto: 'Opción correcta', es_correcta: true },
      { question_id: p.id, texto: 'Opción incorrecta', es_correcta: false },
    ])
    await cargar()
  }
  const updatePregunta = async (p, pregunta) => {
    await supabase.from('quiz_questions').update({ pregunta }).eq('id', p.id)
  }
  const delPregunta = async (p) => {
    await supabase.from('quiz_questions').delete().eq('id', p.id)
    await cargar()
  }
  const addOpcion = async (p) => {
    await supabase.from('quiz_options').insert({ question_id: p.id, texto: 'Nueva opción', es_correcta: false })
    await cargar()
  }
  const updateOpcion = async (o, campos) => {
    await supabase.from('quiz_options').update(campos).eq('id', o.id)
    if ('es_correcta' in campos) await cargar()
  }
  const delOpcion = async (o) => {
    await supabase.from('quiz_options').delete().eq('id', o.id)
    await cargar()
  }

  if (loading) return <p className="text-tinta-500">Cargando editor…</p>
  if (!curso) return <p className="text-tinta-500">No se encontró el curso.</p>

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex items-center justify-between">
        <Link to="/mis-cursos" className="inline-flex items-center gap-1 text-sm text-tinta-500 hover:text-tinta-700">
          <ArrowLeft className="h-4 w-4" /> Mis cursos
        </Link>
        {guardado && (
          <span className="badge gap-1 bg-tinta-100 text-tinta-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Guardado
          </span>
        )}
      </div>

      {/* Datos del curso */}
      <section className="card space-y-4 p-6">
        <h2 className="font-display text-xl font-semibold">Datos del curso</h2>
        <div>
          <label className="label">Portada</label>
          <div className="flex h-56 items-center justify-center overflow-hidden rounded-lg border border-dashed border-tinta-200 bg-tinta-50">
            {curso.portada_url ? (
              <img src={curso.portada_url} alt="Portada del curso" className="h-full w-full object-cover" />
            ) : (
              <span className="text-sm text-tinta-400">Sin portada — sube una imagen (JPG/PNG/WebP, máx. 2 MB)</span>
            )}
          </div>
          <div className="mt-2 flex gap-2">
            <label className="btn-ghost cursor-pointer border border-tinta-200">
              {subiendo ? 'Subiendo…' : curso.portada_url ? 'Cambiar imagen' : 'Subir imagen'}
              <input type="file" className="hidden" accept="image/jpeg,image/png,image/webp"
                disabled={subiendo}
                onChange={e => { subirPortada(e.target.files?.[0]); e.target.value = '' }} />
            </label>
            {curso.portada_url && (
              <button className="btn-ghost text-red-500" onClick={quitarPortada}>Quitar</button>
            )}
          </div>
        </div>
        <div>
          <label className="label">Título</label>
          <input className="input" value={curso.titulo}
            onChange={e => setCurso({ ...curso, titulo: e.target.value })} />
        </div>
        <div>
          <label className="label">Descripción</label>
          <textarea className="input min-h-[90px]" value={curso.descripcion}
            onChange={e => setCurso({ ...curso, descripcion: e.target.value })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Categoría</label>
            <input className="input" value={curso.categoria}
              onChange={e => setCurso({ ...curso, categoria: e.target.value })} />
          </div>
          <div>
            <label className="label">Nivel</label>
            <select className="input" value={curso.nivel}
              onChange={e => setCurso({ ...curso, nivel: e.target.value })}>
              {NIVELES.map(n => <option key={n}>{n}</option>)}
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
              <input type="checkbox" className="accent-tinta-700" checked={curso.publicado}
                onChange={e => setCurso({ ...curso, publicado: e.target.checked })} />
              Publicado
            </label>
          </div>
        </div>
        <button className="btn-primary" onClick={guardarCurso}>
          <Save className="h-4 w-4" /> Guardar cambios
        </button>
      </section>

      {/* Contenido: módulos y lecciones */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Contenido</h2>
          <button className="btn-ghost border border-tinta-200" onClick={addModulo}>
            <Plus className="h-4 w-4" /> Módulo
          </button>
        </div>

        {curso.modules.map((m, i) => (
          <div key={m.id} className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-tinta-100 bg-tinta-50 px-4 py-2">
              <button onClick={() => setAbierto({ ...abierto, [m.id]: !abierto[m.id] })}
                className="text-tinta-400 hover:text-tinta-700">
                {abierto[m.id] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </button>
              <span className="text-xs font-semibold text-tinta-400">M{i + 1}</span>
              <input
                className="flex-1 bg-transparent text-sm font-semibold focus:outline-none"
                defaultValue={m.titulo}
                onBlur={e => renameModulo(m, e.target.value)}
              />
              <div className="flex items-center">
                <button className="rounded p-0.5 text-tinta-400 hover:bg-tinta-100 hover:text-tinta-700 disabled:opacity-25"
                  disabled={i === 0} title="Subir módulo" onClick={() => moverModulo(m, -1)}>
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button className="rounded p-0.5 text-tinta-400 hover:bg-tinta-100 hover:text-tinta-700 disabled:opacity-25"
                  disabled={i === curso.modules.length - 1} title="Bajar módulo" onClick={() => moverModulo(m, 1)}>
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
              <button className="text-tinta-300 hover:text-red-500" onClick={() => delModulo(m)}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {abierto[m.id] !== false && (
              <div className="divide-y divide-tinta-50">
                {m.lessons.map((l, li) => (
                  <div key={l.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <div className="flex items-center">
                      <button className="rounded p-0.5 text-tinta-300 hover:bg-tinta-50 hover:text-tinta-700 disabled:opacity-25"
                        disabled={li === 0} title="Subir lección" onClick={() => moverLeccion(m, l, -1)}>
                        <ChevronUp className="h-3.5 w-3.5" />
                      </button>
                      <button className="rounded p-0.5 text-tinta-300 hover:bg-tinta-50 hover:text-tinta-700 disabled:opacity-25"
                        disabled={li === m.lessons.length - 1} title="Bajar lección" onClick={() => moverLeccion(m, l, 1)}>
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="flex-1">{l.titulo}</span>
                    <span className="text-xs text-tinta-400">{l.duracion_min}m</span>
                    <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setLeccionEdit({ ...l })}>Editar</button>
                    <button className="text-tinta-300 hover:text-red-500" onClick={() => delLeccion(l)}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-tinta-500 hover:bg-tinta-50"
                  onClick={() => addLeccion(m)}>
                  <Plus className="h-4 w-4" /> Agregar lección
                </button>
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Editor de lección (modal simple) */}
      {leccionEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-tinta-950/50 p-4">
          <div className="card max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto p-6">
            <h3 className="font-display text-lg font-semibold">Editar lección</h3>
            <div>
              <label className="label">Título</label>
              <input className="input" value={leccionEdit.titulo}
                onChange={e => setLeccionEdit({ ...leccionEdit, titulo: e.target.value })} />
            </div>
            <div>
              <label className="label">Contenido</label>
              <textarea className="input min-h-[140px]" value={leccionEdit.contenido}
                onChange={e => setLeccionEdit({ ...leccionEdit, contenido: e.target.value })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Video (YouTube, Vimeo o Loom)</label>
                <input className="input" placeholder="Pega el link del video (watch, share, etc.)"
                  value={leccionEdit.video_url ?? ''}
                  onChange={e => setLeccionEdit({ ...leccionEdit, video_url: e.target.value })} />
              </div>
              <div>
                <label className="label">Duración (min)</label>
                <input className="input" type="number" min="0" value={leccionEdit.duracion_min}
                  onChange={e => setLeccionEdit({ ...leccionEdit, duracion_min: Number(e.target.value) })} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setLeccionEdit(null)}>Cancelar</button>
              <button className="btn-primary" onClick={guardarLeccion}>Guardar lección</button>
            </div>
          </div>
        </div>
      )}

      {/* Evaluaciones */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Evaluaciones</h2>
          <button className="btn-ghost border border-tinta-200" onClick={addQuiz}>
            <Plus className="h-4 w-4" /> Evaluación
          </button>
        </div>

        {quizzes.map(q => (
          <div key={q.id} className="card space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <FileQuestion className="h-5 w-5 text-ambar-600" />
              <input className="input flex-1 font-semibold" defaultValue={q.titulo}
                onBlur={e => updateQuiz(q, { titulo: e.target.value })} />
              <label className="text-xs text-tinta-500">Aprueba con
                <input className="input ml-1 inline-block w-16 px-2 py-1" type="number" min="1" max="100"
                  defaultValue={q.aprobacion_pct}
                  onBlur={e => updateQuiz(q, { aprobacion_pct: Number(e.target.value) })} />%
              </label>
              <label className="text-xs text-tinta-500">Intentos
                <input className="input ml-1 inline-block w-14 px-2 py-1" type="number" min="1"
                  defaultValue={q.intentos_max}
                  onBlur={e => updateQuiz(q, { intentos_max: Number(e.target.value) })} />
              </label>
              <button className="text-tinta-300 hover:text-red-500" onClick={() => delQuiz(q)}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {q.quiz_questions.map((p, pi) => (
              <div key={p.id} className="rounded-lg border border-tinta-100 p-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-tinta-400">{pi + 1}.</span>
                  <input className="flex-1 bg-transparent text-sm font-semibold focus:outline-none"
                    defaultValue={p.pregunta} onBlur={e => updatePregunta(p, e.target.value)} />
                  <button className="text-tinta-300 hover:text-red-500" onClick={() => delPregunta(p)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-2 space-y-1.5 pl-5">
                  {p.quiz_options.map(o => (
                    <div key={o.id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" className="accent-tinta-700" checked={o.es_correcta}
                        title="Marcar como correcta"
                        onChange={e => updateOpcion(o, { es_correcta: e.target.checked })} />
                      <input className="flex-1 bg-transparent focus:outline-none"
                        defaultValue={o.texto} onBlur={e => updateOpcion(o, { texto: e.target.value })} />
                      <button className="text-tinta-200 hover:text-red-500" onClick={() => delOpcion(o)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <button className="flex items-center gap-1 text-xs text-tinta-500 hover:text-tinta-700"
                    onClick={() => addOpcion(p)}>
                    <Plus className="h-3.5 w-3.5" /> Opción
                  </button>
                </div>
              </div>
            ))}
            <button className="btn-ghost border border-dashed border-tinta-200 text-sm" onClick={() => addPregunta(q)}>
              <Plus className="h-4 w-4" /> Agregar pregunta
            </button>
          </div>
        ))}
      </section>
    </div>
  )
}
