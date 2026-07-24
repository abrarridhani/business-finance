import { redirect } from "next/navigation";

import { businessHref } from "../../../../lib/business";

type BusinessDashboardPageProps = {
  params: Promise<{ businessId: string }>;
};

export default async function BusinessDashboardPage({
  params,
}: BusinessDashboardPageProps) {
  const { businessId } = await params;

  redirect(businessHref("/dashboard", businessId));
}
