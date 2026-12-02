import { AppShell } from "@/components/app-shell";
import { KasirWorkspace } from "@/components/pos/kasir-workspace";
import { requireUser } from "@/lib/auth";
import { getStoreConfig } from "@/lib/env";
import { listCategories, listMenuItems } from "@/lib/repository";

export default async function KasirPage() {
  const user = await requireUser();
  const [categories, menuItems] = await Promise.all([
    listCategories(false),
    listMenuItems({ includeUnavailable: true, includeInactive: false }),
  ]);

  return (
    <AppShell user={user} fullBleed>
      <KasirWorkspace
        categories={categories}
        menuItems={menuItems}
        store={getStoreConfig()}
      />
    </AppShell>
  );
}
