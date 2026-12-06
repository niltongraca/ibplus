"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import { CSRF_COOKIE, CSRF_HEADER } from "@/lib/csrf";
import { Eye, EyeOff, LogIn } from "lucide-react";

const GOOGLE_ERRORS: Record<string, string> = {
  "google-unavailable": "O login com Google não está disponível neste momento.",
  "google-denied": "Autorização Google cancelada.",
  "google-invalid-state": "Sessão Google inválida. Tente novamente.",
  "google-invalid-request": "Pedido Google inválido. Tente novamente.",
  "google-token-error": "Não foi possível concluir a autenticação com a Google.",
  "google-profile-error": "Não foi possível ler o perfil Google.",
  "google-email-not-verified": "É necessário um email Google verificado.",
  "google-domain-not-allowed": "Este domínio de email não é permitido.",
  "google-account-conflict": "Este email já está associado a outra conta Google.",
  "google-account-error": "Não foi possível criar a conta Google.",
  "google-auth-error": "Erro ao entrar com Google. Tente novamente.",
};

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function readCsrfToken(): string {
  if (typeof document === "undefined") return "";
  const row = document.cookie.split("; ").find((item) => item.startsWith(`${CSRF_COOKIE}=`));
  return row ? decodeURIComponent(row.slice(CSRF_COOKIE.length + 1)) : "";
}

function LoginForm() {
  const searchParams = useSearchParams();
  const linking = searchParams.get("googleLink") === "1";
  const googleEmail = searchParams.get("email") ?? "";
  const redirectParam = searchParams.get("redirect");

  const [email, setEmail] = useState(googleEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(() => {
    const code = searchParams.get("error");
    return code ? GOOGLE_ERRORS[code] ?? "Erro ao entrar com Google. Tente novamente." : "";
  });
  const [loading, setLoading] = useState(false);
  const [googleAvailable, setGoogleAvailable] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  // O botão só aparece se as credenciais Google estiverem configuradas no servidor.
  useEffect(() => {
    if (linking) return;
    let active = true;
    fetch("/api/auth/google/status")
      .then((r) => r.json())
      .then((data: { available?: boolean }) => {
        if (active) setGoogleAvailable(Boolean(data.available));
      })
      .catch(() => {
        if (active) setGoogleAvailable(false);
      });
    return () => {
      active = false;
    };
  }, [linking]);

  function handleGoogleLogin() {
    window.location.assign(
      redirectParam
        ? `/api/auth/google?redirect=${encodeURIComponent(redirectParam)}`
        : "/api/auth/google"
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      const { user: u } = await fetch("/api/auth/me").then((r) => r.json());
      const defaultRoute = u?.role === "admin" ? "/admin" : "/gestao/dashboard";

      let target = redirectParam || defaultRoute;
      if (!redirectParam && u && u.role !== "admin") {
        try {
          const steps = await fetch("/api/account/steps").then((r) => r.json());
          if (steps && typeof steps.pending === "number" && steps.pending > 0) {
            target = "/gestao/configuracao";
          }
        } catch {
          // ignore
        }
      }
      router.push(target);
    } else {
      setError(result.error || "Erro ao fazer login.");
    }
  };

  // Ligação explícita: a Google provou o email; a senha local prova a posse da
  // conta existente. A API grava o `sub` e emite a sessão.
  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch<{ success: true; redirect: string }>("/api/auth/google/link", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          [CSRF_HEADER]: readCsrfToken(),
        },
        body: JSON.stringify({ password }),
      });
      setLoading(false);
      router.push(data.redirect || redirectParam || "/gestao/dashboard");
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : "Não foi possível associar a conta Google.");
    }
  };

  const errorBox = error ? (
    <div className="p-3 rounded-lg" style={{ backgroundColor: "rgba(239, 68, 68, 0.1)", color: "var(--color-ib-danger)" }}>
      {error}
    </div>
  ) : null;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative">
      <Link href="/" className="absolute top-4 left-4 sm:top-6 sm:left-6 flex items-center gap-2" style={{ color: "var(--text-muted)" }}>
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7 7h18" /></svg>
        <span className="text-sm">Voltar ao início</span>
      </Link>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <div className="h-10 w-10 rounded-xl bg-ib-accent flex items-center justify-center font-bold text-xl text-white">
              IB
            </div>
            <span className="font-bold text-2xl" style={{ color: "var(--text-primary)" }}>
              IBPlus<sup className="text-ib-accent font-bold">+</sup>
            </span>
          </div>
          <p style={{ color: "var(--text-muted)" }}>
            {linking ? "Associar conta Google" : "Entre na sua conta"}
          </p>
        </div>

        <form
          className="card p-8 space-y-5"
          onSubmit={linking ? handleLinkSubmit : handleSubmit}
        >
          {errorBox}

          {linking ? (
            <>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                Já existe uma conta com este email. Confirme a sua senha para associar a conta Google e entrar.
                A conta actual continua protegida pela sua senha.
              </p>
              <div>
                <label className="label" htmlFor="google-email">Email Google</label>
                <input
                  id="google-email"
                  type="email"
                  value={googleEmail}
                  readOnly
                  className="input w-full px-3 py-2.5 text-sm opacity-70"
                  style={{ color: "var(--text-primary)" }}
                />
              </div>
            </>
          ) : (
            <div>
              <label className="label" htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
                className="input w-full px-3 py-2.5 text-sm"
                style={{ color: "var(--text-primary)" }}
              />
            </div>
          )}

          <div>
            <label className="label" htmlFor="login-password">Senha</label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="input w-full px-3 py-2.5 text-sm pr-10"
                style={{ color: "var(--text-primary)" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || (linking && !password)}
            className="btn btn-primary w-full py-2.5 text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? (linking ? "A associar..." : "Entrando...") : (
              <>
                <LogIn className="h-4 w-4" />
                {linking ? "Associar e entrar" : "Entrar"}
              </>
            )}
          </button>

          {googleAvailable && !linking && (
            <>
              <div className="flex items-center gap-3">
                <span className="h-px flex-1" style={{ backgroundColor: "var(--border-color)" }} />
                <span className="text-xs uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>ou</span>
                <span className="h-px flex-1" style={{ backgroundColor: "var(--border-color)" }} />
              </div>
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="btn w-full py-2.5 text-sm flex items-center justify-center gap-2"
                style={{ border: "1px solid var(--border-color)" }}
              >
                <GoogleIcon />
                Entrar com Google
              </button>
            </>
          )}

          {linking ? (
            <button
              type="button"
              onClick={() => router.push("/login")}
              className="w-full text-center text-sm hover:underline"
              style={{ color: "var(--text-muted)" }}
            >
              Cancelar e voltar ao login
            </button>
          ) : (
            <p className="text-center text-sm" style={{ color: "var(--text-muted)" }}>
              Ainda não tem conta?{" "}
              <Link href="/cadastro" className="text-ib-accent hover:underline font-medium">
                Criar conta
              </Link>
            </p>
          )}
        </form>

        {!linking && (
          <p className="text-center text-xs mt-4" style={{ color: "var(--text-muted)" }}>
            <Link href="/recuperar-senha" className="hover:underline">Esqueceu a senha?</Link>
          </p>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="animate-pulse" style={{ color: "var(--text-muted)" }}>A carregar...</div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
