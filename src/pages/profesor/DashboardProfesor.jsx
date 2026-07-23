import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { Users, BookOpen, Award, TrendingUp } from 'lucide-react'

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

export default function DashboardProfesor() {
  const { profile } = useAuth()
  const [stats, setStats] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    const cargar = async () => {
      const { data: cs } = await supabase.from('courses').select('id').eq('profesor_id', profile.id)
      const ids = new Set((cs ?? []).map(c => c.id))
      const { data: st } = await supabase.from('v_course_stats').select('*')
      setStats((st ?? []).filter(s => ids.has(s.course_id)))
      setLoading(false)
    }
    cargar()
  }, [profile])

  if (loading) return <p className="text-tinta-500">Cargando panel…</p>

  const totalInscritos = stats.reduce((a, s) => a + Number(s.inscritos), 0)
  const totalCompletaron = stats.reduce((a, s) => a + Number(s.completaron), 0)
  const tasaProm = stats.length
    ? Math.round(stats.reduce((a, s) => a + Number(s.tasa_finalizacion), 0) / stats.length)
    : 0

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Hola, {profile?.nombre?.split(' ')[0]}</h1>
          <p className="mt-1 text-tinta-500">Resumen de tus cursos</p>
        </div>
        <Link to="/mis-cursos" className="btn-primary">Gestionar cursos</Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={BookOpen} label="Cursos" value={stats.length} />
        <Stat icon={Users} label="Estudiantes inscritos" value={totalInscritos} />
        <Stat icon={Award} label="Completaron" value={totalCompletaron} />
        <Stat icon={TrendingUp} label="Tasa de finalización promedio" value={`${tasaProm}%`} />
      </div>

      {stats.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-tinta-100 text-left text-xs uppercase tracking-wide text-tinta-400">
                <th className="px-5 py-3">Curso</th>
                <th className="px-5 py-3">Inscritos</th>
                <th className="px-5 py-3">Completaron</th>
                <th className="px-5 py-3">Finalización</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tinta-50">
              {stats.map(s => (
                <tr key={s.course_id}>
                  <td className="px-5 py-3 font-semibold">{s.titulo}</td>
                  <td className="px-5 py-3">{s.inscritos}</td>
                  <td className="px-5 py-3">{s.completaron}</td>
                  <td className="px-5 py-3">{s.tasa_finalizacion}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
