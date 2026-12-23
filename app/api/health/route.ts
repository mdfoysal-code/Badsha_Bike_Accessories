import { NextResponse } from "next/server";
import { getDbPool } from "@/lib/db";

export async function GET() {
  try {
    const pool = getDbPool();
    await pool.query("SELECT 1");

    return NextResponse.json({
      ok: true,
      database: process.env.MYSQL_DATABASE ?? "2ndhand_motorcycle_showroom",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database connection failed";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500 }
    );
  }
}
