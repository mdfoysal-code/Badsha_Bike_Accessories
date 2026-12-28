import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { requireAdmin } from "@/lib/adminAuth";
import { getDbPool } from "@/lib/db";

export interface HappyCustomerRow extends RowDataPacket {
  id: number;
  customer_name: string;
  bike_model: string | null;
  caption: string | null;
  photo_url: string;
  display_order: number;
  created_at: string;
}

let tableEnsured = false;

export async function ensureHappyCustomersTable() {
  if (tableEnsured) return;
  const pool = getDbPool();
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS happy_customers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      customer_name VARCHAR(150) NOT NULL,
      bike_model VARCHAR(150) NULL,
      caption VARCHAR(255) NULL,
      photo_url TEXT NOT NULL,
      display_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  tableEnsured = true;
}

export async function GET() {
  try {
    await ensureHappyCustomersTable();
    const [rows] = await getDbPool().query<HappyCustomerRow[]>(
      `SELECT id, customer_name, bike_model, caption, photo_url, display_order, created_at
       FROM happy_customers
       ORDER BY display_order ASC, id DESC`
    );
    return NextResponse.json({ data: rows });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to load happy customers";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    await ensureHappyCustomersTable();
    const body = (await request.json()) as Record<string, unknown>;
    const customerName =
      typeof body.customer_name === "string" ? body.customer_name.trim() : "";
    const bikeModel =
      typeof body.bike_model === "string" && body.bike_model.trim() !== ""
        ? body.bike_model.trim()
        : null;
    const caption =
      typeof body.caption === "string" && body.caption.trim() !== ""
        ? body.caption.trim()
        : null;
    const photoUrl =
      typeof body.photo_url === "string" ? body.photo_url.trim() : "";

    if (!customerName) {
      return NextResponse.json(
        { error: "Customer name is required." },
        { status: 400 }
      );
    }
    if (!photoUrl) {
      return NextResponse.json(
        { error: "Customer photo is required." },
        { status: 400 }
      );
    }

    const pool = getDbPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO happy_customers (customer_name, bike_model, caption, photo_url)
       VALUES (?, ?, ?, ?)`,
      [customerName, bikeModel, caption, photoUrl]
    );

    const [rows] = await pool.query<HappyCustomerRow[]>(
      `SELECT id, customer_name, bike_model, caption, photo_url, display_order, created_at
       FROM happy_customers WHERE id = ?`,
      [result.insertId]
    );

    return NextResponse.json({ data: rows[0] }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to create happy customer";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
