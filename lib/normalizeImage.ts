export type ImagePreset = "bike" | "happy-customer" | "empire-history";

interface PresetConfig {
  width: number;
  height: number;
  /** Vertical focal point for cropping (0 = top, 0.5 = center). Lower values keep faces/heads visible. */
  focalY: number;
}

const PRESETS: Record<ImagePreset, PresetConfig> = {
  // 1:1 square for bike cards & 3D showcase (lean HD WebP)
  bike: { width: 960, height: 960, focalY: 0.5 },
  // 1:1 square Polaroid window (slightly top-biased so faces are never cropped out)
  "happy-customer": { width: 900, height: 900, focalY: 0.32 },
  // Large 4:3 top photo area on rolled-spine magazine page
  "empire-history": { width: 1200, height: 900, focalY: 0.4 },
};

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

/**
 * Automatically center-crops and resizes an uploaded image to match the exact
 * container ratio so albums and cards never stretch or change size.
 * Falls back to the original file if the browser cannot decode it (e.g. HEIC).
 */
export async function normalizeImageForUpload(
  file: File,
  preset: ImagePreset
): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") {
    return file;
  }

  try {
    const img = await loadImage(file);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return file;

    const { width: targetW, height: targetH, focalY } = PRESETS[preset];
    const targetRatio = targetW / targetH;
    const srcRatio = srcW / srcH;

    let cropX = 0;
    let cropY = 0;
    let cropW = srcW;
    let cropH = srcH;

    if (srcRatio > targetRatio) {
      // Source is wider than target -> crop left & right evenly
      cropW = srcH * targetRatio;
      cropX = (srcW - cropW) / 2;
    } else if (srcRatio < targetRatio) {
      // Source is taller than target -> crop top & bottom using focalY bias
      cropH = srcW / targetRatio;
      cropY = Math.max(0, Math.min(srcH - cropH, (srcH - cropH) * focalY));
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, targetW, targetH);

    // Prefer WebP (~60-70% smaller than JPEG at identical sharpness); fallback to JPEG
    let outputType = "image/webp";
    let outputExt = "webp";
    let blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", 0.82)
    );
    if (!blob || blob.type !== "image/webp") {
      outputType = "image/jpeg";
      outputExt = "jpg";
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.84)
      );
    }
    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.${outputExt}`, {
      type: outputType,
      lastModified: Date.now(),
    });
  } catch {
    // Graceful fallback if browser cannot decode the image format
    return file;
  }
}
