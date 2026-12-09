"use client";

interface PaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
}

export function Pagination({
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50],
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startItem = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalCount);

  const pages: number[] = [];
  const startPage = Math.max(1, safePage - 2);
  const endPage = Math.min(totalPages, safePage + 2);
  for (let p = startPage; p <= endPage; p++) {
    pages.push(p);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#fde68a] bg-[#fffdf2] px-4 py-3 text-xs text-[#1f2937]">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-medium text-[#4b5563]">
          Showing <strong className="text-[#1f2937]">{startItem}</strong>&ndash;
          <strong className="text-[#1f2937]">{endItem}</strong> of{" "}
          <strong className="text-[#1f2937]">{totalCount}</strong>
        </span>

        {onPageSizeChange && (
          <label className="flex items-center gap-1.5 text-[#4b5563]">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="rounded-lg border border-[#fde68a] bg-white px-2 py-1 text-xs font-semibold text-[#1f2937] focus:border-[#facc15] focus:outline-none"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="rounded-lg border border-[#fde68a] bg-white px-2.5 py-1 font-semibold text-[#1f2937] hover:bg-[#fef9c3] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Previous
        </button>

        {startPage > 1 && (
          <>
            <button
              type="button"
              onClick={() => onPageChange(1)}
              className="rounded-lg border border-[#fde68a] bg-white px-2.5 py-1 font-semibold text-[#1f2937] hover:bg-[#fef9c3]"
            >
              1
            </button>
            {startPage > 2 && (
              <span className="px-1 text-[#4b5563]">...</span>
            )}
          </>
        )}

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === safePage ? "page" : undefined}
            className={`rounded-lg border px-2.5 py-1 font-semibold ${
              p === safePage
                ? "border-[#facc15] bg-[#fef08a] text-[#1f2937]"
                : "border-[#fde68a] bg-white text-[#1f2937] hover:bg-[#fef9c3]"
            }`}
          >
            {p}
          </button>
        ))}

        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && (
              <span className="px-1 text-[#4b5563]">...</span>
            )}
            <button
              type="button"
              onClick={() => onPageChange(totalPages)}
              className="rounded-lg border border-[#fde68a] bg-white px-2.5 py-1 font-semibold text-[#1f2937] hover:bg-[#fef9c3]"
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="rounded-lg border border-[#fde68a] bg-white px-2.5 py-1 font-semibold text-[#1f2937] hover:bg-[#fef9c3] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
        </button>
      </div>
    </div>
  );
}
