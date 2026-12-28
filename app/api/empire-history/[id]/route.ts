import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";
import { requireAdmin } from "@/lib/adminAuth";
import { getDbPool } from "@/lib/db";
import {
  ensureEmpireHistoryTable,
  type EmpireHistoryRow,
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
    await ensureEmpireHistoryTable();
    const body = (await request.json()) as Record<string, unknown>;
    const updates: string[] = [];
    const values: Array<string | number | null> = [];

    if (body.title !== undefined) {
      const v = typeof body.title === "string" ? body.title.trim() : "";
      if (!v) {
        return NextResponse.json(
          { error: "Title is required." },
          { status: 400 }
        );
      }
      updates.push("title = ?");
      values.push(v);
    }

    if (body.year_label !== undefined) {
      const v =
        typeof body.year_label === "string" && body.year_label.trim() !== ""
          ? body.year_label.trim()
          : null;
      updates.push("year_label = ?");
      values.push(v);
    }

    if (body.story !== undefined) {
      const v =
        typeof body.story === "string" && body.story.trim() !== ""
          ? body.story.trim()
          : null;
      updates.push("story = ?");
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
      `UPDATE empire_history SET ${updates.join(", ")} WHERE id = ?`,
      [...values, id]
    );
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const [rows] = await pool.query<EmpireHistoryRow[]>(
      `SELECT id, title, year_label, story, photo_url, display_order, created_at
       FROM empire_history WHERE id = ?`,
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
    await ensureEmpireHistoryTable();
    const [result] = await getDbPool().execute<ResultSetHeader>(
      "DELETE FROM empire_history WHERE id = ?",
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
