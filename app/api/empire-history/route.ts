import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { requireAdmin } from "@/lib/adminAuth";
import { getDbPool } from "@/lib/db";

export interface EmpireHistoryRow extends RowDataPacket {
  id: number;
  title: string;
  year_label: string | null;
  story: string | null;
  photo_url: string;
  display_order: number;
  created_at: string;
}

let historyTableEnsured = false;

export async function ensureEmpireHistoryTable() {
  if (historyTableEnsured) return;
  await getDbPool().execute(`
    CREATE TABLE IF NOT EXISTS empire_history (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(180) NOT NULL,
      year_label VARCHAR(40) NULL,
      story TEXT NULL,
      photo_url TEXT NOT NULL,
      display_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  historyTableEnsured = true;
}

export async function GET() {
  try {
    await ensureEmpireHistoryTable();
    const [rows] = await getDbPool().query<EmpireHistoryRow[]>(
      `SELECT id, title, year_label, story, photo_url, display_order, created_at
       FROM empire_history
       ORDER BY display_order ASC, id ASC`
    );
    return NextResponse.json({ data: rows });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load empire history";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    await ensureEmpireHistoryTable();
    const body = (await request.json()) as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const yearLabel =
      typeof body.year_label === "string" && body.year_label.trim() !== ""
        ? body.year_label.trim()
        : null;
    const story =
      typeof body.story === "string" && body.story.trim() !== ""
        ? body.story.trim()
        : null;
    const photoUrl =
      typeof body.photo_url === "string" ? body.photo_url.trim() : "";

    if (!title) {
      return NextResponse.json(
        { error: "Title is required." },
        { status: 400 }
      );
    }
    if (!photoUrl) {
      return NextResponse.json(
        { error: "Photo is required." },
        { status: 400 }
      );
    }

    const pool = getDbPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO empire_history (title, year_label, story, photo_url)
       VALUES (?, ?, ?, ?)`,
      [title, yearLabel, story, photoUrl]
    );

    const [rows] = await pool.query<EmpireHistoryRow[]>(
      `SELECT id, title, year_label, story, photo_url, display_order, created_at
       FROM empire_history WHERE id = ?`,
      [result.insertId]
    );

    return NextResponse.json({ data: rows[0] }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save history entry";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
