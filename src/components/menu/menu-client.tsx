"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Coffee,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  createCategoryAction,
  createMenuItemAction,
  deleteMenuItemAction,
  toggleMenuAvailableAction,
  updateCategoryAction,
  updateMenuItemAction,
  uploadMenuImageAction,
} from "@/app/actions/menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category, MenuItem } from "@/types/database";

interface MenuClientProps {
  initialCategories: Category[];
  initialMenuItems: MenuItem[];
}

export function MenuClient({
  initialCategories,
  initialMenuItems,
}: MenuClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<"menu" | "kategori">("menu");
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(initialMenuItems);

  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState<string>("all");

  // Menu dialog state
  const [menuDialogOpen, setMenuDialogOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null);
  const [menuNama, setMenuNama] = useState("");
  const [menuCatId, setMenuCatId] = useState("");
  const [menuHarga, setMenuHarga] = useState("");
  const [menuAvailable, setMenuAvailable] = useState(true);
  const [menuFotoUrl, setMenuFotoUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [menuSaving, setMenuSaving] = useState(false);
  const [menuError, setMenuError] = useState<string | null>(null);

  // Category dialog state
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catNama, setCatNama] = useState("");
  const [catUrutan, setCatUrutan] = useState("1");
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.is_active),
    [categories]
  );

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (filterCat !== "all" && item.category_id !== filterCat) return false;
      if (q && !item.nama.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, filterCat, search]);

  const clearSelectedPhoto = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSelectedFile(null);
    setMenuFotoUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const openCreateMenu = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setEditingMenu(null);
    setMenuNama("");
    setMenuCatId(activeCategories[0]?.id ?? categories[0]?.id ?? "");
    setMenuHarga("");
    setMenuAvailable(true);
    setMenuFotoUrl(null);
    setSelectedFile(null);
    setPreviewUrl(null);
    setMenuError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setMenuDialogOpen(true);
  };

  const openEditMenu = (item: MenuItem) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setEditingMenu(item);
    setMenuNama(item.nama);
    setMenuCatId(item.category_id ?? activeCategories[0]?.id ?? "");
    setMenuHarga(String(item.harga));
    setMenuAvailable(item.is_available);
    setMenuFotoUrl(item.foto_url);
    setSelectedFile(null);
    setPreviewUrl(null);
    setMenuError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setMenuDialogOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMenuError("Format gambar harus JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMenuError("Ukuran gambar maksimal 5 MB.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setMenuError(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (menuSaving) return;

    const hargaNum = Number(menuHarga);
    if (!Number.isFinite(hargaNum) || hargaNum < 500) {
      setMenuError("Harga minimal Rp 500.");
      return;
    }

    setMenuSaving(true);
    setMenuError(null);

    let finalFotoUrl = menuFotoUrl;

    if (selectedFile) {
      const fd = new FormData();
      fd.append("file", selectedFile);
      const uploadRes = await uploadMenuImageAction(fd);
      if (!uploadRes.ok) {
        setMenuSaving(false);
        setMenuError(uploadRes.error);
        return;
      }
      finalFotoUrl = uploadRes.url;
    }

    if (editingMenu) {
      const res = await updateMenuItemAction(editingMenu.id, {
        nama: menuNama,
        category_id: menuCatId,
        harga: Math.round(hargaNum),
        is_available: menuAvailable,
        foto_url: finalFotoUrl,
      });
      setMenuSaving(false);
      if (!res.ok) {
        setMenuError(res.error);
        return;
      }
      setMenuItems((prev) =>
        prev.map((m) => (m.id === res.item.id ? res.item : m))
      );
      toast.success(`Menu "${res.item.nama}" diperbarui.`);
    } else {
      const res = await createMenuItemAction({
        nama: menuNama,
        category_id: menuCatId,
        harga: Math.round(hargaNum),
        is_available: menuAvailable,
        foto_url: finalFotoUrl,
      });
      setMenuSaving(false);
      if (!res.ok) {
        setMenuError(res.error);
        return;
      }
      setMenuItems((prev) => [...prev, res.item]);
      toast.success(`Menu "${res.item.nama}" ditambahkan.`);
    }

    setMenuDialogOpen(false);
    router.refresh();
  };

  const handleToggleAvailable = async (item: MenuItem, checked: boolean) => {
    setMenuItems((prev) =>
      prev.map((m) =>
        m.id === item.id ? { ...m, is_available: checked } : m
      )
    );
    const res = await toggleMenuAvailableAction(item.id, checked);
    if (!res.ok) {
      setMenuItems((prev) =>
        prev.map((m) =>
          m.id === item.id ? { ...m, is_available: !checked } : m
        )
      );
      toast.error(res.error);
      return;
    }
    toast.success(
      checked
        ? `"${item.nama}" ditandai tersedia.`
        : `"${item.nama}" ditandai habis.`
    );
  };

  const handleDeleteMenu = async (item: MenuItem) => {
    const res = await deleteMenuItemAction(item.id);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setMenuItems((prev) => prev.filter((m) => m.id !== item.id));
    toast.success(`Menu "${item.nama}" dihapus.`);
    router.refresh();
  };

  const openCreateCat = () => {
    setEditingCat(null);
    setCatNama("");
    setCatUrutan(String(categories.length + 1));
    setCatError(null);
    setCatDialogOpen(true);
  };

  const openEditCat = (cat: Category) => {
    setEditingCat(cat);
    setCatNama(cat.nama);
    setCatUrutan(String(cat.urutan));
    setCatError(null);
    setCatDialogOpen(true);
  };

  const handleSaveCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (catSaving) return;

    setCatSaving(true);
    setCatError(null);

    if (editingCat) {
      const res = await updateCategoryAction(editingCat.id, {
        nama: catNama,
        urutan: Number(catUrutan || 0),
      });
      setCatSaving(false);
      if (!res.ok) {
        setCatError(res.error);
        return;
      }
      setCategories((prev) =>
        prev.map((c) => (c.id === res.category.id ? res.category : c))
      );
      toast.success(`Kategori "${res.category.nama}" diperbarui.`);
    } else {
      const res = await createCategoryAction({
        nama: catNama,
        urutan: Number(catUrutan || 0),
      });
      setCatSaving(false);
      if (!res.ok) {
        setCatError(res.error);
        return;
      }
      setCategories((prev) => [...prev, res.category]);
      toast.success(`Kategori "${res.category.nama}" ditambahkan.`);
    }

    setCatDialogOpen(false);
    router.refresh();
  };

  const handleToggleCatActive = async (cat: Category, checked: boolean) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === cat.id ? { ...c, is_active: checked } : c))
    );
    const res = await updateCategoryAction(cat.id, { is_active: checked });
    if (!res.ok) {
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, is_active: !checked } : c))
      );
      toast.error(res.error);
      return;
    }
    toast.success(
      checked
        ? `Kategori "${cat.nama}" diaktifkan.`
        : `Kategori "${cat.nama}" dinonaktifkan.`
    );
    router.refresh();
  };

  const activePreview = previewUrl || menuFotoUrl;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-[28px] sm:text-[32px] leading-[1.1] tracking-[-0.02em] text-paper">
            Kelola Menu & Kategori
          </h1>
          <p className="mt-1 text-[14px] text-night-muted">
            Atur daftar sajian Warkop Andalan 19, foto menu, harga, dan stok tersedia.
          </p>
        </div>

        <Button
          onClick={activeTab === "menu" ? openCreateMenu : openCreateCat}
          disabled={activeTab === "menu" && categories.length === 0}
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>{activeTab === "menu" ? "Tambah Menu" : "Tambah Kategori"}</span>
        </Button>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Kelola menu atau kategori"
        className="flex items-center gap-2 border-b border-night-rule pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "menu"}
          onClick={() => setActiveTab("menu")}
          className={cn(
            "h-[44px] rounded-full px-5 text-[14px] font-medium transition-colors",
            activeTab === "menu"
              ? "bg-accent text-paper"
              : "bg-night-2 text-night-text hover:bg-night-3"
          )}
        >
          Daftar Menu ({menuItems.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "kategori"}
          onClick={() => setActiveTab("kategori")}
          className={cn(
            "h-[44px] rounded-full px-5 text-[14px] font-medium transition-colors",
            activeTab === "kategori"
              ? "bg-accent text-paper"
              : "bg-night-2 text-night-text hover:bg-night-3"
          )}
        >
          Kategori ({categories.length})
        </button>
      </div>

      {activeTab === "menu" ? (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-night-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <label htmlFor="manage-menu-search" className="sr-only">
                Cari nama menu
              </label>
              <Input
                id="manage-menu-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari menu..."
                className="pl-10 pr-10"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Hapus pencarian menu"
                  className="absolute right-1 top-1/2 inline-flex h-[38px] w-[38px] -translate-y-1/2 items-center justify-center rounded-full text-night-muted hover:text-paper"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </div>

            <div>
              <label htmlFor="manage-menu-cat" className="sr-only">
                Filter kategori
              </label>
              <select
                id="manage-menu-cat"
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
                className="h-[46px] w-full sm:w-[220px] rounded-[14px] border border-night-rule bg-night-2 px-4 text-[14px] text-paper focus-visible:border-accent-soft focus-visible:outline-2 focus-visible:outline-accent-soft"
              >
                <option value="all">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama}{c.is_active ? "" : " (Nonaktif)"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredMenu.length === 0 ? (
            <div className="rounded-[20px] border border-night-rule bg-night-2 p-8 text-center">
              <p className="font-serif text-[20px] text-paper">
                Tidak ada menu yang ditampilkan
              </p>
              <p className="mt-1.5 text-[14px] text-night-muted">
                Tambah menu baru atau ubah kata kunci pencarian.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-[20px] border border-night-rule bg-night-2">
              <div className="divide-y divide-night-rule">
                {filteredMenu.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[12px] border border-night-rule bg-night flex items-center justify-center">
                        {item.foto_url ? (
                          <Image
                            src={item.foto_url}
                            alt={item.nama}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        ) : (
                          <Coffee
                            className="h-5 w-5 text-night-muted"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-serif text-[18px] text-paper truncate">
                            {item.nama}
                          </span>
                          <Badge variant={item.is_available ? "paid" : "inactive"}>
                            {item.is_available ? "Tersedia" : "Habis"}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[13px] text-night-muted">
                          {item.category?.nama ?? "Tanpa kategori"} ·{" "}
                          <span className="font-semibold tabular-nums text-accent-soft">
                            {formatRupiah(item.harga)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] text-night-muted">
                          Stok
                        </span>
                        <Switch
                          checked={item.is_available}
                          onCheckedChange={(checked) =>
                            handleToggleAvailable(item, checked)
                          }
                          aria-label={`Status tersedia ${item.nama}`}
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditMenu(item)}
                          className="h-[44px] px-3.5"
                        >
                          <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                          <span>Ubah</span>
                        </Button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMenu(item)}
                          aria-label={`Hapus ${item.nama}`}
                          className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border border-night-rule text-night-muted transition-colors hover:bg-danger-tint hover:text-danger-text"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="overflow-hidden rounded-[20px] border border-night-rule bg-night-2">
          <div className="divide-y divide-night-rule">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-serif text-[18px] text-paper">
                      {cat.nama}
                    </span>
                    <Badge variant={cat.is_active ? "paid" : "inactive"}>
                      {cat.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[12px] text-night-muted tabular-nums">
                    Urutan tampil: {cat.urutan}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-night-muted">Aktif</span>
                    <Switch
                      checked={cat.is_active}
                      onCheckedChange={(checked) =>
                        handleToggleCatActive(cat, checked)
                      }
                      aria-label={`Aktifkan kategori ${cat.nama}`}
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditCat(cat)}
                    className="h-[44px] px-3.5"
                  >
                    <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Ubah</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Menu Create/Edit Dialog */}
      <Dialog open={menuDialogOpen} onOpenChange={setMenuDialogOpen}>
        <DialogContent>
          <form onSubmit={handleSaveMenu} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>
                {editingMenu ? "Ubah Menu" : "Tambah Menu Baru"}
              </DialogTitle>
              <DialogDescription>
                Perubahan harga hanya berlaku untuk transaksi baru.
              </DialogDescription>
            </DialogHeader>

            <div>
              <span className="mb-1.5 block text-[13px] font-medium text-night-text">
                Foto Menu (Opsional)
              </span>
              <div className="flex items-center gap-3.5 rounded-[14px] border border-night-rule bg-night p-3">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[12px] border border-night-rule bg-night-2 flex items-center justify-center">
                  {previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
                      alt="Pratinjau foto menu"
                      className="h-full w-full object-cover"
                    />
                  ) : menuFotoUrl ? (
                    <Image
                      src={menuFotoUrl}
                      alt={menuNama || "Foto menu"}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : (
                    <ImagePlus
                      className="h-6 w-6 text-night-muted"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-2 min-w-0">
                  <input
                    ref={fileInputRef}
                    id="menu-foto"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-[38px] px-3 text-[12px]"
                    >
                      <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>{activePreview ? "Ganti Foto" : "Pilih Foto"}</span>
                    </Button>
                    {activePreview && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={clearSelectedPhoto}
                        className="h-[38px] border-danger/40 px-3 text-[12px] text-danger-text hover:bg-danger-tint"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>Hapus</span>
                      </Button>
                    )}
                  </div>
                  <p className="text-[11px] text-night-muted">
                    Format JPG, PNG, atau WebP (maks. 5 MB).
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="menu-nama" className="mb-1.5 block text-[13px] font-medium text-night-text">
                Nama Menu
              </label>
              <Input
                id="menu-nama"
                value={menuNama}
                onChange={(e) => setMenuNama(e.target.value)}
                placeholder="Contoh: Kopi Susu Gula Aren"
                required
              />
            </div>

            <div>
              <label htmlFor="menu-cat" className="mb-1.5 block text-[13px] font-medium text-night-text">
                Kategori
              </label>
              <select
                id="menu-cat"
                value={menuCatId}
                onChange={(e) => setMenuCatId(e.target.value)}
                required
                className="h-[46px] w-full rounded-[14px] border border-night-rule bg-night px-4 text-[15px] text-paper focus-visible:border-accent-soft focus-visible:outline-2 focus-visible:outline-accent-soft"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama}{c.is_active ? "" : " (Nonaktif)"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="menu-harga" className="mb-1.5 block text-[13px] font-medium text-night-text">
                Harga (Rp)
              </label>
              <Input
                id="menu-harga"
                type="number"
                min={500}
                step={500}
                value={menuHarga}
                onChange={(e) => setMenuHarga(e.target.value)}
                placeholder="10000"
                className="tabular-nums"
                required
              />
            </div>

            <div className="flex items-center justify-between rounded-[14px] border border-night-rule bg-night px-4 py-3">
              <label htmlFor="menu-available" className="text-[14px] text-paper">
                Tersedia di kasir
              </label>
              <Switch
                id="menu-available"
                checked={menuAvailable}
                onCheckedChange={setMenuAvailable}
              />
            </div>

            {menuError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[14px] border border-danger/40 bg-danger-tint px-3.5 py-2.5 text-[13px] text-danger-text"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{menuError}</span>
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <Button
                variant="outline"
                onClick={() => setMenuDialogOpen(false)}
                disabled={menuSaving}
                className="flex-1"
              >
                Batal
              </Button>
              <Button type="submit" disabled={menuSaving} className="flex-[2]">
                {menuSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  "Simpan"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Category Create/Edit Dialog */}
      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent>
          <form onSubmit={handleSaveCat} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>
                {editingCat ? "Ubah Kategori" : "Tambah Kategori"}
              </DialogTitle>
              <DialogDescription>
                Urutan menentukan posisi tab kategori di halaman kasir.
              </DialogDescription>
            </DialogHeader>

            <div>
              <label htmlFor="cat-nama" className="mb-1.5 block text-[13px] font-medium text-night-text">
                Nama Kategori
              </label>
              <Input
                id="cat-nama"
                value={catNama}
                onChange={(e) => setCatNama(e.target.value)}
                placeholder="Contoh: Minuman Hangat"
                required
              />
            </div>

            <div>
              <label htmlFor="cat-urutan" className="mb-1.5 block text-[13px] font-medium text-night-text">
                Urutan Tampil
              </label>
              <Input
                id="cat-urutan"
                type="number"
                min={0}
                value={catUrutan}
                onChange={(e) => setCatUrutan(e.target.value)}
                className="tabular-nums"
                required
              />
            </div>

            {catError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[14px] border border-danger/40 bg-danger-tint px-3.5 py-2.5 text-[13px] text-danger-text"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{catError}</span>
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <Button
                variant="outline"
                onClick={() => setCatDialogOpen(false)}
                disabled={catSaving}
                className="flex-1"
              >
                Batal
              </Button>
              <Button type="submit" disabled={catSaving} className="flex-[2]">
                {catSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  "Simpan"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
