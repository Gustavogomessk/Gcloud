"use client";

import React, { createContext, useContext, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type DialogOptions = {
  title?: string;
  description: string;
  confirmText?: string;
};

type DialogContextValue = {
  showDialog: (options: DialogOptions) => Promise<void>;
  showConfirm: (options: DialogOptions) => Promise<boolean>;
};

const DialogContext = createContext<DialogContextValue | null>(null);

export const useDialog = () => {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("useDialog must be used within DialogProvider");
  return ctx;
};

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState<string | undefined>(undefined);
  const [description, setDescription] = useState("");
  const [confirmText, setConfirmText] = useState("Ok");
  const [confirmResolve, setConfirmResolve] = useState<((v: boolean) => void) | null>(null);
  const [isConfirm, setIsConfirm] = useState(false);

  const showDialog = (opts: DialogOptions) => {
    return new Promise<void>((resolve) => {
      setTitle(opts.title);
      setDescription(opts.description);
      setConfirmText(opts.confirmText || "Ok");
      setIsConfirm(false);
      setOpen(true);

      // Resolve when dialog closed
      const onClose = () => {
        setOpen(false);
        resolve();
      };

      // attach a one-time effect using confirmResolve as a hack
      setConfirmResolve(() => (v: boolean) => {
        onClose();
      });
    });
  };

  const showConfirm = (opts: DialogOptions) => {
    return new Promise<boolean>((resolve) => {
      setTitle(opts.title);
      setDescription(opts.description);
      setConfirmText(opts.confirmText || "Confirmar");
      setIsConfirm(true);
      setOpen(true);
      setConfirmResolve(() => (v: boolean) => {
        setOpen(false);
        resolve(v);
      });
    });
  };

  const handleClose = () => {
    setOpen(false);
    if (confirmResolve) {
      confirmResolve(false);
      setConfirmResolve(null);
    }
  };

  const handleConfirm = () => {
    if (confirmResolve) {
      confirmResolve(true);
      setConfirmResolve(null);
    }
    setOpen(false);
  };

  const handleOk = () => {
    if (confirmResolve) {
      confirmResolve(true);
      setConfirmResolve(null);
    }
    setOpen(false);
  };

  return (
    <DialogContext.Provider value={{ showDialog, showConfirm }}>
      {children}

      <Dialog open={open} onOpenChange={(v) => setOpen(v)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title || "Aviso"}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            {isConfirm ? (
              <>
                <Button variant="outline" onClick={handleClose}>
                  Cancelar
                </Button>
                <Button variant="destructive" onClick={handleConfirm}>
                  {confirmText}
                </Button>
              </>
            ) : (
              <Button onClick={handleOk}>{confirmText || "Ok"}</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DialogContext.Provider>
  );
};
