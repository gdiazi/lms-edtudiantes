import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import EmptyState from '../../components/EmptyState'
import { PenSquare, Plus, Users, Eye, EyeOff } from 'lucide-react'

export default function MisCursos() {
  const { profile } = useAuth()
  const [cursos, setCursos] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [creando, setCreando] = useState(false)
  const [titulo, setTitulo] = useState('')

  const cargar = async () => {
    const [{ data: cs }, { data: st }] = await Promise.all([
      supabase.from('courses')
        .select('id, titulo, categoria, nivel, publicado, portada_url, created_at')
        .eq('profesor_id', profile.id)
        .order('created_at', { ascending: false }),
      supabase.from('v_course_stats').select('*'),
    ])
    setCursos(cs ?? [])
    setStats(Object.fromEntries((st ?? []).map(s => [s.course_id, s])))
    setLoading(false)
  }

  useEffect(() => { if (profile) cargar() }, [profile])

  const crear = async () => {
    if (!titulo.trim()) return
    const { data } = await supabase.from('courses')
      .insert({ titulo: titulo.trim(), profesor_id: profile.id })
      .select().single()
    setTitulo(''); setCreando(false)
    if (data) await cargar()
  }

  const togglePublicado = async (c) => {
    await supabase.from('courses').update({ publicado: !c.publicado }).eq('id', c.id)
    await cargar()
  }

  if (loading) return <p className="text-tinta-500">Cargando tus cursos…</p>

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Mis cursos</h1>
          <p className="mt-1 text-tinta-500">{cursos.length} cursos creados</p>
        </div>
        <button className="btn-primary" onClick={() => setCreando(true)}>
          <Plus className="h-4 w-4" /> Nuevo curso
        </button>
      </header>

      {creando && (
        <div className="card flex flex-wrap items-center gap-3 p-4">
          <input className="input flex-1" autoFocus placeholder="Título del nuevo curso"
            value={titulo} onChange={e => setTitulo(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && crear()} />
          <button className="btn-primary" onClick={crear}>Crear</button>
          <button className="btn-ghost" onClick={() => setCreando(false)}>Cancelar</button>
        </div>
      )}

      {cursos.length === 0 ? (
        <EmptyState icon={PenSquare} title="Todavía no creas cursos"
          hint="Crea tu primer curso y agrégale módulos, lecciones y evaluaciones." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cursos.map(c => {
            const s = stats[c.id]
            return (
              <div key={c.id} className="card flex flex-col overflow-hidden">
                {c.portada_url ? (
                  <img src={c.portada_url} alt="" className="h-56 w-full object-cover" loading="lazy" />
                ) : (
                  <div className="h-56 w-full bg-gradient-to-br from-tinta-700 to-tinta-900" />
                )}
                <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <span className={`badge ${c.publicado ? 'bg-tinta-100 text-tinta-700' : 'bg-ambar-500/20 text-ambar-600'}`}>
                    {c.publicado ? 'Publicado' : 'Borrador'}
                  </span>
                  <button className="btn-ghost -mr-2 -mt-1 px-2 py-1 text-xs" onClick={() => togglePublicado(c)}>
                    {c.publicado ? <><EyeOff className="h-3.5 w-3.5" /> Ocultar</> : <><Eye className="h-3.5 w-3.5" /> Publicar</>}
                  </button>
                </div>
                <p className="mt-2 flex-1 font-display text-lg font-semibold leading-snug">{c.titulo}</p>
                <div className="mt-3 flex items-center gap-4 text-xs text-tinta-500">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> {s?.inscritos ?? 0} inscritos
                  </span>
                  <span>{s?.tasa_finalizacion ?? 0}% finalización</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Link to={`/mis-cursos/${c.id}`} className="btn-ghost justify-center border border-tinta-200">
                    <PenSquare className="h-4 w-4" /> Editar
                  </Link>
                  <Link to={`/mis-cursos/${c.id}/estudiantes`} className="btn-ghost justify-center border border-tinta-200">
                    <Users className="h-4 w-4" /> Estudiantes
                  </Link>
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
