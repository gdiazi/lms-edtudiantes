import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { CheckCircle2, XCircle, ArrowLeft } from 'lucide-react'

export default function QuizPlayer() {
  const { id } = useParams()
  const { profile } = useAuth()
  const [quiz, setQuiz] = useState(null)
  const [intentos, setIntentos] = useState([])
  const [respuestas, setRespuestas] = useState({})
  const [resultado, setResultado] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    const cargar = async () => {
      const [{ data: q }, { data: att }] = await Promise.all([
        supabase.from('quizzes')
          .select('id, titulo, aprobacion_pct, intentos_max, course_id, quiz_questions(id, pregunta, orden, quiz_options(id, texto))')
          .eq('id', id).single(),
        supabase.from('quiz_attempts')
          .select('puntaje, aprobado, created_at')
          .eq('quiz_id', id).eq('estudiante_id', profile.id)
          .order('created_at', { ascending: false }),
      ])
      q?.quiz_questions?.sort((a, b) => a.orden - b.orden)
      setQuiz(q)
      setIntentos(att ?? [])
      setLoading(false)
    }
    cargar()
  }, [id, profile])

  const enviar = async () => {
    // Trae las respuestas correctas y califica en el cliente
    const { data: correctas } = await supabase
      .from('quiz_options')
      .select('id, question_id')
      .eq('es_correcta', true)
      .in('question_id', quiz.quiz_questions.map(p => p.id))

    const mapa = Object.fromEntries((correctas ?? []).map(o => [o.question_id, o.id]))
    const total = quiz.quiz_questions.length
    const aciertos = quiz.quiz_questions.filter(p => respuestas[p.id] === mapa[p.id]).length
    const puntaje = total ? Math.round((aciertos / total) * 10000) / 100 : 0
    const aprobado = puntaje >= quiz.aprobacion_pct

    await supabase.from('quiz_attempts').insert({
      quiz_id: quiz.id, estudiante_id: profile.id, puntaje, aprobado,
    })
    setResultado({ puntaje, aprobado, aciertos, total })
    setIntentos([{ puntaje, aprobado, created_at: new Date().toISOString() }, ...intentos])
  }

  if (loading) return <p className="text-tinta-500">Cargando evaluación…</p>
  if (!quiz) return <p className="text-tinta-500">No se encontró la evaluación.</p>

  const yaAprobo = intentos.some(a => a.aprobado)
  const sinIntentos = intentos.length >= quiz.intentos_max && !yaAprobo
  const todasRespondidas = quiz.quiz_questions.every(p => respuestas[p.id])

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link to={`/curso/${quiz.course_id}`} className="inline-flex items-center gap-1 text-sm text-tinta-500 hover:text-tinta-700">
        <ArrowLeft className="h-4 w-4" /> Volver al curso
      </Link>

      <header>
        <h1 className="font-display text-3xl font-semibold">{quiz.titulo}</h1>
        <p className="mt-1 text-sm text-tinta-500">
          Apruebas con {quiz.aprobacion_pct}% · Intento {Math.min(intentos.length + 1, quiz.intentos_max)} de {quiz.intentos_max}
        </p>
      </header>

      {resultado ? (
        <div className={`card p-8 text-center ${resultado.aprobado ? 'border-tinta-300' : 'border-red-200'}`}>
          {resultado.aprobado
            ? <CheckCircle2 className="mx-auto h-12 w-12 text-tinta-600" />
            : <XCircle className="mx-auto h-12 w-12 text-red-500" />}
          <p className="mt-3 font-display text-2xl font-semibold">
            {resultado.aprobado ? '¡Aprobado!' : 'No aprobado'}
          </p>
          <p className="mt-1 text-tinta-500">
            Obtuviste {resultado.puntaje}% ({resultado.aciertos} de {resultado.total} correctas)
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to={`/curso/${quiz.course_id}`} className="btn-primary">Volver al curso</Link>
            {!resultado.aprobado && intentos.length < quiz.intentos_max && (
              <button className="btn-ghost border border-tinta-200"
                onClick={() => { setResultado(null); setRespuestas({}) }}>
                Reintentar
              </button>
            )}
          </div>
        </div>
      ) : yaAprobo ? (
        <div className="card p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-tinta-600" />
          <p className="mt-3 font-display text-xl font-semibold">Ya aprobaste esta evaluación</p>
          <p className="mt-1 text-sm text-tinta-500">Mejor puntaje: {Math.max(...intentos.map(a => Number(a.puntaje)))}%</p>
        </div>
      ) : sinIntentos ? (
        <div className="card p-8 text-center">
          <XCircle className="mx-auto h-12 w-12 text-red-500" />
          <p className="mt-3 font-display text-xl font-semibold">Sin intentos disponibles</p>
          <p className="mt-1 text-sm text-tinta-500">Agotaste los {quiz.intentos_max} intentos permitidos. Contacta a tu profesor.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {quiz.quiz_questions.map((p, i) => (
            <fieldset key={p.id} className="card p-5">
              <legend className="sr-only">{p.pregunta}</legend>
              <p className="font-semibold">{i + 1}. {p.pregunta}</p>
              <div className="mt-3 space-y-2">
                {p.quiz_options.map(o => (
                  <label key={o.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm transition ${
                      respuestas[p.id] === o.id
                        ? 'border-tinta-500 bg-tinta-50'
                        : 'border-tinta-200 hover:border-tinta-300'}`}>
                    <input type="radio" name={p.id} className="accent-tinta-700"
                      checked={respuestas[p.id] === o.id}
                      onChange={() => setRespuestas({ ...respuestas, [p.id]: o.id })} />
                    {o.texto}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <button className="btn-primary w-full justify-center" disabled={!todasRespondidas} onClick={enviar}>
            {todasRespondidas ? 'Enviar respuestas' : 'Responde todas las preguntas para enviar'}
          </button>
        </div>
      )}
    </div>
  )
}
