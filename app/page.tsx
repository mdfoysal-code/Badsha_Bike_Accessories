"use client";

/* eslint-disable @next/next/no-img-element */

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BrandWithBikes, MotorcycleWithMedia } from "@/lib/db";
import { formatPrice, isLogoImage } from "./components/BikePost";
import BikeShowcase3D from "./components/BikeShowcase3D";
import HappyCustomersBook, {
  type HappyCustomerItem,
} from "./components/HappyCustomersBook";
import BadshaEmpireAlbum, {
  type EmpireHistoryItem,
} from "./components/BadshaEmpireAlbum";
import {
  SideMenuDrawer,
  UserAuthModal,
  type ClientUser,
} from "./components/SideMenuAndAuth";
import SmartImage from "./components/SmartImage";
import {
  AboutModal,
  BikeDetailsModal,
  BookNowModal,
  BrandLogoBadge,
  FACEBOOK_URL,
  GMAIL_ADDRESS,
  INSTAGRAM_URL,
  MAP_URL,
  PHONE_NUMBER,
  WHATSAPP_URL,
} from "./components/BikeModals";

type ViewMode = "landing" | "second-hand" | "electric" | "parts";

type NavState = {
  __badshaNav: true;
  depth: number;
  view: ViewMode;
  detailsBikeId: number | null;
  bookingBikeId: number | null;
  showAbout: boolean;
};

const INITIAL_NAV_STATE: NavState = {
  __badshaNav: true,
  depth: 0,
  view: "landing",
  detailsBikeId: null,
  bookingBikeId: null,
  showAbout: false,
};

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
      className={`group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-xl border text-left backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0095f6] ${isDark
          ? "elev-card-dark border-[#262626] bg-black/80 text-[#f5f5f5]"
          : "elev-card-light border-[#dbdbdb] bg-white/92 text-[#000000]"
        }`}
    >
      <div className="relative aspect-square w-full overflow-hidden bg-black">
        {thumb ? (
          <SmartImage
            src={thumb}
            alt={bike.model_name}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
            className={`transition-transform duration-300 group-hover:scale-105 ${isLogoImage(thumb) ? "bg-white object-contain p-5" : "object-cover"
              }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
            No photo
          </div>
        )}
        <span
          className={`absolute left-1.5 top-1.5 h-2 w-2 rounded-full ${isAvailable ? "bg-emerald-400" : "bg-rose-500"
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
  // Always default to Day (Light) mode unless logged-in user saved Dark mode
  const [isDark, setIsDark] = useState(false);
  const [isBangla, setIsBangla] = useState(false);
  const [view, setView] = useState<ViewMode>("landing");
  const [searchQuery, setSearchQuery] = useState("");
  const [bikes, setBikes] = useState<MotorcycleWithMedia[]>([]);
  const [brands, setBrands] = useState<BrandWithBikes[]>([]);
  const [happyCustomers, setHappyCustomers] = useState<HappyCustomerItem[]>([]);
  const [empireHistory, setEmpireHistory] = useState<EmpireHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailsBike, setDetailsBike] = useState<MotorcycleWithMedia | null>(
    null
  );
  const [bookingBike, setBookingBike] = useState<MotorcycleWithMedia | null>(
    null
  );
  const [showAbout, setShowAbout] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<
    "signin" | "signup" | null
  >(null);
  const [currentUser, setCurrentUser] = useState<ClientUser | null>(null);

  // Keep latest bikes accessible inside popstate listener
  const bikesRef = useRef<MotorcycleWithMedia[]>([]);
  useEffect(() => {
    bikesRef.current = bikes;
  }, [bikes]);

  // Helper to apply a history NavState to React state
  const applyNavState = useCallback((state: NavState) => {
    setMenuOpen(false);
    setAuthModalMode(null);
    setView(state.view);
    setShowAbout(state.showAbout);
    setDetailsBike(
      state.detailsBikeId !== null
        ? bikesRef.current.find((b) => b.id === state.detailsBikeId) ?? null
        : null
    );
    setBookingBike(
      state.bookingBikeId !== null
        ? bikesRef.current.find((b) => b.id === state.bookingBikeId) ?? null
        : null
    );
  }, []);

  // Sync views & modals with browser history so mobile Back button navigates step-by-step
  useEffect(() => {
    const current = window.history.state as Partial<NavState> | null;
    if (!current || !current.__badshaNav) {
      window.history.replaceState(INITIAL_NAV_STATE, "");
    }

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as Partial<NavState> | null;
      if (state && state.__badshaNav) {
        applyNavState({
          __badshaNav: true,
          depth: typeof state.depth === "number" ? state.depth : 0,
          view: state.view ?? "landing",
          detailsBikeId: state.detailsBikeId ?? null,
          bookingBikeId: state.bookingBikeId ?? null,
          showAbout: Boolean(state.showAbout),
        });
      } else {
        applyNavState(INITIAL_NAV_STATE);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [applyNavState]);

  const pushNav = useCallback(
    (partial: Partial<Omit<NavState, "__badshaNav" | "depth">>) => {
      const current = window.history.state as Partial<NavState> | null;
      const baseDepth =
        current && current.__badshaNav && typeof current.depth === "number"
          ? current.depth
          : 0;
      const next: NavState = {
        __badshaNav: true,
        depth: baseDepth + 1,
        view: partial.view ?? view,
        detailsBikeId:
          partial.detailsBikeId !== undefined
            ? partial.detailsBikeId
            : detailsBike?.id ?? null,
        bookingBikeId:
          partial.bookingBikeId !== undefined
            ? partial.bookingBikeId
            : bookingBike?.id ?? null,
        showAbout: partial.showAbout ?? showAbout,
      };
      window.history.pushState(next, "");
      applyNavState(next);
    },
    [applyNavState, bookingBike, detailsBike, showAbout, view]
  );

  const navigateBack = useCallback(() => {
    const current = window.history.state as Partial<NavState> | null;
    if (
      current &&
      current.__badshaNav &&
      typeof current.depth === "number" &&
      current.depth > 0
    ) {
      window.history.back();
    } else {
      window.history.replaceState(INITIAL_NAV_STATE, "");
      applyNavState(INITIAL_NAV_STATE);
    }
  }, [applyNavState]);

  const openView = useCallback(
    (nextView: ViewMode) => {
      if (nextView === view && !detailsBike && !bookingBike && !showAbout) {
        return;
      }
      pushNav({
        view: nextView,
        detailsBikeId: null,
        bookingBikeId: null,
        showAbout: false,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [bookingBike, detailsBike, pushNav, showAbout, view]
  );

  const openDetails = useCallback(
    (bike: MotorcycleWithMedia) => {
      pushNav({ detailsBikeId: bike.id, bookingBikeId: null, showAbout: false });
    },
    [pushNav]
  );

  const openBooking = useCallback(
    (bike: MotorcycleWithMedia) => {
      pushNav({ detailsBikeId: null, bookingBikeId: bike.id, showAbout: false });
    },
    [pushNav]
  );

  const openAbout = useCallback(() => {
    pushNav({ showAbout: true, detailsBikeId: null, bookingBikeId: null });
  }, [pushNav]);

  useEffect(() => {
    let cancelled = false;
    async function loadUser() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const json = await res.json();
        if (!cancelled && json?.user) {
          const u = json.user as ClientUser;
          setCurrentUser(u);
          setIsDark(u.theme_preference === "dark");
        }
      } catch {
        // Guest user -> keep Day mode default
      }
    }
    loadUser();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (currentUser) {
        fetch("/api/auth/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ theme: next ? "dark" : "light" }),
        }).catch(() => {});
        setCurrentUser((u) =>
          u ? { ...u, theme_preference: next ? "dark" : "light" } : null
        );
      }
      return next;
    });
  }, [currentUser]);

  const handleScrollToSection = useCallback(
    (sectionId: "happy-customers" | "history-badsha-empire") => {
      setSearchQuery("");
      if (view !== "landing") {
        pushNav({
          view: "landing",
          detailsBikeId: null,
          bookingBikeId: null,
          showAbout: false,
        });
        setTimeout(() => {
          document
            .getElementById(sectionId)
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      } else {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [pushNav, view]
  );

  const handleUserLogout = useCallback(async () => {
    await fetch("/api/auth/me", { method: "DELETE" }).catch(() => {});
    setCurrentUser(null);
    setIsDark(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        setLoading(true);
        const [bikesRes, brandsRes, customersRes, historyRes] =
          await Promise.all([
            fetch("/api/motorcycles", { cache: "no-store" }),
            fetch("/api/brands", { cache: "no-store" }),
            fetch("/api/happy-customers", { cache: "no-store" }),
            fetch("/api/empire-history", { cache: "no-store" }),
          ]);
        const bikesJson = await bikesRes.json();
        const brandsJson = await brandsRes.json();
        const customersJson = await customersRes.json().catch(() => ({}));
        const historyJson = await historyRes.json().catch(() => ({}));
        if (!bikesRes.ok) {
          throw new Error(bikesJson.error || "Failed to load motorcycles");
        }
        if (!cancelled) {
          setBikes(Array.isArray(bikesJson.data) ? bikesJson.data : []);
          setBrands(Array.isArray(brandsJson.data) ? brandsJson.data : []);
          setHappyCustomers(
            Array.isArray(customersJson.data) ? customersJson.data : []
          );
          setEmpireHistory(
            Array.isArray(historyJson.data) ? historyJson.data : []
          );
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
      happyCustomersTitle: "সন্তুষ্ট কাস্টমাররা",
      empireHistoryTitle: "বাদশা এম্পায়ারের ইতিহাস 📖",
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
      happyCustomersTitle: "Happy Customers",
      empireHistoryTitle: "History of Badsha Empire 📖",
      back: "Back to Home",
      loading: "Loading...",
      empty: "No bike posts in the database yet.",
      searchResults: "Search results for",
      noSearchMatch: "No matching bikes found.",
      comingSoon: "Coming soon",
    };

  const pillClass = `inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold backdrop-blur-sm transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0 sm:text-sm ${isDark
      ? "elev-btn-dark border-[#262626] bg-black/80 text-[#f5f5f5] hover:bg-[#262626]"
      : "elev-btn-light border-[#dbdbdb] bg-white/90 text-[#000000] hover:bg-[#efefef]"
    }`;

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden transition-colors duration-300 ${isDark ? "text-[#f5f5f5]" : "text-[#000000]"
        }`}
    >
      {/* Clear Sea Beach Background (GPU-promoted for silky smooth scrolling) */}
      <div className="pointer-events-none fixed inset-0 -z-10 transform-gpu will-change-transform">
        <Image
          src="/beach-bg.jpg"
          alt="Sea beach background"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div
          className={`absolute inset-0 transition-colors duration-300 ${isDark ? "bg-black/65" : "bg-white/30"
            }`}
        />
      </div>

      {/* Floating Fixed Menu Button — always follows user while scrolling */}
      <button
        type="button"
        onClick={() => setMenuOpen(true)}
        aria-label="Open menu"
        className={`fixed left-3 top-3.5 z-40 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border backdrop-blur-md transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0 sm:left-5 sm:top-4 sm:h-11 sm:w-11 ${
          isDark
            ? "elev-btn-dark border-[#2e2e2e] bg-black/80 text-white hover:bg-[#262626]"
            : "elev-btn-light border-[#dbdbdb] bg-white/95 text-[#000000] hover:bg-[#efefef]"
        }`}
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.4}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 6h16M4 12h16M4 18h16"
          />
        </svg>
      </button>

      {/* Top Header (Matches PDF Page 1) - lightly blurred beach seamlessly fading into unblurred beach */}
      <header className="sticky top-0 z-20 transition-colors duration-300">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 -bottom-6 -z-10 bg-gradient-to-b backdrop-blur-md ${isDark
              ? "from-black/25 via-black/10 to-transparent"
              : "from-white/25 via-white/10 to-transparent"
            }`}
          style={{
            WebkitMaskImage:
              "linear-gradient(to bottom, black 65%, transparent 100%)",
            maskImage:
              "linear-gradient(to bottom, black 65%, transparent 100%)",
          }}
        />
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Brand Logo + Wordmark (left padding reserves space for fixed menu button) */}
            <div className="flex min-w-0 items-center gap-2.5 pl-12 sm:pl-14">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  openView("landing");
                }}
                className="flex min-w-0 cursor-pointer items-center gap-2.5 text-left"
              >
              <span
                className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[2px] sm:h-20 sm:w-20 ${
                  isDark
                    ? "shadow-[-4px_-8px_16px_0px_rgba(0,0,0,0.62)]"
                    : "shadow-[-4px_-7px_14px_0px_rgba(255,255,255,0.48)]"
                }`}
              >
                <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#a8102a]">
                  <img
                    src="/logo-badsha.png"
                    alt="Badsha Bike Accessories Logo"
                    className="h-full w-full scale-110 object-contain p-0.5"
                  />
                </span>
              </span>
              <h1
                className={`truncate leading-none select-none ${isBangla
                    ? "text-lg font-bold sm:text-2xl"
                    : "font-['Times_New_Roman',Times,serif] text-2xl font-bold tracking-normal sm:text-3xl"
                  } ${isDark ? "text-white" : "text-[#000000]"}`}
              >
                {t.title}
              </h1>
              </button>
            </div>

            {/* Right Controls: Dark/Light + Eng/Bang */}
            <div className="flex w-full shrink-0 items-center justify-between gap-2 sm:w-auto sm:justify-end">
              <button
                type="button"
                onClick={handleToggleTheme}
                aria-label="Toggle dark and light mode"
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0 ${isDark
                    ? "elev-btn-dark bg-[#262626] text-[#f5f5f5] hover:bg-[#363636]"
                    : "elev-btn-light bg-[#efefef] text-[#000000] hover:bg-[#dbdbdb]"
                  }`}
              >
                <svg
                  className={`h-[18px] w-[18px] ${isDark ? "text-white opacity-100" : "opacity-40"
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
                  className={`h-3.5 w-px ${isDark ? "bg-white/20" : "bg-black/15"
                    }`}
                />
                <svg
                  className={`h-[18px] w-[18px] ${!isDark ? "text-[#000000] opacity-100" : "opacity-40"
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
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0 ${isBangla
                    ? "elev-primary bg-[#0095f6] text-white hover:bg-[#1877f2]"
                    : isDark
                      ? "elev-btn-dark bg-[#262626] text-[#f5f5f5] hover:bg-[#363636]"
                      : "elev-btn-light bg-[#efefef] text-[#000000] hover:bg-[#dbdbdb]"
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
                className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${isDark ? "text-[#a8a8a8]" : "text-[#737373]"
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
                className={`w-full rounded-xl border py-2 pl-9 pr-9 text-sm outline-none transition-all duration-200 focus:border-[#0095f6] ${isDark
                    ? "elev-input-dark border-[#262626] bg-[#1a1a1a]/90 text-white placeholder-white/45"
                    : "elev-input-light border-[#dbdbdb] bg-white/90 text-black placeholder-black/45"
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
            className="mt-0 flex items-center gap-2.5 overflow-x-auto px-3 pb-3 pt-4 -mx-3 -mb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <button
              type="button"
              onClick={openAbout}
              className={pillClass}
            >
              <svg
                className="h-4 w-4 shrink-0 text-[#0095f6]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path strokeLinecap="round" d="M12 11v5m0-8h.01" />
              </svg>
              <span>{t.about}</span>
            </button>
            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={pillClass}
            >
              <svg
                className="h-4 w-4 shrink-0 text-[#1877F2]"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.13 8.44 9.88v-6.99H7.9v-2.89h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.87h2.78l-.44 2.89h-2.34v6.99C18.34 21.13 22 16.99 22 12z" />
              </svg>
              <span>Facebook</span>
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={pillClass}
            >
              <svg
                className="h-4 w-4 shrink-0 text-[#E4405F]"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M7.75 2h8.5A5.75 5.75 0 0122 7.75v8.5A5.75 5.75 0 0116.25 22h-8.5A5.75 5.75 0 012 16.25v-8.5A5.75 5.75 0 017.75 2zm0 1.8A3.95 3.95 0 003.8 7.75v8.5a3.95 3.95 0 003.95 3.95h8.5a3.95 3.95 0 003.95-3.95v-8.5a3.95 3.95 0 00-3.95-3.95h-8.5zm9.4 1.65a1.15 1.15 0 110 2.3 1.15 1.15 0 010-2.3zM12 7a5 5 0 110 10 5 5 0 010-10zm0 1.8A3.2 3.2 0 1015.2 12 3.2 3.2 0 0012 8.8z" />
              </svg>
              <span>Instagram</span>
            </a>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={pillClass}
            >
              <svg
                className="h-4 w-4 shrink-0 text-[#25D366]"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.98c0 1.76.46 3.48 1.34 4.99L2 22l5.17-1.35a9.95 9.95 0 004.86 1.24h.01c5.51 0 9.98-4.47 9.98-9.98A9.97 9.97 0 0012.03 2zm5.82 14.12c-.25.7-1.44 1.34-2 1.42-.51.08-1.15.11-1.86-.12-.43-.14-.99-.32-1.7-.63-2.99-1.29-4.94-4.3-5.09-4.5-.15-.2-1.22-1.62-1.22-3.09s.77-2.2 1.04-2.5c.27-.3.6-.37.8-.37.2 0 .4 0 .58.01.19.01.44-.07.69.52.25.6.86 2.1.93 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.39-.45.53-.15.15-.31.31-.13.61.18.3.78 1.29 1.68 2.09 1.16 1.03 2.14 1.35 2.44 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.22.58.35.08.13.08.73-.17 1.43z" />
              </svg>
              <span>WhatsApp</span>
            </a>
            <a href={`mailto:${GMAIL_ADDRESS}`} className={pillClass}>
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h2V10.6L12 15l6-4.4V20h2c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2z"
                />
                <path
                  fill="#4285F4"
                  d="M4 20h2v-9.4L2 7.7V18c0 1.1.9 2 2 2z"
                />
                <path
                  fill="#34A853"
                  d="M18 20h2c1.1 0 2-.9 2-2V7.7l-4 2.9V20z"
                />
                <path
                  fill="#FBBC05"
                  d="M18 10.6V6l-6 4.4L6 6v4.6L12 15l6-4.4z"
                />
              </svg>
              <span>Gmail</span>
            </a>
            <a
              href={`tel:${PHONE_NUMBER.replace(/\s|-/g, "")}`}
              className={pillClass}
            >
              <svg
                className="h-4 w-4 shrink-0 text-[#0ea5e9]"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z" />
              </svg>
              <span>Phone</span>
            </a>
            <a
              href={MAP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={pillClass}
            >
              <svg
                className="h-4 w-4 shrink-0 text-[#EA4335]"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
              </svg>
              <span>{isBangla ? "ম্যাপ" : "Map"}</span>
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Back button when inside a sub-view */}
        {!isSearching && view !== "landing" && (
          <button
            type="button"
            onClick={navigateBack}
            className={`mb-5 inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold backdrop-blur-md transition-all duration-200 hover:-translate-y-[1px] active:translate-y-0 ${isDark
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
            {t.back}
          </button>
        )}

        {/* PAGE 5: Live Search Results */}
        {isSearching ? (
          <section aria-label="Search results" className="pb-12">
            <h2
              className={`mb-4 inline-block rounded-lg border px-3 py-1.5 text-base font-bold backdrop-blur-md ${isDark
                  ? "elev-surface-dark border-[#262626] bg-black/70 text-white"
                  : "elev-surface-light border-[#dbdbdb] bg-white/80 text-black"
                }`}
            >
              {t.searchResults} &ldquo;{searchQuery.trim()}&rdquo; (
              {searchResults.length})
            </h2>

            {searchResults.length === 0 ? (
              <div
                className={`rounded-2xl border p-8 text-center text-sm font-medium backdrop-blur-xl ${isDark
                    ? "elev-surface-dark border-[#262626] bg-black/75 text-[#a8a8a8]"
                    : "elev-surface-light border-[#dbdbdb] bg-white/90 text-[#737373]"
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
                    onClick={() => openDetails(bike)}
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
                className={`rounded-2xl border p-8 text-center text-sm font-medium backdrop-blur-xl ${isDark
                    ? "elev-surface-dark border-[#262626] bg-black/75 text-[#a8a8a8]"
                    : "elev-surface-light border-[#dbdbdb] bg-white/90 text-[#737373]"
                  }`}
              >
                {t.empty}
              </div>
            ) : (
              brandsWithBikes.map((brand) => (
                <div key={brand.id} className="space-y-3">
                  {/* Brand Heading */}
                  <div
                    className={`inline-flex items-center gap-2.5 rounded-xl border px-4 py-2 backdrop-blur-xl ${isDark
                        ? "elev-surface-dark border-[#262626] bg-black/80 text-white"
                        : "elev-surface-light border-[#dbdbdb] bg-white/90 text-black"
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
                      className={`rounded-full px-2 py-0.5 text-xs font-bold ${isDark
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
                        onClick={() => openDetails(bike)}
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
              className={`rounded-2xl border p-10 text-center backdrop-blur-xl ${isDark
                  ? "elev-surface-dark border-[#262626] bg-black/80 text-[#f5f5f5]"
                  : "elev-surface-light border-[#dbdbdb] bg-white/90 text-[#000000]"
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
            {/* Category cards (PDF Page 1): big Second-hand | Electric + Bike parts */}
            <section
              aria-label="Categories"
              className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-rows-2"
            >
              {/* Second-hand bike (largest card) */}
              <button
                type="button"
                onClick={() => openView("second-hand")}
                className={`${
                  isDark ? "elev-hero-dark" : "elev-hero-light"
                } group relative col-span-2 h-[420px] cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-black text-left transition-all duration-300 hover:-translate-y-0.5 sm:h-[460px] md:col-span-1 md:row-span-2 md:h-auto md:min-h-[480px]`}
              >
                <SmartImage
                  src="/categories/second-hand.jpg"
                  alt="Second-hand bike"
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover object-[center_58%] transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/35" />
                <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-6">
                  <span className="text-3xl font-black tracking-tight text-white drop-shadow-md sm:text-4xl lg:text-5xl">
                    {t.secondHand}
                  </span>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-white/90">
                      {t.allBike} ({bikes.length})
                    </span>
                    <span className="text-lg font-bold text-white sm:text-xl">
                      Click here
                    </span>
                  </div>
                </div>
              </button>

              {/* Electric-bike (smaller card) */}
              <button
                type="button"
                onClick={() => openView("electric")}
                className={`${
                  isDark ? "elev-hero-dark" : "elev-hero-light"
                } group relative h-40 cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-black text-left transition-all duration-300 hover:-translate-y-0.5 sm:h-48 md:h-auto`}
              >
                <SmartImage
                  src="/categories/electric.jpg"
                  alt="Electric bike"
                  priority
                  sizes="(max-width: 768px) 50vw, 50vw"
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute inset-0 flex items-end p-4 sm:p-5">
                  <span className="text-lg font-extrabold text-white drop-shadow sm:text-2xl">
                    {t.electricBike}
                  </span>
                </div>
              </button>

              {/* Bike parts */}
              <button
                type="button"
                onClick={() => openView("parts")}
                className={`${
                  isDark ? "elev-hero-dark" : "elev-hero-light"
                } group relative h-40 cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-black text-left transition-all duration-300 hover:-translate-y-0.5 sm:h-48 md:h-auto`}
              >
                <SmartImage
                  src="/categories/parts.jpg"
                  alt="Bike parts"
                  priority
                  sizes="(max-width: 768px) 50vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute inset-0 flex items-end p-4 sm:p-5">
                  <span className="text-lg font-extrabold text-white drop-shadow sm:text-2xl">
                    {t.bikeParts}
                  </span>
                </div>
              </button>
            </section>

            {/* Random Available bikes section (PDF Page 1) */}
            <section aria-label="Random available bikes">
              <h2
                className={`mb-4 inline-block rounded-lg border px-4 py-1.5 text-xl font-extrabold backdrop-blur-sm sm:text-2xl ${isDark
                    ? "elev-surface-dark border-[#262626] bg-black/80 text-white"
                    : "elev-surface-light border-[#dbdbdb] bg-white/90 text-black"
                  }`}
              >
                {t.randomTitle}
              </h2>

              {loading ? (
                <div
                  className={`rounded-2xl border p-8 text-center text-sm font-medium backdrop-blur-xl ${isDark
                      ? "elev-surface-dark border-[#262626] bg-black/75 text-[#a8a8a8]"
                      : "elev-surface-light border-[#dbdbdb] bg-white/90 text-[#737373]"
                    }`}
                >
                  {t.loading}
                </div>
              ) : error ? (
                <div
                  className={`rounded-2xl border p-6 text-center text-sm font-medium backdrop-blur-xl ${isDark
                      ? "elev-surface-dark border-rose-500/40 bg-black/80 text-rose-400"
                      : "elev-surface-light border-rose-300 bg-white/90 text-rose-600"
                    }`}
                >
                  {error}
                </div>
              ) : randomAvailableBikes.length === 0 ? (
                <div
                  className={`rounded-2xl border p-8 text-center text-sm font-medium backdrop-blur-xl ${isDark
                      ? "elev-surface-dark border-[#262626] bg-black/75 text-[#a8a8a8]"
                      : "elev-surface-light border-[#dbdbdb] bg-white/90 text-[#737373]"
                    }`}
                >
                  {t.empty}
                </div>
              ) : (
                <BikeShowcase3D
                  bikes={randomAvailableBikes}
                  isDark={isDark}
                  isBangla={isBangla}
                  onOpenDetails={openDetails}
                />
              )}
            </section>

            {/* Happy Customers Polaroid Stack */}
            <section
              id="happy-customers"
              aria-label="Happy customers"
              className="scroll-mt-36 pt-2"
            >
              <h2
                className={`mb-5 inline-block rounded-lg border px-4 py-1.5 text-xl font-extrabold backdrop-blur-sm sm:text-2xl ${isDark
                    ? "elev-surface-dark border-[#262626] bg-black/80 text-white"
                    : "elev-surface-light border-[#dbdbdb] bg-white/90 text-black"
                  }`}
              >
                {t.happyCustomersTitle}
              </h2>

              <HappyCustomersBook
                customers={happyCustomers}
                isDark={isDark}
                isBangla={isBangla}
              />
            </section>

            {/* History of Badsha Empire Rolled-Spine Album */}
            <section
              id="history-badsha-empire"
              aria-label="History of Badsha Empire"
              className="scroll-mt-36 pt-4"
            >
              <h2
                className={`mb-5 inline-block rounded-lg border px-4 py-1.5 text-xl font-extrabold backdrop-blur-sm sm:text-2xl ${isDark
                    ? "elev-surface-dark border-[#262626] bg-black/80 text-white"
                    : "elev-surface-light border-[#dbdbdb] bg-white/90 text-black"
                  }`}
              >
                {t.empireHistoryTitle}
              </h2>

              <BadshaEmpireAlbum
                entries={empireHistory}
                isDark={isDark}
                isBangla={isBangla}
              />
            </section>
          </div>
        )}
      </main>

      {/* Side Menu Drawer */}
      <SideMenuDrawer
        open={menuOpen}
        isDark={isDark}
        isBangla={isBangla}
        user={currentUser}
        onClose={() => setMenuOpen(false)}
        onSelectView={(v) => openView(v)}
        onScrollToSection={handleScrollToSection}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
        onLogout={handleUserLogout}
      />

      {/* User Sign Up / Sign In Modal */}
      {authModalMode && (
        <UserAuthModal
          initialMode={authModalMode}
          isDark={isDark}
          isBangla={isBangla}
          onClose={() => setAuthModalMode(null)}
          onAuthenticated={(u) => {
            setCurrentUser(u);
            setIsDark(u.theme_preference === "dark");
            setAuthModalMode(null);
          }}
        />
      )}

      {/* Modals */}
      {showAbout && (
        <AboutModal
          isDark={isDark}
          isBangla={isBangla}
          onClose={navigateBack}
        />
      )}

      {detailsBike && (
        <BikeDetailsModal
          bike={detailsBike}
          isDark={isDark}
          isBangla={isBangla}
          onToggleBangla={() => setIsBangla((prev) => !prev)}
          onClose={navigateBack}
          onBookNow={openBooking}
        />
      )}

      {bookingBike && (
        <BookNowModal
          bike={bookingBike}
          isDark={isDark}
          isBangla={isBangla}
          onClose={navigateBack}
          onDone={() => {
            setSearchQuery("");
            window.history.replaceState(INITIAL_NAV_STATE, "");
            applyNavState(INITIAL_NAV_STATE);
          }}
        />
      )}
    </div>
  );
}
