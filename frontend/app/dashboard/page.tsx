"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type FileItem = {
  fileName: string;
  originalName: string;
  size: number;
};

export default function DashboardPage() {
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<FileItem[]>([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }

    loadFiles();
  }, []);

  async function loadFiles() {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const res = await fetch("http://localhost:3000/files", {
        headers: {
          Authorization: "Bearer " + token,
        },
      });

      const data = await res.json();
      setFiles(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Erro ao carregar arquivos", err);
      setFiles([]);
    }
  }

  async function uploadFile() {
    if (!file) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("http://localhost:3000/files/upload", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
      },
      body: formData,
    });

    const data = await res.json();
    setMessage(JSON.stringify(data, null, 2));
    setFile(null);

    // 🔁 Recarrega lista após upload
    loadFiles();
  }

  return (
    <main className="min-h-screen p-8 bg-background">
      <Card className="max-w-xl mx-auto">
        <CardContent className="p-6 flex flex-col gap-4">
          <h1 className="text-xl font-semibold">Meu Cloud</h1>

          <Input
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />

          <Button onClick={uploadFile}>Enviar arquivo</Button>

          {message && (
            <pre className="text-xs bg-muted p-3 rounded">{message}</pre>
          )}

          <hr className="my-4" />

          <h2 className="text-lg font-medium">Meus arquivos</h2>

          {files.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum arquivo enviado ainda.
            </p>
          )}

          <ul className="flex flex-col gap-2">
            {files.map((f, i) => (
              <li
                key={i}
                className="flex justify-between items-center text-sm border p-2 rounded"
              >
                <span>{f.originalName}</span>
                <span className="text-muted-foreground">
                  {Math.round(f.size / 1024)} KB
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
