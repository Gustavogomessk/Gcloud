"use client";

import { useEffect, useState } from "react";
import {
  UsersIcon,
  FileIcon,
  DatabaseIcon,
  UserCheckIcon,
  UserXIcon,
  SearchIcon,
  CheckCircle2Icon,
  XCircleIcon,
  BuildingIcon,
  MailIcon,
  ClockIcon
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, parseLocalJSON } from "@/lib/utils";
import { api } from "@/lib/api-server";

type CompanyInvite = {
  id: string;
  userEmail: string;
  status: string;
  createdAt: string;
};

export default function invites() {
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
  const currentUser = typeof window !== "undefined" ? parseLocalJSON<any>("user", {} as any) : ({} as any);

  const [users, setUsers] = useState<any[]>([]);
  const [invites, setInvites] = useState<CompanyInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadAdminData();
  }, []);

  async function loadAdminData() {
    setLoading(true);

    try {
      // Enterprise admin -> only company pending invites
      if (currentUser?.role === "ADMIN" && currentUser?.accountType === "ENTERPRISE") {
        const invitesRes = await api.get("/companies/company-invites/pending");
        setInvites(Array.isArray(invitesRes.data) ? invitesRes.data : []);
        return;
      }

      // Global admin -> fetch all pending invites
      const invitesRes = await api.get("/companies/invites/all");
      setInvites(Array.isArray(invitesRes.data) ? invitesRes.data : []);
    } catch (err) {
      console.error("Erro ao carregar convites:", err);
      setUsers([]);
      setInvites([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleInviteAction(
    inviteId: string,
    action: "approve" | "reject"
  ) {
    try {
      await api.patch(`/companies/invites/${inviteId}/${action}`);
      loadAdminData();
    } catch (err: any) {
      alert(
        err?.response?.data?.message || "Erro ao processar convite"
      );
    }
  }

  const filteredInvites = invites.filter(i =>
    i.userEmail.toLowerCase().includes(search.toLowerCase()) ||
    (i?.company?.name || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Painel de Convites</h1>
        <p className="text-muted-foreground mt-2">Gerencie solicitações de acesso às empresas.</p>
      </div>

      <div className="flex items-center gap-4">
        <Input placeholder="Buscar por email ou empresa" value={search} onChange={(e) => setSearch(e.target.value)} className="w-80" />
      </div>

      {/* Pending Invites Section */}
      {loading ? (
        <div className="p-8 text-center">Carregando convites...</div>
      ) : filteredInvites.length > 0 ? (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <BuildingIcon className="w-5 h-5 text-primary" />
              <CardTitle>Convites Empresariais Pendentes</CardTitle>
            </div>
            <CardDescription>Solicitações de acesso à empresa aguardando aprovação</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredInvites.map((invite) => (
                <div key={invite.id} className="flex items-center justify-between p-4 rounded-lg border bg-card">
                  <div className="flex items-center gap-3">
                    <MailIcon className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{invite.userEmail}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <ClockIcon className="w-3 h-3" />
                        {new Date(invite.createdAt).toLocaleString()}
                        {invite.company?.name && (
                          <span className="ml-2 text-[10px] px-2 py-0.5 rounded bg-muted/10">{invite.company.name}</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="h-8 bg-green-600 hover:bg-green-700 text-xs"
                      onClick={() => handleInviteAction(invite.id, "approve")}
                    >
                      <CheckCircle2Icon className="w-3 h-3 mr-1" />
                      Aprovar
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="h-8 text-xs"
                      onClick={() => handleInviteAction(invite.id, "reject")}
                    >
                      <XCircleIcon className="w-3 h-3 mr-1" />
                      Rejeitar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent>
            <p className="text-center py-10 text-muted-foreground">Nenhum convite pendente.</p>
          </CardContent>
        </Card>
      )}
    </div>

  );
}