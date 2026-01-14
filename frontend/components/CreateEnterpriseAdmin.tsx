"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api-server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";

interface Company {
  id: string;
  name: string;
}

export function CreateEnterpriseAdmin() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Carregar empresas para select
  useEffect(() => {
    api.get("/admin/companies")
      .then(res => setCompanies(res.data))
      .catch(err => console.log(err));
  }, []);

  async function handleCreate() {
    setError("");
    setSuccess("");
    if (!email || !name || !companyId) {
      setError("Preencha todos os campos");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/admin/create-enterprise-admin", {
        email,
        name,
        companyId
      });
      setSuccess(`Admin empresarial ${data.name} criado com sucesso!`);
      setEmail("");
      setName("");
      setCompanyId("");
    } catch (err: any) {
      setError(err.response?.data?.message || "Erro ao criar admin");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-primary/10 shadow-lg max-w-md mx-auto mt-6">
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
          <Label>Empresa</Label>
          <Select onValueChange={setCompanyId} value={companyId}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione a empresa" />
            </SelectTrigger>
            <SelectContent>
              {companies.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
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
