/**
 * Flat, structured form section divider for customer onboarding and profile forms.
 */
export default function CustomerSectionCard({
  title,
  subtitle,
  tone = "default",
  children,
}) {
  const isAmber = tone === "amber";
  return (
    <section
      className={`rounded-lg border p-4 sm:p-5 ${
        isAmber
          ? "border-amber-200 bg-amber-50/50"
          : "border-slate-200 bg-white"
      }`}
    >
      <div
        className={`pb-2.5 mb-4 border-b ${
          isAmber ? "border-amber-200/80" : "border-slate-200"
        }`}
      >
        <h3
          className={`text-sm font-semibold ${
            isAmber ? "text-amber-950" : "text-slate-900"
          }`}
        >
          {title}
        </h3>
        {subtitle && (
          <p
            className={`text-xs mt-0.5 ${
              isAmber ? "text-amber-800/85" : "text-slate-500"
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
