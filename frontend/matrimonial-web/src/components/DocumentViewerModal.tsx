"use client";

export interface PreviewDocument {
  title: string;
  url: string;
  contentType: string;
  fileName: string;
}

interface DocumentViewerModalProps {
  document: PreviewDocument | null;
  onClose: () => void;
}

export function DocumentViewerModal({
  document,
  onClose,
}: DocumentViewerModalProps) {
  if (!document) return null;

  const isPdf = document.contentType.toLowerCase().includes("pdf");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={document.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#fde68a] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#fde68a] bg-[#fef9c3] px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-[#1f2937]">
              {document.title}
            </h3>
            <p className="truncate text-xs text-[#4b5563]">
              {document.fileName}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={document.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#facc15] bg-white px-3 py-1.5 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a]"
            >
              Open in New Tab
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#facc15] bg-[#fef08a] px-3 py-1.5 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047]"
            >
              Close
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-[#fffdf2] p-4">
          {isPdf ? (
            <iframe
              src={document.url}
              title={document.title}
              className="h-[72vh] w-full rounded-xl border border-[#fde68a] bg-white"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={document.url}
              alt={document.title}
              className="max-h-[75vh] max-w-full rounded-xl border border-[#fde68a] object-contain"
            />
          )}
        </div>
      </div>
    </div>
  );
}
