import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { requireAdmin } from "@/lib/adminAuth";
import { getDbPool } from "@/lib/db";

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

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const [rows] = await getDbPool().query<BookingRow[]>(
      `SELECT id, motorcycle_id, model_name, price, customer_name, phone_number, email, created_at
       FROM bookings
       ORDER BY created_at DESC, id DESC
       LIMIT 100`
    );
    return NextResponse.json({ data: rows });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch bookings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const motorcycleId =
      body.motorcycle_id === undefined ||
      body.motorcycle_id === null ||
      body.motorcycle_id === ""
        ? null
        : Number(body.motorcycle_id);
    const modelName =
      typeof body.model_name === "string" ? body.model_name.trim() : "";
    const price = Number(body.price);
    const customerName =
      typeof body.customer_name === "string" ? body.customer_name.trim() : "";
    const phoneNumber =
      typeof body.phone_number === "string" ? body.phone_number.trim() : "";
    const email =
      typeof body.email === "string" && body.email.trim() !== ""
        ? body.email.trim()
        : null;

    if (!modelName || !Number.isFinite(price) || price < 0) {
      return NextResponse.json(
        { error: "Valid model_name and price are required." },
        { status: 400 }
      );
    }
    if (!customerName || customerName.length < 2) {
      return NextResponse.json(
        { error: "Name is required." },
        { status: 400 }
      );
    }
    if (!phoneNumber || phoneNumber.length < 8) {
      return NextResponse.json(
        { error: "Valid phone number is required." },
        { status: 400 }
      );
    }

    const pool = getDbPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO bookings (motorcycle_id, model_name, price, customer_name, phone_number, email)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        motorcycleId !== null && Number.isInteger(motorcycleId)
          ? motorcycleId
          : null,
        modelName,
        price,
        customerName,
        phoneNumber,
        email,
      ]
    );

    return NextResponse.json(
      {
        ok: true,
        id: result.insertId,
        model_name: modelName,
        customer_name: customerName,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save booking";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
