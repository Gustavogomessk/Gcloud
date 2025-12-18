"use client";

import { useEffect, useState } from "react";
import { 
  TrophyIcon, 
  ImageIcon, 
  FileIcon, 
  ZapIcon,
  CalendarIcon,
  ChevronRightIcon
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function RetrospectivePage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [stats, setStats] = useState({
    totalFiles: 0,
    totalPhotos: 0,
    mostActiveMonth: "Dezembro",
    totalSpaceUsed: 0,
    topPhotos: [] as any[]
  });
  const [showWrapped, setShowWrapped] = useState(false);

  useEffect(() => {
    // Simulando carregamento de dados da retrospectiva
    const loadStats = async () => {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:3001/files", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      const files = data.files || [];
      
      const photos = files.filter((f: any) => f.mimeType?.startsWith("image/"));
      const totalSize = files.reduce((acc: number, f: any) => acc + f.size, 0);

      setStats({
        totalFiles: files.length,
        totalPhotos: photos.length,
        mostActiveMonth: "Junho", // Mock
        totalSpaceUsed: totalSize,
        topPhotos: photos.slice(0, 5) // Mock das "melhores" fotos
      });
    };
    loadStats();
  }, [year]);

  if (showWrapped) {
    return (
      <div className="h-full bg-gradient-to-br from-purple-900 via-slate-900 to-black text-white p-8 flex flex-col items-center justify-center text-center animate-in fade-in duration-1000">
        <div className="space-y-12 max-w-lg">
          <div className="space-y-4">
            <h2 className="text-5xl font-black italic tracking-tighter">GCLOUD WRAPPED</h2>
            <p className="text-purple-300 font-bold">{year}</p>
          </div>

          <div className="space-y-8">
            <div className="animate-in slide-in-from-bottom duration-700 delay-300">
              <p className="text-xl text-slate-400">Você guardou memórias incríveis...</p>
              <h3 className="text-4xl font-bold mt-2">{stats.totalPhotos} fotos e vídeos</h3>
            </div>

            <div className="animate-in slide-in-from-bottom duration-700 delay-500">
              <p className="text-xl text-slate-400">No total, você subiu</p>
              <h3 className="text-4xl font-bold mt-2">{stats.totalFiles} novos arquivos</h3>
            </div>

            <div className="animate-in slide-in-from-bottom duration-700 delay-700">
              <p className="text-xl text-slate-400">Seu mês mais produtivo foi</p>
              <h3 className="text-4xl font-bold mt-2 text-purple-400">{stats.mostActiveMonth}</h3>
            </div>
          </div>

          <Button 
            className="mt-12 bg-white text-black hover:bg-slate-200 rounded-full px-8 py-6 text-lg font-bold"
            onClick={() => setShowWrapped(false)}
          >
            Voltar ao Cloud
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Retrospectiva {year}</h1>
          <p className="text-muted-foreground mt-2">Relembre seus momentos e conquistas do ano.</p>
        </div>
      </div>

      <Card className="bg-primary text-primary-foreground overflow-hidden relative">
        <div className="absolute right-0 top-0 p-8 opacity-10">
          <TrophyIcon className="w-32 h-32" />
        </div>
        <CardHeader>
          <CardTitle className="text-2xl">Pronto para o seu Wrapped?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p>Descubra quantas fotos você guardou, o quanto seu cloud cresceu e seus momentos mais ativos.</p>
          <Button variant="secondary" onClick={() => setShowWrapped(true)}>
            Ver minha retrospectiva <ChevronRightIcon className="w-4 h-4 ml-2" />
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center gap-4">
            <ImageIcon className="w-8 h-8 text-purple-500" />
            <div>
              <CardTitle>{stats.totalPhotos}</CardTitle>
              <p className="text-sm text-muted-foreground">Fotos e Vídeos este ano</p>
            </div>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center gap-4">
            <FileIcon className="w-8 h-8 text-blue-500" />
            <div>
              <CardTitle>{stats.totalFiles}</CardTitle>
              <p className="text-sm text-muted-foreground">Total de arquivos enviados</p>
            </div>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}

