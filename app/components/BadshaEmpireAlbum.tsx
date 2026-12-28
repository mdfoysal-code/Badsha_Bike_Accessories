"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type TouchEvent as ReactTouchEvent,
} from "react";
import ImageLightbox from "./ImageLightbox";
import SmartImage from "./SmartImage";

export interface EmpireHistoryItem {
  id: number;
  title: string;
  year_label: string | null;
  story: string | null;
  photo_url: string;
}

function formatPage(n: number): string {
  return String(n).padStart(2, "0");
}

function MagazinePageFace({
  item,
  pageNum,
  totalPages,
  isBangla,
  onZoom,
}: {
  item: EmpireHistoryItem | null;
  pageNum: number;
  totalPages: number;
  isBangla: boolean;
  onZoom?: () => void;
}) {
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-gradient-to-br from-[#ffffff] via-[#fafaf8] to-[#efeee9] text-[#1a1a1a] select-none">
      {/* Subtle gutter shadow along the left edge next to the rolled spine */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-black/[0.16] via-black/[0.05] to-transparent sm:w-12"
      />

      {item ? (
        <div className="flex h-full min-h-0 flex-col p-4 pl-6 sm:p-7 sm:pl-10">
          {/* Top Big Photo Area (~62% height) — tap/click to zoom */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              onZoom?.();
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onZoom?.();
              }
            }}
            aria-label={`Zoom ${item.title}`}
            className="group relative h-[240px] w-full shrink-0 cursor-zoom-in overflow-hidden rounded-lg bg-[#e8e6df] shadow-[0_6px_18px_-4px_rgba(0,0,0,0.18),inset_0_0_0_1px_rgba(0,0,0,0.06)] sm:h-[310px] md:h-[380px]"
          >
            <SmartImage
              src={item.photo_url}
              alt={item.title}
              priority
              sizes="(max-width: 640px) 88vw, (max-width: 768px) 540px, 640px"
              className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
            />

            {/* Zoom pill indicator */}
            <span className="absolute right-2.5 top-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm transition group-hover:bg-black/80">
              <svg
                className="h-3.5 w-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14zm0-10v6m-3-3h6"
                />
              </svg>
              {isBangla ? "জুম" : "Zoom"}
            </span>
          </div>

          {/* Bottom Story Section: Title fixed, ONLY story text scrolls */}
          <div className="mt-4 flex min-h-0 flex-1 flex-col sm:mt-5">
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {item.year_label && (
                <span className="inline-block rounded-full bg-[#1a1a1a] px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wider text-white sm:text-xs">
                  {item.year_label}
                </span>
              )}
              <h3 className="font-['Times_New_Roman',Times,serif] text-xl font-bold leading-snug text-[#111] sm:text-2xl">
                {item.title}
              </h3>
            </div>

            {/* Scrollable Story Box (photo & title stay fixed) */}
            <div
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              className="mt-2.5 min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y pr-2 select-text [scrollbar-width:thin] [scrollbar-color:rgba(0,0,0,0.28)_transparent]"
            >
              {item.story ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700 sm:text-[15px] sm:leading-7">
                  {item.story}
                </p>
              ) : (
                <p className="text-xs italic text-neutral-400">
                  {isBangla
                    ? "বাদশা এম্পায়ারের একটি স্মরণীয় মুহূর্ত।"
                    : "A proud milestone from the journey of Badsha Empire."}
                </p>
              )}
            </div>

            {/* Clean Editorial Page Footer */}
            <div className="mt-3 flex shrink-0 items-center justify-between gap-2 border-t border-black/10 pt-2.5 text-[11px] tracking-[0.14em] text-neutral-500">
              <span className="truncate font-semibold uppercase">
                History of Badsha Empire
              </span>
              <span className="shrink-0 whitespace-nowrap font-mono font-bold text-neutral-600">
                {formatPage(pageNum)} / {formatPage(totalPages)}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex h-full flex-col items-center justify-center px-6 py-16 text-center">
          <p className="font-['Times_New_Roman',Times,serif] text-2xl font-bold text-[#111] sm:text-3xl">
            History of Badsha Empire
          </p>
          <p className="mt-2 max-w-xs text-sm text-neutral-500">
            {isBangla
              ? "শুরু থেকে আজ পর্যন্ত আমাদের পথচলার গল্প ও ছবি শীঘ্রই যুক্ত হবে।"
              : "Our journey, milestones, and stories will appear here soon."}
          </p>
        </div>
      )}
    </div>
  );
}

export default function BadshaEmpireAlbum({
  entries,
  isDark,
  isBangla,
}: {
  entries: EmpireHistoryItem[];
  isDark: boolean;
  isBangla: boolean;
}) {
  const count = entries.length;
  const [pageIndex, setPageIndex] = useState(0);
  const [flipState, setFlipState] = useState<{
    dir: "next" | "prev";
    fromIdx: number;
    toIdx: number;
    active: boolean;
  } | null>(null);
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);

  const touchStartXRef = useRef<number | null>(null);
  const flipTimerRef = useRef<number | null>(null);

  const safeIndex = count > 0 ? Math.min(pageIndex, count - 1) : 0;

  const triggerFlip = useCallback(
    (dir: "next" | "prev") => {
      if (flipState || count <= 1) return;
      const target = dir === "next" ? safeIndex + 1 : safeIndex - 1;
      if (target < 0 || target >= count) return;

      setFlipState({
        dir,
        fromIdx: safeIndex,
        toIdx: target,
        active: false,
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFlipState((prev) => (prev ? { ...prev, active: true } : null));
        });
      });

      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = window.setTimeout(() => {
        setPageIndex(target);
        setFlipState(null);
      }, 640);
    },
    [count, flipState, safeIndex]
  );

  // Preload next & previous page photos so page flips are instant
  useEffect(() => {
    if (count <= 1) return;
    for (const idx of [safeIndex + 1, safeIndex - 1]) {
      if (idx >= 0 && idx < count && entries[idx]?.photo_url) {
        const pre = new window.Image();
        pre.src = entries[idx].photo_url;
      }
    }
  }, [count, entries, safeIndex]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    };
  }, []);

  function handleTouchStart(e: ReactTouchEvent<HTMLDivElement>) {
    if (e.touches.length !== 1) return;
    touchStartXRef.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e: ReactTouchEvent<HTMLDivElement>) {
    if (touchStartXRef.current === null || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (dx < -45) triggerFlip("next");
    else if (dx > 45) triggerFlip("prev");
  }

  const baseIdx =
    flipState && flipState.dir === "next" ? flipState.toIdx : safeIndex;
  const baseItem = count > 0 ? entries[baseIdx] : null;

  const flipFrontItem =
    flipState && count > 0
      ? entries[flipState.dir === "next" ? flipState.fromIdx : flipState.toIdx]
      : null;

  const canPrev = safeIndex > 0 && !flipState;
  const canNext = safeIndex < count - 1 && !flipState;

  const lightboxMedia = entries.map((e) => ({
    media_type: "image" as const,
    media_url: e.photo_url,
  }));

  return (
    <div className="mx-auto w-full max-w-[440px] sm:max-w-[580px] md:max-w-[700px]">
      {/* Strictly Fixed-Size Rolled-Spine Magazine Book (never stretches/shrinks with text length) */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`relative mx-auto flex h-[560px] w-full items-stretch rounded-l-[16px] rounded-r-[5px] sm:h-[660px] md:h-[760px] ${
          isDark
            ? "shadow-[-9px_-16px_32px_0px_rgba(0,0,0,0.66),-3px_-6px_14px_0px_rgba(0,0,0,0.45)]"
            : "shadow-[-8px_-14px_24px_0px_rgba(255,255,255,0.46),-3px_-6px_12px_0px_rgba(255,255,255,0.32),0_2px_8px_rgba(0,0,0,0.10)]"
        }`}
        style={{ perspective: "2200px" }}
      >
        {/* Left Rolled Cylindrical Page Spine (matching the reference photo) */}
        <div
          aria-hidden="true"
          onClick={() => canPrev && triggerFlip("prev")}
          title={canPrev ? (isBangla ? "আগের পাতা" : "Previous page") : undefined}
          className={`relative z-30 w-10 shrink-0 rounded-l-[16px] rounded-r-[4px] sm:w-14 md:w-16 ${
            canPrev ? "cursor-pointer" : ""
          }`}
          style={{
            background:
              "linear-gradient(to right, #f3f2ee 0%, #ffffff 30%, #f0efeb 58%, #d2d1cc 84%, #a8a7a2 100%)",
            boxShadow:
              "inset 0 6px 10px -4px rgba(255,255,255,0.9), inset 0 -8px 12px -4px rgba(0,0,0,0.14), 6px 0 18px -4px rgba(0,0,0,0.28)",
          }}
        />

        {/* Right Main Flat White Page + Stacked Right Edges */}
        <div className="relative h-full min-h-0 flex-1 rounded-r-[5px] bg-white pr-[7px] sm:pr-[10px]">
          {/* Stacked paper edge lines on far right */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-[2px] right-0 w-[7px] rounded-r-[4px] sm:w-[10px]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to right, #e7e6e1 0px, #ffffff 1px, #d1d0cb 2px, #f6f5f2 3px)",
            }}
          />

          {/* Underlying Static Page */}
          <div className="relative h-full w-full overflow-hidden rounded-r-[3px]">
            <MagazinePageFace
              item={baseItem}
              pageNum={baseIdx + 1}
              totalPages={Math.max(1, count)}
              isBangla={isBangla}
              onZoom={() => count > 0 && setZoomIndex(baseIdx)}
            />
          </div>

          {/* 3D Turning Page Leaf (hinged at the left rolled spine) */}
          {flipState && flipFrontItem && (
            <div
              className="pointer-events-none absolute inset-y-0 left-0 right-[7px] z-20 origin-left transition-transform duration-[620ms] ease-[cubic-bezier(0.45,0.05,0.25,1)] sm:right-[10px]"
              style={{
                transformStyle: "preserve-3d",
                transform:
                  flipState.dir === "next"
                    ? flipState.active
                      ? "rotateY(-165deg)"
                      : "rotateY(0deg)"
                    : flipState.active
                      ? "rotateY(0deg)"
                      : "rotateY(-165deg)",
              }}
            >
              {/* Front of turning page */}
              <div
                className="absolute inset-0 overflow-hidden rounded-r-[3px] shadow-[-10px_0_30px_rgba(0,0,0,0.3)]"
                style={{ backfaceVisibility: "hidden" }}
              >
                <MagazinePageFace
                  item={flipFrontItem}
                  pageNum={
                    (flipState.dir === "next"
                      ? flipState.fromIdx
                      : flipState.toIdx) + 1
                  }
                  totalPages={Math.max(1, count)}
                  isBangla={isBangla}
                />
              </div>

              {/* Clean white back of turning paper leaf */}
              <div
                className="absolute inset-0 rounded-l-[3px] bg-gradient-to-l from-[#f7f6f2] via-[#ecebe6] to-[#deddd7] shadow-[10px_0_30px_rgba(0,0,0,0.25)]"
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Magazine Page Navigation */}
      <div className="mt-5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => triggerFlip("prev")}
          disabled={!canPrev}
          aria-label="Previous history page"
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold backdrop-blur-md transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-35 sm:text-sm ${
            isDark
              ? "elev-btn-dark border-[#262626] bg-black/80 text-white hover:bg-[#262626]"
              : "elev-btn-light border-[#dbdbdb] bg-white/90 text-black hover:bg-[#efefef]"
          }`}
        >
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 19l-7-7 7-7"
            />
          </svg>
          {isBangla ? "আগের পাতা" : "Prev"}
        </button>

        <span
          className={`rounded-full border px-4 py-1.5 font-mono text-xs font-bold backdrop-blur-md ${
            isDark
              ? "elev-surface-dark border-[#262626] bg-black/75 text-white/85"
              : "elev-surface-light border-[#dbdbdb] bg-white/90 text-black/80"
          }`}
        >
          {formatPage(safeIndex + 1)} / {formatPage(Math.max(1, count))}
        </span>

        <button
          type="button"
          onClick={() => triggerFlip("next")}
          disabled={!canNext}
          aria-label="Next history page"
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold backdrop-blur-md transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-35 sm:text-sm ${
            isDark
              ? "elev-btn-dark border-[#262626] bg-black/80 text-white hover:bg-[#262626]"
              : "elev-btn-light border-[#dbdbdb] bg-white/90 text-black hover:bg-[#efefef]"
          }`}
        >
          {isBangla ? "পরের পাতা" : "Next"}
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 5l7 7-7 7"
            />
          </svg>
        </button>
      </div>

      {/* Fullscreen Zoomable Lightbox */}
      {zoomIndex !== null && entries[zoomIndex] && (
        <ImageLightbox
          media={lightboxMedia}
          initialIndex={zoomIndex}
          title={
            entries[zoomIndex].year_label
              ? `${entries[zoomIndex].year_label} · ${entries[zoomIndex].title}`
              : entries[zoomIndex].title
          }
          onClose={() => setZoomIndex(null)}
        />
      )}
    </div>
  );
}
