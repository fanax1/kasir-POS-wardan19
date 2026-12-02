"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, KeyRound, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  createStaffUserAction,
  resetStaffPasswordAction,
  toggleStaffActiveAction,
} from "@/app/actions/users";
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
import { formatTanggalPendekWib } from "@/lib/format";
import type { UserProfile, UserRole } from "@/types/database";

interface PenggunaClientProps {
  currentUserId: string;
  initialUsers: UserProfile[];
  canManageAuth: boolean;
}

export function PenggunaClient({
  currentUserId,
  initialUsers,
  canManageAuth,
}: PenggunaClientProps) {
  const router = useRouter();
  const [users, setUsers] = useState<UserProfile[]>(initialUsers);

  // Create user dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("kasir");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Reset password dialog
  const [resetTarget, setResetTarget] = useState<UserProfile | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setCreateError(null);

    const res = await createStaffUserAction({
      nama,
      email,
      password,
      role,
    });

    setCreating(false);

    if (!res.ok) {
      setCreateError(res.error);
      return;
    }

    setUsers((prev) => [...prev, res.user]);
    setCreateOpen(false);
    setNama("");
    setEmail("");
    setPassword("");
    setRole("kasir");
    toast.success(`Akun ${res.user.nama} berhasil dibuat.`);
    router.refresh();
  };

  const handleToggleActive = async (target: UserProfile, checked: boolean) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === target.id ? { ...u, is_active: checked } : u))
    );
    const res = await toggleStaffActiveAction(target.id, checked);
    if (!res.ok) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === target.id ? { ...u, is_active: !checked } : u
        )
      );
      toast.error(res.error);
      return;
    }
    toast.success(
      checked
        ? `Akun ${target.nama} diaktifkan.`
        : `Akun ${target.nama} dinonaktifkan.`
    );
    router.refresh();
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetting) return;

    setResetting(true);
    setResetError(null);

    const res = await resetStaffPasswordAction({
      targetId: resetTarget.id,
      newPassword,
    });

    setResetting(false);

    if (!res.ok) {
      setResetError(res.error);
      return;
    }

    toast.success(`Kata sandi ${resetTarget.nama} berhasil diperbarui.`);
    setResetTarget(null);
    setNewPassword("");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-[28px] sm:text-[32px] leading-[1.1] tracking-[-0.02em] text-paper">
            Kelola Pengguna
          </h1>
          <p className="mt-1 text-[14px] text-night-muted">
            Tambah akun kasir, atur status aktif, dan reset kata sandi.
          </p>
        </div>

        <Button
          onClick={() => {
            setCreateError(null);
            setCreateOpen(true);
          }}
          disabled={!canManageAuth}
        >
          <UserPlus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Tambah Akun</span>
        </Button>
      </div>

      {!canManageAuth && (
        <div className="rounded-[14px] border border-night-rule bg-night-2 p-4 text-[13px] text-night-text">
          Penambahan akun dan reset kata sandi membutuhkan{" "}
          <code className="text-accent-soft">SUPABASE_SERVICE_ROLE_KEY</code> pada
          environment server.
        </div>
      )}

      {users.length === 0 ? (
        <div className="rounded-[20px] border border-night-rule bg-night-2 p-8 text-center">
          <p className="font-serif text-[20px] text-paper">
            Belum ada akun terdaftar
          </p>
          <p className="mt-1.5 text-[14px] text-night-muted">
            Tambahkan akun kasir agar staf dapat masuk dan mencatat transaksi.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-[20px] border border-night-rule bg-night-2">
          <div className="divide-y divide-night-rule">
            {users.map((u) => {
              const isSelf = u.id === currentUserId;
              return (
                <div
                  key={u.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-[18px] text-paper">
                        {u.nama}
                      </span>
                      <Badge variant={u.role === "owner" ? "stamp" : "paid"}>
                        {u.role === "owner" ? "Owner" : "Kasir"}
                      </Badge>
                      <Badge variant={u.is_active ? "paid" : "inactive"}>
                        {u.is_active ? "Aktif" : "Nonaktif"}
                      </Badge>
                      {isSelf && (
                        <span className="text-[11px] text-night-muted">(Anda)</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[13px] text-night-muted">
                      {u.email || "Email tidak tercatat"} · Terdaftar{" "}
                      {formatTanggalPendekWib(u.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] text-night-muted">Aktif</span>
                      <Switch
                        checked={u.is_active}
                        disabled={isSelf}
                        onCheckedChange={(checked) =>
                          handleToggleActive(u, checked)
                        }
                        aria-label={`Aktifkan akun ${u.nama}`}
                      />
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!canManageAuth}
                      onClick={() => {
                        setResetTarget(u);
                        setNewPassword("");
                        setResetError(null);
                      }}
                      className="h-[44px] px-3.5"
                    >
                      <KeyRound className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Reset Sandi</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create User Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Tambah Akun Baru</DialogTitle>
              <DialogDescription>
                Buat akun untuk kasir atau owner tambahan.
              </DialogDescription>
            </DialogHeader>

            <div>
              <label htmlFor="user-nama" className="mb-1.5 block text-[13px] font-medium text-night-text">
                Nama Lengkap
              </label>
              <Input
                id="user-nama"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama kasir"
                required
              />
            </div>

            <div>
              <label htmlFor="user-email" className="mb-1.5 block text-[13px] font-medium text-night-text">
                Email
              </label>
              <Input
                id="user-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kasir@warkop.id"
                required
              />
            </div>

            <div>
              <label htmlFor="user-password" className="mb-1.5 block text-[13px] font-medium text-night-text">
                Kata Sandi Awal
              </label>
              <Input
                id="user-password"
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                required
              />
            </div>

            <div>
              <label htmlFor="user-role" className="mb-1.5 block text-[13px] font-medium text-night-text">
                Peran
              </label>
              <select
                id="user-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="h-[46px] w-full rounded-[14px] border border-night-rule bg-night px-4 text-[15px] text-paper focus-visible:border-accent-soft focus-visible:outline-2 focus-visible:outline-accent-soft"
              >
                <option value="kasir">Kasir</option>
                <option value="owner">Owner</option>
              </select>
            </div>

            {createError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[14px] border border-danger/40 bg-danger-tint px-3.5 py-2.5 text-[13px] text-danger-text"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{createError}</span>
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <Button
                variant="outline"
                onClick={() => setCreateOpen(false)}
                disabled={creating}
                className="flex-1"
              >
                Batal
              </Button>
              <Button type="submit" disabled={creating} className="flex-[2]">
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  "Buat Akun"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog
        open={Boolean(resetTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setResetTarget(null);
            setNewPassword("");
            setResetError(null);
          }
        }}
      >
        <DialogContent>
          {resetTarget && (
            <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
              <DialogHeader>
                <DialogTitle>Reset Kata Sandi</DialogTitle>
                <DialogDescription>
                  Atur kata sandi baru untuk{" "}
                  <span className="text-paper font-medium">{resetTarget.nama}</span>.
                </DialogDescription>
              </DialogHeader>

              <div>
                <label
                  htmlFor="reset-new-password"
                  className="mb-1.5 block text-[13px] font-medium text-night-text"
                >
                  Kata Sandi Baru
                </label>
                <Input
                  id="reset-new-password"
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  required
                  autoFocus
                />
              </div>

              {resetError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-[14px] border border-danger/40 bg-danger-tint px-3.5 py-2.5 text-[13px] text-danger-text"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>{resetError}</span>
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setResetTarget(null)}
                  disabled={resetting}
                  className="flex-1"
                >
                  Batal
                </Button>
                <Button type="submit" disabled={resetting} className="flex-[2]">
                  {resetting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    "Simpan Kata Sandi"
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
