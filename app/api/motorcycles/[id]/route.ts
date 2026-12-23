import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";
import { getDbPool } from "@/lib/db";
import {
  buildMotorcycleFields,
  MOTORCYCLE_COLUMNS,
  toPost,
  type MotorcycleRecord,
} from "@/lib/motorcycles";

type RouteContext = { params: Promise<{ id: string }> };

function parseId(rawId: string): number | null {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function fetchPost(id: number) {
  const [rows] = await getDbPool().query<MotorcycleRecord[]>(
    `SELECT ${MOTORCYCLE_COLUMNS} FROM motorcycles WHERE id = ?`,
    [id]
  );
  return rows.length > 0 ? toPost(rows[0]) : null;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const id = parseId((await context.params).id);
  if (!id) {
    return NextResponse.json({ error: "Invalid motorcycle ID." }, { status: 400 });
  }

  try {
    const post = await fetchPost(id);
    if (!post) {
      return NextResponse.json({ error: "Motorcycle not found." }, { status: 404 });
    }
    return NextResponse.json({ data: post });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch motorcycle";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** Update any part of a bike post: photos, videos, logo, details, status... */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const id = parseId((await context.params).id);
  if (!id) {
    return NextResponse.json({ error: "Invalid motorcycle ID." }, { status: 400 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const { fields, error } = buildMotorcycleFields(body, true);
    if (error) {
      return NextResponse.json({ error }, { status: 400 });
    }

    const columns = Object.keys(fields);
    if (columns.length === 0) {
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    }

    const [result] = await getDbPool().execute<ResultSetHeader>(
      `UPDATE motorcycles SET ${columns.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`,
      [...Object.values(fields), id]
    );
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Motorcycle not found." }, { status: 404 });
    }

    return NextResponse.json({ data: await fetchPost(id) });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update motorcycle";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const id = parseId((await context.params).id);
  if (!id) {
    return NextResponse.json({ error: "Invalid motorcycle ID." }, { status: 400 });
  }

  try {
    const [result] = await getDbPool().execute<ResultSetHeader>(
      "DELETE FROM motorcycles WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Motorcycle not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, deletedId: id });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete motorcycle";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
