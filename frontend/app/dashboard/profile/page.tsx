"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api-server";
import { useDialog } from "@/components/DialogProvider";

export default function ProfilePage() {
  const { showDialog, showConfirm } = useDialog();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  // 2FA
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [twoFALoading, setTwoFALoading] = useState(false);
  // Disable 2FA
  const [disableCode, setDisableCode] = useState("");
  const [disableLoading, setDisableLoading] = useState(false);

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get("/users/me");
      setUser(res.data);
    } catch (err: any) {
      console.error(err);
      await showDialog({ title: "Erro", description: err?.message || "Não foi possível carregar o usuário" });
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerate2FA() {
    setTwoFALoading(true);
    try {
      const res = await api.post("/auth/2fa/generate");
      setSecret(res.data.secret);
      setQr(res.data.qrCodeImage);
    } catch (err: any) {
      console.error(err);
      await showDialog({ title: "Erro", description: err?.response?.data?.message || "Não foi possível gerar 2FA" });
    } finally {
      setTwoFALoading(false);
    }
  }

  async function handleEnable2FA() {
    const cleaned = (code || "").toString().replace(/\D+/g, "").trim();
    if (!cleaned) return await showDialog({ title: "Erro", description: "Informe o código 2FA" });
    if (!/^[0-9]{6}$/.test(cleaned)) return await showDialog({ title: "Erro", description: "O código deve conter 6 dígitos" });

    setTwoFALoading(true);
    try {
      await api.post("/auth/2fa/enable", { code: cleaned });
      await showDialog({ title: "Sucesso", description: "2FA habilitado com sucesso" });
      setQr(null);
      setSecret(null);
      setCode("");
      await load();
    } catch (err: any) {
      console.error(err);
      const msg = err?.response?.data?.message || err?.message || "Código inválido";
      await showDialog({ title: "Erro", description: msg });
    } finally {
      setTwoFALoading(false);
    }
  }

  async function handleChangePassword(e: any) {
    e.preventDefault();
    if (!currentPassword || !newPassword) return showDialog({ title: "Erro", description: "Preencha os campos" });
    if (newPassword !== confirmPassword) return showDialog({ title: "Erro", description: "As senhas não coincidem" });
    setPwLoading(true);
    try {
      await api.post("/auth/change-password", { currentPassword, newPassword });
      await showDialog({ title: "Sucesso", description: "Senha alterada com sucesso" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      console.error(err);
      await showDialog({ title: "Erro", description: err?.response?.data?.message || "Erro ao alterar senha" });
    } finally {
      setPwLoading(false);
    }
  }

  return (
    <div className="p-8 space-y-8">
      <h2 className="text-2xl font-bold">Perfil</h2>

      <Card>
        <CardHeader>
          <CardTitle>Informações do Perfil</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-lg font-bold">{user?.name || user?.email}</p>
          <p className="text-sm text-muted-foreground truncate">{user?.email}</p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <span>Role: <strong>{user?.role}</strong></span>
            <span>Tipo: <strong>{user?.accountType}</strong></span>
            {user?.company?.name && <span>Empresa: <strong>{user?.company?.name}</strong></span>}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Autenticação em 2 Fatores (2FA)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4">Status: <strong>{user?.twoFAEnabled ? "Habilitado" : "Desabilitado"}</strong></p>

            {!user?.twoFAEnabled ? (
              <div className="space-y-4">
                {qr ? (
                  <div>
                    <img src={qr} alt="QR Code" className="w-48 h-48" />
                    <p className="mt-2">Secret: <code className="font-mono">{secret}</code></p>
                    <div className="mt-4 flex gap-2">
                      <Input placeholder="Código 2FA" value={code} onChange={(e) => setCode(e.target.value)} />
                      <Button onClick={handleEnable2FA} disabled={twoFALoading}>{twoFALoading ? "Verificando..." : "Habilitar 2FA"}</Button>
                    </div>
                  </div>
                ) : (
                  <Button onClick={handleGenerate2FA} disabled={twoFALoading}>{twoFALoading ? "Gerando..." : "Gerar QR e configurar 2FA"}</Button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm">2FA está habilitado para sua conta.</p>
                <div className="flex gap-2 items-center">
                  <Input placeholder="Código 2FA para desabilitar" value={disableCode} onChange={(e) => setDisableCode(e.target.value)} />
                  <Button variant="destructive" onClick={async () => {
                    if (!disableCode) return showDialog({ title: "Erro", description: "Informe o código 2FA para desabilitar" });
                    const confirmed = await showConfirm({ title: "Confirmar", description: "Deseja realmente desabilitar 2FA?", confirmText: "Desabilitar" });
                    if (!confirmed) return;
                    setDisableLoading(true);
                    try {
                      await api.post('/auth/2fa/disable', { code: disableCode.replace(/\D+/g, '').trim() });
                      await showDialog({ title: "Sucesso", description: "2FA desabilitado com sucesso" });
                      setDisableCode('');
                      await load();
                    } catch (err: any) {
                      console.error(err);
                      await showDialog({ title: "Erro", description: err?.response?.data?.message || "Erro ao desabilitar 2FA" });
                    } finally {
                      setDisableLoading(false);
                    }
                  }} disabled={disableLoading}>{disableLoading ? "Processando..." : "Desabilitar 2FA"}</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Redefinir Senha</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <Label htmlFor="current">Senha Atual</Label>
                <Input id="current" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="new">Nova Senha</Label>
                <Input id="new" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="confirm">Confirmar Nova Senha</Label>
                <Input id="confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              </div>
              <div className="pt-2">
                <Button type="submit" disabled={pwLoading}>{pwLoading ? "Enviando..." : "Alterar Senha"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
