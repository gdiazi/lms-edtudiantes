import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { GraduationCap } from 'lucide-react'

export default function Registro() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ nombre: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const handleRegister = async () => {
    if (form.password.length < 6) return setError('La contraseña necesita al menos 6 caracteres.')
    setBusy(true); setError('')
    const { error } = await register(form.email, form.password, form.nombre)
    setBusy(false)
    if (error) return setError(error.message)
    navigate('/')
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <GraduationCap className="h-9 w-9 text-tinta-700" />
          <h1 className="font-display text-2xl font-semibold">Crear cuenta</h1>
          <p className="text-sm text-tinta-500">Te registras como estudiante. Un administrador puede cambiar tu rol.</p>
        </div>
        <div className="space-y-4">
          <div>
            <label className="label">Nombre completo</label>
            <input className="input" value={form.nombre} onChange={set('nombre')} placeholder="Ana Pérez" />
          </div>
          <div>
            <label className="label">Correo</label>
            <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="tu@correo.com" />
          </div>
          <div>
            <label className="label">Contraseña</label>
            <input className="input" type="password" value={form.password} onChange={set('password')} placeholder="Mínimo 6 caracteres" />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="btn-primary w-full justify-center" onClick={handleRegister} disabled={busy}>
            {busy ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
          <p className="text-center text-sm text-tinta-500">
            ¿Ya tienes cuenta? <Link to="/login" className="font-semibold text-tinta-700 hover:underline">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
