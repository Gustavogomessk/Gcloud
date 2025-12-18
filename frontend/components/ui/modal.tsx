"use client";

import { useState } from "react";
import { XIcon, FolderPlusIcon, UsersIcon } from "lucide-react";
import { Button } from "./button";
import { Input } from "./input";
import { Label } from "./label";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, description, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-md rounded-2xl shadow-2xl border border-primary/10 overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-primary/5 flex justify-between items-center bg-primary/5">
          <div>
            <h3 className="text-xl font-bold text-primary flex items-center gap-2">
              {title === "Nova Pasta" ? <FolderPlusIcon className="w-5 h-5" /> : <UsersIcon className="w-5 h-5" />}
              {title}
            </h3>
            {description && <p className="text-xs text-muted-foreground mt-1 font-medium">{description}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-primary/10 text-primary">
            <XIcon className="w-5 h-5" />
          </Button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

