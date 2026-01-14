"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api-server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";

export function CreateEnterpriseAdmin({ onSuccess }: { onSuccess?: () => void }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [contractActive, setContractActive] = useState(true);

  async function handleCreate() {
    setError("");
    setSuccess("");
    if (!email || !name || !companyName || !password) {
      setError("Preencha todos os campos (incluindo a senha)");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/admin/create-enterprise-admin", {
        email,
        name,
        password,
        companyName,
        contractActive,
      });
      setSuccess(`Admin empresarial ${data.name} criado com sucesso!`);
      setEmail("");
      setName("");
      setPassword("");
      setCompanyName("");
      setContractActive(true);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || "Erro ao criar admin");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-primary/10 shadow-lg w-full">
      <CardHeader>
        <CardTitle>Criar Admin Empresarial</CardTitle>
        <CardDescription>Crie um administrador para uma empresa existente.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <div className="text-destructive font-medium">{error}</div>}
        {success && <div className="text-green-600 font-medium">{success}</div>}

        <div className="space-y-2">
          <Label>Email</Label>
          <Input
            type="email"
            placeholder="admin@empresa.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>Nome</Label>
          <Input
            type="text"
            placeholder="Nome do Admin"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>Senha de Login</Label>
          <Input
            type="password"
            placeholder="Senha para login do Admin"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>Empresa</Label>
          <Input
            placeholder="Nome da empresa (ex: ACME Ltda)"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>Contrato Ativo</Label>
          <div className="flex items-center gap-3">
            <input type="checkbox" checked={contractActive} onChange={(e) => setContractActive(e.target.checked)} />
            <span className="text-sm text-muted-foreground">Ativar contrato deste admin empresarial</span>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleCreate} disabled={loading} className="w-full">
          {loading ? "Criando..." : "Criar Admin"}
        </Button>
      </CardFooter>
    </Card>
  );
}
