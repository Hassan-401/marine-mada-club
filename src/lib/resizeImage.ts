/**
 * Shrink a picked photo in the browser before upload: longest side `max` px
 * (or a centred `max`×`max` square), WebP. Keeps uploads small (well under the
 * server's limit) and strips the original's metadata (location, camera…).
 */
export async function resizeImage(file: File, max: number, square = false): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = square ? (bitmap.width - side) / 2 : 0;
  const sy = square ? (bitmap.height - side) / 2 : 0;
  const sw = square ? side : bitmap.width;
  const sh = square ? side : bitmap.height;
  const scale = Math.min(1, max / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  canvas.getContext("2d")!.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob) throw new Error("resize");
  // Safari without WebP encoding returns PNG — still an accepted type
  return new File([blob], blob.type === "image/webp" ? "image.webp" : "image.png", { type: blob.type });
}
