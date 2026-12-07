export type PhotoSize = "sm" | "md" | "lg";
export function photoUrl(base: string, size: PhotoSize = "md") {
  return `${base}-${size}.webp`;
}
