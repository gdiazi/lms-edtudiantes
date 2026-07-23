import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ roles, children }) {
  const { session, profile, loading } = useAuth()

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center text-tinta-500">
      Cargando…
    </div>
  )
  if (!session) return <Navigate to="/login" replace />
  if (roles && profile && !roles.includes(profile.rol)) return <Navigate to="/" replace />
  return children
}
