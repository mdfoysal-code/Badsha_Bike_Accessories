import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";
import { getDbPool } from "@/lib/db";
import {
  buildMotorcycleFields,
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

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await pool.query<MotorcycleRecord[]>(
      `SELECT ${MOTORCYCLE_COLUMNS}
       FROM motorcycles
       ${whereClause}
       ORDER BY created_at DESC, id DESC`,
      params
    );

    return NextResponse.json({ data: rows.map(toPost) });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch motorcycles";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** Create a new bike post. */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const { fields, error } = buildMotorcycleFields(body, false);
    if (error) {
      return NextResponse.json({ error }, { status: 400 });
    }

    const columns = Object.keys(fields);
    const placeholders = columns.map(() => "?").join(", ");
    const pool = getDbPool();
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
