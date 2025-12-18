"use client";

import { useEffect, useState, useRef } from "react";
import { 
  MessageCircleIcon, 
  PlusIcon, 
  SendIcon, 
  SearchIcon,
  UsersIcon,
  XIcon,
  PaperclipIcon,
  ImageIcon,
  UserPlusIcon
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/modal";
import { Label } from "@/components/ui/label";

type Chat = {
  id: string;
  name: string | null;
  type: "PRIVATE" | "GROUP";
  description: string | null;
  members: Array<{ user: { id: string; name: string; email: string } }>;
  messages: Array<{
    id: string;
    content: string;
    type: string;
    sender: { id: string; name: string; email: string };
    createdAt: string;
  }>;
  _count: { messages: number; members: number };
  updatedAt: string;
};

type User = {
  id: string;
  name: string;
  email: string;
};

export default function ChatsPage() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentUser = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("user") || "{}") : {};

  // Modals
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [isNewGroupModalOpen, setIsNewGroupModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDescription, setNewGroupDescription] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [searchUser, setSearchUser] = useState("");

  useEffect(() => {
    loadChats();
    loadUsers();
  }, []);

  useEffect(() => {
    if (selectedChat) {
      loadChatMessages(selectedChat.id);
      const interval = setInterval(() => {
        loadChatMessages(selectedChat.id);
      }, 3000); // Atualizar a cada 3 segundos
      return () => clearInterval(interval);
    }
  }, [selectedChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function loadChats() {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch("http://localhost:3001/chats", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      setChats(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Chats load failed", err);
    } finally {
      setLoading(false);
    }
  }

  async function loadUsers() {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch("http://localhost:3001/admin/users", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Users load failed", err);
    }
  }

  async function loadChatMessages(chatId: string) {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/chats/${chatId}`, {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (data.messages) {
        setMessages(Array.isArray(data.messages) ? data.messages : []);
      }
    } catch (err) {
      console.error("Messages load failed", err);
    }
  }

  async function sendMessage() {
    if (!newMessage.trim() || !selectedChat) return;

    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/chats/${selectedChat.id}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ content: newMessage, type: "TEXT" }),
      });

      if (res.ok) {
        setNewMessage("");
        loadChatMessages(selectedChat.id);
        loadChats(); // Atualizar lista de chats
      }
    } catch (err) {
      console.error("Send message failed", err);
    }
  }

  async function createPrivateChat(userId: string) {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch("http://localhost:3001/chats/private", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ userId }),
      });

      if (res.ok) {
        const chat = await res.json();
        setIsNewChatModalOpen(false);
        setSearchUser("");
        loadChats();
        setSelectedChat(chat);
      }
    } catch (err) {
      console.error("Create chat failed", err);
      alert("Erro ao criar conversa");
    }
  }

  async function createGroupChat() {
    if (!newGroupName.trim()) return;

    const token = localStorage.getItem("token");
    try {
      const res = await fetch("http://localhost:3001/chats/group", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ name: newGroupName, description: newGroupDescription }),
      });

      if (res.ok) {
        const chat = await res.json();
        setIsNewGroupModalOpen(false);
        setNewGroupName("");
        setNewGroupDescription("");
        loadChats();
        setSelectedChat(chat);
      }
    } catch (err) {
      console.error("Create group failed", err);
      alert("Erro ao criar grupo");
    }
  }

  async function inviteToGroup() {
    if (!inviteEmail.trim() || !selectedChat) return;

    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`http://localhost:3001/chats/${selectedChat.id}/members`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ email: inviteEmail }),
      });

      if (res.ok) {
        setIsInviteModalOpen(false);
        setInviteEmail("");
        loadChatMessages(selectedChat.id);
        loadChats();
      } else {
        const data = await res.json();
        alert(data.message || "Erro ao adicionar membro");
      }
    } catch (err) {
      alert("Erro ao convidar membro");
    }
  }

  const getChatName = (chat: Chat) => {
    if (chat.type === "GROUP") return chat.name || "Grupo sem nome";
    const otherMember = chat.members.find(m => m.user.id !== currentUser.id);
    return otherMember?.user.name || otherMember?.user.email || "Conversa";
  };

  const getChatAvatar = (chat: Chat) => {
    if (chat.type === "GROUP") return <UsersIcon className="w-8 h-8 text-primary" />;
    const otherMember = chat.members.find(m => m.user.id !== currentUser.id);
    return <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs">
      {(otherMember?.user.name || otherMember?.user.email || "?")[0].toUpperCase()}
    </div>;
  };

  const filteredChats = chats.filter(chat => 
    getChatName(chat).toLowerCase().includes(search.toLowerCase())
  );

  const filteredUsers = users.filter(u => 
    u.id !== currentUser.id && 
    (u.name?.toLowerCase().includes(searchUser.toLowerCase()) || 
     u.email.toLowerCase().includes(searchUser.toLowerCase()))
  );

  return (
    <div className="h-full flex bg-background">
      {/* Lista de Chats */}
      <div className="w-96 border-r border-primary/10 bg-card flex flex-col">
        <div className="p-6 border-b border-primary/5">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-black text-primary tracking-tighter">Mensagens</h1>
            <div className="flex gap-2">
              <Button 
                variant="ghost" 
                size="icon" 
                className="rounded-full"
                onClick={() => setIsNewChatModalOpen(true)}
              >
                <MessageCircleIcon className="w-5 h-5" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className="rounded-full"
                onClick={() => setIsNewGroupModalOpen(true)}
              >
                <UsersIcon className="w-5 h-5" />
              </Button>
            </div>
          </div>
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar conversas..." 
              className="pl-10 h-10 rounded-xl border-primary/10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredChats.map((chat) => (
            <div
              key={chat.id}
              className={cn(
                "p-4 border-b border-primary/5 cursor-pointer hover:bg-primary/5 transition-colors",
                selectedChat?.id === chat.id && "bg-primary/10 border-l-4 border-l-primary"
              )}
              onClick={() => setSelectedChat(chat)}
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  {getChatAvatar(chat)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-bold text-sm truncate">{getChatName(chat)}</p>
                    {chat.messages[0] && (
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(chat.messages[0].createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    )}
                  </div>
                  {chat.messages[0] && (
                    <p className="text-xs text-muted-foreground truncate">
                      {chat.messages[0].sender.id === currentUser.id ? "Você: " : ""}
                      {chat.messages[0].content}
                    </p>
                  )}
                  {chat.type === "GROUP" && (
                    <p className="text-[10px] text-primary font-bold mt-1">{chat._count.members} membros</p>
                  )}
                </div>
              </div>
            </div>
          ))}
          {filteredChats.length === 0 && !loading && (
            <div className="p-8 text-center text-muted-foreground">
              <MessageCircleIcon className="w-12 h-12 mx-auto mb-4 text-primary/20" />
              <p className="text-sm font-bold uppercase tracking-widest">Nenhuma conversa ainda</p>
            </div>
          )}
        </div>
      </div>

      {/* Área de Mensagens */}
      <div className="flex-1 flex flex-col">
        {selectedChat ? (
          <>
            <div className="p-4 border-b border-primary/5 bg-primary/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getChatAvatar(selectedChat)}
                <div>
                  <h2 className="font-bold text-primary">{getChatName(selectedChat)}</h2>
                  {selectedChat.type === "GROUP" && (
                    <p className="text-xs text-muted-foreground">{selectedChat._count.members} membros</p>
                  )}
                </div>
              </div>
              {selectedChat.type === "GROUP" && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setIsInviteModalOpen(true)}
                  className="rounded-xl"
                >
                  <UserPlusIcon className="w-4 h-4 mr-2" /> Adicionar
                </Button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gradient-to-b from-background to-muted/20">
              {messages.map((msg) => {
                const isOwn = msg.sender.id === currentUser.id;
                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex",
                      isOwn ? "justify-end" : "justify-start"
                    )}
                  >
                    <div className={cn(
                      "max-w-[70%] rounded-2xl px-4 py-2 shadow-sm",
                      isOwn 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-card border border-primary/10"
                    )}>
                      {!isOwn && (
                        <p className="text-[10px] font-bold mb-1 opacity-70">{msg.sender.name || msg.sender.email}</p>
                      )}
                      <p className="text-sm">{msg.content}</p>
                      <p className="text-[10px] opacity-70 mt-1">
                        {new Date(msg.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t border-primary/5 bg-card">
              <div className="flex gap-3">
                <Input
                  placeholder="Digite uma mensagem..."
                  className="flex-1 rounded-2xl border-primary/10"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                />
                <Button 
                  className="rounded-2xl bg-primary px-6"
                  onClick={sendMessage}
                >
                  <SendIcon className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircleIcon className="w-20 h-20 mx-auto mb-4 text-primary/20" />
              <p className="text-muted-foreground font-bold uppercase tracking-widest">Selecione uma conversa</p>
            </div>
          </div>
        )}
      </div>

      {/* Modal Nova Conversa */}
      <Modal
        isOpen={isNewChatModalOpen}
        onClose={() => setIsNewChatModalOpen(false)}
        title="Nova Conversa"
        description="Inicie uma conversa privada com outro usuário."
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs font-black uppercase tracking-widest text-primary">Buscar Usuário</Label>
            <Input
              placeholder="Nome ou email..."
              className="h-12 rounded-xl border-primary/10"
              value={searchUser}
              onChange={(e) => setSearchUser(e.target.value)}
            />
          </div>
          <div className="max-h-64 overflow-y-auto space-y-2">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="p-3 rounded-xl hover:bg-primary/5 cursor-pointer transition-colors flex items-center gap-3"
                onClick={() => createPrivateChat(user.id)}
              >
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                  {(user.name || user.email)[0].toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-sm">{user.name || "Sem Nome"}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Modal Novo Grupo */}
      <Modal
        isOpen={isNewGroupModalOpen}
        onClose={() => setIsNewGroupModalOpen(false)}
        title="Criar Grupo de Chat"
        description="Crie um grupo para conversar com múltiplas pessoas."
      >
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="newGroupName" className="text-xs font-black uppercase tracking-widest text-primary">Nome do Grupo</Label>
            <Input
              id="newGroupName"
              placeholder="Ex: Equipe de Desenvolvimento"
              className="h-12 rounded-xl border-primary/10"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="newGroupDesc" className="text-xs font-black uppercase tracking-widest text-primary">Descrição (Opcional)</Label>
            <Input
              id="newGroupDesc"
              placeholder="Descrição do grupo..."
              className="h-12 rounded-xl border-primary/10"
              value={newGroupDescription}
              onChange={(e) => setNewGroupDescription(e.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold" onClick={() => setIsNewGroupModalOpen(false)}>Cancelar</Button>
            <Button className="flex-1 h-12 bg-primary rounded-xl font-bold shadow-lg shadow-primary/20" onClick={createGroupChat}>Criar Grupo</Button>
          </div>
        </div>
      </Modal>

      {/* Modal Convidar para Grupo */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Adicionar ao Grupo"
        description="Convide um usuário para participar do grupo."
      >
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="inviteEmail" className="text-xs font-black uppercase tracking-widest text-primary">Email do Usuário</Label>
            <Input
              id="inviteEmail"
              type="email"
              placeholder="usuario@empresa.com"
              className="h-12 rounded-xl border-primary/10"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              autoFocus
            />
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold" onClick={() => setIsInviteModalOpen(false)}>Cancelar</Button>
            <Button className="flex-1 h-12 bg-primary rounded-xl font-bold shadow-lg shadow-primary/20" onClick={inviteToGroup}>Convidar</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

