import LegalPage from "@/components/LegalPage";

export default async function Page({ params }: PageProps<"/[locale]/privacy">) {
  return <LegalPage kind="privacy" locale={(await params).locale} />;
}
