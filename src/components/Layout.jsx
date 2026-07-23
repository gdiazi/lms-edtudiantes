import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  GraduationCap, LayoutDashboard, BookOpen, Library, Award,
  BarChart3, Users, LogOut, PenSquare,
} from 'lucide-react'

const NAV = {
  estudiante: [
    { to: '/', label: 'Mi panel', icon: LayoutDashboard },
    { to: '/catalogo', label: 'Catálogo', icon: Library },
    { to: '/certificados', label: 'Certificados', icon: Award },
  ],
  profesor: [
    { to: '/', label: 'Mi panel', icon: LayoutDashboard },
    { to: '/mis-cursos', label: 'Mis cursos', icon: PenSquare },
  ],
  admin: [
    { to: '/', label: 'Analytics', icon: BarChart3 },
    { to: '/usuarios', label: 'Usuarios', icon: Users },
    { to: '/catalogo', label: 'Catálogo', icon: Library },
  ],
}

export default function Layout() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const items = NAV[profile?.rol] ?? NAV.estudiante

  return (
    <div className="min-h-screen md:flex">
      <aside className="flex w-full flex-col border-b border-tinta-100 bg-tinta-900 text-tinta-100 md:min-h-screen md:w-60 md:border-b-0">
        <div className="flex items-center gap-2 px-5 py-5">
          <GraduationCap className="h-6 w-6 text-ambar-400" />
          <span className="font-display text-lg font-semibold text-white">Academia</span>
        </div>
        <nav className="flex flex-row gap-1 px-3 pb-3 md:flex-1 md:flex-col md:pb-0">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to} to={to} end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  isActive ? 'bg-tinta-700 text-white' : 'text-tinta-300 hover:bg-tinta-800 hover:text-white'
                }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden items-center justify-between px-5 py-4 md:flex">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{profile?.nombre}</p>
            <p className="text-xs capitalize text-tinta-400">{profile?.rol}</p>
          </div>
          <button
            onClick={async () => { await logout(); navigate('/login') }}
            className="rounded-lg p-2 text-tinta-300 hover:bg-tinta-800 hover:text-white"
            title="Cerrar sesión"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>
      <main className="flex-1 px-4 py-6 md:px-10 md:py-8">
        <Outlet />
      </main>
    </div>
  )
}
