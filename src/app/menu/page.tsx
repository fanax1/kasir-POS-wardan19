import { AppShell } from "@/components/app-shell";
import { MenuClient } from "@/components/menu/menu-client";
import { requireOwner } from "@/lib/auth";
import { listCategories, listMenuItems } from "@/lib/repository";

export default async function MenuPage() {
  const user = await requireOwner();
  const [categories, menuItems] = await Promise.all([
    listCategories(true),
    listMenuItems({ includeUnavailable: true, includeInactive: true }),
  ]);

  return (
    <AppShell user={user}>
      <MenuClient initialCategories={categories} initialMenuItems={menuItems} />
    </AppShell>
  );
}
