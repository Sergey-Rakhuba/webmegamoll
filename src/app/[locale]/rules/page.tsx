import LegalPage from "@/components/LegalPage";

export default async function Page({ params }: PageProps<"/[locale]/rules">) {
  return <LegalPage kind="rules" locale={(await params).locale} />;
}
