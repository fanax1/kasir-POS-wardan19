import { AppShell } from "@/components/app-shell";
import { RiwayatClient } from "@/components/riwayat/riwayat-client";
import { requireUser } from "@/lib/auth";
import { getStoreConfig } from "@/lib/env";
import { listTransactions } from "@/lib/repository";

export default async function RiwayatPage() {
  const user = await requireUser();
  const transactions = await listTransactions(user);

  return (
    <AppShell user={user}>
      <RiwayatClient
        user={user}
        initialTransactions={transactions}
        store={getStoreConfig()}
      />
    </AppShell>
  );
}
