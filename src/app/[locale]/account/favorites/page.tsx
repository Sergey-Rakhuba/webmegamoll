import { eq } from "drizzle-orm";
import { db } from "@/db";
import { favorites } from "@/db/schema";
import { getDict } from "@/lib/i18n";
import { requireUser } from "@/lib/session";
import { getListingsByIds } from "@/lib/data";
import ListingCard from "@/components/ListingCard";

export default async function Favorites({ params }: PageProps<"/[locale]/account/favorites">) {
  const { locale } = await params;
  const u = await requireUser(locale);
  const t = getDict(locale);
  const favs = await db.select().from(favorites).where(eq(favorites.userId, u.id));
  const items = (await getListingsByIds(favs.map((f) => f.listingId))).filter((l) => l.status === "active");
  if (!items.length) return <p className="card p-12 text-center text-muted">{t.cab.noFavorites}</p>;
  return <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{items.map((l) => <ListingCard key={l.id} l={l} locale={locale} />)}</div>;
}
