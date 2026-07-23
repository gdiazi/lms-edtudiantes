import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { Search } from 'lucide-react'

const ROLES = ['estudiante', 'profesor', 'admin']

export default function Usuarios() {
  const { profile } = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('profiles')
      .select('id, nombre, email, rol, created_at')
      .order('created_at', { ascending: false })
      .then(({ data }) => { setUsuarios(data ?? []); setLoading(false) })
  }, [])

  const cambiarRol = async (u, rol) => {
    await supabase.from('profiles').update({ rol }).eq('id', u.id)
    setUsuarios(usuarios.map(x => x.id === u.id ? { ...x, rol } : x))
  }

  const filtrados = usuarios.filter(u =>
    (u.nombre + u.email).toLowerCase().includes(q.toLowerCase()))

  if (loading) return <p className="text-tinta-500">Cargando usuarios…</p>

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Usuarios</h1>
          <p className="mt-1 text-tinta-500">{usuarios.length} registrados</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-tinta-400" />
          <input className="input pl-9" placeholder="Buscar por nombre o correo"
            value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </header>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-tinta-100 text-left text-xs uppercase tracking-wide text-tinta-400">
              <th className="px-5 py-3">Nombre</th>
              <th className="px-5 py-3">Correo</th>
              <th className="px-5 py-3">Registro</th>
              <th className="px-5 py-3">Rol</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-tinta-50">
            {filtrados.map(u => (
              <tr key={u.id}>
                <td className="px-5 py-3 font-semibold">{u.nombre}</td>
                <td className="px-5 py-3 text-tinta-500">{u.email}</td>
                <td className="px-5 py-3 text-tinta-500">{new Date(u.created_at).toLocaleDateString('es-PE')}</td>
                <td className="px-5 py-3">
                  <select className="input w-auto px-2 py-1 capitalize" value={u.rol}
                    disabled={u.id === profile.id}
                    onChange={e => cambiarRol(u, e.target.value)}>
                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
