import Link from "next/link";

export function MerkatoLogo({
  href = "/",
  subtitle,
  variant = "light",
  size = "md",
}: {
  href?: string;
  subtitle?: string;
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
}) {
  const iconSize = size === "lg" ? 38 : size === "sm" ? 30 : 34;
  const titleClass =
    size === "lg"
      ? "text-2xl font-black tracking-tight"
      : size === "sm"
        ? "text-base font-extrabold tracking-tight"
        : "text-xl font-black tracking-tight";

  const textColor = variant === "dark" ? "text-white" : "text-slate-900";
  const dotColor = variant === "dark" ? "text-teal-400" : "text-teal-600";
  const subtitleColor = variant === "dark" ? "text-teal-300" : "text-teal-700";

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 group focus-visible:outline-2 focus-visible:outline-teal-600 rounded-lg"
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-200 group-hover:scale-105"
      >
        <rect width="40" height="40" rx="10" fill="#0F172A" />
        <path
          d="M13 15.5V13.5C13 9.91015 15.9101 7 19.5 7H20.5C24.0899 7 27 9.91015 27 13.5V15.5"
          stroke="#2DD4BF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M9.5 15.5H30.5L29 31.5C28.88 32.63 27.93 33.5 26.8 33.5H13.2C12.07 33.5 11.12 32.63 11 31.5L9.5 15.5Z"
          fill="#0D9488"
        />
        <path
          d="M14.5 27.5V20.5L20 25L25.5 20.5V27.5"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="leading-none">
        <span className={`${titleClass} ${textColor}`}>
          Merkato<span className={dotColor}>.</span>
        </span>
        {subtitle && (
          <p className={`text-[11px] font-bold mt-0.5 ${subtitleColor}`}>
            {subtitle}
          </p>
        )}
      </div>
    </Link>
  );
}
