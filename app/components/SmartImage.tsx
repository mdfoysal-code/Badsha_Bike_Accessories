"use client";

/* eslint-disable @next/next/no-img-element */

import Image from "next/image";

/**
 * Returns true when Next.js Image Optimization can safely optimize this URL
 * (local /public paths or Vercel Blob public URLs).
 */
export function isOptimizableImageUrl(src: string): boolean {
  if (!src) return false;
  if (src.startsWith("/")) {
    // Skip SVGs from raster optimizer
    return !src.toLowerCase().endsWith(".svg");
  }
  try {
    const u = new URL(src);
    return (
      u.protocol === "https:" &&
      u.hostname.endsWith(".public.blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

/**
 * Uses Next.js <Image fill> (automatic AVIF/WebP + responsive resizing) for local
 * and Vercel Blob images, and gracefully falls back to <img> for other external URLs.
 */
export default function SmartImage({
  src,
  alt,
  sizes,
  className,
  priority = false,
  quality = 80,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  quality?: number;
}) {
  if (isOptimizableImageUrl(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        quality={quality}
        priority={priority}
        draggable={false}
        className={className}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={`absolute inset-0 h-full w-full ${className ?? ""}`}
    />
  );
}
