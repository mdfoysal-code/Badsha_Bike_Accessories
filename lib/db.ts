import mysql, { type Pool } from "mysql2/promise";

export type MotorcycleStatus = "Available" | "Not in Stock";

export interface MotorcycleMediaItem {
  media_type: "image" | "video";
  media_url: string;
}

export interface BrandRow {
  id: number;
  name: string;
  slug: string;
  logo_url: string | null;
  created_at: string;
}

export interface BrandWithBikes extends BrandRow {
  bike_count: number;
  bikes: MotorcycleWithMedia[];
}

/** Raw row as stored in the `motorcycles` table. */
export interface MotorcycleRow {
  id: number;
  brand_id: number | null;
  model_name: string;
  brand: string;
  brand_logo: string | null;
  price: string;
  engine_capacity: number | null;
  stock_quantity: number | null;
  status: MotorcycleStatus;
  description: string | null;
  specifications: string | null;
  image_url: string | null;
  /** JSON array string, e.g. ["/bikes/a.jpg","/bikes/b.jpg"] */
  images: string | null;
  /** JSON array string, e.g. ["/bikes/a.mp4"] */
  videos: string | null;
  created_at: string;
  updated_at: string;
}

/** Shape returned by the API: one bike = one post. */
export interface MotorcycleWithMedia
  extends Omit<MotorcycleRow, "images" | "videos"> {
  images: string[];
  videos: string[];
  media: MotorcycleMediaItem[];
}

const globalForMysql = globalThis as unknown as {
  mysqlPool?: Pool;
};

export function getDbPool(): Pool {
  if (!globalForMysql.mysqlPool) {
    const host = process.env.MYSQL_HOST ?? "127.0.0.1";
    const isLocalHost = host === "127.0.0.1" || host === "localhost";
    const sslEnv = process.env.MYSQL_SSL?.trim().toLowerCase();
    const useSsl =
      sslEnv === "true" ||
      sslEnv === "1" ||
      (sslEnv !== "false" && sslEnv !== "0" && !isLocalHost);
    globalForMysql.mysqlPool = mysql.createPool({
      host,
      port: Number(process.env.MYSQL_PORT ?? 3306),
      user: process.env.MYSQL_USER ?? "root",
      password: process.env.MYSQL_PASSWORD ?? "",
      database: process.env.MYSQL_DATABASE ?? "2ndhand_motorcycle_showroom",
      ...(useSsl
        ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } }
        : {}),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }

  return globalForMysql.mysqlPool;
}
