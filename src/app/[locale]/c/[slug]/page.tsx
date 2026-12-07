import { notFound } from "next/navigation";
import CatalogView from "@/components/CatalogView";
import { getCategoryBySlug } from "@/lib/data";
import { tr } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[locale]/c/[slug]">) {
  const { locale, slug } = await params;
  const c = await getCategoryBySlug(slug);
  return { title: c ? tr(c.name, locale) : undefined };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[locale]/c/[slug]">) {
  const { locale, slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();
  return <CatalogView locale={locale} sp={await searchParams} category={category} />;
}
