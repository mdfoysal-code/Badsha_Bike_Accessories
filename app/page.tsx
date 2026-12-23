"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { MotorcycleWithMedia } from "@/lib/db";
import BikePost from "./components/BikePost";

type Tab = "brand" | "about" | null;

const MAP_URL = "https://share.google/gTP5R3fyJWhvMEJkQ";
const FACEBOOK_URL =
  "https://www.facebook.com/profile.php?id=100064306382922";
const INSTAGRAM_URL = "https://www.instagram.com/badsh_abikeaccessories/#";

export default function Home() {
  const [isDark, setIsDark] = useState(true);
  const [isBangla, setIsBangla] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>(null);
  const [selectedBrand, setSelectedBrand] = useState<string>("All");
  const [bikes, setBikes] = useState<MotorcycleWithMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadBikes() {
      try {
        setLoading(true);
        const res = await fetch("/api/motorcycles", { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to load motorcycles");
        }
        if (!cancelled) {
          setBikes(Array.isArray(json.data) ? json.data : []);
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
    loadBikes();
    return () => {
      cancelled = true;
    };
  }, []);

  const brands = useMemo(() => {
    const unique = Array.from(new Set(bikes.map((b) => b.brand))).sort();
    return ["All", ...unique];
  }, [bikes]);

  const filteredBikes = useMemo(() => {
    if (selectedBrand === "All") return bikes;
    return bikes.filter((b) => b.brand === selectedBrand);
  }, [bikes, selectedBrand]);

  const text = isBangla
    ? {
        title: "বাদশা বাইক অ্যাক্সেসরিজ",
        langButton: "English",
        brand: "ব্র্যান্ড",
        about: "সম্পর্কে",
        locationLabel: "ঠিকানা",
        locationValue: "উত্তর রুমালিয়ারছড়া, কক্সবাজার",
        mapButton: "ম্যাপ",
        facebookLabel: "ফেসবুক",
        instagramLabel: "ইনস্টাগ্রাম",
        allBrands: "সব ব্র্যান্ড",
        loading: "পোস্ট লোড হচ্ছে...",
        empty: "এখনো কোনো বাইকের পোস্ট যোগ করা হয়নি।",
      }
    : {
        title: "Badsha Bike Accessories",
        langButton: "বাংলা",
        brand: "Brand",
        about: "About",
        locationLabel: "Location",
        locationValue: "North Rumaliarchara, Cox's Bazar",
        mapButton: "Map",
        facebookLabel: "Facebook",
        instagramLabel: "Instagram",
        allBrands: "All",
        loading: "Loading posts...",
        empty: "No bike posts in the database yet.",
      };

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden transition-colors duration-300 ${
        isDark ? "text-[#f5f5f5]" : "text-[#000000]"
      }`}
    >
      {/* Lightly blurred sea beach background */}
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
            isDark ? "bg-black/70" : "bg-white/40"
          }`}
        />
      </div>

      {/* Instagram-style Top Navigation Bar */}
      <header
        className={`sticky top-0 z-20 border-b backdrop-blur-xl transition-colors duration-300 ${
          isDark
            ? "border-[#262626] bg-black/75"
            : "border-[#dbdbdb]/80 bg-white/80"
        }`}
      >
        <div className="mx-auto flex max-w-[935px] items-center justify-between gap-3 px-4 py-3 sm:px-5">
          {/* Instagram Script Wordmark */}
          <div className="flex items-center gap-2.5 min-w-0">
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
              className={`truncate leading-none tracking-normal select-none ${
                isBangla
                  ? "text-lg font-bold sm:text-2xl"
                  : "font-[family-name:var(--font-ig-logo)] text-2xl sm:text-4xl"
              } ${isDark ? "text-white" : "text-[#000000]"}`}
            >
              {text.title}
            </h1>
          </div>

          {/* Right Controls: Dark/Light + Bangla */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Toggle dark and light mode"
              title={isDark ? "Light Mode" : "Dark Mode"}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition cursor-pointer ${
                isDark
                  ? "bg-[#262626] text-[#f5f5f5] hover:bg-[#363636]"
                  : "bg-[#efefef] text-[#000000] hover:bg-[#dbdbdb]"
              }`}
            >
              <svg
                className={`h-[18px] w-[18px] transition-opacity ${
                  isDark ? "opacity-100 text-white" : "opacity-40"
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
                className={`h-[18px] w-[18px] transition-opacity ${
                  !isDark ? "opacity-100 text-[#000000]" : "opacity-40"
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
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition cursor-pointer ${
                isBangla
                  ? "bg-[#0095f6] text-white hover:bg-[#1877f2]"
                  : isDark
                    ? "bg-[#262626] text-[#f5f5f5] hover:bg-[#363636]"
                    : "bg-[#efefef] text-[#000000] hover:bg-[#dbdbdb]"
              }`}
            >
              {text.langButton}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Top Row: Brand & About + Location/Social Card */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="space-y-3">
            <nav
              aria-label="Primary actions"
              className="flex flex-wrap items-center gap-3"
            >
              <button
                type="button"
                onClick={() =>
                  setActiveTab((prev) => (prev === "brand" ? null : "brand"))
                }
                className={`min-w-[120px] rounded-lg px-6 py-2 text-sm font-semibold tracking-tight shadow-sm backdrop-blur-md transition cursor-pointer ${
                  activeTab === "brand"
                    ? "bg-[#0095f6] text-white hover:bg-[#1877f2]"
                    : isDark
                      ? "border border-[#262626] bg-[#121212]/80 text-[#f5f5f5] hover:bg-[#262626]"
                      : "border border-[#dbdbdb] bg-white/85 text-[#000000] hover:bg-[#efefef]"
                }`}
              >
                {text.brand}
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveTab((prev) => (prev === "about" ? null : "about"))
                }
                className={`min-w-[120px] rounded-lg px-6 py-2 text-sm font-semibold tracking-tight shadow-sm backdrop-blur-md transition cursor-pointer ${
                  activeTab === "about"
                    ? "bg-[#0095f6] text-white hover:bg-[#1877f2]"
                    : isDark
                      ? "border border-[#262626] bg-[#121212]/80 text-[#f5f5f5] hover:bg-[#262626]"
                      : "border border-[#dbdbdb] bg-white/85 text-[#000000] hover:bg-[#efefef]"
                }`}
              >
                {text.about}
              </button>
            </nav>

            {/* Brand Filter Pills (shown when Brand is toggled) */}
            {activeTab === "brand" && brands.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {brands.map((b) => {
                  const active = selectedBrand === b;
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setSelectedBrand(b)}
                      className={`rounded-full px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "bg-[#0095f6] text-white"
                          : isDark
                            ? "border border-[#262626] bg-black/75 text-[#f5f5f5] hover:bg-[#262626]"
                            : "border border-[#dbdbdb] bg-white/85 text-[#000000] hover:bg-[#efefef]"
                      }`}
                    >
                      {b === "All" ? text.allBrands : b}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Location, Map Button, Facebook & Instagram */}
          <aside
            aria-label="Showroom location and social links"
            className={`w-full max-w-xl rounded-2xl border p-5 shadow-sm backdrop-blur-xl transition-colors duration-300 ${
              isDark
                ? "border-[#262626] bg-black/75 text-[#f5f5f5]"
                : "border-[#dbdbdb]/90 bg-white/85 text-[#000000]"
            }`}
          >
            <div className="space-y-4">
              {/* Location + Map Button side by side */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="text-lg font-medium leading-snug sm:text-xl">
                  <span
                    className={`font-bold ${
                      isDark ? "text-[#a8a8a8]" : "text-[#737373]"
                    }`}
                  >
                    {text.locationLabel} :{" "}
                  </span>
                  <span className="font-semibold">{text.locationValue}</span>
                </div>

                <a
                  href={MAP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0095f6] px-4 py-1.5 text-base font-semibold text-white transition hover:bg-[#1877f2]"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 21s-6-5.686-6-10a6 6 0 1112 0c0 4.314-6 10-6 10z"
                    />
                    <circle cx="12" cy="11" r="2.2" />
                  </svg>
                  {text.mapButton}
                </a>
              </div>

              <div
                className={`h-px w-full ${
                  isDark ? "bg-[#262626]" : "bg-[#dbdbdb]"
                }`}
              />

              {/* Facebook Link */}
              <div className="flex flex-wrap items-center gap-2 text-lg sm:text-xl">
                <span
                  className={`font-bold ${
                    isDark ? "text-[#a8a8a8]" : "text-[#737373]"
                  }`}
                >
                  {text.facebookLabel} :
                </span>
                <a
                  href={FACEBOOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-semibold text-[#0095f6] underline-offset-4 hover:underline"
                >
                  <svg
                    className="h-5 w-5 shrink-0 fill-current"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M22 12a10 10 0 10-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0022 12z" />
                  </svg>
                  <span>Badsha bike accessories</span>
                </a>
              </div>

              {/* Instagram Link */}
              <div className="flex flex-wrap items-center gap-2 text-lg sm:text-xl">
                <span
                  className={`font-bold ${
                    isDark ? "text-[#a8a8a8]" : "text-[#737373]"
                  }`}
                >
                  {text.instagramLabel} :
                </span>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-semibold text-[#d62976] underline-offset-4 hover:underline"
                >
                  <svg
                    className="h-5 w-5 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle
                      cx="17.5"
                      cy="6.5"
                      r="1"
                      fill="currentColor"
                      stroke="none"
                    />
                  </svg>
                  <span>badsh_abikeaccessories</span>
                </a>
              </div>
            </div>
          </aside>
        </div>

        {/* Android Instagram-Style Bike Posts Feed */}
        <section
          aria-label="Motorcycle posts feed"
          className="mt-8 pb-12"
        >
          {loading ? (
            <div
              className={`rounded-2xl border p-8 text-center text-sm font-medium backdrop-blur-xl ${
                isDark
                  ? "border-[#262626] bg-black/75 text-[#a8a8a8]"
                  : "border-[#dbdbdb] bg-white/85 text-[#737373]"
              }`}
            >
              {text.loading}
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
          ) : filteredBikes.length === 0 ? (
            <div
              className={`rounded-2xl border p-8 text-center text-sm font-medium backdrop-blur-xl ${
                isDark
                  ? "border-[#262626] bg-black/75 text-[#a8a8a8]"
                  : "border-[#dbdbdb] bg-white/85 text-[#737373]"
              }`}
            >
              {text.empty}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredBikes.map((bike) => (
                <BikePost
                  key={bike.id}
                  bike={bike}
                  isDark={isDark}
                  isBangla={isBangla}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
