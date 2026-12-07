import CatalogView from "@/components/CatalogView";

export default async function SearchPage({ params, searchParams }: PageProps<"/[locale]/search">) {
  const { locale } = await params;
  return <CatalogView locale={locale} sp={await searchParams} category={null} />;
}
