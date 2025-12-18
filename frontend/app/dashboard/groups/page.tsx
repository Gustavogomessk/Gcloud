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
  const [user, setUser] = useState<{ role?: string; email?: string }>({});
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
    setLoading(true);

    try {
      const res = await fetch("http://localhost:3001/groups", {
        headers: { Authorization: "Bearer " + token },
      });

      if (!res.ok) throw new Error("Erro ao buscar grupos");

      const data = await res.json();
      const groupsList = Array.isArray(data) ? data : data.groups || [];
      setGroups(groupsList);

      const permissions: Record<string, boolean> = {};
      const permissionChecks = groupsList.map(async (group: Group) => {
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
        
        const currentMember = membersList.find((m: Member) => m.user.email === user.email);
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
    if (!confirm("Tem certeza que deseja excluir este grupo?")) return;
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/groups/${groupId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });
      if (res.ok) {
        if (selectedGroup?.id === groupId) setSelectedGroup(null);
        loadGroups();
      }
    } catch (err) { alert("Erro ao excluir grupo"); }
  }

  async function createGroup() {
    if (!newGroupName.trim()) return;
    const token = localStorage.getItem("token");
    try {
      await fetch("http://localhost:3001/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ name: newGroupName, description: newGroupDescription }),
      });
      setIsGroupModalOpen(false);
      setNewGroupName("");
      setNewGroupDescription("");
      loadGroups();
    } catch (err) { alert("Erro ao criar grupo"); }
  }

  async function inviteMember() {
    if (!inviteEmail.trim() || !selectedGroup) return;
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/groups/${selectedGroup.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ email: inviteEmail, permission: invitePermission }),
      });
      if (res.ok) {
        setIsInviteModalOpen(false);
        setInviteEmail("");
        loadGroupData(selectedGroup.id);
      } else {
        const data = await res.json();
        alert(data.message || "Erro ao adicionar membro");
      }
    } catch (err) { alert("Erro ao convidar membro"); }
  }

  async function removeMember(memberId: string) {
    if (!selectedGroup || !confirm("Remover membro?")) return;
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/groups/${selectedGroup.id}/members/${memberId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });
      if (res.ok) loadGroupData(selectedGroup.id);
    } catch (err) { alert("Erro ao remover membro"); }
  }

  async function updatePermission(memberId: string, permission: "READ_ONLY" | "MODIFY") {
    if (!selectedGroup) return;
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/groups/${selectedGroup.id}/members/${memberId}/permission`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ permission }),
      });
      if (res.ok) loadGroupData(selectedGroup.id);
    } catch (err) { alert("Erro ao atualizar permissão"); }
  }

  async function handleGroupUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedGroup) return;
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", file);
    if (currentGroupFolder) formData.append("folderId", currentGroupFolder);

    try {
      await fetch("http://localhost:3001/files/upload", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: formData,
      });
      loadGroupData(selectedGroup.id, currentGroupFolder || undefined);
    } catch (err) { alert("Erro no upload"); }
    if (groupFileInputRef.current) groupFileInputRef.current.value = "";
  }

  async function createGroupFolder() {
    if (!newGroupFolderName.trim() || !selectedGroup) return;
    const token = localStorage.getItem("token");
    try {
      await fetch("http://localhost:3001/files/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ 
          name: newGroupFolderName, 
          groupId: selectedGroup.id,
          parentId: currentGroupFolder || null
        }),
      });
      setIsGroupFolderModalOpen(false);
      setNewGroupFolderName("");
      loadGroupData(selectedGroup.id, currentGroupFolder || undefined);
    } catch (err) { alert("Erro ao criar pasta"); }
  }

  async function deleteGroupFolder(folderId: string) {
    if (!confirm("Excluir pasta?")) return;
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/files/folders/${folderId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });
      if (res.ok) loadGroupData(selectedGroup!.id, currentGroupFolder || undefined);
    } catch (err) { alert("Erro ao excluir pasta"); }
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
        {/* Lista de Grupos */}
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
                      variant="ghost" size="icon"
                      className="h-8 w-8 rounded-full text-red-500 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => { e.stopPropagation(); deleteGroup(group.id); }}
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

        {/* Detalhes do Grupo */}
        <div className="lg:col-span-2 flex flex-col gap-6 overflow-y-auto pr-2">
          {selectedGroup ? (
            <>
              {/* Membros */}
              <Card className="border-none bg-card shadow-2xl rounded-[2.5rem] overflow-hidden">
                <CardHeader className="p-8 border-b border-primary/5 bg-primary/5 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl font-black text-primary tracking-tighter">{selectedGroup.name}</CardTitle>
                    <CardDescription className="font-medium text-muted-foreground mt-1">Gestão de acessos da equipe</CardDescription>
                  </div>
                  {canInvite && (
                    <Button variant="outline" size="sm" onClick={() => setIsInviteModalOpen(true)} className="h-10 rounded-xl border-primary/20 text-primary font-bold hover:bg-primary/10">
                      <UserPlusIcon className="w-4.5 h-4.5 mr-2" /> Convidar
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="p-0">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left bg-muted/30">
                        <th className="p-6 font-black text-primary uppercase tracking-widest text-[10px]">Membro</th>
                        <th className="p-6 font-black text-primary uppercase tracking-widest text-[10px]">Papel</th>
                        <th className="p-6 font-black text-primary uppercase tracking-widest text-[10px]">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary/5">
                      {members.map((member) => (
                        <tr key={member.id} className="hover:bg-primary/[0.02]">
                          <td className="p-6">
                            <div className="font-bold">{member.user.name}</div>
                            <div className="text-xs text-muted-foreground">{member.user.email}</div>
                          </td>
                          <td className="p-6">
                            <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase bg-primary/10 text-primary">
                              {member.role}
                            </span>
                          </td>
                          <td className="p-6">
                             {canInvite && member.role !== "OWNER" && (
                                <Button variant="ghost" size="icon" className="text-red-500" onClick={() => removeMember(member.id)}>
                                  <Trash2Icon className="w-4 h-4" />
                                </Button>
                             )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>

              {/* Arquivos */}
              <Card className="border-none bg-card shadow-2xl rounded-[2.5rem] overflow-hidden">
                <CardHeader className="p-8 border-b border-primary/5 bg-primary/5">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-2xl font-black text-primary tracking-tighter flex items-center gap-3">
                      <FolderIcon className="w-6 h-6" /> Arquivos
                    </CardTitle>
                    {currentUserMember && (currentUserMember.permission === "MODIFY" || currentUserMember.role === "OWNER") && (
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setIsGroupFolderModalOpen(true)}>
                          <FolderPlusIcon className="w-4 h-4 mr-2" /> Pasta
                        </Button>
                        <Button size="sm" onClick={() => groupFileInputRef.current?.click()}>
                          <UploadIcon className="w-4 h-4 mr-2" /> Upload
                        </Button>
                        <input type="file" ref={groupFileInputRef} className="hidden" onChange={handleGroupUpload} />
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-8">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    {groupFolders.map(folder => (
                      <div key={folder.id} className="p-4 bg-secondary/20 rounded-2xl cursor-pointer hover:bg-secondary/40" onClick={() => { setCurrentGroupFolder(folder.id); loadGroupData(selectedGroup.id, folder.id); }}>
                        <FolderIcon className="w-8 h-8 text-primary mb-2" />
                        <p className="text-xs font-bold truncate">{folder.name}</p>
                      </div>
                    ))}
                    {groupFiles.map(file => (
                      <div key={file.id} className="p-4 bg-secondary/10 rounded-2xl border border-transparent hover:border-primary/20">
                        <FileIcon className="w-8 h-8 text-muted-foreground mb-2" />
                        <p className="text-xs font-bold truncate">{file.originalName}</p>
                        <p className="text-[10px] text-muted-foreground">{formatSize(file.size)}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <div className="h-full border-4 border-dashed border-primary/5 rounded-[2.5rem] flex flex-col items-center justify-center text-muted-foreground">
              <ShieldIcon className="w-12 h-12 mb-4 opacity-20" />
              <p className="font-black uppercase tracking-widest text-sm">Selecione um grupo</p>
            </div>
          )}
        </div>
      </div>

      {/* MODALS */}
      <Modal isOpen={isGroupModalOpen} onClose={() => setIsGroupModalOpen(false)} title="Criar Grupo">
        <div className="space-y-4">
          <Input placeholder="Nome" value={newGroupName} onChange={e => setNewGroupName(e.target.value)} />
          <Input placeholder="Descrição" value={newGroupDescription} onChange={e => setNewGroupDescription(e.target.value)} />
          <Button className="w-full" onClick={createGroup}>Criar</Button>
        </div>
      </Modal>

      <Modal isOpen={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)} title="Convidar Membro">
        <div className="space-y-4">
          <Input placeholder="E-mail" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
          <select className="w-full p-2 border rounded-xl" value={invitePermission} onChange={e => setInvitePermission(e.target.value as any)}>
            <option value="READ_ONLY">Leitura</option>
            <option value="MODIFY">Modificar</option>
          </select>
          <Button className="w-full" onClick={inviteMember}>Enviar Convite</Button>
        </div>
      </Modal>

      <Modal isOpen={isGroupFolderModalOpen} onClose={() => setIsGroupFolderModalOpen(false)} title="Nova Pasta">
        <div className="space-y-4">
          <Input placeholder="Nome da pasta" value={newGroupFolderName} onChange={e => setNewGroupFolderName(e.target.value)} />
          <Button className="w-full" onClick={createGroupFolder}>Criar Pasta</Button>
        </div>
      </Modal>
    </div>
  );
}