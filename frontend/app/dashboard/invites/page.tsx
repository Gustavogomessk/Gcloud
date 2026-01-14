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
import { cn } from "@/lib/utils";
import { api } from "@/lib/api-server";

type CompanyInvite = {
  id: string;
  userEmail: string;
  status: string;
  createdAt: string;
};

export default function invites() {
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

  const [users, setUsers] = useState<any[]>([]);
  const [invites, setInvites] = useState<CompanyInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
   async function loadAdminData() {
    setLoading(true);

    try {
      const [invitesRes] = await Promise.all([
        api.get("/companies/invites"),
      ]);
      setInvites(Array.isArray(invitesRes.data) ? invitesRes.data : []);
    } catch (err) {
      console.error("Erro ao carregar dados administrativos:", err);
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

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Painel de Convites</h1>
        <p className="text-muted-foreground mt-2">Gerencie usuários, monitore acessos</p>
      </div>
      {/* Pending Invites Section */}
      {invites.length > 0 && (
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
              {invites.map((invite) => (
                <div key={invite.id} className="flex items-center justify-between p-4 rounded-lg border bg-card">
                  <div className="flex items-center gap-3">
                    <MailIcon className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{invite.userEmail}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <ClockIcon className="w-3 h-3" />
                        {new Date(invite.createdAt).toLocaleString()}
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
      )}
    </div>

);
}