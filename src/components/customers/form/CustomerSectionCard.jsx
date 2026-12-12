export default function CustomerSectionCard({
  icon: Icon,
  title,
  subtitle,
  tone = "default",
  children,
}) {
  const isAmber = tone === "amber";
  return (
    <section
      className={`rounded-xl border p-4 sm:p-5 shadow-2xs ${
        isAmber
          ? "border-amber-200 bg-amber-50/60"
          : "border-gray-200/90 bg-white"
      }`}
    >
      <div
        className={`flex items-start gap-3 pb-3.5 mb-4 border-b ${
          isAmber ? "border-amber-200/70" : "border-gray-100"
        }`}
      >
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            isAmber
              ? "bg-amber-100 text-amber-800"
              : "bg-blue-50 text-blue-900"
          }`}
        >
          <Icon size={16} />
        </div>
        <div className="min-w-0">
          <h3
            className={`text-sm font-semibold ${
              isAmber ? "text-amber-950" : "text-gray-900"
            }`}
          >
            {title}
          </h3>
          {subtitle && (
            <p
              className={`text-xs mt-0.5 ${
                isAmber ? "text-amber-800/80" : "text-gray-500"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}
