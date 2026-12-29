"use client";

import { useEffect, useState } from "react";
import { requestThumb } from "./thumbs";

export function Thumb({ k, job, className = "" }: { k: string; job: () => string; className?: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    setUrl("");
    return requestThumb(k, job, setUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className={`aspect-square w-full rounded-lg object-cover ${className}`} draggable={false} />
  ) : (
    <div className={`aspect-square w-full animate-pulse rounded-lg bg-white/10 ${className}`} />
  );
}

export function Pager({ page, pages, onPage, total }: { page: number; pages: number; onPage: (p: number) => void; total: number }) {
  const b = "rounded-md bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20 disabled:opacity-30";
  return (
    <div className="mt-3 flex items-center justify-between gap-2 text-xs text-white/60">
      <button className={b} disabled={page <= 0} onClick={() => onPage(0)} aria-label="Halaman pertama">«</button>
      <button className={b} disabled={page <= 0} onClick={() => onPage(page - 1)}>‹ Sebelumnya</button>
      <span className="tabular-nums">
        {page + 1}/{Math.max(1, pages)} · {total.toLocaleString("id-ID")} item
      </span>
      <button className={b} disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>Berikutnya ›</button>
      <button className={b} disabled={page >= pages - 1} onClick={() => onPage(pages - 1)} aria-label="Halaman terakhir">»</button>
    </div>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <div className="mb-1.5 mt-4 text-[11px] font-bold uppercase tracking-wider text-white/50">{children}</div>;
}

export function Chip({ on, onClick, children, title }: { on?: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${on ? "bg-amber-400 text-black" : "bg-white/10 text-white/80 hover:bg-white/20"}`}
    >
      {children}
    </button>
  );
}

export const selectCls = "w-full rounded-lg border border-white/10 bg-[#1a1722] px-3 py-2 text-sm text-white outline-none focus:border-amber-400";
export const inputCls = selectCls;
