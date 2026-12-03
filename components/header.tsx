"use client";

import Image from "next/image";
import type { ReactNode } from "react";

interface HeaderProps {
  actions?: ReactNode;
  wide?: boolean;
}

export function Header({ actions, wide = false }: HeaderProps) {
  return (
    <header className="relative z-40 border-b border-line bg-surface/95 backdrop-blur-xs sm:sticky sm:top-0">
      <div
        className={[
          "mx-auto flex min-h-16 flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-6",
          wide ? "max-w-7xl lg:px-8" : "max-w-3xl",
        ].join(" ")}
      >
        <div className="flex items-center gap-2">
          <span className="relative block size-9 shrink-0 overflow-hidden rounded-xl border border-line bg-panel">
            <Image
              src="/icons/icon-96x96.png"
              alt=""
              fill
              sizes="36px"
              priority
              unoptimized
              className="object-contain"
            />
          </span>
          <span className="block text-[15px] font-bold leading-tight text-text sm:text-lg">
            MisGastos
          </span>
        </div>

        {actions ? (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
