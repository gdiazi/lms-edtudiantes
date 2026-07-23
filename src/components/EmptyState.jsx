export default function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      {Icon && <Icon className="h-8 w-8 text-tinta-300" />}
      <p className="font-display text-lg font-semibold">{title}</p>
      {hint && <p className="max-w-sm text-sm text-tinta-500">{hint}</p>}
      {action}
    </div>
  )
}
