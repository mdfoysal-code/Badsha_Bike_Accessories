"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState, type FormEvent } from "react";

export interface ClientUser {
  id: number;
  phone: string;
  email: string;
  theme_preference: "light" | "dark";
}

export function SideMenuDrawer({
  open,
  isDark,
  isBangla,
  user,
  onClose,
  onSelectView,
  onScrollToSection,
  onOpenAuth,
  onLogout,
}: {
  open: boolean;
  isDark: boolean;
  isBangla: boolean;
  user: ClientUser | null;
  onClose: () => void;
  onSelectView: (view: "second-hand" | "parts" | "electric") => void;
  onScrollToSection: (sectionId: "happy-customers" | "history-badsha-empire") => void;
  onOpenAuth: (mode: "signin" | "signup") => void;
  onLogout: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  const menuItemClass = `flex w-full cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-bold transition-all duration-200 ${
    isDark
      ? "elev-btn-dark border-[#262626] bg-[#161616] text-white hover:border-[#0095f6] hover:bg-[#1f1f1f]"
      : "elev-btn-light border-[#e5e5e5] bg-white text-[#111] hover:border-[#0095f6] hover:bg-[#f5f9ff]"
  }`;

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
      {/* Clicking anywhere on the main landing page backdrop closes the menu */}
      <div
        onClick={onClose}
        className={`absolute inset-0 backdrop-blur-xs transition-opacity ${
          isDark ? "bg-black/65" : "bg-black/35"
        }`}
      />

      {/* Slide-out Panel (distinct Day & Dark designs) */}
      <aside
        className={`relative z-10 flex h-full w-[290px] max-w-[85vw] flex-col border-r shadow-2xl sm:w-[320px] ${
          isDark
            ? "border-[#262626] bg-[#0d0d0d] text-[#f5f5f5]"
            : "border-[#e2e8f0] bg-[#f8fafc] text-[#0f172a]"
        }`}
      >
        {/* Drawer Header */}
        <div
          className={`flex items-center justify-between border-b px-4 py-4 ${
            isDark ? "border-[#222] bg-[#121212]" : "border-[#e2e8f0] bg-white"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[2px]">
              <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#a8102a]">
                <img
                  src="/logo-badsha.png"
                  alt="Badsha Logo"
                  className="h-full w-full scale-110 object-contain p-0.5"
                />
              </span>
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold">
                {isBangla ? "বাদশা বাইক অ্যাক্সেসরিজ" : "Badsha Bike Accessories"}
              </p>
              <p className={`text-[11px] ${isDark ? "text-white/55" : "text-slate-500"}`}>
                {isBangla ? "মেনু" : "Menu"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition ${
              isDark
                ? "bg-[#262626] text-white hover:bg-[#363636]"
                : "bg-[#e2e8f0] text-slate-800 hover:bg-[#cbd5e1]"
            }`}
          >
            ✕
          </button>
        </div>

        {/* Menu Links (1 to 5) */}
        <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectView("second-hand");
            }}
            className={menuItemClass}
          >
            <span>{isBangla ? "সেকেন্ড-হ্যান্ড বাইক" : "Second Hand Bike"}</span>
            <span className="opacity-45">›</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectView("parts");
            }}
            className={menuItemClass}
          >
            <span>{isBangla ? "বাইক পার্টস" : "Bike Parts"}</span>
            <span className="opacity-45">›</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectView("electric");
            }}
            className={menuItemClass}
          >
            <span>{isBangla ? "ইলেকট্রিক বাইক" : "Electric - Bike"}</span>
            <span className="opacity-45">›</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onScrollToSection("happy-customers");
            }}
            className={menuItemClass}
          >
            <span>{isBangla ? "হ্যাপি কাস্টমার অ্যালবাম" : "Happy Customers Album"}</span>
            <span className="opacity-45">›</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onScrollToSection("history-badsha-empire");
            }}
            className={menuItemClass}
          >
            <span>{isBangla ? 'বাদশা এম্পায়ারের ইতিহাস' : 'History of "Badsha Empire"'}</span>
            <span className="opacity-45">›</span>
          </button>
        </div>

        {/* Bottom Sign Up / Sign In or Logged-in User Box */}
        <div
          className={`border-t p-4 ${
            isDark ? "border-[#222] bg-[#121212]" : "border-[#e2e8f0] bg-white"
          }`}
        >
          {user ? (
            <div className="space-y-2.5">
              <div
                className={`rounded-xl border px-3 py-2.5 text-xs ${
                  isDark
                    ? "border-[#2a2a2a] bg-[#181818]"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <p className="truncate font-bold">{user.email}</p>
                <p className={isDark ? "text-white/60" : "text-slate-500"}>
                  {user.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="w-full cursor-pointer rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-2.5 text-sm font-bold text-rose-500 transition hover:bg-rose-500/25"
              >
                {isBangla ? "লগআউট" : "Sign Out"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth("signin");
                }}
                className={`cursor-pointer rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                  isDark
                    ? "border-[#2e2e2e] bg-[#1b1b1b] text-white hover:bg-[#262626]"
                    : "border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
                }`}
              >
                {isBangla ? "সাইন ইন" : "Sign In"}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth("signup");
                }}
                className="elev-primary cursor-pointer rounded-xl bg-[#0095f6] px-3 py-2.5 text-sm font-bold text-white transition hover:bg-[#1877f2]"
              >
                {isBangla ? "সাইন আপ" : "Sign Up"}
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

export function UserAuthModal({
  initialMode,
  isDark,
  isBangla,
  onClose,
  onAuthenticated,
}: {
  initialMode: "signin" | "signup";
  isDark: boolean;
  isBangla: boolean;
  onClose: () => void;
  onAuthenticated: (user: ClientUser) => void;
}) {
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const url = mode === "signup" ? "/api/auth/signup" : "/api/auth/signin";
      const payload =
        mode === "signup"
          ? {
              phone: phone.trim(),
              email: email.trim(),
              password,
              theme: isDark ? "dark" : "light",
            }
          : { identifier: identifier.trim(), password };

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Authentication failed.");
        return;
      }
      onAuthenticated(json.user as ClientUser);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass = `w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:border-[#0095f6] ${
    isDark
      ? "border-[#2a2a2a] bg-[#1a1a1a] text-white placeholder-white/40"
      : "border-slate-300 bg-slate-50 text-black placeholder-black/40"
  }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-xs"
        onClick={onClose}
      />

      <div
        className={`relative z-10 w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
          isDark
            ? "border-[#262626] bg-[#121212] text-[#f5f5f5]"
            : "border-slate-200 bg-white text-[#0f172a]"
        }`}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-extrabold">
            {mode === "signup"
              ? isBangla
                ? "নতুন অ্যাকাউন্ট খুলুন"
                : "Create Account"
              : isBangla
                ? "সাইন ইন করুন"
                : "Sign In"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${
              isDark ? "bg-[#262626] text-white" : "bg-slate-200 text-slate-800"
            }`}
          >
            ✕
          </button>
        </div>

        {/* Mode Switcher */}
        <div
          className={`mb-4 grid grid-cols-2 gap-1.5 rounded-xl p-1 ${
            isDark ? "bg-[#1a1a1a]" : "bg-slate-100"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition ${
              mode === "signin"
                ? "bg-[#0095f6] text-white"
                : isDark
                  ? "text-white/70 hover:text-white"
                  : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {isBangla ? "সাইন ইন" : "Sign In"}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition ${
              mode === "signup"
                ? "bg-[#0095f6] text-white"
                : isDark
                  ? "text-white/70 hover:text-white"
                  : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {isBangla ? "সাইন আপ" : "Sign Up"}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "signup" ? (
            <>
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
                  {isBangla ? "জিমেইল *" : "Gmail *"}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className={inputClass}
                  required
                />
              </div>
            </>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase opacity-70">
                {isBangla ? "জিমেইল অথবা ফোন *" : "Gmail or Phone *"}
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="example@gmail.com or 01XXXXXXXXX"
                className={inputClass}
                required
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold uppercase opacity-70">
              {isBangla ? "পাসওয়ার্ড *" : "Password *"}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              className={inputClass}
              required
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
            className="elev-primary w-full cursor-pointer rounded-xl bg-[#0095f6] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#1877f2] disabled:opacity-60"
          >
            {submitting
              ? isBangla
                ? "অপেক্ষা করুন..."
                : "Please wait..."
              : mode === "signup"
                ? isBangla
                  ? "সাইন আপ করুন"
                  : "Sign Up"
                : isBangla
                  ? "সাইন ইন করুন"
                  : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
