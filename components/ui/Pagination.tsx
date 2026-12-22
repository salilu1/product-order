import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({
  currentPage,
  lastPage,
  buildHref,
}: {
  currentPage: number;
  lastPage: number;
  buildHref: (page: number) => string;
}) {
  if (lastPage <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-1.5 pt-4"
    >
      <Link
        href={buildHref(Math.max(1, currentPage - 1))}
        scroll={false}
        aria-disabled={currentPage <= 1}
        className={`w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition ${
          currentPage <= 1
            ? "pointer-events-none opacity-40"
            : "hover:bg-slate-100"
        }`}
      >
        <ChevronLeft size={16} />
      </Link>

      {Array.from({ length: lastPage }, (_, i) => i + 1).map((pageNum) => (
        <Link
          key={pageNum}
          href={buildHref(pageNum)}
          scroll={false}
          aria-current={currentPage === pageNum ? "page" : undefined}
          className={`w-9 h-9 flex items-center justify-center rounded-xl text-sm font-bold transition ${
            currentPage === pageNum
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
        >
          {pageNum}
        </Link>
      ))}

      <Link
        href={buildHref(Math.min(lastPage, currentPage + 1))}
        scroll={false}
        aria-disabled={currentPage >= lastPage}
        className={`w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition ${
          currentPage >= lastPage
            ? "pointer-events-none opacity-40"
            : "hover:bg-slate-100"
        }`}
      >
        <ChevronRight size={16} />
      </Link>
    </nav>
  );
}
