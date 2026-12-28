import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { requireAdmin } from "@/lib/adminAuth";
import { getDbPool } from "@/lib/db";
import {
  buildMotorcycleFields,
  ensureMotorcycleDisplayOrder,
  MOTORCYCLE_COLUMNS,
  toPost,
  type MotorcycleRecord,
} from "@/lib/motorcycles";

export async function GET(request: NextRequest) {
  try {
    const pool = getDbPool();
    const { searchParams } = new URL(request.url);
    const brand = searchParams.get("brand")?.trim();
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status")?.trim();

    const conditions: string[] = [];
    const params: string[] = [];

    if (brand) {
      conditions.push("brand = ?");
      params.push(brand);
    }
    if (status) {
      conditions.push("status = ?");
      params.push(status);
    }
    if (search) {
      conditions.push("(model_name LIKE ? OR brand LIKE ?)");
      const pattern = `%${search}%`;
      params.push(pattern, pattern);
    }

    await ensureMotorcycleDisplayOrder();
    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await pool.query<MotorcycleRecord[]>(
      `SELECT ${MOTORCYCLE_COLUMNS}
       FROM motorcycles
       ${whereClause}
       ORDER BY display_order ASC, created_at DESC, id DESC`,
      params
    );

    return NextResponse.json({ data: rows.map(toPost) });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch motorcycles";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** Create a new bike post (admin only). */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const { fields, error } = buildMotorcycleFields(body, false);
    if (error) {
      return NextResponse.json({ error }, { status: 400 });
    }

    const pool = getDbPool();
    // Auto-match brand_id from brands table if not explicitly provided
    if (fields.brand_id === undefined && typeof fields.brand === "string") {
      const [brandRows] = await pool.query<
        Array<RowDataPacket & { id: number; logo_url: string | null }>
      >("SELECT id, logo_url FROM brands WHERE LOWER(name) = LOWER(?) LIMIT 1", [
        fields.brand,
      ]);
      if (brandRows.length > 0) {
        fields.brand_id = brandRows[0].id;
        if (!fields.brand_logo && brandRows[0].logo_url) {
          fields.brand_logo = brandRows[0].logo_url;
        }
      }
    }

    const columns = Object.keys(fields);
    const placeholders = columns.map(() => "?").join(", ");
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO motorcycles (${columns.join(", ")}) VALUES (${placeholders})`,
      Object.values(fields)
    );

    const [rows] = await pool.query<MotorcycleRecord[]>(
      `SELECT ${MOTORCYCLE_COLUMNS} FROM motorcycles WHERE id = ?`,
      [result.insertId]
    );

    return NextResponse.json({ data: toPost(rows[0]) }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create motorcycle";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
