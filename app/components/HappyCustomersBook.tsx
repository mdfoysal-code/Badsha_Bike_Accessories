"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState, type TouchEvent as ReactTouchEvent } from "react";
import ImageLightbox from "./ImageLightbox";
import SmartImage from "./SmartImage";

export interface HappyCustomerItem {
  id: number;
  customer_name: string;
  bike_model: string | null;
  caption: string | null;
  photo_url: string;
}

type PageData =
  | { kind: "customer"; item: HappyCustomerItem; pageNum: number }
  | { kind: "cover"; pageNum: number };

function formatPageNum(n: number): string {
  return String(n).padStart(2, "0");
}

function BookPageContent({
  page,
  side,
  isBangla,
  onZoom,
}: {
  page: PageData;
  side: "left" | "right";
  isBangla: boolean;
  onZoom?: (item: HappyCustomerItem) => void;
}) {
  const isLeft = side === "left";

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#f8f7f3] text-[#1c1c1c] select-none ${
        isLeft
          ? "rounded-l-[4px] pl-4 pr-3 pt-4 pb-3 sm:pl-7 sm:pr-5 sm:pt-7 sm:pb-5"
          : "rounded-r-[4px] pl-3 pr-4 pt-4 pb-3 sm:pl-5 sm:pr-7 sm:pt-7 sm:pb-5"
      }`}
    >
      {/* Realistic center-spine crease gradient */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 z-10 w-8 sm:w-12 ${
          isLeft
            ? "right-0 bg-gradient-to-l from-black/[0.14] via-black/[0.04] to-transparent"
            : "left-0 bg-gradient-to-r from-black/[0.12] via-black/[0.03] to-transparent"
        }`}
      />

      {/* Main Photo / Cover */}
      {page.kind === "customer" ? (
        <div className="relative min-h-0 flex-1 overflow-hidden bg-[#eae7df] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]">
          <SmartImage
            src={page.item.photo_url}
            alt={page.item.customer_name}
            sizes="(max-width: 768px) 46vw, 420px"
            className="object-cover object-center transition-transform duration-500"
          />
          {onZoom && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onZoom(page.item);
              }}
              aria-label="Zoom photo"
              className="absolute right-2 top-2 z-20 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white opacity-80 backdrop-blur-sm transition hover:scale-105 hover:bg-black/75 hover:opacity-100"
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
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center border border-black/10 bg-[#f1efe9] px-4 text-center">
          <img
            src="/logo-badsha.png"
            alt="Badsha Bike Accessories"
            className="mb-3 h-14 w-14 rounded-full bg-black object-contain p-1.5 shadow-md sm:h-16 sm:w-16"
          />
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#1a1a1a] sm:text-sm">
            Badsha Bike Accessories
          </p>
          <p className="mt-1.5 max-w-[180px] text-[11px] leading-relaxed text-neutral-500">
            {isBangla
              ? "আমাদের সন্তুষ্ট রাইডারদের স্মৃতি অ্যালবাম"
              : "Our Happy Riders & Delivery Memories"}
          </p>
        </div>
      )}

      {/* Editorial Footer: Page Number (outer) + Customer Name / Bike Model (inner) */}
      <div
        className={`mt-2.5 flex items-baseline justify-between gap-2 pt-1 text-[10px] tracking-[0.14em] text-neutral-500 sm:mt-3.5 sm:text-xs ${
          isLeft ? "flex-row" : "flex-row-reverse"
        }`}
      >
        <span className="shrink-0 font-mono text-[10px] text-neutral-400 sm:text-[11px]">
          {formatPageNum(page.pageNum)}
        </span>
        <div
          className={`min-w-0 truncate uppercase ${
            isLeft ? "text-right" : "text-left"
          }`}
        >
          {page.kind === "customer" ? (
            <>
              <span className="font-semibold text-neutral-700">
                {page.item.customer_name}
              </span>
              {page.item.bike_model && (
                <span className="ml-1.5 hidden text-[10px] text-neutral-400 sm:inline">
                  · {page.item.bike_model}
                </span>
              )}
            </>
          ) : (
            <span className="font-semibold text-neutral-600">
              {isBangla ? "হ্যাপি কাস্টমার" : "HAPPY RIDERS"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function HappyCustomersBook({
  customers,
  isDark,
  isBangla,
}: {
  customers: HappyCustomerItem[];
  isDark: boolean;
  isBangla: boolean;
}) {
  // Build an even list of pages (each spread shows 2 pages side by side)
  const pages: PageData[] = [];
  if (customers.length === 0) {
    pages.push({ kind: "cover", pageNum: 1 }, { kind: "cover", pageNum: 2 });
  } else {
    customers.forEach((item, idx) => {
      pages.push({ kind: "customer", item, pageNum: idx + 1 });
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
  const [zoomItem, setZoomItem] = useState<HappyCustomerItem | null>(null);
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
      if (p?.kind === "customer" && p.item.photo_url) {
        const preloader = new window.Image();
        preloader.src = p.item.photo_url;
      }
    }
  }, [safeSpread, customers.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const triggerFlip = useCallback(
    (dir: "next" | "prev") => {
      if (flipState) return;
      const target =
        dir === "next" ? safeSpread + 1 : safeSpread - 1;
      if (target < 0 || target >= totalSpreads) return;

      setFlipState({
        dir,
        fromSpread: safeSpread,
        toSpread: target,
        active: false,
      });

      // Trigger CSS 3D rotation on next frame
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

  // Determine which static pages are visible underneath during a flip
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

  // Flipping leaf front & back faces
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
      {/* Hardcover Open Book Container */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative mx-auto w-full"
        style={{ perspective: "2200px" }}
      >
        {/* Outer Dark Hardcover Binding */}
        <div className="relative rounded-[14px] bg-[#16201c] p-[8px] shadow-[0_26px_65px_-14px_rgba(0,0,0,0.65),0_10px_24px_-8px_rgba(0,0,0,0.45)] ring-1 ring-white/10 sm:rounded-[18px] sm:p-[12px]">
          {/* Subtle page thickness edge on left & right */}
          <div className="relative grid aspect-[1.48/1] w-full grid-cols-2 rounded-[6px] bg-[#e9e6de] shadow-inner">
            {/* Left Page (click to turn back) */}
            <div
              onClick={() => canPrev && triggerFlip("prev")}
              className={`relative h-full min-h-0 w-full min-w-0 overflow-hidden ${
                canPrev ? "cursor-pointer" : ""
              }`}
            >
              <BookPageContent
                page={leftPage}
                side="left"
                isBangla={isBangla}
                onZoom={setZoomItem}
              />
            </div>

            {/* Right Page (click to turn forward) */}
            <div
              onClick={() => canNext && triggerFlip("next")}
              className={`relative h-full min-h-0 w-full min-w-0 overflow-hidden ${
                canNext ? "cursor-pointer" : ""
              }`}
            >
              <BookPageContent
                page={rightPage}
                side="right"
                isBangla={isBangla}
                onZoom={setZoomItem}
              />
            </div>

            {/* Center Spine Seam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-[2px] -translate-x-1/2 bg-black/20"
            />

            {/* 3D Turning Page Leaf */}
            {flipState && flipFrontPage && flipBackPage && (
              <div
                className="pointer-events-none absolute inset-y-0 right-0 z-30 w-1/2 origin-left transition-transform duration-[640ms] ease-[cubic-bezier(0.45,0.05,0.25,1)]"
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
                {/* Front side (Right-hand page face) */}
                <div
                  className="absolute inset-0 shadow-[-10px_0_28px_rgba(0,0,0,0.28)]"
                  style={{ backfaceVisibility: "hidden" }}
                >
                  <BookPageContent
                    page={flipFrontPage}
                    side="right"
                    isBangla={isBangla}
                  />
                </div>

                {/* Back side (Left-hand page face) */}
                <div
                  className="absolute inset-0 shadow-[10px_0_28px_rgba(0,0,0,0.28)]"
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                  }}
                >
                  <BookPageContent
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

      {/* Bottom Book Navigation Controls */}
      <div className="mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => triggerFlip("prev")}
          disabled={!canPrev}
          aria-label="Previous page"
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
          {formatPageNum(safeSpread * 2 + 1)}–
          {formatPageNum(Math.min(safeSpread * 2 + 2, pages.length))} /{" "}
          {formatPageNum(pages.length)}
        </span>

        <button
          type="button"
          onClick={() => triggerFlip("next")}
          disabled={!canNext}
          aria-label="Next page"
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
            zoomItem.bike_model
              ? `${zoomItem.customer_name} — ${zoomItem.bike_model}`
              : zoomItem.customer_name
          }
          onClose={() => setZoomItem(null)}
        />
      )}
    </div>
  );
}
