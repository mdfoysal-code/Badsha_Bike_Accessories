"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { MotorcycleWithMedia } from "@/lib/db";
import { formatPrice, isLogoImage, parseSpecifications } from "./BikePost";
import ImageLightbox from "./ImageLightbox";
import PinchZoomImage from "./PinchZoomImage";

export const MAP_URL = "https://share.google/gTP5R3fyJWhvMEJkQ";
export const FACEBOOK_URL =
  "https://www.facebook.com/profile.php?id=100064306382922";
export const INSTAGRAM_URL = "https://www.instagram.com/badsh_abikeaccessories/#";
export const WHATSAPP_NUMBER = "01819013017";
export const WHATSAPP_URL = "https://wa.me/8801819013017";
export const GMAIL_ADDRESS = "mdfoysal9859@gmail.com";
export const PHONE_NUMBER = "01913632202";

export function BrandLogoBadge({
  brand,
  logoUrl,
  size = "h-10 w-10",
}: {
  brand: string;
  logoUrl?: string | null;
  isDark?: boolean;
  size?: string;
}) {
  const slug = brand
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const [failed, setFailed] = useState(false);
  const src = logoUrl?.trim() || `/brands/${slug}.png`;

  return (
    <span
      className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[2px] shadow-sm`}
    >
      <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white">
        {!failed ? (
          <img
            src={src}
            alt={`${brand} logo`}
            onError={() => setFailed(true)}
            className="h-full w-full object-contain p-0.5"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-[#0095f6] text-xs font-black text-white">
            {brand.trim().charAt(0).toUpperCase()}
          </span>
        )}
      </span>
    </span>
  );
}

/** Page 3: Full Details modal with all pictures & videos + "Book now" button */
export function BikeDetailsModal({
  bike,
  isDark,
  isBangla,
  onToggleBangla,
  onClose,
  onBookNow,
}: {
  bike: MotorcycleWithMedia;
  isDark: boolean;
  isBangla: boolean;
  onToggleBangla?: () => void;
  onClose: () => void;
  onBookNow: (bike: MotorcycleWithMedia) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const media = bike.media;
  const isAvailable = bike.status === "Available";
  const price = formatPrice(bike.price);
  const specEntries = useMemo(
    () => parseSpecifications(bike.specifications),
    [bike.specifications]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  function handleScroll() {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    setActiveSlide(Math.max(0, Math.min(index, media.length - 1)));
  }

  function goToSlide(index: number) {
    const el = scrollerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(index, media.length - 1));
    el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
    setActiveSlide(clamped);
  }

  const muted = isDark ? "text-[#a8a8a8]" : "text-[#737373]";
  const t = isBangla
    ? {
        details: "বিস্তারিত তথ্য",
        status: "স্ট্যাটাস",
        available: "উপলব্ধ",
        outOfStock: "স্টকে নেই",
        brand: "ব্র্যান্ড",
        model: "মডেল",
        price: "দাম",
        engine: "ইঞ্জিন",
        stock: "স্টক",
        posted: "পোস্ট করা হয়েছে",
        bookNow: "বুক করুন",
        close: "বন্ধ করুন",
      }
    : {
        details: "Details",
        status: "Status",
        available: "Available",
        outOfStock: "Not in Stock",
        brand: "Brand",
        model: "Model",
        price: "Price",
        engine: "Engine",
        stock: "Stock",
        posted: "Posted",
        bookNow: "Book now",
        close: "Close",
      };

  const rows: Array<{ key: string; value: string; accent?: string }> = [
    {
      key: t.status,
      value: isAvailable ? t.available : t.outOfStock,
      accent: isAvailable ? "text-emerald-500" : "text-rose-500",
    },
    { key: t.brand, value: bike.brand },
    { key: t.model, value: bike.model_name },
    { key: t.price, value: price, accent: "text-[#0095f6]" },
    ...(bike.engine_capacity !== null
      ? [{ key: t.engine, value: `${bike.engine_capacity} cc` }]
      : []),
    ...(bike.stock_quantity !== null
      ? [{ key: t.stock, value: String(bike.stock_quantity) }]
      : []),
    ...specEntries,
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        className={`relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border shadow-2xl sm:rounded-2xl ${
          isDark
            ? "border-[#262626] bg-[#121212] text-[#f5f5f5]"
            : "border-[#dbdbdb] bg-white text-[#000000]"
        }`}
      >
        {/* Top bar */}
        <div
          className={`flex items-center justify-between gap-3 border-b px-4 py-3 ${
            isDark ? "border-[#262626]" : "border-[#dbdbdb]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandLogoBadge
              brand={bike.brand}
              logoUrl={bike.brand_logo}
              isDark={isDark}
            />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-base font-bold">{bike.model_name}</p>
              <p className={`truncate text-xs ${muted}`}>{bike.brand}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onToggleBangla && (
              <button
                type="button"
                onClick={onToggleBangla}
                className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition ${
                  isBangla
                    ? "elev-primary bg-[#0095f6] text-white hover:bg-[#1877f2]"
                    : isDark
                      ? "elev-btn-dark bg-[#262626] text-[#f5f5f5] hover:bg-[#363636]"
                      : "elev-btn-light bg-[#efefef] text-[#000000] hover:bg-[#dbdbdb]"
                }`}
              >
                {isBangla ? "English" : "বাংলা"}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-200 ${
                isDark
                  ? "elev-btn-dark bg-[#262626] hover:bg-[#363636]"
                  : "elev-btn-light bg-[#efefef] hover:bg-[#dbdbdb]"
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto">
          {/* All pictures & videos carousel with arrows */}
          <div className="relative bg-black">
            {media.length > 0 ? (
              <>
                <div
                  ref={scrollerRef}
                  onScroll={handleScroll}
                  className="flex aspect-[4/3] w-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {media.map((item, idx) => (
                    <div
                      key={`${item.media_url}-${idx}`}
                      className="relative h-full w-full shrink-0 snap-center bg-black"
                    >
                      {item.media_type === "video" ? (
                        <video
                          src={item.media_url}
                          controls
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <PinchZoomImage
                          src={item.media_url}
                          alt={`${bike.model_name} ${idx + 1}`}
                          onClick={() => setLightboxIndex(idx)}
                          className={`cursor-zoom-in ${
                            isLogoImage(item.media_url)
                              ? "h-full w-full bg-white object-contain p-10"
                              : "h-full w-full object-cover"
                          }`}
                        />
                      )}
                      {item.media_type === "video" && (
                        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">
                          Video
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {media.length > 1 && (
                  <>
                    <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white">
                      {activeSlide + 1}/{media.length}
                    </div>
                    <button
                      type="button"
                      onClick={() => goToSlide(activeSlide - 1)}
                      disabled={activeSlide === 0}
                      aria-label="Previous"
                      className="elev-btn-dark absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black/85 disabled:opacity-30"
                    >
                      <svg
                        className="h-5 w-5"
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
                    </button>
                    <button
                      type="button"
                      onClick={() => goToSlide(activeSlide + 1)}
                      disabled={activeSlide === media.length - 1}
                      aria-label="Next"
                      className="elev-btn-dark absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black/85 disabled:opacity-30"
                    >
                      <svg
                        className="h-5 w-5"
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
                  </>
                )}
              </>
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center text-sm text-neutral-400">
                No media uploaded
              </div>
            )}
          </div>

          {/* Details section */}
          <div className="space-y-4 p-4">
            <div>
              <h3 className="text-base font-bold underline decoration-[#0095f6] decoration-2 underline-offset-4">
                {t.details}:
              </h3>
              {bike.description && (
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">
                  {bike.description}
                </p>
              )}
            </div>

            <dl
              className={`divide-y rounded-xl border ${
                isDark
                  ? "elev-surface-dark divide-[#262626] border-[#262626]"
                  : "elev-surface-light divide-[#efefef] border-[#dbdbdb]"
              }`}
            >
              {rows.map((r) => (
                <div
                  key={r.key}
                  className="flex items-start justify-between gap-4 px-3.5 py-2.5 text-sm"
                >
                  <dt className={`font-semibold ${muted}`}>{r.key}</dt>
                  <dd className={`text-right font-semibold ${r.accent ?? ""}`}>
                    {r.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Sticky Book now button */}
        <div
          className={`border-t p-3.5 ${
            isDark
              ? "border-[#262626] bg-[#0d0d0d]"
              : "border-[#dbdbdb] bg-[#fafafa]"
          }`}
        >
          <button
            type="button"
            onClick={() => onBookNow(bike)}
            className="elev-primary w-full cursor-pointer rounded-xl bg-[#0095f6] px-5 py-3 text-base font-bold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-[#1877f2] active:translate-y-0"
          >
            {t.bookNow}
          </button>
        </div>
      </div>

      {lightboxIndex !== null && (
        <ImageLightbox
          media={media}
          initialIndex={lightboxIndex}
          title={`${bike.brand} ${bike.model_name}`}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}

/** Page 4: Book now form + Thank you message with Map button */
export function BookNowModal({
  bike,
  isDark,
  isBangla,
  onClose,
  onDone,
}: {
  bike: MotorcycleWithMedia;
  isDark: boolean;
  isBangla: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gmail, setGmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  useEffect(() => {
    if (!submitted) return;
    if (countdown <= 0) {
      onDone();
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [submitted, countdown, onDone]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError(isBangla ? "আপনার নাম লিখুন।" : "Please enter your name.");
      return;
    }
    if (phone.trim().length < 8) {
      setError(
        isBangla
          ? "সঠিক ফোন নাম্বার লিখুন।"
          : "Please enter a valid phone number."
      );
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          motorcycle_id: bike.id,
          model_name: bike.model_name,
          price: Number(bike.price),
          customer_name: name.trim(),
          phone_number: phone.trim(),
          email: gmail.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to submit booking.");
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass = `w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none transition-all duration-200 focus:border-[#0095f6] ${
    isDark
      ? "elev-input-dark border-[#262626] bg-[#1a1a1a] text-white placeholder-white/40"
      : "elev-input-light border-[#dbdbdb] bg-[#fafafa] text-black placeholder-black/40"
  }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={submitted ? onDone : onClose}
      />

      <div
        className={`relative z-10 w-full max-w-md overflow-hidden rounded-2xl border p-6 shadow-2xl ${
          isDark
            ? "border-[#262626] bg-[#121212] text-[#f5f5f5]"
            : "border-[#dbdbdb] bg-white text-[#000000]"
        }`}
      >
        {submitted ? (
          <div className="space-y-4 py-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500 ring-1 ring-emerald-500/30">
              <svg
                className="h-7 w-7"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h3 className="text-2xl font-extrabold">
              {isBangla ? "ধন্যবাদ!" : "Thank you"}
            </h3>
            <p className="text-sm leading-relaxed opacity-85">
              {isBangla
                ? "আমরা শীঘ্রই আপনাকে কল করব। আপনি চাইলে আমাদের শোরুমও ঘুরে দেখতে পারেন।"
                : "We will call you. You can also visit our showroom."}
            </p>
            <a
              href={MAP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="elev-primary inline-flex items-center gap-2 rounded-lg bg-[#0095f6] px-5 py-2.5 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-[#1877f2] active:translate-y-0"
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
              {isBangla ? "ম্যাপ দেখুন" : "Map"}
            </a>

            <div className="pt-2">
              <button
                type="button"
                onClick={onDone}
                className="cursor-pointer text-xs font-semibold opacity-65 underline-offset-4 hover:underline"
              >
                {isBangla
                  ? `হোম পেজে ফিরে যাচ্ছে (${countdown} সে.)`
                  : `Returning to landing page in ${countdown}s...`}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {isBangla ? "বুকিং ফর্ম" : "Book Now"}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-all duration-200 ${
                  isDark ? "elev-btn-dark bg-[#262626] hover:bg-[#363636]" : "elev-btn-light bg-[#efefef] hover:bg-[#dbdbdb]"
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
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase opacity-70">
                {isBangla ? "মডেলের নাম" : "Model Name"}
              </label>
              <input
                type="text"
                value={bike.model_name}
                readOnly
                className={`${inputClass} opacity-80`}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase opacity-70">
                {isBangla ? "দাম" : "Price"}
              </label>
              <input
                type="text"
                value={formatPrice(bike.price)}
                readOnly
                className={`${inputClass} font-bold text-[#0095f6] opacity-90`}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase opacity-70">
                {isBangla ? "নাম *" : "Name *"}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isBangla ? "আপনার নাম" : "Your full name"}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase opacity-70">
                {isBangla ? "ফোন নাম্বার *" : "Phone Number *"}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase opacity-70">
                {isBangla ? "জিমেইল (ঐচ্ছিক)" : "Gmail (Optional)"}
              </label>
              <input
                type="email"
                value={gmail}
                onChange={(e) => setGmail(e.target.value)}
                placeholder="example@gmail.com"
                className={inputClass}
              />
            </div>

            {error && (
              <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-500">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="elev-primary w-full cursor-pointer rounded-xl bg-[#0095f6] px-5 py-3 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-[#1877f2] active:translate-y-0 disabled:opacity-60"
            >
              {submitting
                ? isBangla
                  ? "সাবমিট হচ্ছে..."
                  : "Submitting..."
                : isBangla
                  ? "সাবমিট করুন"
                  : "Submit"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/** Showroom About & Contact Modal */
export function AboutModal({
  isDark,
  isBangla,
  onClose,
}: {
  isDark: boolean;
  isBangla: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const muted = isDark ? "text-[#a8a8a8]" : "text-[#737373]";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className={`relative z-10 w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
          isDark
            ? "border-[#262626] bg-[#121212] text-[#f5f5f5]"
            : "border-[#dbdbdb] bg-white text-[#000000]"
        }`}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-bold">
            {isBangla ? "আমাদের সম্পর্কে" : "About Badsha Bike Accessories"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${
              isDark ? "bg-[#262626]" : "bg-[#efefef]"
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className={`font-bold ${muted}`}>
              {isBangla ? "ঠিকানা:" : "Location:"}
            </span>
            <span className="font-semibold">
              {isBangla
                ? "উত্তর রুমালিয়ারছড়া, কক্সবাজার"
                : "North Rumaliarchara, Cox's Bazar"}
            </span>
            <a
              href={MAP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="elev-primary inline-flex items-center gap-1 rounded-lg bg-[#0095f6] px-3 py-1 text-xs font-bold text-white transition-all duration-200 hover:-translate-y-[1px] hover:bg-[#1877f2] active:translate-y-0"
            >
              {isBangla ? "ম্যাপ" : "Map"}
            </a>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-3">
            <p>
              <span className={`font-bold ${muted}`}>Facebook: </span>
              <a
                href={FACEBOOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0095f6] hover:underline"
              >
                Badsha bike accessories
              </a>
            </p>
            <p>
              <span className={`font-bold ${muted}`}>Instagram: </span>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#d62976] hover:underline"
              >
                badsh_abikeaccessories
              </a>
            </p>
            <p>
              <span className={`font-bold ${muted}`}>WhatsApp: </span>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-emerald-500 hover:underline"
              >
                {WHATSAPP_NUMBER}
              </a>
            </p>
            <p>
              <span className={`font-bold ${muted}`}>Gmail: </span>
              <a
                href={`mailto:${GMAIL_ADDRESS}`}
                className="font-semibold text-[#0095f6] hover:underline"
              >
                {GMAIL_ADDRESS}
              </a>
            </p>
            <p>
              <span className={`font-bold ${muted}`}>Phone: </span>
              <a
                href={`tel:${PHONE_NUMBER.replace(/\s|-/g, "")}`}
                className="font-semibold hover:underline"
              >
                {PHONE_NUMBER}
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
