"use client";

import { useEffect, useState, useRef } from "react";
import { 
  UsersIcon, 
  PlusIcon, 
  UserPlusIcon, 
  MoreVerticalIcon,
  ShieldIcon,
  SearchIcon,
  XIcon,
  FileIcon,
  FolderIcon,
  DownloadIcon,
  Trash2Icon,
  UploadIcon,
  FolderPlusIcon
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/modal";
import { Label } from "@/components/ui/label";
import { AuthImage } from "@/components/auth-image";
import { AuthVideo } from "@/components/auth-video";

type Group = {
  id: string;
  name: string;
  description: string;
  _count: { members: number };
};

type Member = {
  id: string;
  role: string;
  permission: string;
  user: { name: string; email: string };
};

type GroupFile = {
  id: string;
  fileName: string;
  originalName: string;
  size: number;
  mimeType: string;
  createdAt: string;
  user: { name: string; email: string };
};

type GroupFolder = {
  id: string;
  name: string;
};

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [groupFiles, setGroupFiles] = useState<GroupFile[]>([]);
  const [groupFolders, setGroupFolders] = useState<GroupFolder[]>([]);
  const [currentGroupFolder, setCurrentGroupFolder] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ role?: string }>({});
  const [canDeleteGroups, setCanDeleteGroups] = useState<Record<string, boolean>>({});
  const [canInvite, setCanInvite] = useState(false);
  const [currentUserMember, setCurrentUserMember] = useState<Member | null>(null);
  
  // Modals
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDescription, setNewGroupDescription] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePermission, setInvitePermission] = useState<"READ_ONLY" | "MODIFY">("READ_ONLY");
  const [isGroupFolderModalOpen, setIsGroupFolderModalOpen] = useState(false);
  const [newGroupFolderName, setNewGroupFolderName] = useState("");
  const groupFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    loadGroups();
  }, []);

  useEffect(() => {
    if (selectedGroup) {
      loadGroupData(selectedGroup.id);
    }
  }, [selectedGroup]);

  async function loadGroups() {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch("http://localhost:3001/groups", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      setGroups(data);
      
      // Verificar permissões de delete para todos os grupos em paralelo
      const permissions: Record<string, boolean> = {};
      const permissionChecks = data.map(async (group: Group) => {
        const canDelete = await checkDeletePermission(group.id);
        return { id: group.id, canDelete };
      });
      
      const results = await Promise.all(permissionChecks);
      results.forEach(({ id, canDelete }) => {
        permissions[id] = canDelete;
      });
      setCanDeleteGroups(permissions);
    } catch (err) {
      console.error("Groups load failed", err);
    } finally {
      setLoading(false);
    }
  }

  async function loadGroupData(groupId: string, folderId?: string) {
    const token = localStorage.getItem("token");
    const userId = JSON.parse(localStorage.getItem("user") || "{}").id;
    try {
      const filesUrl = folderId 
        ? `http://localhost:3001/groups/${groupId}/files?folderId=${folderId}`
        : `http://localhost:3001/groups/${groupId}/files`;
      
      const [membersRes, filesRes, isOwnerRes, canInviteRes] = await Promise.all([
        fetch(`http://localhost:3001/groups/${groupId}/members`, {
          headers: { Authorization: "Bearer " + token },
        }).catch(() => null),
        fetch(filesUrl, {
          headers: { Authorization: "Bearer " + token },
        }),
        fetch(`http://localhost:3001/groups/${groupId}/is-owner`, {
          headers: { Authorization: "Bearer " + token },
        }),
        fetch(`http://localhost:3001/groups/${groupId}/can-invite`, {
          headers: { Authorization: "Bearer " + token },
        }),
      ]);

      if (membersRes?.ok) {
        const membersData = await membersRes.json();
        const membersList = Array.isArray(membersData) ? membersData : [];
        setMembers(membersList);
        
        // Encontrar o membro atual
        const currentMember = membersList.find((m: Member) => m.user.email === JSON.parse(localStorage.getItem("user") || "{}").email);
        setCurrentUserMember(currentMember || null);
      } else {
        setMembers([]);
        setCurrentUserMember(null);
      }

      const filesData = await filesRes.json();
      setGroupFiles(Array.isArray(filesData.files) ? filesData.files : []);
      setGroupFolders(Array.isArray(filesData.folders) ? filesData.folders : []);

      if (isOwnerRes?.ok) {
        const isOwnerData = await isOwnerRes.json();
        setCanDeleteGroups(prev => ({ ...prev, [groupId]: isOwnerData.isOwner || false }));
      }

      if (canInviteRes?.ok) {
        const canInviteData = await canInviteRes.json();
        setCanInvite(canInviteData.canInvite || false);
      }
    } catch (err) {
      console.error("Group data load failed", err);
      setMembers([]);
      setGroupFiles([]);
      setCanInvite(false);
    }
  }

  async function checkDeletePermission(groupId: string) {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/groups/${groupId}/is-owner`, {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      return data.isOwner || user.role === "ADMIN";
    } catch {
      return false;
    }
  }

  async function deleteGroup(groupId: string) {
    if (!confirm("Tem certeza que deseja excluir este grupo? Esta ação não pode ser desfeita.")) return;
    
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/groups/${groupId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });

      if (res.ok) {
        if (selectedGroup?.id === groupId) {
          setSelectedGroup(null);
        }
        loadGroups();
      } else {
        const data = await res.json();
        alert(data.message || "Erro ao excluir grupo");
      }
    } catch (err) {
      alert("Erro ao excluir grupo");
    }
  }

  async function createGroup() {
    if (!newGroupName.trim()) return;

    const token = localStorage.getItem("token");
    try {
      await fetch("http://localhost:3001/groups", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: "Bearer " + token 
        },
        body: JSON.stringify({ name: newGroupName, description: newGroupDescription }),
      });
      setIsGroupModalOpen(false);
      setNewGroupName("");
      setNewGroupDescription("");
      loadGroups();
    } catch (err: any) {
      alert(err.message || "Erro ao criar grupo. Apenas administradores podem criar grupos corporativos.");
    }
  }

  async function inviteMember() {
    if (!inviteEmail.trim() || !selectedGroup) return;

    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/groups/${selectedGroup.id}/members`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: "Bearer " + token 
        },
        body: JSON.stringify({ email: inviteEmail, permission: invitePermission }),
      });

      if (res.ok) {
        setIsInviteModalOpen(false);
        setInviteEmail("");
        setInvitePermission("READ_ONLY");
        loadGroupData(selectedGroup.id);
      } else {
        const data = await res.json();
        alert(data.message || "Erro ao adicionar membro");
      }
    } catch (err) {
      alert("Erro ao convidar membro");
    }
  }

  async function removeMember(memberId: string) {
    if (!selectedGroup || !confirm("Tem certeza que deseja remover este membro do grupo?")) return;

    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/groups/${selectedGroup.id}/members/${memberId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });

      if (res.ok) {
        loadGroupData(selectedGroup.id);
      } else {
        const data = await res.json();
        alert(data.message || "Erro ao remover membro");
      }
    } catch (err) {
      alert("Erro ao remover membro");
    }
  }

  async function updatePermission(memberId: string, permission: "READ_ONLY" | "MODIFY") {
    if (!selectedGroup) return;

    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/groups/${selectedGroup.id}/members/${memberId}/permission`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          Authorization: "Bearer " + token 
        },
        body: JSON.stringify({ permission }),
      });

      if (res.ok) {
        loadGroupData(selectedGroup.id);
      } else {
        const data = await res.json();
        alert(data.message || "Erro ao atualizar permissão");
      }
    } catch (err) {
      alert("Erro ao atualizar permissão");
    }
  }

  async function handleGroupUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedGroup) return;

    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", file);
    if (currentGroupFolder) {
      formData.append("folderId", currentGroupFolder);
    }

    try {
      await fetch("http://localhost:3001/files/upload", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: formData,
      });
      loadGroupData(selectedGroup.id, currentGroupFolder || undefined);
    } catch (err) {
      console.error("Upload failed", err);
      alert("Erro ao fazer upload");
    } finally {
      if (groupFileInputRef.current) groupFileInputRef.current.value = "";
    }
  }

  async function createGroupFolder() {
    if (!newGroupFolderName.trim() || !selectedGroup) return;

    const token = localStorage.getItem("token");
    try {
      await fetch("http://localhost:3001/files/folders", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: "Bearer " + token 
        },
        body: JSON.stringify({ 
          name: newGroupFolderName, 
          groupId: selectedGroup.id,
          parentId: currentGroupFolder || null
        }),
      });
      setIsGroupFolderModalOpen(false);
      setNewGroupFolderName("");
      loadGroupData(selectedGroup.id);
    } catch (err) {
      console.error("Folder creation failed", err);
      alert("Erro ao criar pasta");
    }
  }

  async function deleteGroupFolder(folderId: string) {
    if (!confirm("Tem certeza que deseja excluir esta pasta? Arquivos e subpastas dentro dela também serão removidos.")) return;

    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/files/folders/${folderId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });

      if (res.ok) {
        loadGroupData(selectedGroup!.id);
      } else {
        const data = await res.json();
        alert(data.message || "Erro ao excluir pasta");
      }
    } catch (err) {
      alert("Erro ao excluir pasta");
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="p-8 h-full flex flex-col bg-background">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-4xl font-black text-primary tracking-tighter">Grupos</h1>
          <p className="text-muted-foreground mt-2 font-medium">Gerencie equipes e compartilhamento de arquivos com segurança.</p>
        </div>
        {user.role === "ADMIN" && (
          <Button className="h-12 px-6 bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl font-bold shadow-xl shadow-primary/20" onClick={() => setIsGroupModalOpen(true)}>
            <PlusIcon className="w-5 h-5 mr-2" /> Novo Grupo
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 flex-1 overflow-hidden">
        <div className="lg:col-span-1 space-y-4 overflow-y-auto pr-4">
          {groups.map((group) => (
            <Card 
              key={group.id} 
              className={cn(
                "cursor-pointer hover:border-primary/40 transition-all duration-300 rounded-2xl border-2 relative group",
                selectedGroup?.id === group.id 
                  ? "border-primary bg-primary/5 shadow-lg shadow-primary/5" 
                  : "border-transparent bg-secondary/30"
              )}
              onClick={() => {
                setSelectedGroup(group);
                setCurrentGroupFolder(null);
              }}
            >
              <CardHeader className="p-5">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-lg font-bold text-primary">{group.name}</CardTitle>
                    <CardDescription className="line-clamp-1 font-medium">{group.description}</CardDescription>
                    <div className="flex items-center gap-3 mt-4">
                      <div className="flex items-center gap-1.5 px-3 py-1 bg-primary/10 rounded-full">
                        <UsersIcon className="w-3.5 h-3.5 text-primary" />
                        <span className="text-[10px] font-black text-primary uppercase tracking-wider">{group._count.members} Membros</span>
                      </div>
                    </div>
                  </div>
                  {(canDeleteGroups[group.id] || user.role === "ADMIN") && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full text-red-500 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteGroup(group.id);
                      }}
                    >
                      <Trash2Icon className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardHeader>
            </Card>
          ))}
          
          {groups.length === 0 && !loading && (
            <div className="text-center py-20 bg-secondary/20 rounded-3xl border-2 border-dashed border-primary/10">
              <UsersIcon className="w-12 h-12 text-primary/10 mx-auto mb-4" />
              <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Nenhum grupo ativo</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 flex flex-col gap-6">
          {selectedGroup ? (
            <>
              <Card className="border-none bg-card shadow-2xl rounded-[2.5rem] overflow-hidden">
                <CardHeader className="p-8 border-b border-primary/5 bg-primary/5 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl font-black text-primary tracking-tighter">{selectedGroup.name}</CardTitle>
                    <CardDescription className="font-medium text-muted-foreground mt-1">{selectedGroup.description}</CardDescription>
                  </div>
                  {canInvite && (
                    <Button variant="outline" size="sm" onClick={() => setIsInviteModalOpen(true)} className="h-10 rounded-xl border-primary/20 text-primary font-bold hover:bg-primary/10">
                      <UserPlusIcon className="w-4.5 h-4.5 mr-2" /> Convidar Membro
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left bg-muted/30">
                          <th className="p-6 font-black text-primary uppercase tracking-widest text-[10px]">Membro da Equipe</th>
                          <th className="p-6 font-black text-primary uppercase tracking-widest text-[10px]">Papel</th>
                          <th className="p-6 font-black text-primary uppercase tracking-widest text-[10px]">Permissão</th>
                          {canInvite && (
                            <th className="p-6 font-black text-primary uppercase tracking-widest text-[10px] text-right">Ações</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-primary/5">
                        {members.map((member) => (
                          <tr key={member.id} className="hover:bg-primary/[0.02] transition-colors">
                            <td className="p-6">
                              <div className="font-bold text-foreground">{member.user.name || "Sem Nome"}</div>
                              <div className="text-xs text-muted-foreground font-medium">{member.user.email}</div>
                            </td>
                            <td className="p-6">
                              <span className={cn(
                                "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                                member.role === "OWNER" ? "bg-amber-100 text-amber-700" : 
                                member.role === "ADMIN" ? "bg-purple-100 text-purple-700" : 
                                "bg-primary/10 text-primary"
                              )}>
                                {member.role}
                              </span>
                            </td>
                            <td className="p-6">
                              {member.role !== "OWNER" ? (
                                canInvite ? (
                                  <select
                                    value={member.permission}
                                    onChange={(e) => updatePermission(member.id, e.target.value as "READ_ONLY" | "MODIFY")}
                                    className={cn(
                                      "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border-0 cursor-pointer",
                                      member.permission === "MODIFY" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
                                    )}
                                  >
                                    <option value="READ_ONLY">Apenas Leitura</option>
                                    <option value="MODIFY">Modificar</option>
                                  </select>
                                ) : (
                                  <span className={cn(
                                    "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                                    member.permission === "MODIFY" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
                                  )}>
                                    {member.permission === "MODIFY" ? "Modificar" : "Apenas Leitura"}
                                  </span>
                                )
                              ) : (
                                <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-amber-100 text-amber-700">
                                  Total
                                </span>
                              )}
                            </td>
                            {canInvite && (
                              <td className="p-6 text-right">
                                {member.role !== "OWNER" && (
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-9 w-9 rounded-full hover:bg-red-500/10 text-red-500"
                                    onClick={() => removeMember(member.id)}
                                  >
                                    <Trash2Icon className="w-4 h-4" />
                                  </Button>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* Arquivos do Grupo */}
              <Card className="border-none bg-card shadow-2xl rounded-[2.5rem] overflow-hidden">
                <CardHeader className="p-8 border-b border-primary/5 bg-primary/5">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-2xl font-black text-primary tracking-tighter flex items-center gap-3">
                        <FileIcon className="w-6 h-6" /> Arquivos Compartilhados
                      </CardTitle>
                      <CardDescription className="font-medium text-muted-foreground mt-1">Todos os arquivos dos membros deste grupo</CardDescription>
                    </div>
                    {currentUserMember && (currentUserMember.permission === "MODIFY" || currentUserMember.role === "ADMIN" || currentUserMember.role === "OWNER") && (
                      <div className="flex gap-3">
                        <Button variant="outline" size="sm" onClick={() => setIsGroupFolderModalOpen(true)} className="h-10 rounded-xl border-primary/20 text-primary font-bold hover:bg-primary/10">
                          <FolderPlusIcon className="w-4 h-4 mr-2" /> Nova Pasta
                        </Button>
                        <Button size="sm" onClick={() => groupFileInputRef.current?.click()} className="h-10 bg-primary rounded-xl font-bold shadow-lg shadow-primary/20">
                          <UploadIcon className="w-4 h-4 mr-2" /> Upload
                        </Button>
                        <input 
                          type="file" 
                          ref={groupFileInputRef} 
                          className="hidden" 
                          onChange={handleGroupUpload} 
                        />
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-8">
                  {currentGroupFolder && (
                    <div className="mb-6 flex items-center gap-3">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => {
                          setCurrentGroupFolder(null);
                          loadGroupData(selectedGroup!.id);
                        }}
                        className="text-primary font-bold"
                      >
                        ← Voltar
                      </Button>
                    </div>
                  )}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {groupFolders.map((folder) => (
                      <div key={folder.id} className="group cursor-pointer">
                        <Card className="border-2 border-transparent hover:border-primary/20 transition-all rounded-2xl overflow-hidden">
                          <CardContent className="p-0">
                            <div className="aspect-square bg-muted flex items-center justify-center overflow-hidden">
                              <FolderIcon className="w-12 h-12 text-primary/60" />
                            </div>
                            <div className="p-4">
                              <div className="flex items-center justify-between">
                                <p className="text-xs font-bold truncate mb-1 flex-1">{folder.name}</p>
                                {currentUserMember && (currentUserMember.permission === "MODIFY" || currentUserMember.role === "ADMIN" || currentUserMember.role === "OWNER") && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteGroupFolder(folder.id);
                                    }}
                                    className="ml-2 text-red-500 hover:text-red-700"
                                  >
                                    <Trash2Icon className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                              <button
                                onClick={() => {
                                  setCurrentGroupFolder(folder.id);
                                  loadGroupData(selectedGroup!.id, folder.id);
                                }}
                                className="text-[10px] text-primary font-black uppercase mt-1 hover:underline"
                              >
                                Abrir pasta
                              </button>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    ))}
                    {groupFiles.map((file) => (
                      <div key={file.id} className="group cursor-pointer">
                        <Card className="border-2 border-transparent hover:border-primary/20 transition-all rounded-2xl overflow-hidden">
                          <CardContent className="p-0">
                            <div className="aspect-square bg-muted flex items-center justify-center overflow-hidden">
                              {file.mimeType?.startsWith("image/") ? (
                                <AuthImage fileId={file.id} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <FileIcon className="w-12 h-12 text-primary/40" />
                              )}
                            </div>
                            <div className="p-4">
                              <p className="text-xs font-bold truncate mb-1">{file.originalName}</p>
                              <p className="text-[10px] text-muted-foreground font-medium">{file.user.name || file.user.email}</p>
                              <p className="text-[10px] text-primary font-black uppercase mt-1">{formatSize(file.size)}</p>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    ))}
                    {groupFiles.length === 0 && groupFolders.length === 0 && (
                      <div className="col-span-full text-center py-12 text-muted-foreground">
                        <FolderIcon className="w-12 h-12 mx-auto mb-4 text-primary/20" />
                        <p className="font-bold uppercase tracking-widest text-sm">Nenhum arquivo compartilhado ainda</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <div className="h-full border-4 border-dashed border-primary/5 rounded-[2.5rem] flex flex-col items-center justify-center text-muted-foreground space-y-6">
              <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center">
                <ShieldIcon className="w-10 h-10 text-primary/20" />
              </div>
              <p className="font-black uppercase tracking-[0.2em] text-sm">Selecione um grupo para gerenciar</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal Novo Grupo */}
      <Modal 
        isOpen={isGroupModalOpen} 
        onClose={() => setIsGroupModalOpen(false)}
        title="Criar Novo Grupo"
        description="Organize sua equipe e compartilhe arquivos corporativos."
      >
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="groupName" className="text-xs font-black uppercase tracking-widest text-primary">Nome do Grupo</Label>
            <Input 
              id="groupName"
              placeholder="Ex: Equipe de Marketing"
              className="h-12 rounded-xl border-primary/10"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="groupDesc" className="text-xs font-black uppercase tracking-widest text-primary">Descrição (Opcional)</Label>
            <Input 
              id="groupDesc"
              placeholder="Ex: Grupo para arquivos de campanhas 2024"
              className="h-12 rounded-xl border-primary/10"
              value={newGroupDescription}
              onChange={(e) => setNewGroupDescription(e.target.value)}
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold" onClick={() => setIsGroupModalOpen(false)}>Cancelar</Button>
            <Button className="flex-1 h-12 bg-primary rounded-xl font-bold shadow-lg shadow-primary/20" onClick={createGroup}>Criar Grupo</Button>
          </div>
        </div>
      </Modal>

      {/* Modal Convidar Membro */}
      <Modal 
        isOpen={isInviteModalOpen} 
        onClose={() => setIsInviteModalOpen(false)}
        title="Convidar Novo Membro"
        description="Adicione um membro ao grupo pelo email e defina suas permissões."
      >
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="inviteEmail" className="text-xs font-black uppercase tracking-widest text-primary">Email do Membro</Label>
            <Input 
              id="inviteEmail"
              type="email"
              placeholder="membro@empresa.com"
              className="h-12 rounded-xl border-primary/10"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="invitePermission" className="text-xs font-black uppercase tracking-widest text-primary">Permissão</Label>
            <select
              id="invitePermission"
              value={invitePermission}
              onChange={(e) => setInvitePermission(e.target.value as "READ_ONLY" | "MODIFY")}
              className="w-full h-12 rounded-xl border border-primary/10 bg-background px-4 font-medium"
            >
              <option value="READ_ONLY">Apenas Leitura - Pode visualizar arquivos</option>
              <option value="MODIFY">Modificar - Pode adicionar e modificar arquivos</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold" onClick={() => setIsInviteModalOpen(false)}>Cancelar</Button>
            <Button className="flex-1 h-12 bg-primary rounded-xl font-bold shadow-lg shadow-primary/20" onClick={inviteMember}>Convidar</Button>
          </div>
        </div>
      </Modal>

      {/* Modal Nova Pasta no Grupo */}
      <Modal 
        isOpen={isGroupFolderModalOpen} 
        onClose={() => setIsGroupFolderModalOpen(false)}
        title="Nova Pasta no Grupo"
        description="Crie uma pasta para organizar os arquivos compartilhados do grupo."
      >
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="groupFolderName" className="text-xs font-black uppercase tracking-widest text-primary">Nome da Pasta</Label>
            <Input 
              id="groupFolderName"
              placeholder="Ex: Documentos da Equipe"
              className="h-12 rounded-xl border-primary/10"
              value={newGroupFolderName}
              onChange={(e) => setNewGroupFolderName(e.target.value)}
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && createGroupFolder()}
            />
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold" onClick={() => setIsGroupFolderModalOpen(false)}>Cancelar</Button>
            <Button className="flex-1 h-12 bg-primary rounded-xl font-bold shadow-lg shadow-primary/20" onClick={createGroupFolder}>Criar Pasta</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
