import { AppShell } from "@/components/app-shell";
import { PenggunaClient } from "@/components/pengguna/pengguna-client";
import { requireOwner } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { listUsers } from "@/lib/repository";

export default async function PenggunaPage() {
  const user = await requireOwner();
  const users = await listUsers(user);

  return (
    <AppShell user={user}>
      <PenggunaClient
        currentUserId={user.id}
        initialUsers={users}
        canManageAuth={hasServiceRoleKey()}
      />
    </AppShell>
  );
}
