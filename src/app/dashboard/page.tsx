import { AppShell } from "@/components/app-shell";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { requireOwner } from "@/lib/auth";
import { getWibParts } from "@/lib/format";
import { getDashboardSummary } from "@/lib/repository";

interface DashboardPageProps {
  searchParams: Promise<{ year?: string; month?: string }>;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const user = await requireOwner();
  const params = await searchParams;
  const nowWib = getWibParts(new Date());

  const parsedYear = Number(params.year);
  const parsedMonth = Number(params.month);

  const year =
    Number.isInteger(parsedYear) && parsedYear >= 2020 && parsedYear <= 2035
      ? parsedYear
      : nowWib.year;

  const month =
    Number.isInteger(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12
      ? parsedMonth
      : nowWib.month;

  const summary = await getDashboardSummary(user, year, month);
  const yearOptions = Array.from(
    new Set([nowWib.year - 1, nowWib.year, year])
  ).sort((a, b) => b - a);

  return (
    <AppShell user={user}>
      <DashboardClient summary={summary} yearOptions={yearOptions} />
    </AppShell>
  );
}
