import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line,
} from 'recharts'
import { Users, BookOpen, Award, GraduationCap } from 'lucide-react'

const C = { tinta: '#405e56', ambar: '#d99a2b', gris: '#c0d2cc' }

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className="rounded-lg bg-tinta-50 p-3"><Icon className="h-5 w-5 text-tinta-600" /></div>
      <div>
        <p className="font-display text-2xl font-semibold">{value}</p>
        <p className="text-xs text-tinta-500">{label}</p>
      </div>
    </div>
  )
}

export default function Analytics() {
  const [cursos, setCursos] = useState([])
  const [quizzes, setQuizzes] = useState([])
  const [mensual, setMensual] = useState([])
  const [totales, setTotales] = useState({ usuarios: 0, cursos: 0, certs: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const cargar = async () => {
      const [cs, qs, ms, u, c, ct] = await Promise.all([
        supabase.from('v_course_stats').select('*'),
        supabase.from('v_quiz_stats').select('*'),
        supabase.from('v_enrollments_mensual').select('*'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('courses').select('id', { count: 'exact', head: true }),
        supabase.from('certificates').select('id', { count: 'exact', head: true }),
      ])
      setCursos((cs.data ?? []).map(s => ({
        ...s, inscritos: Number(s.inscritos), completaron: Number(s.completaron),
      })))
      setQuizzes((qs.data ?? []).map(s => ({ ...s, tasa_aprobacion: Number(s.tasa_aprobacion) })))
      setMensual((ms.data ?? []).map(m => ({
        mes: new Date(m.mes).toLocaleDateString('es-PE', { month: 'short', year: '2-digit' }),
        inscripciones: Number(m.inscripciones),
      })))
      setTotales({ usuarios: u.count ?? 0, cursos: c.count ?? 0, certs: ct.count ?? 0 })
      setLoading(false)
    }
    cargar()
  }, [])

  if (loading) return <p className="text-tinta-500">Cargando analytics…</p>

  const inscritosTotal = cursos.reduce((a, s) => a + s.inscritos, 0)

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold">Analytics</h1>
        <p className="mt-1 text-tinta-500">Estado general de la plataforma</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Users} label="Usuarios registrados" value={totales.usuarios} />
        <Stat icon={BookOpen} label="Cursos creados" value={totales.cursos} />
        <Stat icon={GraduationCap} label="Inscripciones" value={inscritosTotal} />
        <Stat icon={Award} label="Certificados emitidos" value={totales.certs} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 font-display text-lg font-semibold">Inscritos vs. completaron por curso</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={cursos}>
              <CartesianGrid strokeDasharray="3 3" stroke="#dfe8e5" />
              <XAxis dataKey="titulo" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={50} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="inscritos" name="Inscritos" fill={C.gris} radius={[4, 4, 0, 0]} />
              <Bar dataKey="completaron" name="Completaron" fill={C.tinta} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 font-display text-lg font-semibold">Tasa de aprobación por evaluación</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={quizzes}>
              <CartesianGrid strokeDasharray="3 3" stroke="#dfe8e5" />
              <XAxis dataKey="titulo" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={50} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
              <Tooltip formatter={(v) => `${v}%`} />
              <Bar dataKey="tasa_aprobacion" name="Aprobación" fill={C.ambar} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-4 font-display text-lg font-semibold">Inscripciones por mes</h2>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={mensual}>
            <CartesianGrid strokeDasharray="3 3" stroke="#dfe8e5" />
            <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Line type="monotone" dataKey="inscripciones" name="Inscripciones"
              stroke={C.tinta} strokeWidth={2.5} dot={{ fill: C.tinta }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
