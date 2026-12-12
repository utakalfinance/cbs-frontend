import brandLogo from "../../assets/image.png";

/**
 * Institutional emblem for headers, auth screens, and printable banking documents.
 */
export default function BrandMark({ className = "h-10 w-10 rounded-lg" }) {
  return (
    <div
      className={`shrink-0 overflow-hidden border border-slate-200 bg-white p-0.5 flex items-center justify-center ${className}`}
    >
      <img
        src={brandLogo}
        alt="New Utkal Finance Ltd. Logo"
        className="h-full w-full object-contain"
      />
    </div>
  );
}
