import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-32 text-center">
      <p className="h-serif gold-text text-8xl">404</p>
      <p className="mt-4 text-muted">Сторінку не знайдено · Pagina nu a fost găsită · Страница не найдена</p>
      <Link href="/" className="btn-ghost mt-8">webmegamoll</Link>
    </div>
  );
}
