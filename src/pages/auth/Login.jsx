import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { GraduationCap } from 'lucide-react'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleLogin = async () => {
    setBusy(true); setError('')
    const { error } = await login(email, password)
    setBusy(false)
    if (error) return setError('Correo o contraseña incorrectos.')
    navigate('/')
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <GraduationCap className="h-9 w-9 text-tinta-700" />
          <h1 className="font-display text-2xl font-semibold">Academia</h1>
          <p className="text-sm text-tinta-500">Inicia sesión para continuar</p>
        </div>
        <div className="space-y-4">
          <div>
            <label className="label">Correo</label>
            <input className="input" type="email" value={email}
              onChange={e => setEmail(e.target.value)} placeholder="tu@correo.com" />
          </div>
          <div>
            <label className="label">Contraseña</label>
            <input className="input" type="password" value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()} placeholder="••••••••" />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="btn-primary w-full justify-center" onClick={handleLogin} disabled={busy}>
            {busy ? 'Ingresando…' : 'Ingresar'}
          </button>
          <p className="text-center text-sm text-tinta-500">
            ¿Sin cuenta? <Link to="/registro" className="font-semibold text-tinta-700 hover:underline">Regístrate</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
