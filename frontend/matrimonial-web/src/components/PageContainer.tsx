import { ReactNode } from "react";

interface PageContainerProps {
  children: ReactNode;
  wide?: boolean;
}

export function PageContainer({ children, wide = false }: PageContainerProps) {
  return (
    <section
      className={
        wide
          ? "w-full px-3 py-5 sm:px-5 sm:py-6 lg:px-6"
          : "mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
      }
    >
      {children}
    </section>
  );
}
