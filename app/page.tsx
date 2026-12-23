"use client";

/* eslint-disable @next/next/no-img-element */

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { BrandWithBikes, MotorcycleWithMedia } from "@/lib/db";
import BikePost, { formatPrice } from "./components/BikePost";
import {
  AboutModal,
  BikeDetailsModal,
  BookNowModal,
  BrandLogoBadge,
  FACEBOOK_URL,
  GMAIL_ADDRESS,
  INSTAGRAM_URL,
  PHONE_NUMBER,
  WHATSAPP_URL,
} from "./components/BikeModals";

type ViewMode = "landing" | "second-hand" | "electric" | "parts";

/** Compact 1/4-size bike card for Brand groups (Page 2) & Search (Page 5) */
function CompactBikeCard({
  bike,
  isDark,
  onClick,
}: {
  bike: MotorcycleWithMedia;
  isDark: boolean;
  onClick: () => void;
}) {
  const thumb = bike.images[0] ?? bike.image_url;
  const isAvailable = bike.status === "Available";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-xl border text-left shadow-sm backdrop-blur-md transition hover:-translate-y-0.5 hover:border-[#0095f6] ${
        isDark
          ? "border-[#262626] bg-black/80 text-[#f5f5f5]"
          : "border-[#dbdbdb] bg-white/92 text-[#000000]"
      }`}
    >
      <div className="relative aspect-square w-full overflow-hidden bg-black">
        {thumb ? (
          <img
            src={thumb}
            alt={bike.model_name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
            No photo
          </div>
        )}
        <span
          className={`absolute left-1.5 top-1.5 h-2 w-2 rounded-full ${
            isAvailable ? "bg-emerald-400" : "bg-rose-500"
          }`}
          title={bike.status}
        />
      </div>

      <div className="flex flex-1 flex-col gap-0.5 p-2.5">
        <p className="text-xs font-extrabold text-[#0095f6] sm:text-sm">
          {formatPrice(bike.price)}
        </p>
        <p className="line-clamp-1 text-xs font-semibold sm:text-sm">
          {bike.model_name}
        </p>
      </div>
    </button>
  );
}

export default function Home() {
  const [isDark, setIsDark] = useState(true);
  const [isBangla, setIsBangla] = useState(false);
  const [view, setView] = useState<ViewMode>("landing");
  const [searchQuery, setSearchQuery] = useState("");
  const [bikes, setBikes] = useState<MotorcycleWithMedia[]>([]);
  const [brands, setBrands] = useState<BrandWithBikes[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailsBike, setDetailsBike] = useState<MotorcycleWithMedia | null>(
    null
  );
  const [bookingBike, setBookingBike] = useState<MotorcycleWithMedia | null>(
    null
  );
  const [showAbout, setShowAbout] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        setLoading(true);
        const [bikesRes, brandsRes] = await Promise.all([
          fetch("/api/motorcycles", { cache: "no-store" }),
          fetch("/api/brands", { cache: "no-store" }),
        ]);
        const bikesJson = await bikesRes.json();
        const brandsJson = await brandsRes.json();
        if (!bikesRes.ok) {
          throw new Error(bikesJson.error || "Failed to load motorcycles");
        }
        if (!cancelled) {
          setBikes(Array.isArray(bikesJson.data) ? bikesJson.data : []);
          setBrands(Array.isArray(brandsJson.data) ? brandsJson.data : []);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Database connection error"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const searchResults = useMemo(() => {
    if (!isSearching) return [];
    return bikes.filter(
      (b) =>
        b.brand.toLowerCase().includes(trimmedQuery) ||
        b.model_name.toLowerCase().includes(trimmedQuery)
    );
  }, [bikes, isSearching, trimmedQuery]);

  // Show available bikes in the landing "Random Available bikes" section
  const randomAvailableBikes = useMemo(() => {
    const available = bikes.filter((b) => b.status === "Available");
    return available.length > 0 ? available : bikes;
  }, [bikes]);

  const brandsWithBikes = useMemo(
    () => brands.filter((b) => b.bikes.length > 0),
    [brands]
  );

  const t = isBangla
    ? {
        title: "বাদশা বাইক অ্যাক্সেসরিজ",
        searchPlaceholder: "ব্র্যান্ড বা মডেল খুঁজুন...",
        langButton: "English",
        about: "সম্পর্কে",
        secondHand: "সেকেন্ড-হ্যান্ড বাইক",
        allBike: "সব বাইক",
        electricBike: "ইলেকট্রিক বাইক",
        bikeParts: "বাইক পার্টস",
        randomTitle: "র‍্যান্ডম উপলব্ধ বাইক",
        back: "হোমে ফিরুন",
        loading: "লোড হচ্ছে...",
        empty: "এখনো কোনো বাইক যোগ করা হয়নি।",
        searchResults: "সার্চ ফলাফল",
        noSearchMatch: "কোনো বাইক পাওয়া যায়নি।",
        comingSoon: "শীঘ্রই আসছে",
      }
    : {
        title: "Badsha Bike Accessories",
        searchPlaceholder: "Search brand or model...",
        langButton: "বাংলা",
        about: "About",
        secondHand: "Second-hand bike",
        allBike: "All bike",
        electricBike: "Electric-bike",
        bikeParts: "Bike parts",
        randomTitle: "Random Available bikes",
        back: "Back to Home",
        loading: "Loading...",
        empty: "No bike posts in the database yet.",
        searchResults: "Search results for",
        noSearchMatch: "No matching bikes found.",
        comingSoon: "Coming soon",
      };

  const pillClass = `inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition sm:text-sm ${
    isDark
      ? "border-[#262626] bg-black/75 text-[#f5f5f5] hover:bg-[#262626]"
      : "border-[#dbdbdb] bg-white/85 text-[#000000] hover:bg-[#efefef]"
  }`;

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden transition-colors duration-300 ${
        isDark ? "text-[#f5f5f5]" : "text-[#000000]"
      }`}
    >
      {/* Clear Sea Beach Background (no blur) */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <Image
          src="/beach-bg.jpg"
          alt="Sea beach background"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div
          className={`absolute inset-0 transition-colors duration-300 ${
            isDark ? "bg-black/65" : "bg-white/30"
          }`}
        />
      </div>

      {/* Top Header (Matches PDF Page 1) */}
      <header
        className={`sticky top-0 z-20 border-b backdrop-blur-xl transition-colors duration-300 ${
          isDark
            ? "border-[#262626] bg-black/80"
            : "border-[#dbdbdb]/80 bg-white/85"
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Brand Logo + Wordmark */}
            <button
              type="button"
              onClick={() => {
                setView("landing");
                setSearchQuery("");
              }}
              className="flex min-w-0 cursor-pointer items-center gap-2.5 text-left"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[2px]">
                <span
                  className={`flex h-full w-full items-center justify-center rounded-full text-sm font-bold ${
                    isDark ? "bg-black text-white" : "bg-white text-black"
                  }`}
                >
                  B
                </span>
              </span>
              <h1
                className={`truncate leading-none select-none ${
                  isBangla
                    ? "text-lg font-bold sm:text-2xl"
                    : "font-[family-name:var(--font-ig-logo)] text-2xl sm:text-4xl"
                } ${isDark ? "text-white" : "text-[#000000]"}`}
              >
                {t.title}
              </h1>
            </button>

            {/* Right Controls: Dark/Light + Eng/Bang */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label="Toggle dark and light mode"
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition ${
                  isDark
                    ? "bg-[#262626] text-[#f5f5f5] hover:bg-[#363636]"
                    : "bg-[#efefef] text-[#000000] hover:bg-[#dbdbdb]"
                }`}
              >
                <svg
                  className={`h-[18px] w-[18px] ${
                    isDark ? "text-white opacity-100" : "opacity-40"
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z"
                  />
                </svg>
                <span
                  className={`h-3.5 w-px ${
                    isDark ? "bg-white/20" : "bg-black/15"
                  }`}
                />
                <svg
                  className={`h-[18px] w-[18px] ${
                    !isDark ? "text-[#000000] opacity-100" : "opacity-40"
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <circle cx="12" cy="12" r="4" />
                  <path
                    strokeLinecap="round"
                    d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"
                  />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => setIsBangla((prev) => !prev)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  isBangla
                    ? "bg-[#0095f6] text-white hover:bg-[#1877f2]"
                    : isDark
                      ? "bg-[#262626] text-[#f5f5f5] hover:bg-[#363636]"
                      : "bg-[#efefef] text-[#000000] hover:bg-[#dbdbdb]"
                }`}
              >
                {t.langButton}
              </button>
            </div>
          </div>

          {/* Search Bar (Page 1 & Page 5) */}
          <div className="mt-2.5 flex items-center gap-2">
            <div className="relative w-full max-w-md">
              <svg
                className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                  isDark ? "text-[#a8a8a8]" : "text-[#737373]"
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label="Search brand or model"
                className={`w-full rounded-xl border py-2 pl-9 pr-9 text-sm outline-none transition focus:border-[#0095f6] ${
                  isDark
                    ? "border-[#262626] bg-[#1a1a1a]/90 text-white placeholder-white/45"
                    : "border-[#dbdbdb] bg-white/90 text-black placeholder-black/45"
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-0.5 opacity-60 hover:opacity-100"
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
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Action / Social Row (PDF Page 1: About | Facebook | Instagram | WhatsApp | Gmail | Phone) */}
          <nav
            aria-label="Quick links"
            className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <button
              type="button"
              onClick={() => setShowAbout(true)}
              className={pillClass}
            >
              {t.about}
            </button>
            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={pillClass}
            >
              Facebook
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={pillClass}
            >
              Instagram
            </a>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={pillClass}
            >
              WhatsApp
            </a>
            <a href={`mailto:${GMAIL_ADDRESS}`} className={pillClass}>
              Gmail
            </a>
            <a
              href={`tel:${PHONE_NUMBER.replace(/\s|-/g, "")}`}
              className={pillClass}
            >
              Phone
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Back button when inside a sub-view */}
        {!isSearching && view !== "landing" && (
          <button
            type="button"
            onClick={() => setView("landing")}
            className={`mb-5 inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold backdrop-blur-md transition ${
              isDark
                ? "border-[#262626] bg-black/80 text-white hover:bg-[#262626]"
                : "border-[#dbdbdb] bg-white/90 text-black hover:bg-[#efefef]"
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
            {t.back}
          </button>
        )}

        {/* PAGE 5: Live Search Results */}
        {isSearching ? (
          <section aria-label="Search results" className="pb-12">
            <h2
              className={`mb-4 inline-block rounded-lg px-3 py-1.5 text-base font-bold backdrop-blur-md ${
                isDark
                  ? "bg-black/70 text-white"
                  : "bg-white/80 text-black"
              }`}
            >
              {t.searchResults} &ldquo;{searchQuery.trim()}&rdquo; (
              {searchResults.length})
            </h2>

            {searchResults.length === 0 ? (
              <div
                className={`rounded-2xl border p-8 text-center text-sm font-medium backdrop-blur-xl ${
                  isDark
                    ? "border-[#262626] bg-black/75 text-[#a8a8a8]"
                    : "border-[#dbdbdb] bg-white/90 text-[#737373]"
                }`}
              >
                {t.noSearchMatch}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {searchResults.map((bike) => (
                  <CompactBikeCard
                    key={bike.id}
                    bike={bike}
                    isDark={isDark}
                    onClick={() => setDetailsBike(bike)}
                  />
                ))}
              </div>
            )}
          </section>
        ) : view === "second-hand" ? (
          /* PAGE 2: Grouped by Brand from `brands` table (1/4 size compact cards) */
          <section aria-label="Second-hand bikes by brand" className="space-y-8 pb-12">
            {brandsWithBikes.length === 0 ? (
              <div
                className={`rounded-2xl border p-8 text-center text-sm font-medium backdrop-blur-xl ${
                  isDark
                    ? "border-[#262626] bg-black/75 text-[#a8a8a8]"
                    : "border-[#dbdbdb] bg-white/90 text-[#737373]"
                }`}
              >
                {t.empty}
              </div>
            ) : (
              brandsWithBikes.map((brand) => (
                <div key={brand.id} className="space-y-3">
                  {/* Brand Heading */}
                  <div
                    className={`inline-flex items-center gap-2.5 rounded-xl border px-4 py-2 backdrop-blur-xl ${
                      isDark
                        ? "border-[#262626] bg-black/80 text-white"
                        : "border-[#dbdbdb] bg-white/90 text-black"
                    }`}
                  >
                    <BrandLogoBadge
                      brand={brand.name}
                      logoUrl={brand.logo_url}
                      isDark={isDark}
                      size="h-7 w-7"
                    />
                    <h2 className="text-base font-extrabold uppercase tracking-wide sm:text-lg">
                      {brand.name}
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                        isDark
                          ? "bg-[#262626] text-[#a8a8a8]"
                          : "bg-[#efefef] text-[#737373]"
                      }`}
                    >
                      {brand.bike_count}
                    </span>
                  </div>

                  {/* Compact ~1/4-size Cards Grid */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {brand.bikes.map((bike) => (
                      <CompactBikeCard
                        key={bike.id}
                        bike={bike}
                        isDark={isDark}
                        onClick={() => setDetailsBike(bike)}
                      />
                    ))}
                  </div>
                </div>
              ))
            )}
          </section>
        ) : view === "electric" || view === "parts" ? (
          <section className="pb-12">
            <div
              className={`rounded-2xl border p-10 text-center backdrop-blur-xl ${
                isDark
                  ? "border-[#262626] bg-black/80 text-[#f5f5f5]"
                  : "border-[#dbdbdb] bg-white/90 text-[#000000]"
              }`}
            >
              <h2 className="text-2xl font-extrabold">
                {view === "electric" ? t.electricBike : t.bikeParts}
              </h2>
              <p className="mt-2 text-sm opacity-70">{t.comingSoon}</p>
            </div>
          </section>
        ) : (
          /* PAGE 1: Landing Page */
          <div className="space-y-8 pb-12">
            {/* Category Bento Grid (PDF Page 1) */}
            <section
              aria-label="Categories"
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
            >
              {/* Left large card: Second-hand bike (All bike) */}
              <button
                type="button"
                onClick={() => setView("second-hand")}
                className="group relative min-h-[220px] cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-black text-left shadow-lg md:min-h-[300px]"
              >
                <img
                  src="/bikes/street-160.jpg"
                  alt="Second-hand bike"
                  className="h-full w-full object-cover opacity-70 transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />
                <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-6">
                  <span className="text-2xl font-extrabold text-white drop-shadow sm:text-3xl">
                    {t.secondHand}
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white/85">
                      {t.allBike} ({bikes.length})
                    </span>
                    <span className="rounded-full bg-[#0095f6] px-3.5 py-1 text-xs font-bold text-white">
                      {t.secondHand} →
                    </span>
                  </div>
                </div>
              </button>

              {/* Right column: Electric-bike + Bike parts */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-1">
                <button
                  type="button"
                  onClick={() => setView("electric")}
                  className="group relative min-h-[142px] cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-black text-left shadow-lg"
                >
                  <img
                    src="/bikes/takyon-101.jpg"
                    alt="Electric bike"
                    className="h-full w-full object-cover opacity-65 transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" />
                  <div className="absolute inset-0 flex items-end p-5">
                    <span className="text-xl font-extrabold text-white drop-shadow sm:text-2xl">
                      {t.electricBike}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setView("parts")}
                  className="group relative min-h-[142px] cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#1f2937] via-[#111827] to-black text-left shadow-lg"
                >
                  <div className="absolute inset-0 flex items-center justify-end pr-6 opacity-20 transition-transform duration-500 group-hover:scale-110">
                    <svg
                      className="h-24 w-24 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.5}
                    >
                      <circle cx="12" cy="12" r="9" />
                      <circle cx="12" cy="12" r="3" />
                      <path d="M12 3v6M12 15v6M3 12h6M15 12h6" />
                    </svg>
                  </div>
                  <div className="relative flex h-full items-end p-5">
                    <span className="text-xl font-extrabold text-white drop-shadow sm:text-2xl">
                      {t.bikeParts}
                    </span>
                  </div>
                </button>
              </div>
            </section>

            {/* Random Available bikes section (PDF Page 1) */}
            <section aria-label="Random available bikes">
              <h2
                className={`mb-4 inline-block rounded-lg border px-4 py-1.5 text-lg font-extrabold underline decoration-[#0095f6] decoration-2 underline-offset-4 backdrop-blur-xl sm:text-xl ${
                  isDark
                    ? "border-[#262626] bg-black/75 text-white"
                    : "border-[#dbdbdb] bg-white/85 text-black"
                }`}
              >
                {t.randomTitle}
              </h2>

              {loading ? (
                <div
                  className={`rounded-2xl border p-8 text-center text-sm font-medium backdrop-blur-xl ${
                    isDark
                      ? "border-[#262626] bg-black/75 text-[#a8a8a8]"
                      : "border-[#dbdbdb] bg-white/90 text-[#737373]"
                  }`}
                >
                  {t.loading}
                </div>
              ) : error ? (
                <div
                  className={`rounded-2xl border p-6 text-center text-sm font-medium backdrop-blur-xl ${
                    isDark
                      ? "border-rose-500/40 bg-black/80 text-rose-400"
                      : "border-rose-300 bg-white/90 text-rose-600"
                  }`}
                >
                  {error}
                </div>
              ) : randomAvailableBikes.length === 0 ? (
                <div
                  className={`rounded-2xl border p-8 text-center text-sm font-medium backdrop-blur-xl ${
                    isDark
                      ? "border-[#262626] bg-black/75 text-[#a8a8a8]"
                      : "border-[#dbdbdb] bg-white/90 text-[#737373]"
                  }`}
                >
                  {t.empty}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {randomAvailableBikes.map((bike) => (
                    <BikePost
                      key={bike.id}
                      bike={bike}
                      isDark={isDark}
                      isBangla={isBangla}
                      onOpenDetails={(b) => setDetailsBike(b)}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Modals */}
      {showAbout && (
        <AboutModal
          isDark={isDark}
          isBangla={isBangla}
          onClose={() => setShowAbout(false)}
        />
      )}

      {detailsBike && (
        <BikeDetailsModal
          bike={detailsBike}
          isDark={isDark}
          isBangla={isBangla}
          onClose={() => setDetailsBike(null)}
          onBookNow={(bike) => {
            setDetailsBike(null);
            setBookingBike(bike);
          }}
        />
      )}

      {bookingBike && (
        <BookNowModal
          bike={bookingBike}
          isDark={isDark}
          isBangla={isBangla}
          onClose={() => setBookingBike(null)}
          onDone={() => {
            setBookingBike(null);
            setView("landing");
            setSearchQuery("");
          }}
        />
      )}
    </div>
  );
}
