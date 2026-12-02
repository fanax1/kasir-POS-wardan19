"use client";

import React, { useActionState, useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { loginAction, type LoginActionState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WardanMark } from "@/components/wardan-mark";

const initialState: LoginActionState = {};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="w-full max-w-[420px] rounded-[20px] border border-night-rule bg-night-2 p-6 sm:p-8 shadow-2xl">
      <div className="mb-7 flex flex-col items-start gap-3">
        <div className="flex items-center gap-3">
          <WardanMark className="h-12 w-12" />
          <div>
            <h1 className="font-serif text-[32px] leading-[1.1] tracking-[-0.02em] text-paper">
              Wardan
            </h1>
            <p className="text-[13px] text-night-muted">Kasir Warkop Andalan 19</p>
          </div>
        </div>
      </div>

      <form action={formAction} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="login-email"
            className="text-[13px] font-medium text-night-text"
          >
            Email
          </label>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nama@warkop.id"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="login-password"
            className="text-[13px] font-medium text-night-text"
          >
            Kata Sandi
          </label>
          <div className="relative">
            <Input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
              className="absolute right-1 top-1 inline-flex h-[38px] w-[42px] items-center justify-center rounded-[10px] text-night-muted hover:text-paper"
            >
              {showPassword ? (
                <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Eye className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {state.error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[14px] border border-danger/40 bg-danger-tint px-3.5 py-3 text-[13px] text-danger-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{state.error}</span>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={isPending}
          className="mt-2 w-full"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Memeriksa akun...</span>
            </>
          ) : (
            "Masuk"
          )}
        </Button>
      </form>
    </div>
  );
}
