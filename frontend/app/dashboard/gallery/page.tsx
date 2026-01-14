"use client";

import { useEffect, useState } from "react";
import { 
  ImageIcon, 
  VideoIcon, 
  SearchIcon,
  DownloadIcon,
  Trash2Icon,
  Maximize2Icon,
  XIcon
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api-server";
import { useDialog } from "@/components/DialogProvider";
type FileItem = {
  id: string;
  fileName: string;
  originalName: string;
  size: number;
  mimeType: string;
  createdAt: string;
};

export default function GalleryPage() {
  const [items, setItems] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedItem, setSelectedItem] = useState<FileItem | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string>("");
  const { showDialog, showConfirm } = useDialog();

  useEffect(() => {
    loadGallery();
  }, []);

  useEffect(() => {
    if (selectedItem && showPreview) {
      loadPreview();
    }
    return () => {
      if (previewSrc) {
        URL.revokeObjectURL(previewSrc);
      }
    };
  }, [selectedItem, showPreview]);

  async function loadGallery() {
  const token = localStorage.getItem("token");

  try {
    const { data } = await api.get("/files", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const files = data.files || [];

    const galleryItems = files.filter((f: FileItem) =>
      f.mimeType?.startsWith("image/") || f.mimeType?.startsWith("video/")
    );

    setItems(galleryItems);
  } catch (err) {
    console.error("Gallery load failed", err);
  } finally {
    setLoading(false);
  }
}

async function loadPreview() {
  if (!selectedItem) return;

  const token = localStorage.getItem("token");

  try {
    const res = await api.get(`/files/${selectedItem.id}/view`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: "blob",
    });

    const url = URL.createObjectURL(res.data);
    setPreviewSrc(url);
  } catch (err) {
    console.error("Preview load failed", err);
  }
}

async function downloadFile(file: FileItem) {
  const token = localStorage.getItem("token");

  const res = await api.get(`/files/${file.id}/download`, {
    headers: { Authorization: `Bearer ${token}` },
    responseType: "blob",
  });

  const url = window.URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.originalName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function deleteFile(id: string) {
  const confirmed = await showConfirm({ title: "Confirmar", description: "Tem certeza que deseja excluir este arquivo?", confirmText: "Excluir" });
  if (!confirmed) return;

  const token = localStorage.getItem("token");

  try {
    await api.delete(`/files/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    loadGallery();

    if (selectedItem?.id === id) {
      setShowPreview(false);
      setSelectedItem(null);
    }
  } catch (err: any) {
    console.error("Delete failed", err);
    await showDialog({ title: 'Erro', description: err?.message || 'Erro ao excluir arquivo' });
  }
}


  const filteredItems = items.filter(i => i.originalName.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-8 relative">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-black text-primary tracking-tighter">Galeria</h1>
          <p className="text-muted-foreground mt-2 font-medium">Suas fotos e vídeos sincronizados.</p>
        </div>

        <div className="relative w-80">
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar na galeria..." 
            className="pl-11 h-12 rounded-2xl border-primary/10" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-40">
          <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
          {filteredItems.map((item) => (
            <div 
              key={item.id} 
              className="group cursor-pointer"
              onClick={() => {
                setSelectedItem(item);
                setShowPreview(true);
              }}
            >
              <Card className="border-none bg-secondary/30 hover:bg-secondary/50 transition-all rounded-3xl overflow-hidden shadow-sm hover:shadow-xl aspect-square">
                <CardContent className="p-0 h-full relative">
                  {item.mimeType.startsWith("image/") ? (
                    <ImageThumbnail fileId={item.id} />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                      <VideoIcon className="w-16 h-16 text-primary/40" />
                    </div>
                  )}
                  
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <Button 
                      variant="secondary" 
                      size="icon" 
                      className="h-10 w-10 rounded-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedItem(item);
                        setShowPreview(true);
                      }}
                    >
                      <Maximize2Icon className="h-5 w-5" />
                    </Button>
                    <Button 
                      variant="secondary" 
                      size="icon" 
                      className="h-10 w-10 rounded-full text-red-500 hover:bg-red-500/20"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteFile(item.id);
                      }}
                    >
                      <Trash2Icon className="h-5 w-5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}

          {filteredItems.length === 0 && (
            <div className="col-span-full py-40 text-center">
              <ImageIcon className="w-20 h-20 text-primary/20 mx-auto mb-4" />
              <p className="text-muted-foreground font-bold uppercase tracking-widest">Nenhuma foto ou vídeo encontrado</p>
            </div>
          )}
        </div>
      )}

      {/* Modal de Pré-visualização */}
      {showPreview && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-6xl max-h-[90vh] bg-card rounded-3xl overflow-hidden shadow-2xl">
            <div className="absolute top-4 right-4 z-10 flex gap-2">
              <Button 
                variant="secondary" 
                size="icon" 
                className="h-10 w-10 rounded-full"
                onClick={() => downloadFile(selectedItem)}
              >
                <DownloadIcon className="h-5 w-5" />
              </Button>
              <Button 
                variant="secondary" 
                size="icon" 
                className="h-10 w-10 rounded-full"
                onClick={() => {
                  setShowPreview(false);
                  setSelectedItem(null);
                  if (previewSrc) {
                    URL.revokeObjectURL(previewSrc);
                    setPreviewSrc("");
                  }
                }}
              >
                <XIcon className="h-5 w-5" />
              </Button>
            </div>
            
            <div className="p-8">
              {previewSrc && selectedItem.mimeType.startsWith("image/") ? (
                <img src={previewSrc} alt={selectedItem.originalName} className="w-full h-auto max-h-[70vh] object-contain rounded-2xl mx-auto" />
              ) : previewSrc && selectedItem.mimeType.startsWith("video/") ? (
                <video src={previewSrc} controls className="w-full h-auto max-h-[70vh] rounded-2xl mx-auto" />
              ) : (
                <div className="w-full h-[70vh] flex items-center justify-center bg-muted rounded-2xl">
                  <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                </div>
              )}
              <div className="mt-6 text-center">
                <p className="text-lg font-bold text-primary">{selectedItem.originalName}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Componente simples para thumbnail
function ImageThumbnail({ fileId }: { fileId: string }) {
  const [src, setSrc] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch(`http://localhost:3001/files/${fileId}/view`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.ok ? res.blob() : null)
      .then(blob => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          setSrc(url);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));

    return () => {
      if (src) URL.revokeObjectURL(src);
    };
  }, [fileId]);

  if (loading) {
    return <div className="w-full h-full bg-muted animate-pulse" />;
  }

  if (!src) {
    return <div className="w-full h-full bg-muted flex items-center justify-center">
      <ImageIcon className="w-12 h-12 text-primary/20" />
    </div>;
  }

  return <img src={src} alt="" className="w-full h-full object-cover" />;
}
