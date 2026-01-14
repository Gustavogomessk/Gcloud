// lib/api.ts
"use client";
import axios from "axios";

const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export const api = axios.create({
  baseURL: BASE_URL,
});

// Interceptor para adicionar token automaticamente
api.interceptors.request.use((config) => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Funções de API centralizadas
export const apiService = {
  async getFiles(folderId?: string) {
    const url = folderId ? `/files?folderId=${folderId}` : "/files";
    const res = await api.get(url);
    return res.data;
  },

  async getFileActivities(fileId: string) {
    const res = await api.get(`/files/${fileId}/activities`);
    return Array.isArray(res.data) ? res.data : [];
  },

  async uploadFile(file: File, folderId?: string) {
    const formData = new FormData();
    formData.append("file", file);
    if (folderId) formData.append("folderId", folderId);

    await api.post("/files/upload", formData);
  },

  async createFolder(name: string, parentId?: string) {
    await api.post("/files/folders", { name, parentId: parentId || null });
  },

  async deleteFolder(folderId: string) {
    return api.delete(`/files/folders/${folderId}`);
  },

  async deleteFile(fileId: string) {
    return api.delete(`/files/${fileId}`);
  },

  async downloadFile(fileId: string) {
    const res = await api.get(`/files/${fileId}/download`, { responseType: "blob" });
    return res.data;
  },
};
