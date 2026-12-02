"use client";

import Image from "next/image";
import type { ReactNode } from "react";

interface HeaderProps {
  actions?: ReactNode;
}

export function Header({ actions }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-xs">
      <div className="mx-auto flex min-h-16 max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="relative block size-9 shrink-0 overflow-hidden rounded-xl border border-line bg-panel">
            <Image
              src="/icons/icon-96x96.png"
              alt=""
              fill
              sizes="36px"
              priority
              className="object-contain"
            />
          </span>
          <div>
            <h1 className="text-base font-bold leading-tight text-text sm:text-lg">
              Gestión de Gastos
            </h1>
            <p className="text-[13px] leading-tight text-muted">Cartera offline</p>
          </div>
        </div>

        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
