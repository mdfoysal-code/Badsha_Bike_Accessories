import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { getDbPool } from "@/lib/db";
import { ensureMotorcycleDisplayOrder } from "@/lib/motorcycles";
import { ensureHappyCustomersTable } from "@/app/api/happy-customers/route";
import { ensureEmpireHistoryTable } from "@/app/api/empire-history/route";

const ALLOWED_TABLES = new Set([
  "motorcycles",
  "happy_customers",
  "empire_history",
]);

export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = (await request.json()) as {
      table?: unknown;
      ids?: unknown;
    };

    const table = typeof body.table === "string" ? body.table : "";
    if (!ALLOWED_TABLES.has(table)) {
      return NextResponse.json({ error: "Invalid table." }, { status: 400 });
    }

    if (!Array.isArray(body.ids) || body.ids.length === 0) {
      return NextResponse.json(
        { error: "ids must be a non-empty array." },
        { status: 400 }
      );
    }

    const ids = body.ids
      .map((v) => Number(v))
      .filter((n) => Number.isInteger(n) && n > 0);

    if (table === "motorcycles") await ensureMotorcycleDisplayOrder();
    else if (table === "happy_customers") await ensureHappyCustomersTable();
    else if (table === "empire_history") await ensureEmpireHistoryTable();

    const pool = getDbPool();
    for (let i = 0; i < ids.length; i++) {
      await pool.execute(
        `UPDATE ${table} SET display_order = ? WHERE id = ?`,
        [i + 1, ids[i]]
      );
    }

    return NextResponse.json({ ok: true, count: ids.length });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save order.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
