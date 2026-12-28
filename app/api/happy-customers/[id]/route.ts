import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";
import { requireAdmin } from "@/lib/adminAuth";
import { getDbPool } from "@/lib/db";
import {
  ensureHappyCustomersTable,
  type HappyCustomerRow,
} from "../route";

type RouteContext = { params: Promise<{ id: string }> };

function parseId(rawId: string): number | null {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const id = parseId((await context.params).id);
  if (!id) {
    return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
  }

  try {
    await ensureHappyCustomersTable();
    const body = (await request.json()) as Record<string, unknown>;
    const updates: string[] = [];
    const values: Array<string | number | null> = [];

    if (body.customer_name !== undefined) {
      const v =
        typeof body.customer_name === "string"
          ? body.customer_name.trim()
          : "";
      if (!v) {
        return NextResponse.json(
          { error: "Customer name is required." },
          { status: 400 }
        );
      }
      updates.push("customer_name = ?");
      values.push(v);
    }

    if (body.bike_model !== undefined) {
      const v =
        typeof body.bike_model === "string" && body.bike_model.trim() !== ""
          ? body.bike_model.trim()
          : null;
      updates.push("bike_model = ?");
      values.push(v);
    }

    if (body.caption !== undefined) {
      const v =
        typeof body.caption === "string" && body.caption.trim() !== ""
          ? body.caption.trim()
          : null;
      updates.push("caption = ?");
      values.push(v);
    }

    if (body.photo_url !== undefined) {
      const v =
        typeof body.photo_url === "string" ? body.photo_url.trim() : "";
      if (!v) {
        return NextResponse.json(
          { error: "Photo URL is required." },
          { status: 400 }
        );
      }
      updates.push("photo_url = ?");
      values.push(v);
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update." },
        { status: 400 }
      );
    }

    const pool = getDbPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE happy_customers SET ${updates.join(", ")} WHERE id = ?`,
      [...values, id]
    );
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const [rows] = await pool.query<HappyCustomerRow[]>(
      `SELECT id, customer_name, bike_model, caption, photo_url, display_order, created_at
       FROM happy_customers WHERE id = ?`,
      [id]
    );
    return NextResponse.json({ data: rows[0] });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update entry";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const id = parseId((await context.params).id);
  if (!id) {
    return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
  }

  try {
    await ensureHappyCustomersTable();
    const [result] = await getDbPool().execute<ResultSetHeader>(
      "DELETE FROM happy_customers WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, deletedId: id });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete entry";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
