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
import { DeleteUserButton } from "@/components/Dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, parseLocalJSON } from "@/lib/utils";
import { api } from "@/lib/api-server";
import { CreateEnterpriseAdmin } from "@/components/CreateEnterpriseAdmin";
import { useDialog } from "@/components/DialogProvider";

// --- Tipagens ---
type UserStats = {
  totalUsers: number;
  totalFiles: number;
  totalSize: number;
};

type User = {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  role: string;
  accountType?: string;
  companyId?: string | null;
  company?: { id: string; name: string } | null;
  createdAt: string;
  _count: { files: number };
};

type BackupLog = {
  id: string;
  status: string;
  message: string;
  type: string;
  createdAt: string;
};

type CompanyInvite = {
  id: string;
  userEmail: string;
  status: string;
  createdAt: string;
};

export default function AdminPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
  const [stats, setStats] = useState<UserStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [backups, setBackups] = useState<BackupLog[]>([]);
  const [invites, setInvites] = useState<CompanyInvite[]>([]);
  const [companyUsers, setCompanyUsers] = useState<any[]>([]);
  const [acceptedInvites, setAcceptedInvites] = useState<any[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [selectedCompanyUsers, setSelectedCompanyUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const currentUser = typeof window !== "undefined" ? parseLocalJSON<any>("user", {} as any) : ({} as any);
  const { showDialog, showConfirm } = useDialog();

  useEffect(() => {
    loadAdminData();
  }, []);

  async function loadAdminData() {
    setLoading(true);

    try {
      // If the current user is an enterprise admin (SUBADMIN), only load invites
      if (currentUser?.role === "ADMIN" && currentUser?.accountType === "ENTERPRISE") {
        const invitesRes = await api.get("/companies/company-invites/pending");
        setInvites(Array.isArray(invitesRes.data) ? invitesRes.data : []);
        // Also load company users and approved invites for enterprise admin
        try {
          const companyRes = await api.get('/companies/my-company');
          setCompanyUsers(companyRes?.data?.users || []);
          setAcceptedInvites(companyRes?.data?.invites || []);
        } catch (e) {
          setCompanyUsers([]);
          setAcceptedInvites([]);
        }

        setStats(null);
        setUsers([]);
        setBackups([]);
        setLoading(false);
        return;
      }

      const [statsRes, usersRes, backupsRes,] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/users"),
        api.get("/admin/backups"),
      ]);

      setStats(statsRes.data);

      setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
      setBackups(Array.isArray(backupsRes.data) ? backupsRes.data : []);
    } catch (err) {
      console.error("Erro ao carregar dados administrativos:", err);
      setUsers([]);

      setBackups([]);
      setInvites([]);
    } finally {
      setLoading(false);
    }
  }


  // --- Ações ---

  async function handleInviteAction(
    inviteId: string,
    action: "approve" | "reject"
  ) {
    try {
      await api.patch(`/companies/invites/${inviteId}/${action}`);
      loadAdminData();
    } catch (err: any) {
      await showDialog({ title: "Erro", description: err?.response?.data?.message || "Erro ao processar convite" });
    }
  }

  async function handleCreateEnterpriseAdmin() {
    try {
      await api.post("/auth/register", {
        name,
        email,
        password,
        accountType: "ENTERPRISE",
        companyAdminEmail: email, // se quiser criar direto como admin
      });
      await showDialog({ title: "Sucesso", description: "Admin empresarial criado!" });
      loadAdminData(); // atualiza tabela e convites
    } catch (err: any) {
      await showDialog({ title: "Erro", description: err?.response?.data?.message || "Erro ao criar admin" });
    }
  }

  async function triggerBackup(type: string) {
    try {
      const res = await api.patch("/admin/backups/trigger", { type });
      await showDialog({ title: "Sucesso", description: res?.data?.message || `Backup ${type} iniciado` });
      loadAdminData();
    } catch (err: any) {
      await showDialog({ title: "Erro", description: err?.response?.data?.message || "Erro ao executar backup" });
    }
  }

  async function toggleUser(id: string) {
    try {
      await api.patch(`/admin/users/${id}/status`);


      loadAdminData();
    } catch (err: any) {
      await showDialog({ title: "Erro", description: err?.response?.data?.message || "Erro ao processar convite" });
    }
  }
  async function deleteUser(id: string) {
    try {
      await api.delete(`/admin/users/${id}`);
      loadAdminData();
    } catch (err: any) {
      await showDialog({ title: "Erro", description: err?.response?.data?.message || "Erro ao excluir usuário" });
      console.log(err.response?.data?.message);
    }
  }


  const formatSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return mb.toFixed(2) + " MB";
  };

  // --- Filtro Seguro ---
  // Usamos (users || []) para garantir que nunca tentamos filtrar null/undefined
  const filteredUsers = (Array.isArray(users) ? users : []).filter(u =>
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    (u.name && u.name.toLowerCase().includes(search.toLowerCase()))
  );

  if (loading && users.length === 0 && !(currentUser?.role === "ADMIN" && currentUser?.accountType === "ENTERPRISE")) {
    return <div className="p-8 text-center">Carregando painel...</div>;
  }

  // If SUBADMIN (enterprise admin) - render minimal panel focused on Invites
  if (currentUser?.role === "ADMIN" && currentUser?.accountType === "ENTERPRISE") {
    return (
      <div className="p-8 space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Centro de Administração - Convites</h1>
          <p className="text-muted-foreground mt-2">Aprovar ou rejeitar solicitações de acesso à sua empresa.</p>
        </div>

        {invites.length > 0 ? (
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <div className="flex items-center gap-2">
                <BuildingIcon className="w-5 h-5 text-primary" />
                <CardTitle>Convites Pendentes</CardTitle>
              </div>
              <CardDescription>Gerencie solicitações de acesso</CardDescription>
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
        ) : (
          <Card>
            <CardContent>
              <p className="text-center py-10 text-muted-foreground">Nenhum convite pendente.</p>
            </CardContent>
          </Card>
        )}

        {/* Company users list for enterprise admin */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <UsersIcon className="w-5 h-5 text-primary" />
              <CardTitle>Emails vinculados à empresa</CardTitle>
            </div>
            <CardDescription>Lista de emails associados à sua empresa</CardDescription>
          </CardHeader>
          <CardContent>
            {companyUsers.length > 0 ? (
              <div className="space-y-2">
                {companyUsers.map(u => (
                  <div key={u.id} className="flex items-center justify-between p-2 rounded border bg-card">
                    <div>
                      <div className="font-medium text-sm">{u.name || u.email}</div>
                      <div className="text-[10px] text-muted-foreground">{u.email}</div>
                    </div>
                    <div className="text-[10px] text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground">Nenhum usuário vinculado.</p>
            )}
          </CardContent>
        </Card>

        {/* Accepted invites (approved but presented separately) */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CheckCircle2Icon className="w-5 h-5 text-primary" />
              <CardTitle>Convites Aceitos</CardTitle>
            </div>
            <CardDescription>Emails que tiveram convites aprovados</CardDescription>
          </CardHeader>
          <CardContent>
            {acceptedInvites.length > 0 ? (
              <div className="space-y-2">
                {acceptedInvites.map(i => (
                  <div key={i.id} className="flex items-center justify-between p-2 rounded border bg-card">
                    <div>
                      <div className="font-medium text-sm">{i.userEmail}</div>
                      <div className="text-[10px] text-muted-foreground">{i.invitedBy?.name || i.invitedBy?.email || '-'}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-[10px] text-muted-foreground">{new Date(i.updatedAt || i.createdAt).toLocaleDateString()}</div>
                      {i.user?.isActive === false ? (
                        <Button size="sm" className="h-8 text-xs" onClick={async () => {
                          const confirmed = await showConfirm({ title: "Confirmar", description: 'Deseja reativar a conta relacionada a este convite?', confirmText: 'Reativar' });
                          if (!confirmed) return;
                          try {
                            await api.patch(`/companies/company-invites/${i.id}/enable`);
                            await showDialog({ title: 'Sucesso', description: 'Usuário ativado' });
                            loadAdminData();
                          } catch (err:any) {
                            await showDialog({ title: 'Erro', description: err?.response?.data?.message || 'Erro ao ativar usuário' });
                          }
                        }}>
                          Reativar conta
                        </Button>
                      ) : (
                        <Button size="sm" variant="destructive" className="h-8 text-xs" onClick={async () => {
                          const confirmed = await showConfirm({ title: "Confirmar", description: 'Deseja desativar a conta relacionada a este convite?', confirmText: 'Desativar' });
                          if (!confirmed) return;
                          try {
                            await api.patch(`/companies/company-invites/${i.id}/disable`);
                            await showDialog({ title: 'Sucesso', description: 'Usuário desativado' });
                            loadAdminData();
                          } catch (err:any) {
                            await showDialog({ title: 'Erro', description: err?.response?.data?.message || 'Erro ao desativar usuário' });
                          }
                        }}>
                          Desativar conta
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground">Nenhum convite aceito.</p>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Painel Administrativo</h1>
        <p className="text-muted-foreground mt-2">Gerencie usuários, monitore o sistema e backups.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Usuários</CardTitle>
            <UsersIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalUsers || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Arquivos Armazenados</CardTitle>
            <FileIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalFiles || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Uso Total de Disco</CardTitle>
            <DatabaseIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatSize(stats?.totalSize || 0)}</div>
          </CardContent>
        </Card>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Users Table Card */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Usuários</CardTitle>
                <CardDescription>Gerenciamento de contas de acesso.</CardDescription>
              </div>
              <div className="relative w-48">
                <SearchIcon className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Buscar..."
                  className="pl-7 h-8 text-xs"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="max-h-[400px] overflow-y-auto space-y-4">


              {/* Personal / Other Users */}
              <div>
                <h3 className="text-sm font-medium mb-2">Contas e Usuários</h3>
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-background border-b">
                    <tr className="text-left font-medium text-muted-foreground">
                      <th className="pb-2 px-2">Nome/Email</th>
                      <th className="pb-2 px-2">Status</th>
                      <th className="pb-2 px-2 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredUsers
                      .filter(user => !(user.role === 'ADMIN' && user.accountType === 'ENTERPRISE'))
                      .map((user) => (
                        <tr key={user.id} className="hover:bg-muted/50">
                          <td className="py-3 px-2">
                            <div className="font-medium truncate max-w-[150px]">{user.name || "Sem Nome"}</div>
                            <div className="text-[10px] text-muted-foreground truncate max-w-[150px]">{user.email}</div>
                          </td>
                          <td className="py-3 px-2">
                            <span className={cn(
                              "px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase",
                              user.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                            )}>
                              {user.isActive ? "Ativo" : "Inativo"}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-right">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleUser(user.id)}>
                              {user.isActive ? <UserXIcon className="h-3.5 w-3.5 text-red-500" /> : <UserCheckIcon className="h-3.5 w-3.5 text-green-500" />}
                            </Button>
                            <DeleteUserButton user={user} deleteUser={deleteUser} />
                          </td>
                        </tr>
                      ))}
                    {filteredUsers.filter(user => !(user.role === 'ADMIN' && user.accountType === 'ENTERPRISE')).length === 0 && !loading && (
                      <tr>
                        <td colSpan={3} className="py-10 text-center text-muted-foreground">Nenhum usuário encontrado.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Backups Card */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Backups & Sistema</CardTitle>
                <CardDescription>Logs de sincronização Syncovery e DB.</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => triggerBackup("DB")}>
                  Backup DB
                </Button>
                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => triggerBackup("SYSTEM")}>
                  Sync HD
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
              {backups.map((log) => (
                <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg border bg-muted/30">
                  {log.status === "SUCCESS" ? (
                    <CheckCircle2Icon className="w-5 h-5 text-green-500 mt-0.5" />
                  ) : (
                    <XCircleIcon className="w-5 h-5 text-red-500 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <div className="flex justify-between">
                      <p className="text-sm font-medium">{log.type} - {log.status}</p>
                      <span className="text-[10px] text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{log.message}</p>
                  </div>
                </div>
              ))}
              {backups.length === 0 && (
                <p className="text-center py-10 text-muted-foreground text-sm">Nenhum log de backup encontrado.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      {currentUser?.accountType !== 'ENTERPRISE' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Administradores Empresariais</CardTitle>
                  <CardDescription>Admins vinculados às empresas</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="max-h-[400px] overflow-y-auto">
                <table className="w-full text-xs mb-2">
                  <thead className="sticky top-0 bg-background border-b">
                    <tr className="text-left font-medium text-muted-foreground">
                      <th className="pb-2 px-2">Nome/Email</th>
                      <th className="pb-2 px-2">Empresa</th>
                      <th className="pb-2 px-2">Status</th>
                      <th className="pb-2 px-2 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {users.filter(u => u.role === 'ADMIN' && u.accountType === 'ENTERPRISE').map((user) => (
                      <tr key={user.id} className="hover:bg-muted/50">
                        <td className="py-3 px-2">
                          <div className="font-medium truncate max-w-[150px]">{user.name || "Sem Nome"}</div>
                          <div className="text-[10px] text-muted-foreground truncate max-w-[150px]">{user.email}</div>
                        </td>
                        <td className="py-3 px-2">
                        <div className="flex items-center gap-2">
                          <div className="text-[10px] text-muted-foreground">{user.company?.name || user.companyId || '-'}</div>
                          {user.companyId && (
                            <Button size="xs" className="h-6 text-[10px]" onClick={async () => {
                              if (selectedCompanyId === user.companyId) {
                                setSelectedCompanyId(null);
                                setSelectedCompanyUsers([]);
                                return;
                              }
                              setSelectedCompanyId(user.companyId);
                              try {
                                const res = await api.get(`/companies/${user.companyId}/users`);
                                setSelectedCompanyUsers(Array.isArray(res.data) ? res.data : []);
                              } catch (e) {
                                setSelectedCompanyUsers([]);
                                await showDialog({ title: 'Erro', description: 'Erro ao carregar emails da empresa' });
                              }
                            }}>
                              Ver emails
                            </Button>
                          )}
                        </div>
                        </td>
                        <td className="py-3 px-2">
                          <span className={cn(
                            "px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase",
                            user.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                          )}>
                            {user.isActive ? "Ativo" : "Inativo"}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleUser(user.id)}>
                            {user.isActive ? <UserXIcon className="h-3.5 w-3.5 text-red-500" /> : <UserCheckIcon className="h-3.5 w-3.5 text-green-500" />}
                          </Button>
                          <DeleteUserButton user={user} deleteUser={deleteUser} />
                        </td>
                      </tr>
                    ))}
                    {users.filter(u => u.role === 'ADMIN' && u.accountType === 'ENTERPRISE').length === 0 && !loading && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-muted-foreground">Nenhum admin empresarial encontrado.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <div>
            <CreateEnterpriseAdmin onSuccess={loadAdminData} />
          </div>
        </div>
      )}
    </div>
  );
}