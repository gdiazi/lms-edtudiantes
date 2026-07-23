import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { descargarCertificado } from '../../utils/certificadoPdf'
import EmptyState from '../../components/EmptyState'
import { Award, Download } from 'lucide-react'

export default function Certificados() {
  const { profile } = useAuth()
  const [certs, setCerts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    supabase.from('certificates')
      .select('id, codigo, issued_at, courses(titulo)')
      .eq('estudiante_id', profile.id)
      .order('issued_at', { ascending: false })
      .then(({ data }) => { setCerts(data ?? []); setLoading(false) })
  }, [profile])

  if (loading) return <p className="text-tinta-500">Cargando certificados…</p>

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold">Mis certificados</h1>
        <p className="mt-1 text-tinta-500">Se emiten automáticamente al completar todas las lecciones y aprobar las evaluaciones.</p>
      </header>

      {certs.length === 0 ? (
        <EmptyState icon={Award} title="Aún no tienes certificados"
          hint="Completa un curso al 100% para recibir el tuyo." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {certs.map(c => (
            <div key={c.id} className="card flex flex-col p-5">
              <Award className="h-7 w-7 text-ambar-500" />
              <p className="mt-3 flex-1 font-display text-lg font-semibold leading-snug">{c.courses?.titulo}</p>
              <p className="mt-2 text-xs text-tinta-500">
                Código {c.codigo} · {new Date(c.issued_at).toLocaleDateString('es-PE')}
              </p>
              <button className="btn-primary mt-4 justify-center"
                onClick={() => descargarCertificado({
                  estudiante: profile.nombre,
                  curso: c.courses?.titulo,
                  codigo: c.codigo,
                  fecha: c.issued_at,
                })}>
                <Download className="h-4 w-4" /> Descargar PDF
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
