import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { getDbPool, type BrandRow, type BrandWithBikes } from "@/lib/db";
import {
  ensureMotorcycleDisplayOrder,
  MOTORCYCLE_COLUMNS,
  toPost,
  type MotorcycleRecord,
} from "@/lib/motorcycles";

interface BrandRecord extends RowDataPacket, BrandRow {}

export async function GET() {
  try {
    const pool = getDbPool();
    const [brandRows] = await pool.query<BrandRecord[]>(
      `SELECT id, name, slug, logo_url, created_at
       FROM brands
       ORDER BY name ASC`
    );

    await ensureMotorcycleDisplayOrder();
    const [bikeRows] = await pool.query<MotorcycleRecord[]>(
      `SELECT ${MOTORCYCLE_COLUMNS}
       FROM motorcycles
       ORDER BY display_order ASC, created_at DESC, id DESC`
    );

    const bikes = bikeRows.map(toPost);
    const byBrandId = new Map<number, typeof bikes>();

    for (const bike of bikes) {
      if (bike.brand_id === null) continue;
      const list = byBrandId.get(bike.brand_id) ?? [];
      list.push(bike);
      byBrandId.set(bike.brand_id, list);
    }

    const data: BrandWithBikes[] = brandRows.map((brand) => {
      const grouped = byBrandId.get(brand.id) ?? [];
      return {
        ...brand,
        bike_count: grouped.length,
        bikes: grouped,
      };
    });

    return NextResponse.json({ data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch brands";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
