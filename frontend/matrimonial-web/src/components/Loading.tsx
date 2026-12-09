interface LoadingProps {
  message?: string;
}

export function Loading({ message = "Loading..." }: LoadingProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-2xl border border-[#fde68a] bg-white p-10 text-center"
    >
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#fef9c3] border-t-[#facc15]" />
      <p className="mt-3 text-sm font-medium text-[#4b5563]">{message}</p>
    </div>
  );
}
