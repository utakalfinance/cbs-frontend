export default function SectionCard({
  icon: Icon,
  title,
  subtitle,
  action,
  children,
}) {
  return (
    <section className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-2xs">
      <div className="flex items-start justify-between gap-3 pb-3.5 mb-4 border-b border-gray-100">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-900">
            <Icon size={16} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
            {subtitle && (
              <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
