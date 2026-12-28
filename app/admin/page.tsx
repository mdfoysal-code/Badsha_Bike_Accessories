"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { upload } from "@vercel/blob/client";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import type { BrandWithBikes, MotorcycleStatus, MotorcycleWithMedia } from "@/lib/db";
import { normalizeImageForUpload } from "@/lib/normalizeImage";
import { formatPrice, isLogoImage } from "../components/BikePost";
import type { HappyCustomerItem } from "../components/HappyCustomersBook";
import type { EmpireHistoryItem } from "../components/BadshaEmpireAlbum";

interface BookingItem {
  id: number;
  motorcycle_id: number | null;
  model_name: string;
  price: string;
  customer_name: string;
  phone_number: string;
  email: string | null;
  created_at: string;
}

interface SpecRow {
  key: string;
  value: string;
}

const DEFAULT_SPEC_KEYS = [
  "year",
  "mileage",
  "brakes",
  "papers",
  "Condition",
  "tax_token",
  "Name_Transfer",
];

function mergeWithDefaultSpecs(existing: SpecRow[]): SpecRow[] {
  const byLower = new Map<string, SpecRow>();
  for (const row of existing) {
    const k = row.key.trim();
    if (!k) continue;
    byLower.set(k.toLowerCase(), { key: k, value: row.value });
  }

  const result: SpecRow[] = [];
  const used = new Set<string>();

  for (const defKey of DEFAULT_SPEC_KEYS) {
    const lower = defKey.toLowerCase();
    const match = byLower.get(lower);
    if (match) {
      result.push({ key: defKey, value: match.value });
      used.add(lower);
    } else {
      result.push({ key: defKey, value: "" });
    }
  }

  // Keep any additional custom specs the bike already had
  for (const row of existing) {
    const lower = row.key.trim().toLowerCase();
    if (lower && !used.has(lower)) {
      result.push(row);
      used.add(lower);
    }
  }

  return result;
}

/** Compact position input: typing e.g. 3 into item #7 inserts it at #3 and shifts #3→#4, #4→#5... */
function PositionInput({
  position,
  total,
  onMoveTo,
  compact = false,
}: {
  position: number;
  total: number;
  onMoveTo: (targetOneBased: number) => void;
  compact?: boolean;
}) {
  const [editingValue, setEditingValue] = useState<string | null>(null);
  const displayValue = editingValue ?? String(position);

  function commit() {
    const raw = editingValue;
    setEditingValue(null);
    if (raw === null) return;
    const parsed = parseInt(raw.trim(), 10);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(1, Math.min(total, parsed));
    if (clamped !== position) {
      onMoveTo(clamped);
    }
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      value={displayValue}
      onFocus={() => setEditingValue(String(position))}
      onChange={(e) => setEditingValue(e.target.value.replace(/\D/g, ""))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          (e.currentTarget as HTMLInputElement).blur();
        }
      }}
      title={`Position ${position} of ${total} — type a number and press Enter`}
      aria-label={`Position ${position} of ${total}`}
      className={`rounded-lg border border-[#323232] bg-[#181818] text-center font-mono font-bold text-[#4db5ff] outline-none transition focus:border-[#0095f6] ${
        compact ? "w-9 py-0.5 text-[11px]" : "w-11 py-1 text-xs"
      }`}
    />
  );
}

interface BikeFormState {
  brand: string;
  brand_id: string;
  brand_logo: string;
  model_name: string;
  price: string;
  engine_capacity: string;
  stock_quantity: string;
  status: MotorcycleStatus;
  description: string;
  specs: SpecRow[];
  imagesText: string;
  videosText: string;
}

function parseSpecRows(raw: string | null): SpecRow[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return Object.entries(parsed).map(([k, v]) => ({
        key: k,
        value: v === null || v === undefined ? "" : String(v),
      }));
    }
    return [{ key: "details", value: String(parsed) }];
  } catch {
    return [{ key: "details", value: raw }];
  }
}

function emptyForm(brands: BrandWithBikes[]): BikeFormState {
  const firstBrand = brands[0];
  return {
    brand: firstBrand?.name ?? "",
    brand_id: firstBrand ? String(firstBrand.id) : "",
    brand_logo: firstBrand?.logo_url ?? "",
    model_name: "",
    price: "",
    engine_capacity: "",
    stock_quantity: "1",
    status: "Available",
    description: "",
    specs: DEFAULT_SPEC_KEYS.map((key) => ({ key, value: "" })),
    imagesText: "",
    videosText: "",
  };
}

function bikeToForm(bike: MotorcycleWithMedia): BikeFormState {
  return {
    brand: bike.brand,
    brand_id: bike.brand_id !== null ? String(bike.brand_id) : "",
    brand_logo: bike.brand_logo ?? "",
    model_name: bike.model_name,
    price: String(Number(bike.price) || bike.price),
    engine_capacity:
      bike.engine_capacity !== null ? String(bike.engine_capacity) : "",
    stock_quantity:
      bike.stock_quantity !== null ? String(bike.stock_quantity) : "1",
    status: bike.status,
    description: bike.description ?? "",
    specs: mergeWithDefaultSpecs(parseSpecRows(bike.specifications)),
    imagesText: bike.images.join("\n"),
    videosText: bike.videos.join("\n"),
  };
}

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<
    "bikes" | "bookings" | "customers" | "history"
  >("bikes");
  const [bikes, setBikes] = useState<MotorcycleWithMedia[]>([]);
  const [brands, setBrands] = useState<BrandWithBikes[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [customers, setCustomers] = useState<HappyCustomerItem[]>([]);
  const [historyEntries, setHistoryEntries] = useState<EmpireHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Modal state: null = closed, "new" = create, MotorcycleWithMedia = edit
  const [editingBike, setEditingBike] = useState<
    MotorcycleWithMedia | "new" | null
  >(null);
  const [form, setForm] = useState<BikeFormState>(() => emptyForm([]));
  const [saving, setSaving] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Booking edit modal state
  const [editingBooking, setEditingBooking] = useState<BookingItem | null>(null);
  const [bookingForm, setBookingForm] = useState({
    customer_name: "",
    phone_number: "",
    email: "",
    model_name: "",
    price: "",
  });
  const [savingBooking, setSavingBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<number | null>(null);

  // Happy Customer modal state
  const [editingCustomer, setEditingCustomer] = useState<
    HappyCustomerItem | "new" | null
  >(null);
  const [customerForm, setCustomerForm] = useState({
    customer_name: "",
    bike_model: "",
    caption: "",
    photo_url: "",
  });
  const [uploadingCustomerPhoto, setUploadingCustomerPhoto] = useState(false);
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [customerError, setCustomerError] = useState<string | null>(null);
  const [busyCustomerId, setBusyCustomerId] = useState<number | null>(null);

  // Empire History modal state
  const [editingHistory, setEditingHistory] = useState<
    EmpireHistoryItem | "new" | null
  >(null);
  const [historyForm, setHistoryForm] = useState({
    title: "",
    year_label: "",
    story: "",
    photo_url: "",
  });
  const [uploadingHistoryPhoto, setUploadingHistoryPhoto] = useState(false);
  const [savingHistory, setSavingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [busyHistoryId, setBusyHistoryId] = useState<number | null>(null);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [bikesRes, brandsRes, bookingsRes, customersRes, historyRes] =
        await Promise.all([
          fetch("/api/motorcycles", { cache: "no-store" }),
          fetch("/api/brands", { cache: "no-store" }),
          fetch("/api/bookings", { cache: "no-store" }),
          fetch("/api/happy-customers", { cache: "no-store" }),
          fetch("/api/empire-history", { cache: "no-store" }),
        ]);

      if (bookingsRes.status === 401) {
        setAuthenticated(false);
        return;
      }

      const [bikesJson, brandsJson, bookingsJson, customersJson, historyJson] =
        await Promise.all([
          bikesRes.json(),
          brandsRes.json(),
          bookingsRes.json(),
          customersRes.json().catch(() => ({})),
          historyRes.json().catch(() => ({})),
        ]);

      if (bikesRes.ok && Array.isArray(bikesJson.data)) {
        setBikes(bikesJson.data);
      }
      if (brandsRes.ok && Array.isArray(brandsJson.data)) {
        setBrands(brandsJson.data);
      }
      if (bookingsRes.ok && Array.isArray(bookingsJson.data)) {
        setBookings(bookingsJson.data);
      }
      if (customersRes.ok && Array.isArray(customersJson.data)) {
        setCustomers(customersJson.data);
      }
      if (historyRes.ok && Array.isArray(historyJson.data)) {
        setHistoryEntries(historyJson.data);
      }
    } catch {
      showToast("err", "Failed to load data from database.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    async function checkSession() {
      try {
        const res = await fetch("/api/admin/login", { cache: "no-store" });
        const json = await res.json();
        const isAuthed = Boolean(json.authenticated);
        setAuthenticated(isAuthed);
        if (isAuthed) {
          loadAll();
        }
      } finally {
        setAuthChecked(true);
      }
    }
    checkSession();
  }, [loadAll]);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const payload = challengeToken
        ? { challengeToken, code: totpCode.trim() }
        : { password };

      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setLoginError(json.error || "Login failed.");
        return;
      }

      if (json.requiresTotp && typeof json.challengeToken === "string") {
        setChallengeToken(json.challengeToken);
        setPassword("");
        setTotpCode("");
        return;
      }

      setPassword("");
      setChallengeToken(null);
      setTotpCode("");
      setAuthenticated(true);
      loadAll();
    } catch {
      setLoginError("Network error while logging in.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthenticated(false);
    setBikes([]);
    setBookings([]);
  }

  function openNewModal() {
    setForm(emptyForm(brands));
    setFormError(null);
    setEditingBike("new");
  }

  function openEditModal(bike: MotorcycleWithMedia) {
    setForm(bikeToForm(bike));
    setFormError(null);
    setEditingBike(bike);
  }

  function handleBrandSelect(selectedName: string) {
    const match = brands.find(
      (b) => b.name.toLowerCase() === selectedName.toLowerCase()
    );
    setForm((prev) => ({
      ...prev,
      brand: selectedName,
      brand_id: match ? String(match.id) : "",
      brand_logo: match?.logo_url ?? prev.brand_logo,
    }));
  }

  async function handleFileUpload(
    e: ChangeEvent<HTMLInputElement>,
    kind: "image" | "video"
  ) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setFormError(null);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const rawFile = files[i];
        setUploadingMedia(
          `Fixing & uploading ${kind === "image" ? "photo" : "video"} ${i + 1}/${files.length}...`
        );
        const fileToUpload =
          kind === "image"
            ? await normalizeImageForUpload(rawFile, "bike")
            : rawFile;
        const safeName = fileToUpload.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
        const folder = kind === "image" ? "bikes/photos" : "bikes/videos";
        const blob = await upload(`${folder}/${safeName}`, fileToUpload, {
          access: "public",
          handleUploadUrl: "/api/admin/upload",
        });
        uploadedUrls.push(blob.url);
      }

      if (uploadedUrls.length > 0) {
        setForm((prev) => {
          const field = kind === "image" ? "imagesText" : "videosText";
          const existing = prev[field]
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean);
          return {
            ...prev,
            [field]: [...existing, ...uploadedUrls].join("\n"),
          };
        });
        showToast(
          "ok",
          `Uploaded ${uploadedUrls.length} ${kind === "image" ? "photo(s)" : "video(s)"}! Click Save to publish.`
        );
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to upload file."
      );
    } finally {
      setUploadingMedia(null);
    }
  }

  function removePreviewImage(indexToRemove: number) {
    setForm((prev) => {
      const next = prev.imagesText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
        .filter((_, idx) => idx !== indexToRemove);
      return { ...prev, imagesText: next.join("\n") };
    });
  }

  function movePreviewImage(idx: number, dir: -1 | 1) {
    movePreviewImageTo(idx, idx + 1 + dir);
  }

  function movePreviewImageTo(fromIdx: number, targetOneBased: number) {
    setForm((prev) => {
      const arr = prev.imagesText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      const targetIdx = Math.max(0, Math.min(arr.length - 1, targetOneBased - 1));
      if (targetIdx === fromIdx) return prev;
      const [moved] = arr.splice(fromIdx, 1);
      arr.splice(targetIdx, 0, moved);
      return { ...prev, imagesText: arr.join("\n") };
    });
  }

  async function moveListItemTo<T extends { id: number }>(
    table: "motorcycles" | "happy_customers" | "empire_history",
    items: T[],
    setItems: (next: T[]) => void,
    fromIdx: number,
    targetOneBased: number
  ) {
    const targetIdx = Math.max(0, Math.min(items.length - 1, targetOneBased - 1));
    if (targetIdx === fromIdx) return;
    const next = [...items];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(targetIdx, 0, moved);
    setItems(next);
    try {
      const res = await fetch("/api/admin/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table, ids: next.map((x) => x.id) }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        showToast("err", "Failed to save new order.");
        await loadAll();
        return;
      }
      showToast("ok", `Moved to #${targetIdx + 1} on live site!`);
    } catch {
      showToast("err", "Network error while saving order.");
      await loadAll();
    }
  }

  async function reorderList<T extends { id: number }>(
    table: "motorcycles" | "happy_customers" | "empire_history",
    items: T[],
    setItems: (next: T[]) => void,
    idx: number,
    dir: -1 | 1
  ) {
    await moveListItemTo(table, items, setItems, idx, idx + 1 + dir);
  }

  async function handleSaveBike(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    if (!form.model_name.trim()) {
      setFormError("Model name is required.");
      return;
    }
    if (!form.brand.trim()) {
      setFormError("Brand is required.");
      return;
    }
    if (!form.price.trim() || Number.isNaN(Number(form.price))) {
      setFormError("Valid price is required.");
      return;
    }

    const specsObj: Record<string, string> = {};
    for (const row of form.specs) {
      const k = row.key.trim();
      const v = row.value.trim();
      if (k && v) specsObj[k] = v;
    }

    const images = form.imagesText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const videos = form.videosText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      brand: form.brand.trim(),
      brand_id: form.brand_id ? Number(form.brand_id) : null,
      brand_logo: form.brand_logo.trim() || null,
      model_name: form.model_name.trim(),
      price: Number(form.price),
      engine_capacity: form.engine_capacity.trim()
        ? Number(form.engine_capacity)
        : null,
      stock_quantity: form.stock_quantity.trim()
        ? Number(form.stock_quantity)
        : 0,
      status: form.status,
      description: form.description.trim() || null,
      specifications: Object.keys(specsObj).length > 0 ? specsObj : null,
      images,
      videos,
    };

    try {
      setSaving(true);
      const isNew = editingBike === "new";
      const url = isNew
        ? "/api/motorcycles"
        : `/api/motorcycles/${(editingBike as MotorcycleWithMedia).id}`;
      const res = await fetch(url, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.status === 401) {
        setAuthenticated(false);
        setEditingBike(null);
        return;
      }
      if (!res.ok) {
        setFormError(json.error || "Failed to save bike.");
        return;
      }

      setEditingBike(null);
      showToast(
        "ok",
        isNew ? "New bike added to live site!" : "Bike updated on live site!"
      );
      await loadAll();
    } catch {
      setFormError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickToggleStatus(bike: MotorcycleWithMedia) {
    const nextStatus: MotorcycleStatus =
      bike.status === "Available" ? "Not in Stock" : "Available";
    try {
      setBusyId(bike.id);
      const res = await fetch(`/api/motorcycles/${bike.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        showToast("err", "Failed to update status.");
        return;
      }
      setBikes((prev) =>
        prev.map((b) => (b.id === bike.id ? { ...b, status: nextStatus } : b))
      );
      showToast("ok", `${bike.model_name} → ${nextStatus}`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteBike(bike: MotorcycleWithMedia) {
    const ok = window.confirm(
      `Delete "${bike.brand} ${bike.model_name}" permanently?`
    );
    if (!ok) return;

    try {
      setBusyId(bike.id);
      const res = await fetch(`/api/motorcycles/${bike.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        showToast("err", "Failed to delete bike.");
        return;
      }
      setBikes((prev) => prev.filter((b) => b.id !== bike.id));
      showToast("ok", `Deleted "${bike.model_name}".`);
    } finally {
      setBusyId(null);
    }
  }

  function openEditBookingModal(b: BookingItem) {
    setEditingBooking(b);
    setBookingForm({
      customer_name: b.customer_name,
      phone_number: b.phone_number,
      email: b.email ?? "",
      model_name: b.model_name,
      price: String(Number(b.price) || b.price),
    });
    setBookingError(null);
  }

  async function handleSaveBooking(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingBooking) return;
    setBookingError(null);

    if (bookingForm.customer_name.trim().length < 2) {
      setBookingError("Customer name is required.");
      return;
    }
    if (bookingForm.phone_number.trim().length < 6) {
      setBookingError("Valid phone number is required.");
      return;
    }

    try {
      setSavingBooking(true);
      const res = await fetch(`/api/bookings/${editingBooking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: bookingForm.customer_name.trim(),
          phone_number: bookingForm.phone_number.trim(),
          email: bookingForm.email.trim() || null,
          model_name: bookingForm.model_name.trim(),
          price: Number(bookingForm.price),
        }),
      });
      const json = await res.json();
      if (res.status === 401) {
        setAuthenticated(false);
        setEditingBooking(null);
        return;
      }
      if (!res.ok) {
        setBookingError(json.error || "Failed to update booking.");
        return;
      }
      setBookings((prev) =>
        prev.map((item) => (item.id === editingBooking.id ? json.data : item))
      );
      setEditingBooking(null);
      showToast("ok", "Booking updated!");
    } catch {
      setBookingError("Network error while updating booking.");
    } finally {
      setSavingBooking(false);
    }
  }

  async function handleDeleteBooking(b: BookingItem) {
    const ok = window.confirm(
      `Delete booking #${b.id} (${b.customer_name} - ${b.model_name}) permanently?`
    );
    if (!ok) return;

    try {
      setBusyBookingId(b.id);
      const res = await fetch(`/api/bookings/${b.id}`, { method: "DELETE" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        showToast("err", "Failed to delete booking.");
        return;
      }
      setBookings((prev) => prev.filter((item) => item.id !== b.id));
      showToast("ok", `Deleted booking for "${b.customer_name}".`);
    } finally {
      setBusyBookingId(null);
    }
  }

  function openNewCustomerModal() {
    setCustomerForm({
      customer_name: "",
      bike_model: "",
      caption: "",
      photo_url: "",
    });
    setCustomerError(null);
    setEditingCustomer("new");
  }

  function openEditCustomerModal(c: HappyCustomerItem) {
    setCustomerForm({
      customer_name: c.customer_name,
      bike_model: c.bike_model ?? "",
      caption: c.caption ?? "",
      photo_url: c.photo_url,
    });
    setCustomerError(null);
    setEditingCustomer(c);
  }

  async function handleCustomerPhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setCustomerError(null);
    setUploadingCustomerPhoto(true);
    try {
      const fixedFile = await normalizeImageForUpload(file, "happy-customer");
      const safeName = fixedFile.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
      const blob = await upload(`happy-customers/${safeName}`, fixedFile, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
      });
      setCustomerForm((p) => ({ ...p, photo_url: blob.url }));
      showToast("ok", "Photo auto-fitted & uploaded! Click Save to publish.");
    } catch (err) {
      setCustomerError(
        err instanceof Error ? err.message : "Failed to upload photo."
      );
    } finally {
      setUploadingCustomerPhoto(false);
    }
  }

  async function handleSaveCustomer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingCustomer) return;
    setCustomerError(null);

    if (!customerForm.customer_name.trim()) {
      setCustomerError("Customer name is required.");
      return;
    }
    if (!customerForm.photo_url.trim()) {
      setCustomerError("Please upload or paste a customer photo.");
      return;
    }

    try {
      setSavingCustomer(true);
      const isNew = editingCustomer === "new";
      const url = isNew
        ? "/api/happy-customers"
        : `/api/happy-customers/${editingCustomer.id}`;
      const res = await fetch(url, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerForm.customer_name.trim(),
          bike_model: customerForm.bike_model.trim() || null,
          caption: customerForm.caption.trim() || null,
          photo_url: customerForm.photo_url.trim(),
        }),
      });
      const json = await res.json();
      if (res.status === 401) {
        setAuthenticated(false);
        setEditingCustomer(null);
        return;
      }
      if (!res.ok) {
        setCustomerError(json.error || "Failed to save customer.");
        return;
      }
      setEditingCustomer(null);
      showToast(
        "ok",
        isNew ? "Added to Happy Customers book!" : "Updated Happy Customer!"
      );
      await loadAll();
    } catch {
      setCustomerError("Network error while saving.");
    } finally {
      setSavingCustomer(false);
    }
  }

  async function handleDeleteCustomer(c: HappyCustomerItem) {
    const ok = window.confirm(
      `Remove "${c.customer_name}" from Happy Customers book?`
    );
    if (!ok) return;

    try {
      setBusyCustomerId(c.id);
      const res = await fetch(`/api/happy-customers/${c.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        showToast("err", "Failed to delete customer.");
        return;
      }
      setCustomers((prev) => prev.filter((item) => item.id !== c.id));
      showToast("ok", `Removed "${c.customer_name}".`);
    } finally {
      setBusyCustomerId(null);
    }
  }

  function openNewHistoryModal() {
    setHistoryForm({ title: "", year_label: "", story: "", photo_url: "" });
    setHistoryError(null);
    setEditingHistory("new");
  }

  function openEditHistoryModal(h: EmpireHistoryItem) {
    setHistoryForm({
      title: h.title,
      year_label: h.year_label ?? "",
      story: h.story ?? "",
      photo_url: h.photo_url,
    });
    setHistoryError(null);
    setEditingHistory(h);
  }

  async function handleHistoryPhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setHistoryError(null);
    setUploadingHistoryPhoto(true);
    try {
      const fixedFile = await normalizeImageForUpload(file, "empire-history");
      const safeName = fixedFile.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
      const blob = await upload(`empire-history/${safeName}`, fixedFile, {
        access: "public",
        handleUploadUrl: "/api/admin/upload",
      });
      setHistoryForm((p) => ({ ...p, photo_url: blob.url }));
      showToast("ok", "Photo auto-fitted & uploaded! Click Save to publish.");
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "Failed to upload photo."
      );
    } finally {
      setUploadingHistoryPhoto(false);
    }
  }

  async function handleSaveHistory(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingHistory) return;
    setHistoryError(null);

    if (!historyForm.title.trim()) {
      setHistoryError("Title is required.");
      return;
    }
    if (!historyForm.photo_url.trim()) {
      setHistoryError("Please upload or paste a photo.");
      return;
    }

    try {
      setSavingHistory(true);
      const isNew = editingHistory === "new";
      const url = isNew
        ? "/api/empire-history"
        : `/api/empire-history/${editingHistory.id}`;
      const res = await fetch(url, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: historyForm.title.trim(),
          year_label: historyForm.year_label.trim() || null,
          story: historyForm.story.trim() || null,
          photo_url: historyForm.photo_url.trim(),
        }),
      });
      const json = await res.json();
      if (res.status === 401) {
        setAuthenticated(false);
        setEditingHistory(null);
        return;
      }
      if (!res.ok) {
        setHistoryError(json.error || "Failed to save history entry.");
        return;
      }
      setEditingHistory(null);
      showToast(
        "ok",
        isNew
          ? "Added to History of Badsha Empire!"
          : "Updated History entry!"
      );
      await loadAll();
    } catch {
      setHistoryError("Network error while saving.");
    } finally {
      setSavingHistory(false);
    }
  }

  async function handleDeleteHistory(h: EmpireHistoryItem) {
    const ok = window.confirm(
      `Remove "${h.title}" from History of Badsha Empire?`
    );
    if (!ok) return;

    try {
      setBusyHistoryId(h.id);
      const res = await fetch(`/api/empire-history/${h.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        showToast("err", "Failed to delete history entry.");
        return;
      }
      setHistoryEntries((prev) => prev.filter((item) => item.id !== h.id));
      showToast("ok", `Removed "${h.title}".`);
    } finally {
      setBusyHistoryId(null);
    }
  }

  const filteredBikes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bikes;
    return bikes.filter(
      (b) =>
        b.model_name.toLowerCase().includes(q) ||
        b.brand.toLowerCase().includes(q) ||
        String(b.id) === q
    );
  }, [bikes, search]);

  const previewImages = useMemo(
    () =>
      form.imagesText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
    [form.imagesText]
  );

  const inputClass =
    "elev-input-dark w-full rounded-xl border border-[#2a2a2a] bg-[#161616] px-3.5 py-2.5 text-sm text-white placeholder-white/40 outline-none transition focus:border-[#0095f6]";

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] text-sm text-white/70">
        Loading Admin Panel...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] px-4 text-white">
        <div className="elev-surface-dark w-full max-w-sm rounded-2xl border border-[#262626] bg-[#121212] p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[2px] shadow-md">
              <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#a8102a]">
                <img
                  src="/logo-badsha.png"
                  alt="Badsha Logo"
                  className="h-full w-full object-contain p-1.5"
                />
              </span>
            </span>
            <div>
              <h1 className="text-lg font-extrabold">Badsha Admin Panel</h1>
              <p className="text-xs text-white/55">
                Sign in to manage live bikes &amp; bookings
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {!challengeToken ? (
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-white/65">
                  Step 1 · Admin Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    autoFocus
                    required
                    className={`${inputClass} pr-16`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md px-2 py-1 text-xs font-semibold text-white/60 hover:text-white"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#4db5ff]">
                  Step 2 · 2-Step Authenticator Code
                </label>
                <p className="mb-2.5 text-xs text-white/60">
                  Open Google / Microsoft Authenticator and enter the 6-digit
                  code for <strong className="text-white">Badsha Admin</strong>.
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) =>
                    setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  autoFocus
                  required
                  className={`${inputClass} text-center font-mono text-2xl font-bold tracking-[0.35em]`}
                />
              </div>
            )}

            {loginError && (
              <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={
                loggingIn || (Boolean(challengeToken) && totpCode.length < 6)
              }
              className="elev-primary w-full cursor-pointer rounded-xl bg-[#0095f6] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1877f2] disabled:opacity-60"
            >
              {loggingIn
                ? "Verifying..."
                : challengeToken
                  ? "Verify & Login"
                  : "Continue"}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              {challengeToken ? (
                <button
                  type="button"
                  onClick={() => {
                    setChallengeToken(null);
                    setTotpCode("");
                    setLoginError(null);
                  }}
                  className="cursor-pointer font-semibold text-white/65 hover:text-white hover:underline"
                >
                  ← Back to Password
                </button>
              ) : (
                <span />
              )}
              <Link
                href="/"
                className="font-semibold text-white/55 hover:text-white hover:underline"
              >
                ← Back to Showroom
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#f5f5f5]">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[60] rounded-xl border px-4 py-3 text-sm font-semibold shadow-2xl backdrop-blur-md ${
            toast.type === "ok"
              ? "border-emerald-500/40 bg-emerald-950/90 text-emerald-200"
              : "border-rose-500/40 bg-rose-950/90 text-rose-200"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Top Header */}
      <header className="sticky top-0 z-20 border-b border-[#222] bg-[#0d0d0d]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[2px]">
              <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#a8102a]">
                <img
                  src="/logo-badsha.png"
                  alt="Logo"
                  className="h-full w-full object-contain p-1"
                />
              </span>
            </span>
            <div>
              <h1 className="text-base font-extrabold sm:text-lg">
                Badsha Admin Panel
              </h1>
              <p className="text-[11px] text-white/50">
                Live Database Manager
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="elev-btn-dark rounded-lg border border-[#262626] bg-[#1a1a1a] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#262626] sm:text-sm"
            >
              View Live Site
            </Link>
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="elev-btn-dark cursor-pointer rounded-lg border border-[#262626] bg-[#1a1a1a] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#262626] disabled:opacity-50 sm:text-sm"
            >
              {loading ? "Syncing..." : "Refresh"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="elev-btn-dark cursor-pointer rounded-lg border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/25 sm:text-sm"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        {/* Tabs + Add button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("bikes")}
              className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-bold transition ${
                tab === "bikes"
                  ? "elev-primary bg-[#0095f6] text-white"
                  : "elev-btn-dark border border-[#262626] bg-[#161616] text-white/75 hover:bg-[#222]"
              }`}
            >
              Bikes ({bikes.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("bookings")}
              className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-bold transition ${
                tab === "bookings"
                  ? "elev-primary bg-[#0095f6] text-white"
                  : "elev-btn-dark border border-[#262626] bg-[#161616] text-white/75 hover:bg-[#222]"
              }`}
            >
              Bookings ({bookings.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("customers")}
              className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-bold transition ${
                tab === "customers"
                  ? "elev-primary bg-[#0095f6] text-white"
                  : "elev-btn-dark border border-[#262626] bg-[#161616] text-white/75 hover:bg-[#222]"
              }`}
            >
              Happy Customers ({customers.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("history")}
              className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-bold transition ${
                tab === "history"
                  ? "elev-primary bg-[#0095f6] text-white"
                  : "elev-btn-dark border border-[#262626] bg-[#161616] text-white/75 hover:bg-[#222]"
              }`}
            >
              Empire History ({historyEntries.length})
            </button>
          </div>

          {tab === "bikes" && (
            <button
              type="button"
              onClick={openNewModal}
              className="elev-primary cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-500"
            >
              + Add New Bike
            </button>
          )}
          {tab === "customers" && (
            <button
              type="button"
              onClick={openNewCustomerModal}
              className="elev-primary cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-500"
            >
              + Add Customer Photo
            </button>
          )}
          {tab === "history" && (
            <button
              type="button"
              onClick={openNewHistoryModal}
              className="elev-primary cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-500"
            >
              + Add History Photo
            </button>
          )}
        </div>

        {tab === "bikes" ? (
          <>
            {/* Search */}
            <div className="max-w-md">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by model, brand, or ID..."
                className={inputClass}
              />
            </div>

            {/* Bike Cards Grid */}
            {loading && bikes.length === 0 ? (
              <div className="elev-surface-dark rounded-2xl border border-[#262626] bg-[#121212] p-10 text-center text-sm text-white/60">
                Loading bikes...
              </div>
            ) : filteredBikes.length === 0 ? (
              <div className="elev-surface-dark rounded-2xl border border-[#262626] bg-[#121212] p-10 text-center text-sm text-white/60">
                No bikes found.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredBikes.map((bike) => {
                  const thumb = bike.images[0] ?? bike.image_url;
                  const isAvailable = bike.status === "Available";
                  return (
                    <div
                      key={bike.id}
                      className="elev-card-dark flex flex-col overflow-hidden rounded-2xl border border-[#262626] bg-[#121212] transition"
                    >
                      <div className="flex gap-3 p-3.5">
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={bike.model_name}
                              className={`h-full w-full ${
                                isLogoImage(thumb)
                                  ? "bg-white object-contain p-2"
                                  : "object-cover"
                              }`}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-white/40">
                              No photo
                            </div>
                          )}
                          <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {bike.images.length}📷
                            {bike.videos.length > 0
                              ? ` ${bike.videos.length}🎬`
                              : ""}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate text-sm font-bold text-white">
                              {bike.model_name}
                            </p>
                            <span className="shrink-0 text-[11px] text-white/40">
                              #{bike.id}
                            </span>
                          </div>
                          <p className="text-xs text-white/60">
                            {bike.brand}
                            {bike.engine_capacity
                              ? ` · ${bike.engine_capacity} cc`
                              : ""}
                          </p>
                          <p className="mt-1 text-base font-extrabold text-[#4db5ff]">
                            {formatPrice(bike.price)}
                          </p>
                          <p className="mt-0.5 text-[11px] text-white/50">
                            Stock: {bike.stock_quantity ?? 0}
                          </p>
                        </div>
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#222] bg-[#0e0e0e] px-3.5 py-2.5">
                        <button
                          type="button"
                          disabled={busyId === bike.id}
                          onClick={() => handleQuickToggleStatus(bike)}
                          title="Click to toggle status"
                          className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition disabled:opacity-50 ${
                            isAvailable
                              ? "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/35 hover:bg-emerald-500/25"
                              : "bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/35 hover:bg-rose-500/25"
                          }`}
                        >
                          {isAvailable ? "● Available" : "● Not in Stock"}
                        </button>

                        <div className="flex items-center gap-1.5">
                          {!search.trim() && (
                            <>
                              <PositionInput
                                position={bikes.indexOf(bike) + 1}
                                total={bikes.length}
                                onMoveTo={(target) =>
                                  moveListItemTo(
                                    "motorcycles",
                                    bikes,
                                    setBikes,
                                    bikes.indexOf(bike),
                                    target
                                  )
                                }
                              />
                              <button
                                type="button"
                                disabled={bikes.indexOf(bike) <= 0}
                                onClick={() =>
                                  reorderList(
                                    "motorcycles",
                                    bikes,
                                    setBikes,
                                    bikes.indexOf(bike),
                                    -1
                                  )
                                }
                                title="Move earlier"
                                className="cursor-pointer rounded-lg border border-[#2c2c2c] bg-[#1a1a1a] px-2 py-1 text-xs font-bold text-white/80 hover:bg-[#2a2a2a] disabled:opacity-30"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                disabled={bikes.indexOf(bike) >= bikes.length - 1}
                                onClick={() =>
                                  reorderList(
                                    "motorcycles",
                                    bikes,
                                    setBikes,
                                    bikes.indexOf(bike),
                                    1
                                  )
                                }
                                title="Move later"
                                className="cursor-pointer rounded-lg border border-[#2c2c2c] bg-[#1a1a1a] px-2 py-1 text-xs font-bold text-white/80 hover:bg-[#2a2a2a] disabled:opacity-30"
                              >
                                ↓
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(bike)}
                            className="elev-primary cursor-pointer rounded-lg bg-[#0095f6] px-3 py-1 text-xs font-bold text-white transition hover:bg-[#1877f2]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === bike.id}
                            onClick={() => handleDeleteBike(bike)}
                            className="elev-btn-dark cursor-pointer rounded-lg border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-400 transition hover:bg-rose-500/25 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : tab === "bookings" ? (
          /* Bookings Tab */
          <div className="space-y-3">
            {bookings.length === 0 ? (
              <div className="elev-surface-dark rounded-2xl border border-[#262626] bg-[#121212] p-10 text-center text-sm text-white/60">
                No customer bookings yet.
              </div>
            ) : (
              bookings.map((b) => (
                <div
                  key={b.id}
                  className="elev-card-dark flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#262626] bg-[#121212] p-4"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-white">
                      {b.customer_name}{" "}
                      <span className="text-xs font-normal text-white/45">
                        #{b.id}
                      </span>
                    </p>
                    <p className="text-xs text-[#4db5ff]">
                      {b.model_name} — {formatPrice(b.price)}
                    </p>
                    {b.email && (
                      <p className="text-xs text-white/60">{b.email}</p>
                    )}
                    <p className="text-[11px] text-white/40">
                      {new Date(b.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`tel:${b.phone_number.replace(/\s|-/g, "")}`}
                      className="elev-primary inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
                    >
                      📞 {b.phone_number}
                    </a>
                    <button
                      type="button"
                      onClick={() => openEditBookingModal(b)}
                      className="elev-primary cursor-pointer rounded-xl bg-[#0095f6] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1877f2]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyBookingId === b.id}
                      onClick={() => handleDeleteBooking(b)}
                      className="elev-btn-dark cursor-pointer rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-400 transition hover:bg-rose-500/25 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === "customers" ? (
          /* Happy Customers Tab */
          <div className="space-y-3">
            {customers.length === 0 ? (
              <div className="elev-surface-dark rounded-2xl border border-[#262626] bg-[#121212] p-10 text-center text-sm text-white/60">
                No happy customer photos yet. Click &ldquo;+ Add Customer
                Photo&rdquo; to fill your 3D Flipbook Album!
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {customers.map((c, idx) => (
                  <div
                    key={c.id}
                    className="elev-card-dark flex flex-col overflow-hidden rounded-2xl border border-[#262626] bg-[#121212]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                      <img
                        src={c.photo_url}
                        alt={c.customer_name}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white backdrop-blur-sm">
                        Page {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 p-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">
                          {c.customer_name}
                        </p>
                        {c.bike_model && (
                          <p className="truncate text-xs text-[#4db5ff]">
                            {c.bike_model}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <PositionInput
                          position={idx + 1}
                          total={customers.length}
                          onMoveTo={(target) =>
                            moveListItemTo(
                              "happy_customers",
                              customers,
                              setCustomers,
                              idx,
                              target
                            )
                          }
                        />
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            reorderList(
                              "happy_customers",
                              customers,
                              setCustomers,
                              idx,
                              -1
                            )
                          }
                          title="Move earlier"
                          className="cursor-pointer rounded-lg border border-[#2c2c2c] bg-[#1a1a1a] px-2 py-1 text-xs font-bold text-white/80 hover:bg-[#2a2a2a] disabled:opacity-30"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === customers.length - 1}
                          onClick={() =>
                            reorderList(
                              "happy_customers",
                              customers,
                              setCustomers,
                              idx,
                              1
                            )
                          }
                          title="Move later"
                          className="cursor-pointer rounded-lg border border-[#2c2c2c] bg-[#1a1a1a] px-2 py-1 text-xs font-bold text-white/80 hover:bg-[#2a2a2a] disabled:opacity-30"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditCustomerModal(c)}
                          className="elev-primary cursor-pointer rounded-lg bg-[#0095f6] px-3 py-1 text-xs font-bold text-white transition hover:bg-[#1877f2]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busyCustomerId === c.id}
                          onClick={() => handleDeleteCustomer(c)}
                          className="elev-btn-dark cursor-pointer rounded-lg border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-400 transition hover:bg-rose-500/25 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Badsha Empire History Tab */
          <div className="space-y-3">
            {historyEntries.length === 0 ? (
              <div className="elev-surface-dark rounded-2xl border border-[#262626] bg-[#121212] p-10 text-center text-sm text-white/60">
                No history photos yet. Click &ldquo;+ Add History Photo&rdquo;
                to build your History of Badsha Empire album!
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {historyEntries.map((h, idx) => (
                  <div
                    key={h.id}
                    className="elev-card-dark flex flex-col overflow-hidden rounded-2xl border border-[#262626] bg-[#121212]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                      <img
                        src={h.photo_url}
                        alt={h.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white backdrop-blur-sm">
                        {h.year_label
                          ? `${h.year_label} · Page ${String(idx + 1).padStart(2, "0")}`
                          : `Page ${String(idx + 1).padStart(2, "0")}`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 p-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">
                          {h.title}
                        </p>
                        {h.story && (
                          <p className="line-clamp-1 text-xs text-white/55">
                            {h.story}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <PositionInput
                          position={idx + 1}
                          total={historyEntries.length}
                          onMoveTo={(target) =>
                            moveListItemTo(
                              "empire_history",
                              historyEntries,
                              setHistoryEntries,
                              idx,
                              target
                            )
                          }
                        />
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            reorderList(
                              "empire_history",
                              historyEntries,
                              setHistoryEntries,
                              idx,
                              -1
                            )
                          }
                          title="Move earlier"
                          className="cursor-pointer rounded-lg border border-[#2c2c2c] bg-[#1a1a1a] px-2 py-1 text-xs font-bold text-white/80 hover:bg-[#2a2a2a] disabled:opacity-30"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === historyEntries.length - 1}
                          onClick={() =>
                            reorderList(
                              "empire_history",
                              historyEntries,
                              setHistoryEntries,
                              idx,
                              1
                            )
                          }
                          title="Move later"
                          className="cursor-pointer rounded-lg border border-[#2c2c2c] bg-[#1a1a1a] px-2 py-1 text-xs font-bold text-white/80 hover:bg-[#2a2a2a] disabled:opacity-30"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditHistoryModal(h)}
                          className="elev-primary cursor-pointer rounded-lg bg-[#0095f6] px-3 py-1 text-xs font-bold text-white transition hover:bg-[#1877f2]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busyHistoryId === h.id}
                          onClick={() => handleDeleteHistory(h)}
                          className="elev-btn-dark cursor-pointer rounded-lg border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-400 transition hover:bg-rose-500/25 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Add / Edit Bike Modal */}
      {editingBike !== null && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => !saving && setEditingBike(null)}
          />

          <form
            onSubmit={handleSaveBike}
            className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#262626] bg-[#121212] text-white shadow-2xl sm:rounded-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#262626] px-5 py-3.5">
              <h2 className="text-base font-extrabold">
                {editingBike === "new"
                  ? "Add New Bike"
                  : `Edit Bike #${editingBike.id}`}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditingBike(null)}
                className="elev-btn-dark flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#262626] text-white hover:bg-[#363636]"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                    Brand *
                  </label>
                  <select
                    value={form.brand}
                    onChange={(e) => handleBrandSelect(e.target.value)}
                    className={inputClass}
                    required
                  >
                    <option value="">Select Brand</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                    {form.brand &&
                      !brands.some(
                        (b) => b.name.toLowerCase() === form.brand.toLowerCase()
                      ) && <option value={form.brand}>{form.brand}</option>}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                    Model Name *
                  </label>
                  <input
                    type="text"
                    value={form.model_name}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, model_name: e.target.value }))
                    }
                    placeholder="e.g. Suzuki Gixxer SF"
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                    Price (৳) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.price}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, price: e.target.value }))
                    }
                    placeholder="e.g. 215000"
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        status: e.target.value as MotorcycleStatus,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="Available">Available</option>
                    <option value="Not in Stock">Not in Stock</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                    Engine Capacity (cc)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.engine_capacity}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        engine_capacity: e.target.value,
                      }))
                    }
                    placeholder="e.g. 155"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock_quantity}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, stock_quantity: e.target.value }))
                    }
                    placeholder="1"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                  Brand Logo Path (optional)
                </label>
                <input
                  type="text"
                  value={form.brand_logo}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, brand_logo: e.target.value }))
                  }
                  placeholder="/brands/suzuki.png"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Bike condition, papers, registration details..."
                  className={inputClass}
                />
              </div>

              {/* Specifications Key-Value Builder */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold uppercase text-white/65">
                    Specifications
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        specs: [...p.specs, { key: "", value: "" }],
                      }))
                    }
                    className="cursor-pointer rounded-lg bg-[#262626] px-2.5 py-1 text-[11px] font-bold text-[#4db5ff] hover:bg-[#333]"
                  >
                    + Add Spec
                  </button>
                </div>
                {form.specs.length === 0 ? (
                  <p className="text-xs text-white/40">
                    No specifications added. Click &ldquo;+ Add Spec&rdquo; for
                    mileage, color, model year, etc.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {form.specs.map((row, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={row.key}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              specs: p.specs.map((r, i) =>
                                i === idx ? { ...r, key: e.target.value } : r
                              ),
                            }))
                          }
                          placeholder="e.g. Color"
                          className={inputClass}
                        />
                        <input
                          type="text"
                          value={row.value}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              specs: p.specs.map((r, i) =>
                                i === idx ? { ...r, value: e.target.value } : r
                              ),
                            }))
                          }
                          placeholder="e.g. Matte Black"
                          className={inputClass}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              specs: p.specs.filter((_, i) => i !== idx),
                            }))
                          }
                          className="shrink-0 cursor-pointer rounded-lg bg-rose-500/15 px-2.5 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/25"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Photos */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase text-white/65">
                    Photos ({previewImages.length})
                  </label>
                  <label
                    className={`elev-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0095f6] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#1877f2] ${
                      uploadingMedia ? "pointer-events-none opacity-60" : ""
                    }`}
                  >
                    <span>📷 Upload Photos</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={Boolean(uploadingMedia)}
                      onChange={(e) => handleFileUpload(e, "image")}
                      className="hidden"
                    />
                  </label>
                </div>

                {uploadingMedia && (
                  <p className="mb-2 rounded-lg bg-[#0095f6]/15 px-3 py-2 text-xs font-semibold text-[#4db5ff]">
                    {uploadingMedia}
                  </p>
                )}

                {previewImages.length > 0 && (
                  <div className="mb-2 flex gap-2.5 overflow-x-auto pb-2 pt-2">
                    {previewImages.map((src, i) => (
                      <div
                        key={`${src}-${i}`}
                        className="relative flex shrink-0 flex-col items-center gap-1"
                      >
                        <img
                          src={src}
                          alt={`Preview ${i + 1}`}
                          className="h-16 w-16 rounded-lg border border-white/15 bg-black object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePreviewImage(i)}
                          title="Remove photo"
                          className="absolute -right-1.5 -top-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow hover:bg-rose-500"
                        >
                          ✕
                        </button>
                        {previewImages.length > 1 && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={i === 0}
                              onClick={() => movePreviewImage(i, -1)}
                              title="Move left"
                              className="cursor-pointer rounded bg-[#262626] px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-[#363636] disabled:opacity-30"
                            >
                              ←
                            </button>
                            <PositionInput
                              position={i + 1}
                              total={previewImages.length}
                              compact
                              onMoveTo={(target) =>
                                movePreviewImageTo(i, target)
                              }
                            />
                            <button
                              type="button"
                              disabled={i === previewImages.length - 1}
                              onClick={() => movePreviewImage(i, 1)}
                              title="Move right"
                              className="cursor-pointer rounded bg-[#262626] px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-[#363636] disabled:opacity-30"
                            >
                              →
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <textarea
                  rows={3}
                  value={form.imagesText}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, imagesText: e.target.value }))
                  }
                  placeholder={"Upload photos above, or paste URLs / /bikes/... paths (one per line)"}
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>

              {/* Videos */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase text-white/65">
                    Videos
                  </label>
                  <label
                    className={`elev-btn-dark inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#333] bg-[#222] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#2d2d2d] ${
                      uploadingMedia ? "pointer-events-none opacity-60" : ""
                    }`}
                  >
                    <span>🎬 Upload Videos</span>
                    <input
                      type="file"
                      accept="video/*"
                      multiple
                      disabled={Boolean(uploadingMedia)}
                      onChange={(e) => handleFileUpload(e, "video")}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={form.videosText}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, videosText: e.target.value }))
                  }
                  placeholder="Upload videos above, or paste URLs / /bikes/... paths"
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>

              {formError && (
                <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400">
                  {formError}
                </p>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-[#262626] bg-[#0d0d0d] px-5 py-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditingBike(null)}
                className="elev-btn-dark cursor-pointer rounded-xl border border-[#262626] bg-[#1a1a1a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#262626]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || Boolean(uploadingMedia)}
                className="elev-primary cursor-pointer rounded-xl bg-[#0095f6] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#1877f2] disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingBike === "new"
                    ? "Add Bike"
                    : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Booking Modal */}
      {editingBooking && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => !savingBooking && setEditingBooking(null)}
          />

          <form
            onSubmit={handleSaveBooking}
            className="relative z-10 flex w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-[#262626] bg-[#121212] text-white shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#262626] px-5 py-3.5">
              <h2 className="text-base font-extrabold">
                Edit Booking #{editingBooking.id}
              </h2>
              <button
                type="button"
                disabled={savingBooking}
                onClick={() => setEditingBooking(null)}
                className="elev-btn-dark flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#262626] text-white hover:bg-[#363636]"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5 px-5 py-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                  Customer Name *
                </label>
                <input
                  type="text"
                  value={bookingForm.customer_name}
                  onChange={(e) =>
                    setBookingForm((p) => ({
                      ...p,
                      customer_name: e.target.value,
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={bookingForm.phone_number}
                  onChange={(e) =>
                    setBookingForm((p) => ({
                      ...p,
                      phone_number: e.target.value,
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                  Email (optional)
                </label>
                <input
                  type="email"
                  value={bookingForm.email}
                  onChange={(e) =>
                    setBookingForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="example@gmail.com"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                    Bike Model *
                  </label>
                  <input
                    type="text"
                    value={bookingForm.model_name}
                    onChange={(e) =>
                      setBookingForm((p) => ({
                        ...p,
                        model_name: e.target.value,
                      }))
                    }
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                    Price (৳) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={bookingForm.price}
                    onChange={(e) =>
                      setBookingForm((p) => ({ ...p, price: e.target.value }))
                    }
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              {bookingError && (
                <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400">
                  {bookingError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#262626] bg-[#0d0d0d] px-5 py-3">
              <button
                type="button"
                disabled={savingBooking}
                onClick={() => setEditingBooking(null)}
                className="elev-btn-dark cursor-pointer rounded-xl border border-[#262626] bg-[#1a1a1a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#262626]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingBooking}
                className="elev-primary cursor-pointer rounded-xl bg-[#0095f6] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#1877f2] disabled:opacity-60"
              >
                {savingBooking ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Happy Customer Modal */}
      {editingCustomer !== null && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => !savingCustomer && setEditingCustomer(null)}
          />

          <form
            onSubmit={handleSaveCustomer}
            className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-[#262626] bg-[#121212] text-white shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#262626] px-5 py-3.5">
              <h2 className="text-base font-extrabold">
                {editingCustomer === "new"
                  ? "Add Happy Customer Photo"
                  : `Edit Customer #${editingCustomer.id}`}
              </h2>
              <button
                type="button"
                disabled={savingCustomer}
                onClick={() => setEditingCustomer(null)}
                className="elev-btn-dark flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#262626] text-white hover:bg-[#363636]"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold uppercase text-white/65">
                    Customer Photo *
                  </label>
                  <label
                    className={`elev-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0095f6] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#1877f2] ${
                      uploadingCustomerPhoto
                        ? "pointer-events-none opacity-60"
                        : ""
                    }`}
                  >
                    <span>
                      {uploadingCustomerPhoto
                        ? "Uploading..."
                        : "📷 Upload Photo"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingCustomerPhoto}
                      onChange={handleCustomerPhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {customerForm.photo_url && (
                  <img
                    src={customerForm.photo_url}
                    alt="Customer preview"
                    className="mb-2 h-40 w-full rounded-xl border border-white/15 bg-black object-cover"
                  />
                )}

                <input
                  type="text"
                  value={customerForm.photo_url}
                  onChange={(e) =>
                    setCustomerForm((p) => ({
                      ...p,
                      photo_url: e.target.value,
                    }))
                  }
                  placeholder="Upload photo above or paste URL"
                  className={`${inputClass} font-mono text-xs`}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                  Customer Name *
                </label>
                <input
                  type="text"
                  value={customerForm.customer_name}
                  onChange={(e) =>
                    setCustomerForm((p) => ({
                      ...p,
                      customer_name: e.target.value,
                    }))
                  }
                  placeholder="e.g. Rahim Uddin"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                  Bike Model (optional)
                </label>
                <input
                  type="text"
                  value={customerForm.bike_model}
                  onChange={(e) =>
                    setCustomerForm((p) => ({
                      ...p,
                      bike_model: e.target.value,
                    }))
                  }
                  placeholder="e.g. Suzuki Gixxer SF"
                  className={inputClass}
                />
              </div>

              {customerError && (
                <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400">
                  {customerError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#262626] bg-[#0d0d0d] px-5 py-3">
              <button
                type="button"
                disabled={savingCustomer}
                onClick={() => setEditingCustomer(null)}
                className="elev-btn-dark cursor-pointer rounded-xl border border-[#262626] bg-[#1a1a1a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#262626]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCustomer || uploadingCustomerPhoto}
                className="elev-primary cursor-pointer rounded-xl bg-[#0095f6] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#1877f2] disabled:opacity-60"
              >
                {savingCustomer
                  ? "Saving..."
                  : editingCustomer === "new"
                    ? "Add to Book"
                    : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Badsha Empire History Modal */}
      {editingHistory !== null && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => !savingHistory && setEditingHistory(null)}
          />

          <form
            onSubmit={handleSaveHistory}
            className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-[#262626] bg-[#121212] text-white shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#262626] px-5 py-3.5">
              <h2 className="text-base font-extrabold">
                {editingHistory === "new"
                  ? "Add Empire History Photo"
                  : `Edit History #${editingHistory.id}`}
              </h2>
              <button
                type="button"
                disabled={savingHistory}
                onClick={() => setEditingHistory(null)}
                className="elev-btn-dark flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#262626] text-white hover:bg-[#363636]"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold uppercase text-white/65">
                    Album Photo *
                  </label>
                  <label
                    className={`elev-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0095f6] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#1877f2] ${
                      uploadingHistoryPhoto
                        ? "pointer-events-none opacity-60"
                        : ""
                    }`}
                  >
                    <span>
                      {uploadingHistoryPhoto
                        ? "Uploading..."
                        : "📷 Upload Photo"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingHistoryPhoto}
                      onChange={handleHistoryPhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {historyForm.photo_url && (
                  <img
                    src={historyForm.photo_url}
                    alt="History preview"
                    className="mb-2 h-40 w-full rounded-xl border border-white/15 bg-black object-cover"
                  />
                )}

                <input
                  type="text"
                  value={historyForm.photo_url}
                  onChange={(e) =>
                    setHistoryForm((p) => ({ ...p, photo_url: e.target.value }))
                  }
                  placeholder="Upload photo above or paste URL"
                  className={`${inputClass} font-mono text-xs`}
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                    Title *
                  </label>
                  <input
                    type="text"
                    value={historyForm.title}
                    onChange={(e) =>
                      setHistoryForm((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="e.g. Our First Showroom"
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                    Year
                  </label>
                  <input
                    type="text"
                    value={historyForm.year_label}
                    onChange={(e) =>
                      setHistoryForm((p) => ({
                        ...p,
                        year_label: e.target.value,
                      }))
                    }
                    placeholder="e.g. 2018"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-white/65">
                  Story / Caption (optional)
                </label>
                <textarea
                  rows={3}
                  value={historyForm.story}
                  onChange={(e) =>
                    setHistoryForm((p) => ({ ...p, story: e.target.value }))
                  }
                  placeholder="Short memory or milestone story..."
                  className={inputClass}
                />
              </div>

              {historyError && (
                <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-400">
                  {historyError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#262626] bg-[#0d0d0d] px-5 py-3">
              <button
                type="button"
                disabled={savingHistory}
                onClick={() => setEditingHistory(null)}
                className="elev-btn-dark cursor-pointer rounded-xl border border-[#262626] bg-[#1a1a1a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#262626]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingHistory || uploadingHistoryPhoto}
                className="elev-primary cursor-pointer rounded-xl bg-[#0095f6] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#1877f2] disabled:opacity-60"
              >
                {savingHistory
                  ? "Saving..."
                  : editingHistory === "new"
                    ? "Add to Album"
                    : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
