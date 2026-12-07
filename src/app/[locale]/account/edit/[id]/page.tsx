import { notFound } from "next/navigation";
import ListingForm from "@/components/ListingForm";
import { getAllCategories, getListingFull } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { requireUser } from "@/lib/session";

export default async function EditListing({ params }: PageProps<"/[locale]/account/edit/[id]">) {
  const { locale, id } = await params;
  const u = await requireUser(locale);
  const full = await getListingFull(Number(id) || 0);
  if (!full || full.listing.userId !== u.id) notFound();
  const t = getDict(locale);
  return <ListingForm locale={locale} cats={await getAllCategories()} listing={full.listing} photos={full.photos} defaultPhone={u.phone} t={{ form: t.form, listing: t.listing, catalog: t.catalog }} />;
}
