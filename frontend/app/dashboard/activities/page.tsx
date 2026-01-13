"use client";

import { useEffect, useState } from "react";
import {
  ActivityIcon,
  UploadIcon,
  Trash2Icon,
  FileEditIcon,
  FolderIcon,
  ClockIcon
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Activity = {
  id: string;
  type: string;
  description: string;
  createdAt: string;
  file?: { originalName: string };
};

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadActivities();
  }, []);

  async function loadActivities() {
    const token = localStorage.getItem("token");

    try {
      const res = await fetch("http://localhost:3001/files/activities", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        }, credentials: "include"
      });
      const data = await res.json();
      if (!res.ok) {
        console.error("Erro ao carregar atividades:", data);
        return; // NÃO seta activities
      }

      if (Array.isArray(data)) {
        setActivities(data);
      } else {
        setActivities([]); // para evitar quebrar a UI
      }
      setActivities(data);
    } catch (err) {
      console.error("Activities load failed", err);
    } finally {
      setLoading(false);
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case "UPLOAD": return <UploadIcon className="w-4 h-4 text-green-500" />;
      case "DELETE": return <Trash2Icon className="w-4 h-4 text-red-500" />;
      case "RENAME": return <FileEditIcon className="w-4 h-4 text-blue-500" />;
      default: return <ActivityIcon className="w-4 h-4 text-muted-foreground" />;
    }
  };


  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Atividades</h1>
        <p className="text-muted-foreground mt-2">Histórico de ações nos seus arquivos.</p>
      </div>

      <div className="space-y-4">

        {activities.map((activity) => (
          <Card key={activity.id}>
            <CardContent className="p-4 flex items-start gap-4">
              <div className="mt-1 p-2 rounded-full bg-muted">
                {getIcon(activity.type)}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <p className="text-sm font-medium">{activity.description}</p>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <ClockIcon className="w-3 h-3" />
                    {new Date(activity.createdAt).toLocaleString()}
                  </div>
                </div>
                {activity.file && (
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <FolderIcon className="w-3 h-3" />
                    {activity.file.originalName}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {activities.length === 0 && !loading && (
          <div className="text-center py-20 border-2 border-dashed rounded-xl text-muted-foreground">
            Nenhuma atividade registrada ainda.
          </div>
        )}
      </div>
    </div>
  );
}

