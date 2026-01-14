"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheckIcon, LockIcon, MailIcon, KeyIcon } from "lucide-react";
import { api } from "@/lib/api-server";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"; // ShadCN Dialog

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [twoFACode, setTwoFACode] = useState("");
  const [requires2FA, setRequires2FA] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [showEnvironmentModal, setShowEnvironmentModal] = useState(false);
  const [userOptions, setEnvironmentOptions] = useState<
    { id: string; type: string }[]
  >([]);

  const router = useRouter();

  async function handleLogin() {
    setError("");
    setLoading(true);

    try {
      const { data } = await api.post("/auth/login", {
        email,
        password,
        twoFACode: requires2FA ? twoFACode : undefined,
      });

      // Caso 2FA
      if (data.requires2FA) {
        setRequires2FA(true);
        return;
      }

      // Caso haja mais de um usuário com o mesmo e-mail
      if (data.selectEnvironment) {
        setEnvironmentOptions(data.users);
        setShowEnvironmentModal(true);
        return;
      }

      // Caso normal, apenas login
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      document.cookie = `token=${data.access_token}; path=/; max-age=${60 * 60 * 24 * 7}`;

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.message || "Erro de conexão com o servidor");
    } finally {
      setLoading(false);
    }
  }

  async function handleEnvironmentSelect(userId: string) {
    try {
      const { data } = await api.post("/auth/login/final", { userId });

      localStorage.setItem("token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.message || "Erro ao selecionar ambiente");
    } finally {
      setShowEnvironmentModal(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-background to-background p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center shadow-xl shadow-primary/20 mb-4 -rotate-3">
            <ShieldCheckIcon className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-black tracking-tighter text-primary">GCLOUD</h1>
          <p className="text-muted-foreground font-medium">Acesse sua nuvem corporativa</p>
        </div>

        <Card className="border-primary/10 shadow-2xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">Login</CardTitle>
            <CardDescription className="text-center">
              {requires2FA
                ? "Digite o código do seu autenticador"
                : "Entre com seu email e senha"}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {!requires2FA ? (
              <>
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
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Senha</Label>
                    <Link
                      href="#"
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      Esqueceu a senha?
                    </Link>
                  </div>
                  <div className="relative">
                    <LockIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••••••"
                      className="pl-10 h-11"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2 text-center">
                  <div className="inline-flex p-3 rounded-full bg-primary/10 mb-2">
                    <KeyIcon className="w-6 h-6 text-primary" />
                  </div>
                  <Label htmlFor="2fa" className="block text-sm font-bold">
                    Código 2FA
                  </Label>
                  <Input
                    id="2fa"
                    placeholder="000 000"
                    className="text-center text-2xl tracking-[0.5em] h-14 font-black"
                    value={twoFACode}
                    onChange={(e) => setTwoFACode(e.target.value)}
                    maxLength={6}
                  />
                  <p className="text-xs text-muted-foreground">
                    Insira o código de 6 dígitos gerado pelo seu app.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm p-3 rounded-lg font-medium">
                {error}
              </div>
            )}
          </CardContent>

          <CardFooter className="flex flex-col gap-4">
            <Button
              className="w-full h-11 text-lg font-bold"
              onClick={handleLogin}
              disabled={loading}
            >
              {loading ? "Entrando..." : requires2FA ? "Verificar" : "Entrar"}
            </Button>

            {!requires2FA ? (
              <div className="text-center text-sm text-muted-foreground">
                Não tem uma conta?{" "}
                <Link
                  href="/register"
                  className="text-primary hover:underline font-bold"
                >
                  Cadastre-se
                </Link>
              </div>
            ) : (
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => setRequires2FA(false)}
              >
                Voltar para o login
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>

      {/* Modal de escolha de ambiente */}
      <Dialog open={showEnvironmentModal} onOpenChange={setShowEnvironmentModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Escolha o ambiente</DialogTitle>
            <DialogDescription>
              Este email está cadastrado em mais de um ambiente. Selecione qual deseja acessar.
            </DialogDescription>
          </DialogHeader>

          {userOptions.map((user) => (
            <Button
              key={user.id}
              onClick={() => handleEnvironmentSelect(user.id)}
              className="w-full my-2"
            >
              {user.type === "PERSONAL" ? "Pessoal" : "Empresarial"}
            </Button>
          ))}
        </DialogContent>
      </Dialog>
    </div>
  );
}
