"use client";

import { useState } from "react";
import { useDialog } from "@/components/DialogProvider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export function DeleteUserButton({ user, deleteUser }: any) {
  const [open, setOpen] = useState(false);

  const { showDialog, showConfirm } = useDialog();

  const handleDelete = async () => {
    if (user.role === "ADMIN" && user.accountType == 'PERSONAL') {
      await showDialog({ title: "Erro", description: "Não é possível apagar o Admin global!" });
      setOpen(false);
      return;
    }

    const confirm = await showConfirm({ title: "Confirmação", description: `Tem certeza que deseja excluir o usuário ${user.name || user.email}?`, confirmText: "Confirmar" });
    if (!confirm) {
      setOpen(false);
      return;
    }

    deleteUser(user.id);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">
          Excluir
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirmação</DialogTitle>
          <DialogDescription>
            Tem certeza que deseja excluir o usuário {user.name}?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={handleDelete}>
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
