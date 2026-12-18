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
  const [pdfPageImages, setPdfPageImages] = useState<string[]>([]);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const isPdf = document
    ? document.contentType.toLowerCase().includes("pdf") ||
      document.fileName.toLowerCase().endsWith(".pdf")
    : false;

  useEffect(() => {
    setLoadError(null);
    setPdfPageImages([]);

    if (!document || !isPdf) {
      setResolvedPdfUrl(null);
      setLoadingPdf(false);
      return;
    }

    let cancelled = false;
    let createdBlobUrl: string | null = null;
    const createdPageUrls: string[] = [];

    async function loadPdf() {
      if (!document) return;
      setLoadingPdf(true);
      setResolvedPdfUrl(null);

      try {
        const response = await fetch(document.url);
        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "Document file was not found on the server (404). Please ask the admin to re-upload this Jathagam file."
              : `Unable to load document (status ${response.status}).`
          );
        }

        const buffer = await response.arrayBuffer();
        if (cancelled) return;

        if (document.url.startsWith("blob:")) {
          setResolvedPdfUrl(document.url);
        } else {
          const pdfBlob = new Blob([buffer], { type: "application/pdf" });
          createdBlobUrl = URL.createObjectURL(pdfBlob);
          setResolvedPdfUrl(createdBlobUrl);
        }

        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const loadingTask = pdfjsLib.getDocument({
          data: new Uint8Array(buffer),
        });
        const pdfDoc = await loadingTask.promise;

        const scale = Math.min(window.devicePixelRatio || 1, 2) * 1.4;

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
          if (cancelled) break;
          const page = await pdfDoc.getPage(pageNum);
          const viewport = page.getViewport({ scale });

          const canvas = window.document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);

          await page.render({ canvas, viewport }).promise;

          const pageUrl = await new Promise<string>((resolve, reject) => {
            canvas.toBlob(
              (blob) => {
                if (!blob) {
                  reject(new Error("Failed to render PDF page."));
                  return;
                }
                resolve(URL.createObjectURL(blob));
              },
              "image/png"
            );
          });

          if (cancelled) {
            URL.revokeObjectURL(pageUrl);
            break;
          }

          createdPageUrls.push(pageUrl);
          setPdfPageImages([...createdPageUrls]);
        }

        await loadingTask.destroy();
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Unable to load document."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingPdf(false);
        }
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
      for (const pageUrl of createdPageUrls) {
        URL.revokeObjectURL(pageUrl);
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

        <div className="flex flex-1 flex-col items-center overflow-auto bg-[#fffdf2] p-3 sm:p-4">
          {loadError ? (
            <div
              role="alert"
              className="my-auto w-full max-w-md rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700"
            >
              <p className="font-semibold">Unable to display document</p>
              <p className="mt-1 text-xs">{loadError}</p>
            </div>
          ) : isPdf ? (
            <div className="flex w-full flex-col gap-3">
              {loadingPdf && pdfPageImages.length === 0 && (
                <p className="py-12 text-center text-sm text-[#4b5563]">
                  Loading Jathagam PDF...
                </p>
              )}

              {pdfPageImages.map((pageUrl, idx) => (
                <div key={pageUrl} className="w-full">
                  {pdfPageImages.length > 1 && (
                    <p className="mb-1 text-center text-[11px] font-medium text-[#4b5563]">
                      Page {idx + 1} of {pdfPageImages.length}
                    </p>
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pageUrl}
                    alt={`${document.title} - Page ${idx + 1}`}
                    className="h-auto w-full rounded-xl border border-[#fde68a] bg-white shadow-sm"
                  />
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#fde68a] bg-[#fef9c3]/70 px-3 py-2 text-xs text-[#4b5563]">
                <span>Save or open this Jathagam PDF externally:</span>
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
              className="my-auto max-h-[75vh] max-w-full rounded-xl border border-[#fde68a] object-contain"
            />
          )}
        </div>
      </div>
    </div>
  );
}
