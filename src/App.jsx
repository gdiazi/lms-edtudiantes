import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/auth/Login'
import Registro from './pages/auth/Registro'
import DashboardEstudiante from './pages/estudiante/Dashboard'
import Catalogo from './pages/estudiante/Catalogo'
import CursoDetalle from './pages/estudiante/CursoDetalle'
import QuizPlayer from './pages/estudiante/QuizPlayer'
import Certificados from './pages/estudiante/Certificados'
import DashboardProfesor from './pages/profesor/DashboardProfesor'
import MisCursos from './pages/profesor/MisCursos'
import CursoEditor from './pages/profesor/CursoEditor'
import CursoEstudiantes from './pages/profesor/CursoEstudiantes'
import Analytics from './pages/admin/Analytics'
import Usuarios from './pages/admin/Usuarios'

function Home() {
  const { profile } = useAuth()
  if (profile?.rol === 'admin') return <Analytics />
  if (profile?.rol === 'profesor') return <DashboardProfesor />
  return <DashboardEstudiante />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/" element={<Home />} />
            <Route path="/catalogo" element={<Catalogo />} />
            <Route path="/curso/:id" element={<CursoDetalle />} />
            <Route path="/quiz/:id" element={<QuizPlayer />} />
            <Route path="/certificados" element={<Certificados />} />
            <Route path="/mis-cursos" element={
              <ProtectedRoute roles={['profesor', 'admin']}><MisCursos /></ProtectedRoute>} />
            <Route path="/mis-cursos/:id" element={
              <ProtectedRoute roles={['profesor', 'admin']}><CursoEditor /></ProtectedRoute>} />
            <Route path="/mis-cursos/:id/estudiantes" element={
              <ProtectedRoute roles={['profesor', 'admin']}><CursoEstudiantes /></ProtectedRoute>} />
            <Route path="/usuarios" element={
              <ProtectedRoute roles={['admin']}><Usuarios /></ProtectedRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
