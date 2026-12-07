import ListingForm from "@/components/ListingForm";
import { getAllCategories } from "@/lib/data";
import { getDict } from "@/lib/i18n";
import { requireUser } from "@/lib/session";

export default async function NewListing({ params }: PageProps<"/[locale]/account/new">) {
  const { locale } = await params;
  const u = await requireUser(locale);
  const t = getDict(locale);
  return <ListingForm locale={locale} cats={await getAllCategories()} defaultPhone={u.phone} t={{ form: t.form, listing: t.listing, catalog: t.catalog }} />;
}
