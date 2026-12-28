import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { requireAdmin } from "@/lib/adminAuth";
import { getDbPool } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

interface BookingRow extends RowDataPacket {
  id: number;
  motorcycle_id: number | null;
  model_name: string;
  price: string;
  customer_name: string;
  phone_number: string;
  email: string | null;
  created_at: string;
}

function parseId(rawId: string): number | null {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const id = parseId((await context.params).id);
  if (!id) {
    return NextResponse.json({ error: "Invalid booking ID." }, { status: 400 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const updates: string[] = [];
    const values: Array<string | number | null> = [];

    if (body.customer_name !== undefined) {
      const v = typeof body.customer_name === "string" ? body.customer_name.trim() : "";
      if (v.length < 2) {
        return NextResponse.json({ error: "Customer name is required." }, { status: 400 });
      }
      updates.push("customer_name = ?");
      values.push(v);
    }

    if (body.phone_number !== undefined) {
      const v = typeof body.phone_number === "string" ? body.phone_number.trim() : "";
      if (v.length < 6) {
        return NextResponse.json({ error: "Valid phone number is required." }, { status: 400 });
      }
      updates.push("phone_number = ?");
      values.push(v);
    }

    if (body.email !== undefined) {
      const v =
        typeof body.email === "string" && body.email.trim() !== ""
          ? body.email.trim()
          : null;
      updates.push("email = ?");
      values.push(v);
    }

    if (body.model_name !== undefined) {
      const v = typeof body.model_name === "string" ? body.model_name.trim() : "";
      if (!v) {
        return NextResponse.json({ error: "Model name is required." }, { status: 400 });
      }
      updates.push("model_name = ?");
      values.push(v);
    }

    if (body.price !== undefined) {
      const v = Number(body.price);
      if (body.price === "" || body.price === null || !Number.isFinite(v) || v < 0) {
        return NextResponse.json({ error: "Price must be a valid number." }, { status: 400 });
      }
      updates.push("price = ?");
      values.push(v);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    }

    const pool = getDbPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE bookings SET ${updates.join(", ")} WHERE id = ?`,
      [...values, id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const [rows] = await pool.query<BookingRow[]>(
      `SELECT id, motorcycle_id, model_name, price, customer_name, phone_number, email, created_at
       FROM bookings WHERE id = ?`,
      [id]
    );

    return NextResponse.json({ data: rows[0] });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update booking";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const id = parseId((await context.params).id);
  if (!id) {
    return NextResponse.json({ error: "Invalid booking ID." }, { status: 400 });
  }

  try {
    const [result] = await getDbPool().execute<ResultSetHeader>(
      "DELETE FROM bookings WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, deletedId: id });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete booking";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
