"use client";

import { useEffect, useState, useRef } from "react";
import {
  FileIcon,
  FolderIcon,
  UploadIcon,
  PlusIcon,
  Trash2Icon,
  DownloadIcon,
  SearchIcon,
  ChevronRightIcon,
  XIcon,
  InfoIcon,
  HistoryIcon,
  ClockIcon,
  FolderPlusIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { AuthImage } from "@/components/auth-image";
import { AuthVideo } from "@/components/auth-video";
import { Modal } from "@/components/ui/modal";
import { useDialog } from "@/components/DialogProvider";
import { Label } from "@/components/ui/label";

type FileItem = {
  id: string;
  fileName: string;
  originalName: string;
  size: number;
  mimeType: string;
  createdAt: string;
};

type FolderItem = {
  id: string;
  name: string;
};

type Activity = {
  id: string;
  type: string;
  description: string;
  createdAt: string;
};

export default function DashboardPage() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [currentFolder, setCurrentFolder] = useState<{ id: string, name: string } | null>(null);
  const [path, setPath] = useState<{ id: string, name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedItem, setSelectedItem] = useState<FileItem | null>(null);
  const [itemActivities, setItemActivities] = useState<Activity[]>([]);
  const [showDetails, setShowDetails] = useState(false);
  // Modals
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [user, setUser] = useState<any>(null); // estado do usuário
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showDialog, showConfirm } = useDialog();

  useEffect(() => {
    loadContent();
  }, [currentFolder]);

  useEffect(() => {
    if (selectedItem) {
      loadItemActivities(selectedItem.id);
    }
  }, [selectedItem]);

  async function loadContent() {
    const token = localStorage.getItem("token");
    if (!token) return;

    setIsLoading(true);
    try {
      const url = currentFolder
        ? `http://localhost:3001/files?folderId=${currentFolder.id}`
        : "http://localhost:3001/files";

      const res = await fetch(url, {
        headers: { Authorization: "Bearer " + token },
      });

      const data = await res.json();
      setFiles(data.files || []);
      setFolders(data.folders || []);
    } catch (err) {
      console.error("Erro ao carregar conteúdo", err);
    } finally {
      setIsLoading(false);
    }
  }

  async function loadItemActivities(fileId: string) {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/files/${fileId}/activities`, {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      setItemActivities(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Activities load failed", err);
      setItemActivities([]);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", file);
    if (currentFolder) formData.append("folderId", currentFolder.id);

    setUploading(true);
    try {
      await fetch("http://localhost:3001/files/upload", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: formData,
      });
      loadContent();
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function createFolder() {
    if (!newFolderName.trim()) return;

    const token = localStorage.getItem("token");
    try {
      await fetch("http://localhost:3001/files/folders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token
        },
        body: JSON.stringify({ name: newFolderName, parentId: currentFolder?.id || null }),
      });
      setIsFolderModalOpen(false);
      setNewFolderName("");
      loadContent();
    } catch (err) {
      console.error("Folder creation failed", err);
    }
  }

  async function deleteFolder(folderId: string) {
    const confirmed = await showConfirm({ title: "Confirmar", description: "Tem certeza que deseja excluir esta pasta? Arquivos e subpastas dentro dela também serão removidos.", confirmText: "Excluir" });
    if (!confirmed) return;

    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/files/folders/${folderId}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });

      if (res.ok) {
        loadContent();
      } else {
        const data = await res.json();
        await showDialog({ title: "Erro", description: data.message || "Erro ao excluir pasta" });
      }
    } catch (err) {
      await showDialog({ title: "Erro", description: "Erro ao excluir pasta" });
    }
  }

  async function deleteFile(id: string) {
    const confirmed = await showConfirm({ title: "Confirmar", description: "Tem certeza que deseja excluir?", confirmText: "Excluir" });
    if (!confirmed) return;

    const token = localStorage.getItem("token");
    try {
      await fetch(`http://localhost:3001/files/${id}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });
      setSelectedItem(null);
      setShowDetails(false);
      loadContent();
    } catch (err) {
      console.error("Delete failed", err);
    }
  }

  async function downloadFile(file: FileItem) {
    const token = localStorage.getItem("token");
    const res = await fetch(`http://localhost:3001/files/${file.id}/download`, {
      headers: { Authorization: "Bearer " + token },
    });
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.originalName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const navigateToFolder = (folder: { id: string, name: string } | null) => {
    if (folder === null) {
      setCurrentFolder(null);
      setPath([]);
    } else {
      setCurrentFolder(folder);
      const existingIdx = path.findIndex(p => p.id === folder.id);
      if (existingIdx !== -1) {
        setPath(path.slice(0, existingIdx + 1));
      } else {
        setPath([...path, folder]);
      }
    }
    setSelectedItem(null);
    setShowDetails(false);
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const filteredFiles = files.filter(f => f.originalName.toLowerCase().includes(search.toLowerCase()));
  const filteredFolders = folders.filter(f => f.name.toLowerCase().includes(search.toLowerCase()));





  // Componente de preview de imagem otimizado
  function PreviewImage({ fileId, alt }: { fileId: string; alt: string }) {
    const [src, setSrc] = useState<string>("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }

      fetch(`http://localhost:3001/files/${fileId}/view`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => {
          if (!res.ok) throw new Error("Failed");
          return res.blob();
        })
        .then(blob => {
          const url = URL.createObjectURL(blob);
          setSrc(url);
          setLoading(false);
        })
        .catch(() => {
          setLoading(false);
        });

      return () => {
        if (src) URL.revokeObjectURL(src);
      };
    }, [fileId]);

    if (loading) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      );
    }

    if (!src) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <FileIcon className="w-16 h-16 text-primary/20" />
        </div>
      );
    }

    return (
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-contain p-4 rounded-2xl"
      />
    );
  }

  // Componente de preview de vídeo otimizado
  function PreviewVideo({ fileId }: { fileId: string }) {
    const [src, setSrc] = useState<string>("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }

      fetch(`http://localhost:3001/files/${fileId}/view`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => {
          if (!res.ok) throw new Error("Failed");
          return res.blob();
        })
        .then(blob => {
          const url = URL.createObjectURL(blob);
          setSrc(url);
          setLoading(false);
        })
        .catch(() => {
          setLoading(false);
        });

      return () => {
        if (src) URL.revokeObjectURL(src);
      };
    }, [fileId]);

    if (loading || !src) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      );
    }

    return (
      <video
        src={src}
        controls
        className="w-full h-full object-contain p-4 rounded-2xl"
      />
    );
  }

  return (
    <div className="flex h-full relative overflow-hidden bg-background">
      <div className={cn("flex-1 p-8 transition-all duration-500 ease-in-out", showDetails ? "pr-[420px]" : "pr-8")}>
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-10">
          <div>
            <h1 className="text-4xl font-black text-primary tracking-tighter">Meus Arquivos</h1>
            <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground bg-secondary/50 px-4 py-2 rounded-full w-fit backdrop-blur-sm border border-primary/5">
              <span className="cursor-pointer hover:text-primary transition-colors font-bold uppercase tracking-wider" onClick={() => navigateToFolder(null)}>Início</span>
              {path.map((p, i) => (
                <div key={p.id} className="flex items-center gap-2">
                  <ChevronRightIcon className="w-4 h-4 text-primary/30" />
                  <span
                    className="cursor-pointer hover:text-primary transition-colors font-bold uppercase tracking-wider max-w-[120px] truncate"
                    onClick={() => navigateToFolder(p)}
                  >
                    {p.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            <div className="relative flex-1 lg:flex-none">
              <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar em GCloud..."
                className="w-full lg:w-80 pl-11 h-12 border-primary/10 focus:border-primary/40 bg-card rounded-2xl transition-all shadow-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button variant="outline" className="h-12 px-6 border-primary/20 text-primary hover:bg-primary/5 rounded-2xl font-bold" onClick={() => setIsFolderModalOpen(true)}>
              <FolderPlusIcon className="w-5 h-5 mr-2" /> Nova Pasta
            </Button>
            <Button className="h-12 px-6 bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl font-bold shadow-xl shadow-primary/20" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              <UploadIcon className="w-5 h-5 mr-2" /> {uploading ? "Enviando..." : "Upload"}
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              onChange={handleUpload}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col justify-center items-center h-[60vh] gap-6">
            <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            <p className="text-primary font-black uppercase tracking-widest text-sm animate-pulse">Sincronizando GCloud...</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {filteredFolders.map((folder) => (
              <div
                key={folder.id}
                className="group cursor-pointer relative"
              >
                <Card className="border-none bg-secondary/40 hover:bg-secondary/70 transition-all shadow-none group-hover:shadow-xl group-hover:scale-[1.02] rounded-3xl duration-300">
                  <CardContent className="p-6 flex flex-col items-center gap-4">
                    <div
                      className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center transition-all group-hover:bg-primary/20 group-hover:rotate-6"
                      onClick={() => navigateToFolder(folder)}
                    >
                      <FolderIcon className="w-12 h-12 text-primary fill-primary/20" />
                    </div>
                    <div className="flex items-center gap-2 w-full">
                      <span
                        className="text-sm font-bold truncate flex-1 text-center group-hover:text-primary transition-colors"
                        onClick={() => navigateToFolder(folder)}
                      >
                        {folder.name}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteFolder(folder.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700 p-1"
                      >
                        <Trash2Icon className="w-4 h-4" />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}

            {filteredFiles.map((file) => (
              <div
                key={file.id}
                className={cn(
                  "group cursor-pointer transition-all duration-300",
                  selectedItem?.id === file.id ? "scale-95" : "hover:scale-[1.02]"
                )}
                onClick={() => {
                  setSelectedItem(file);
                  setShowDetails(true);
                }}
              >
                <Card className={cn(
                  "border-2 transition-all shadow-sm group-hover:shadow-xl rounded-3xl overflow-hidden",
                  selectedItem?.id === file.id ? "border-primary bg-primary/5 shadow-primary/10" : "border-transparent bg-card"
                )}>
                  <CardContent className="p-4 flex flex-col items-center gap-4">
                    <div className="w-full aspect-square rounded-2xl bg-muted flex items-center justify-center relative overflow-hidden border border-primary/5">
                      {file.mimeType?.startsWith("image/") ? (
                        <AuthImage
                          fileId={file.id}
                          alt=""
                          className="w-full h-full object-cover transition-transform group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <FileIcon className="w-12 h-12 text-primary/40" />
                          <span className="text-[10px] font-black text-primary/40 uppercase">{file.mimeType?.split('/')[1]}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-center w-full overflow-hidden">
                      <span className="text-sm font-bold truncate w-full text-center group-hover:text-primary transition-colors" title={file.originalName}>
                        {file.originalName}
                      </span>
                      <span className="text-[10px] uppercase tracking-widest font-black text-muted-foreground mt-2 bg-secondary px-2 py-0.5 rounded-full">
                        {formatSize(file.size)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}

            {filteredFiles.length === 0 && filteredFolders.length === 0 && (
              <div className="col-span-full py-40 text-center flex flex-col items-center justify-center">
                <div className="w-24 h-24 rounded-full bg-secondary flex items-center justify-center mb-6 animate-bounce duration-[2000ms] infinite">
                  <FolderIcon className="w-12 h-12 text-primary/20" />
                </div>
                <h3 className="text-2xl font-black text-primary tracking-tighter mb-2">Sua nuvem está limpa</h3>
                <p className="text-muted-foreground max-w-xs mx-auto font-medium">Esta pasta está vazia. Comece a guardar suas memórias agora!</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Detail Sidebar - PRÉ-VISUALIZAÇÃO COMPLETA */}
      <aside className={cn(
        "fixed right-0 top-0 h-screen w-[420px] bg-gradient-to-b from-card via-card to-card/95 backdrop-blur-xl border-l-2 border-primary/20 shadow-[-20px_0_60px_rgba(0,0,0,0.15)] transition-all duration-500 ease-in-out z-50 overflow-y-auto",
        showDetails ? "translate-x-0 opacity-100" : "translate-x-full opacity-0 pointer-events-none"
      )}>
        {selectedItem && (
          <div className="p-8 space-y-8">
            <div className="flex justify-between items-center sticky top-0 bg-card/80 backdrop-blur-md pb-4 border-b border-primary/5 -mt-2 pt-2 z-10">
              <h2 className="text-2xl font-black text-primary tracking-tighter flex items-center gap-3">
                <InfoIcon className="w-6 h-6 text-primary" /> Pré-visualização
              </h2>
              <Button variant="ghost" size="icon" onClick={() => { setShowDetails(false); setSelectedItem(null); }} className="rounded-full hover:bg-primary/10">
                <XIcon className="w-6 h-6 text-primary" />
              </Button>
            </div>

            <div className="space-y-8">
              {/* PRÉ-VISUALIZAÇÃO PRINCIPAL */}
              <div className="relative aspect-square bg-gradient-to-br from-muted via-muted/50 to-muted rounded-3xl flex items-center justify-center overflow-hidden border-4 border-primary/10 shadow-2xl shadow-primary/5">
                {selectedItem.mimeType?.startsWith("image/") ? (
                  <PreviewImage fileId={selectedItem.id} alt={selectedItem.originalName} />
                ) : selectedItem.mimeType?.startsWith("video/") ? (
                  <PreviewVideo fileId={selectedItem.id} />
                ) : (
                  <div className="flex flex-col items-center gap-6 p-8">
                    <div className="w-32 h-32 rounded-3xl bg-primary/10 flex items-center justify-center">
                      <FileIcon className="w-16 h-16 text-primary/40" />
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-black text-primary/60 uppercase tracking-widest mb-2">{selectedItem.mimeType?.split('/')[1] || 'ARQUIVO'}</p>
                      <p className="text-xs text-muted-foreground font-medium">Pré-visualização não disponível</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <h3 className="text-xl font-black leading-tight break-all text-primary">{selectedItem.originalName}</h3>
                <div className="flex flex-wrap gap-2">
                  <div className="px-4 py-1.5 bg-primary text-primary-foreground text-[10px] font-black rounded-full uppercase tracking-widest shadow-lg shadow-primary/20">
                    {selectedItem.mimeType}
                  </div>
                  <div className="px-4 py-1.5 bg-secondary text-primary text-[10px] font-black rounded-full uppercase tracking-widest border border-primary/5">
                    {formatSize(selectedItem.size)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Button className="h-12 bg-primary hover:bg-primary/90 rounded-2xl font-bold shadow-lg shadow-primary/20" onClick={() => downloadFile(selectedItem)}>
                  <DownloadIcon className="w-5 h-5 mr-2" /> Baixar
                </Button>
                <Button variant="destructive" className="h-12 rounded-2xl font-bold" onClick={() => deleteFile(selectedItem.id)}>
                  <Trash2Icon className="w-5 h-5 mr-2" /> Apagar
                </Button>
              </div>

              <div className="space-y-6 pt-10 border-t border-primary/5">
                <h3 className="text-xs font-black flex items-center gap-3 text-primary tracking-[0.2em] uppercase">
                  <HistoryIcon className="w-4 h-4" /> Atividades Recentes
                </h3>
                <div className="space-y-5">
                  {itemActivities.map((act) => (
                    <div key={act.id} className="flex gap-4 items-start group">
                      <div className="mt-1 p-2 rounded-2xl bg-secondary transition-colors group-hover:bg-primary/10">
                        <ClockIcon className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-bold text-foreground leading-snug">{act.description}</p>
                        <p className="text-[10px] text-muted-foreground mt-1.5 font-medium">{new Date(act.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                  {itemActivities.length === 0 && (
                    <div className="text-center py-6 bg-secondary/30 rounded-2xl border border-dashed border-primary/10">
                      <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest italic">Sem registros</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Modal Nova Pasta */}
      <Modal
        isOpen={isFolderModalOpen}
        onClose={() => setIsFolderModalOpen(false)}
        title="Nova Pasta"
        description="Crie uma nova pasta para organizar seus arquivos no GCloud."
      >
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="folderName" className="text-xs font-black uppercase tracking-widest text-primary">Nome da Pasta</Label>
            <Input
              id="folderName"
              placeholder="Ex: Fotos de Viagem"
              className="h-12 rounded-xl border-primary/10"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && createFolder()}
            />
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold" onClick={() => setIsFolderModalOpen(false)}>Cancelar</Button>
            <Button className="flex-1 h-12 bg-primary rounded-xl font-bold shadow-lg shadow-primary/20" onClick={createFolder}>Criar Pasta</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}