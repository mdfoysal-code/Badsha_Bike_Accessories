"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState, type TouchEvent as ReactTouchEvent } from "react";
import ImageLightbox from "./ImageLightbox";
import SmartImage from "./SmartImage";

export interface EmpireHistoryItem {
  id: number;
  title: string;
  year_label: string | null;
  story: string | null;
  photo_url: string;
}

type AlbumPage =
  | { kind: "entry"; item: EmpireHistoryItem; pageNum: number }
  | { kind: "cover"; pageNum: number };

function formatPage(n: number): string {
  return String(n).padStart(2, "0");
}

function LayFlatPage({
  page,
  side,
  isBangla,
  onZoom,
}: {
  page: AlbumPage;
  side: "left" | "right";
  isBangla: boolean;
  onZoom?: (item: EmpireHistoryItem) => void;
}) {
  const isLeft = side === "left";

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-white select-none ${
        isLeft ? "rounded-l-[3px]" : "rounded-r-[3px]"
      }`}
    >
      {/* Lay-flat full-bleed photo with subtle glossy highlight & spine curve */}
      {page.kind === "entry" ? (
        <>
          <SmartImage
            src={page.item.photo_url}
            alt={page.item.title}
            sizes="(max-width: 768px) 48vw, 460px"
            className="object-cover object-center"
          />

          {/* Bottom soft gradient for title / year / story */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3 pb-2.5 pt-10 text-white sm:px-5 sm:pb-4 sm:pt-14">
            {page.item.year_label && (
              <span className="mb-1 inline-block rounded-full bg-white/20 px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider text-white backdrop-blur-md sm:text-[10px]">
                {page.item.year_label}
              </span>
            )}
            <p className="line-clamp-1 text-xs font-extrabold tracking-tight drop-shadow sm:text-base">
              {page.item.title}
            </p>
            {page.item.story && (
              <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-white/85 sm:text-xs">
                {page.item.story}
              </p>
            )}
          </div>

          {onZoom && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onZoom(page.item);
              }}
              aria-label="Zoom history photo"
              className={`absolute top-2.5 z-20 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white opacity-85 backdrop-blur-sm transition hover:scale-105 hover:bg-black/75 hover:opacity-100 ${
                isLeft ? "left-2.5" : "right-2.5"
              }`}
            >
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
            </button>
          )}
        </>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#f8f7f4] via-[#efede7] to-[#e4e1d8] px-4 text-center text-[#1a1a1a]">
          <img
            src="/logo-badsha.png"
            alt="Badsha Empire"
            className="mb-3 h-14 w-14 rounded-full bg-black object-contain p-1.5 shadow-md sm:h-16 sm:w-16"
          />
          <p className="font-['Times_New_Roman',Times,serif] text-base font-bold tracking-wide text-[#111] sm:text-xl">
            Badsha Empire
          </p>
          <p className="mt-1 max-w-[190px] text-[11px] leading-relaxed text-neutral-600 sm:text-xs">
            {isBangla
              ? "শুরু থেকে আজ পর্যন্ত আমাদের পথচলার গল্প"
              : "Our Journey, Milestones & Legacy"}
          </p>
        </div>
      )}

      {/* Lay-flat curved center spine crease */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 z-10 w-9 sm:w-14 ${
          isLeft
            ? "right-0 bg-gradient-to-l from-black/30 via-black/10 to-transparent"
            : "left-0 bg-gradient-to-r from-black/25 via-black/[0.07] to-transparent"
        }`}
      />

      {/* Subtle top-light sheen on glossy album paper */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/10"
      />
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
  const pages: AlbumPage[] = [];
  if (entries.length === 0) {
    pages.push({ kind: "cover", pageNum: 1 }, { kind: "cover", pageNum: 2 });
  } else {
    entries.forEach((item, idx) => {
      pages.push({ kind: "entry", item, pageNum: idx + 1 });
    });
    if (pages.length % 2 !== 0) {
      pages.push({ kind: "cover", pageNum: pages.length + 1 });
    }
  }

  const totalSpreads = Math.max(1, Math.ceil(pages.length / 2));
  const [spread, setSpread] = useState(0);
  const [flipState, setFlipState] = useState<{
    dir: "next" | "prev";
    fromSpread: number;
    toSpread: number;
    active: boolean;
  } | null>(null);
  const [zoomItem, setZoomItem] = useState<EmpireHistoryItem | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const flipTimerRef = useRef<number | null>(null);

  const safeSpread = Math.min(spread, totalSpreads - 1);

  // Preload adjacent spread photos in the background so page flips are instant
  useEffect(() => {
    const adjacentIndices = [
      (safeSpread + 1) * 2,
      (safeSpread + 1) * 2 + 1,
      (safeSpread - 1) * 2,
      (safeSpread - 1) * 2 + 1,
    ];
    for (const idx of adjacentIndices) {
      const p = pages[idx];
      if (p?.kind === "entry" && p.item.photo_url) {
        const preloader = new window.Image();
        preloader.src = p.item.photo_url;
      }
    }
  }, [safeSpread, entries.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const triggerFlip = useCallback(
    (dir: "next" | "prev") => {
      if (flipState) return;
      const target = dir === "next" ? safeSpread + 1 : safeSpread - 1;
      if (target < 0 || target >= totalSpreads) return;

      setFlipState({
        dir,
        fromSpread: safeSpread,
        toSpread: target,
        active: false,
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFlipState((prev) => (prev ? { ...prev, active: true } : null));
        });
      });

      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = window.setTimeout(() => {
        setSpread(target);
        setFlipState(null);
      }, 650);
    },
    [flipState, safeSpread, totalSpreads]
  );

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

  const leftUnderIndex =
    flipState && flipState.dir === "prev"
      ? flipState.toSpread * 2
      : safeSpread * 2;
  const rightUnderIndex =
    flipState && flipState.dir === "next"
      ? flipState.toSpread * 2 + 1
      : safeSpread * 2 + 1;

  const leftPage = pages[leftUnderIndex] ?? pages[0];
  const rightPage = pages[rightUnderIndex] ?? pages[1] ?? pages[0];

  const flipFrontPage = flipState
    ? flipState.dir === "next"
      ? pages[flipState.fromSpread * 2 + 1]
      : pages[flipState.toSpread * 2 + 1]
    : null;
  const flipBackPage = flipState
    ? flipState.dir === "next"
      ? pages[flipState.toSpread * 2]
      : pages[flipState.fromSpread * 2]
    : null;

  const canPrev = safeSpread > 0 && !flipState;
  const canNext = safeSpread < totalSpreads - 1 && !flipState;

  return (
    <div className="mx-auto w-full max-w-4xl">
      {/* White Hardcover Lay-Flat Album with Stacked Page Edges */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative mx-auto w-full"
        style={{ perspective: "2200px" }}
      >
        {/* Crisp White Hardcover Frame */}
        <div className="relative rounded-[10px] bg-gradient-to-b from-[#ffffff] via-[#f5f5f3] to-[#e9e8e4] p-[6px] shadow-[0_24px_60px_-14px_rgba(0,0,0,0.55),0_8px_22px_-6px_rgba(0,0,0,0.35)] ring-1 ring-black/15 sm:rounded-[14px] sm:p-[9px]">
          {/* Stacked paper-page edges on left & right (like the reference lay-flat album) */}
          <div
            className="relative grid aspect-[1.6/1] w-full grid-cols-2 rounded-[4px] bg-white px-[5px] py-[2px] sm:px-[9px] sm:py-[3px]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to right, #e5e4df 0px, #ffffff 1px, #d8d7d2 2px, #f7f7f5 3px)",
            }}
          >
            {/* Left Full-Bleed Page */}
            <div
              onClick={() => canPrev && triggerFlip("prev")}
              className={`relative h-full min-h-0 w-full min-w-0 overflow-hidden ${
                canPrev ? "cursor-pointer" : ""
              }`}
            >
              <LayFlatPage
                page={leftPage}
                side="left"
                isBangla={isBangla}
                onZoom={setZoomItem}
              />
            </div>

            {/* Right Full-Bleed Page */}
            <div
              onClick={() => canNext && triggerFlip("next")}
              className={`relative h-full min-h-0 w-full min-w-0 overflow-hidden ${
                canNext ? "cursor-pointer" : ""
              }`}
            >
              <LayFlatPage
                page={rightPage}
                side="right"
                isBangla={isBangla}
                onZoom={setZoomItem}
              />
            </div>

            {/* Center Lay-Flat Seam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-[2px] left-1/2 z-20 w-[2px] -translate-x-1/2 bg-black/25 sm:inset-y-[3px]"
            />

            {/* 3D Turning Full-Bleed Leaf */}
            {flipState && flipFrontPage && flipBackPage && (
              <div
                className="pointer-events-none absolute inset-y-[2px] right-[5px] z-30 w-[calc(50%-5px)] origin-left transition-transform duration-[640ms] ease-[cubic-bezier(0.45,0.05,0.25,1)] sm:inset-y-[3px] sm:right-[9px] sm:w-[calc(50%-9px)]"
                style={{
                  transformStyle: "preserve-3d",
                  transform:
                    flipState.dir === "next"
                      ? flipState.active
                        ? "rotateY(-180deg)"
                        : "rotateY(0deg)"
                      : flipState.active
                        ? "rotateY(0deg)"
                        : "rotateY(-180deg)",
                }}
              >
                <div
                  className="absolute inset-0 shadow-[-12px_0_30px_rgba(0,0,0,0.35)]"
                  style={{ backfaceVisibility: "hidden" }}
                >
                  <LayFlatPage
                    page={flipFrontPage}
                    side="right"
                    isBangla={isBangla}
                  />
                </div>
                <div
                  className="absolute inset-0 shadow-[12px_0_30px_rgba(0,0,0,0.35)]"
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                  }}
                >
                  <LayFlatPage
                    page={flipBackPage}
                    side="left"
                    isBangla={isBangla}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Album Navigation */}
      <div className="mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => triggerFlip("prev")}
          disabled={!canPrev}
          aria-label="Previous history page"
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold backdrop-blur-md transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-35 sm:text-sm ${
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
          className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold backdrop-blur-md ${
            isDark
              ? "elev-surface-dark border-[#262626] bg-black/75 text-white/85"
              : "elev-surface-light border-[#dbdbdb] bg-white/90 text-black/80"
          }`}
        >
          {formatPage(safeSpread * 2 + 1)}–
          {formatPage(Math.min(safeSpread * 2 + 2, pages.length))} /{" "}
          {formatPage(pages.length)}
        </span>

        <button
          type="button"
          onClick={() => triggerFlip("next")}
          disabled={!canNext}
          aria-label="Next history page"
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold backdrop-blur-md transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-35 sm:text-sm ${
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

      {/* Fullscreen Zoom Lightbox */}
      {zoomItem && (
        <ImageLightbox
          media={[{ media_type: "image", media_url: zoomItem.photo_url }]}
          initialIndex={0}
          title={
            zoomItem.year_label
              ? `${zoomItem.year_label} · ${zoomItem.title}`
              : zoomItem.title
          }
          onClose={() => setZoomItem(null)}
        />
      )}
    </div>
  );
}
