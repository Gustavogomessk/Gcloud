"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheckIcon, LockIcon, MailIcon, UserIcon, BuildingIcon, UserCircleIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<"PERSONAL" | "ENTERPRISE">("PERSONAL");
  const [companyAdminEmail, setCompanyAdminEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleRegister() {
    setError("");
    setLoading(true);

    if (accountType === "ENTERPRISE" && !companyAdminEmail.trim()) {
      setError("Por favor, informe o email do administrador da empresa");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("http://localhost:3001/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
          name,
          accountType,
          companyAdminEmail: accountType === "ENTERPRISE" ? companyAdminEmail : undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.message || "Erro ao cadastrar");
        return;
      }

      if (accountType === "ENTERPRISE") {
        alert("Conta criada com sucesso! Um convite foi enviado ao administrador da empresa. Você receberá acesso assim que o convite for aprovado.");
      }

      router.push("/login");
    } catch (err) {
      setError("Erro de conexão com o servidor");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-background to-background p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center shadow-xl shadow-primary/20 mb-4 rotate-3">
            <ShieldCheckIcon className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-black tracking-tighter text-primary">GCLOUD</h1>
          <p className="text-muted-foreground font-medium">Crie sua conta corporativa</p>
        </div>

        <Card className="border-primary/10 shadow-2xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">Cadastro</CardTitle>
            <CardDescription className="text-center">
              Preencha os campos abaixo para começar
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome Completo</Label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="name"
                  placeholder="Seu nome"
                  className="pl-10 h-11"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <MailIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  placeholder="email@empresa.com"
                  type="email"
                  className="pl-10 h-11"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-10 h-11"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3">
              <Label className="text-sm font-bold">Tipo de Conta</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAccountType("PERSONAL")}
                  className={cn(
                    "p-4 rounded-xl border-2 transition-all text-left",
                    accountType === "PERSONAL"
                      ? "border-primary bg-primary/10"
                      : "border-primary/20 hover:border-primary/40"
                  )}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <UserCircleIcon className={cn(
                      "w-5 h-5",
                      accountType === "PERSONAL" ? "text-primary" : "text-muted-foreground"
                    )} />
                    <span className={cn(
                      "font-bold text-sm",
                      accountType === "PERSONAL" ? "text-primary" : "text-muted-foreground"
                    )}>
                      Pessoal
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Todos os recursos liberados
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType("ENTERPRISE")}
                  className={cn(
                    "p-4 rounded-xl border-2 transition-all text-left",
                    accountType === "ENTERPRISE"
                      ? "border-primary bg-primary/10"
                      : "border-primary/20 hover:border-primary/40"
                  )}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <BuildingIcon className={cn(
                      "w-5 h-5",
                      accountType === "ENTERPRISE" ? "text-primary" : "text-muted-foreground"
                    )} />
                    <span className={cn(
                      "font-bold text-sm",
                      accountType === "ENTERPRISE" ? "text-primary" : "text-muted-foreground"
                    )}>
                      Empresarial
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Requer aprovação do admin
                  </p>
                </button>
              </div>
            </div>

            {accountType === "ENTERPRISE" && (
              <div className="space-y-2">
                <Label htmlFor="companyAdminEmail">Email do Administrador da Empresa</Label>
                <div className="relative">
                  <MailIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="companyAdminEmail"
                    placeholder="admin@empresa.com"
                    type="email"
                    className="pl-10 h-11"
                    value={companyAdminEmail}
                    onChange={(e) => setCompanyAdminEmail(e.target.value)}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Um convite será enviado ao administrador para aprovar seu acesso
                </p>
              </div>
            )}
            
            {error && (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm p-3 rounded-lg font-medium">
                {error}
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button className="w-full h-11 text-lg font-bold" onClick={handleRegister} disabled={loading}>
              {loading ? "Cadastrando..." : "Criar Conta"}
            </Button>
            <div className="text-center text-sm text-muted-foreground">
              Já tem uma conta?{" "}
              <Link href="/login" className="text-primary hover:underline font-bold">
                Fazer Login
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
