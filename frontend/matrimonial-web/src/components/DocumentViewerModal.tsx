"use client";

import { useEffect, useState } from "react";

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
  const [resolvedPdfUrl, setResolvedPdfUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const isPdf = document
    ? document.contentType.toLowerCase().includes("pdf") ||
      document.fileName.toLowerCase().endsWith(".pdf")
    : false;

  useEffect(() => {
    setLoadError(null);

    if (!document || !isPdf) {
      setResolvedPdfUrl(null);
      setLoadingPdf(false);
      return;
    }

    if (document.url.startsWith("blob:")) {
      setResolvedPdfUrl(document.url);
      setLoadingPdf(false);
      return;
    }

    let cancelled = false;
    let createdBlobUrl: string | null = null;
    setLoadingPdf(true);
    setResolvedPdfUrl(null);

    fetch(document.url)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "Document file was not found on the server (404). Please ask the admin to re-upload this Jathagam file."
              : `Unable to load document (status ${response.status}).`
          );
        }
        const blob = await response.blob();
        const pdfBlob =
          blob.type && blob.type.includes("pdf")
            ? blob
            : new Blob([blob], { type: "application/pdf" });
        createdBlobUrl = URL.createObjectURL(pdfBlob);
        if (!cancelled) {
          setResolvedPdfUrl(createdBlobUrl);
        } else {
          URL.revokeObjectURL(createdBlobUrl);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Unable to load document."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingPdf(false);
        }
      });

    return () => {
      cancelled = true;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [document, isPdf]);

  if (!document) return null;

  const activeUrl = isPdf ? (resolvedPdfUrl ?? document.url) : document.url;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={document.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#fde68a] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#fde68a] bg-[#fef9c3] px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-[#1f2937]">
              {document.title}
            </h3>
            <p className="truncate text-xs text-[#4b5563]">
              {document.fileName}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {!loadError && (
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#facc15] bg-white px-3 py-1.5 text-xs font-semibold text-[#1f2937] hover:bg-[#fef08a]"
              >
                Open in New Tab
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#facc15] bg-[#fef08a] px-3 py-1.5 text-xs font-semibold text-[#1f2937] hover:bg-[#fde047]"
            >
              Close
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center overflow-auto bg-[#fffdf2] p-4">
          {loadError ? (
            <div
              role="alert"
              className="w-full max-w-md rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700"
            >
              <p className="font-semibold">Unable to display document</p>
              <p className="mt-1 text-xs">{loadError}</p>
            </div>
          ) : isPdf ? (
            loadingPdf ? (
              <p className="py-12 text-sm text-[#4b5563]">
                Loading Jathagam PDF...
              </p>
            ) : (
              <div className="flex w-full flex-col gap-3">
                <iframe
                  src={activeUrl}
                  title={document.title}
                  className="h-[62vh] w-full rounded-xl border border-[#fde68a] bg-white sm:h-[70vh]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#fde68a] bg-[#fef9c3]/70 px-3 py-2 text-xs text-[#4b5563]">
                  <span>
                    If the PDF preview is blank on mobile, open or download it directly:
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={activeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-[#facc15] bg-white px-2.5 py-1 font-semibold text-[#1f2937] hover:bg-[#fef08a]"
                    >
                      Open PDF
                    </a>
                    <a
                      href={activeUrl}
                      download={document.fileName}
                      className="rounded-lg border border-[#facc15] bg-[#fef08a] px-2.5 py-1 font-semibold text-[#1f2937] hover:bg-[#fde047]"
                    >
                      Download
                    </a>
                  </div>
                </div>
              </div>
            )
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={document.url}
              alt={document.title}
              onError={() =>
                setLoadError(
                  "Image file was not found on the server (404). Please ask the admin to re-upload this image."
                )
              }
              className="max-h-[75vh] max-w-full rounded-xl border border-[#fde68a] object-contain"
            />
          )}
        </div>
      </div>
    </div>
  );
}
