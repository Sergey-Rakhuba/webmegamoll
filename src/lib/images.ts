import "server-only";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export const UPLOAD_ROOT = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOAD_DIR ?? "storage/uploads");
const ROOT = UPLOAD_ROOT;
const SIZES = { sm: 400, md: 900, lg: 1600 } as const;
const MAX_INPUT_BYTES = 15 * 1024 * 1024;

async function target(prefix: string) {
  const id = crypto.randomBytes(8).toString("hex");
  const dir = path.join(ROOT, prefix, id.slice(0, 2));
  await mkdir(dir, { recursive: true });
  return { dir, id, publicBase: `/uploads/${prefix}/${id.slice(0, 2)}/${id}` };
}

/**
 * Фото оголошення → WebP у трьох розмірах (-sm, -md, -lg). Оригінал не зберігається,
 * EXIF (зокрема геолокація) прибирається.
 */
export async function saveListingPhoto(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("not an image");
  if (file.size > MAX_INPUT_BYTES) throw new Error("image too large");
  const input = Buffer.from(await file.arrayBuffer());
  const img = sharp(input, { failOn: "error" }).rotate();
  const meta = await img.metadata();
  const { dir, id, publicBase } = await target("listings");
  for (const [suffix, width] of Object.entries(SIZES)) {
    await sharp(input)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: suffix === "sm" ? 72 : 80 })
      .toFile(path.join(dir, `${id}-${suffix}.webp`));
  }
  return { base: publicBase, width: meta.width ?? 0, height: meta.height ?? 0 };
}

/**
 * Рекламний банер → WebP, вписаний у граничний розмір слота (анімація зберігається).
 * Повертає шлях і вагу; якщо файл важчий за ліміт слота — ще раз стискає.
 */
export async function saveBanner(file: File, maxW: number, maxH: number, maxKb: number) {
  if (!file.type.startsWith("image/")) throw new Error("not an image");
  const input = Buffer.from(await file.arrayBuffer());
  const { dir, id, publicBase } = await target("ads");
  const out = path.join(dir, `${id}.webp`);
  let quality = 85;
  let info = await sharp(input, { animated: true })
    .resize({ width: maxW, height: maxH, fit: "inside", withoutEnlargement: true })
    .webp({ quality })
    .toFile(out);
  while (info.size > maxKb * 1024 && quality > 40) {
    quality -= 15;
    info = await sharp(input, { animated: true })
      .resize({ width: maxW, height: maxH, fit: "inside", withoutEnlargement: true })
      .webp({ quality })
      .toFile(out);
  }
  return { path: `${publicBase}.webp`, kb: Math.round(info.size / 1024) };
}

export { photoUrl } from "./photo-url";
