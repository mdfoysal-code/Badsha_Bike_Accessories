import type { RowDataPacket } from "mysql2/promise";
import {
  getDbPool,
  type MotorcycleMediaItem,
  type MotorcycleRow,
  type MotorcycleStatus,
  type MotorcycleWithMedia,
} from "./db";

let motorcycleOrderEnsured = false;

export async function ensureMotorcycleDisplayOrder() {
  if (motorcycleOrderEnsured) return;
  try {
    await getDbPool().execute(
      "ALTER TABLE motorcycles ADD COLUMN display_order INT NOT NULL DEFAULT 0"
    );
  } catch {
    // Column already exists
  }
  motorcycleOrderEnsured = true;
}

export const MOTORCYCLE_COLUMNS =
  "id, brand_id, model_name, brand, brand_logo, price, engine_capacity, stock_quantity, status, description, specifications, image_url, images, videos, created_at, updated_at";

export interface MotorcycleRecord extends RowDataPacket, MotorcycleRow {}

/**
 * Accepts a JSON array, a JSON array string, or a comma / newline separated
 * string of paths, and returns a clean list of URLs.
 */
export function parseUrlList(raw: unknown): string[] {
  if (raw === null || raw === undefined) return [];
  if (Array.isArray(raw)) {
    return raw
      .filter((v): v is string => typeof v === "string")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        return parseUrlList(JSON.parse(trimmed));
      } catch {
        // fall through to plain-text parsing
      }
    }
    return trimmed
      .split(/[\n,]+/)
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

/** Converts a database row into a post (photos first, then videos). */
export function toPost(row: MotorcycleRow): MotorcycleWithMedia {
  let images = parseUrlList(row.images);
  if (images.length === 0 && row.image_url) images = [row.image_url];
  const videos = parseUrlList(row.videos);

  const media: MotorcycleMediaItem[] = [
    ...images.map((url) => ({ media_type: "image" as const, media_url: url })),
    ...videos.map((url) => ({ media_type: "video" as const, media_url: url })),
  ];

  return { ...row, images, videos, media };
}

function normalizeStatus(raw: unknown): MotorcycleStatus | null {
  if (typeof raw !== "string") return null;
  const v = raw.trim().toLowerCase().replace(/[_-]+/g, " ");
  if (v === "available") return "Available";
  if (v === "not in stock" || v === "out of stock" || v === "unavailable") {
    return "Not in Stock";
  }
  return null;
}

function normalizeSpecifications(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "object") return JSON.stringify(raw);
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      JSON.parse(trimmed);
      return trimmed;
    } catch {
      // The column only accepts valid JSON, so wrap plain text.
      return JSON.stringify({ details: trimmed });
    }
  }
  return null;
}

function optionalText(raw: unknown): string | null {
  return typeof raw === "string" && raw.trim() !== "" ? raw.trim() : null;
}

type FieldValue = string | number | null;

/**
 * Validates a create/update request body and returns the columns to write.
 * `partial` = true for PATCH (only provided fields are written).
 */
export function buildMotorcycleFields(
  body: Record<string, unknown>,
  partial: boolean
): { fields: Record<string, FieldValue>; error?: string } {
  const fields: Record<string, FieldValue> = {};
  const has = (key: string) => body[key] !== undefined;

  if (!partial || has("model_name")) {
    const v = optionalText(body.model_name);
    if (!v) return { fields, error: "model_name is required." };
    fields.model_name = v;
  }
  if (!partial || has("brand")) {
    const v = optionalText(body.brand);
    if (!v) return { fields, error: "brand is required." };
    fields.brand = v;
  }
  if (!partial || has("price")) {
    const v = Number(body.price);
    if (body.price === "" || body.price === null || !Number.isFinite(v) || v < 0) {
      return { fields, error: "price must be a valid non-negative number." };
    }
    fields.price = v;
  }
  if (has("brand_id")) {
    if (body.brand_id === null || body.brand_id === "") {
      fields.brand_id = null;
    } else {
      const v = Number(body.brand_id);
      if (!Number.isInteger(v) || v <= 0) {
        return { fields, error: "brand_id must be a positive whole number." };
      }
      fields.brand_id = v;
    }
  }
  if (has("brand_logo")) fields.brand_logo = optionalText(body.brand_logo);
  if (has("description")) fields.description = optionalText(body.description);
  if (has("specifications")) {
    fields.specifications = normalizeSpecifications(body.specifications);
  }
  if (has("engine_capacity")) {
    if (body.engine_capacity === null || body.engine_capacity === "") {
      fields.engine_capacity = null;
    } else {
      const v = Number(body.engine_capacity);
      if (!Number.isInteger(v) || v < 0) {
        return { fields, error: "engine_capacity must be a whole number." };
      }
      fields.engine_capacity = v;
    }
  }
  if (has("stock_quantity")) {
    const v =
      body.stock_quantity === null || body.stock_quantity === ""
        ? 0
        : Number(body.stock_quantity);
    if (!Number.isInteger(v) || v < 0) {
      return { fields, error: "stock_quantity must be a non-negative whole number." };
    }
    fields.stock_quantity = v;
  }
  if (has("status")) {
    const v = normalizeStatus(body.status);
    if (!v) {
      return { fields, error: "status must be 'Available' or 'Not in Stock'." };
    }
    fields.status = v;
  } else if (!partial) {
    fields.status =
      fields.stock_quantity === undefined || Number(fields.stock_quantity) > 0
        ? "Available"
        : "Not in Stock";
  }

  let images: string[] | undefined;
  if (has("images")) {
    images = parseUrlList(body.images);
    fields.images = images.length ? JSON.stringify(images) : null;
  }
  if (has("videos")) {
    const videos = parseUrlList(body.videos);
    fields.videos = videos.length ? JSON.stringify(videos) : null;
  }
  if (has("image_url")) {
    fields.image_url = optionalText(body.image_url);
  } else if (images !== undefined) {
    // Keep the cover image in sync with the first photo.
    fields.image_url = images[0] ?? null;
  }

  return { fields };
}
