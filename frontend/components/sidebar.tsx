"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  FolderIcon, 
  ImageIcon, 
  UsersIcon, 
  ShieldCheckIcon,
  LogOutIcon,
  ActivityIcon,
  TrophyIcon,
  MessageCircleIcon,
  UserCircleIcon
} from "lucide-react";
import { cn, parseLocalJSON } from "@/lib/utils";
import { Button } from "./ui/button";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-server";
const menuItems = [
  { name: "Meus Arquivos", href: "/dashboard", icon: FolderIcon },
  { name: "Galeria", href: "/dashboard/gallery", icon: ImageIcon },
  { name: "Grupos", href: "/dashboard/groups", icon: UsersIcon },
  { name: "Chats", href: "/dashboard/chats", icon: MessageCircleIcon },
  { name: "Atividades", href: "/dashboard/activities", icon: ActivityIcon },
  { name: "Retrospectiva", href: "/dashboard/retrospective", icon: TrophyIcon },
  { name: "Perfil", href: "/dashboard/profile", icon: UserCircleIcon },
];

const adminItems = [
  { name: "Admin Panel", href: "/dashboard/admin", icon: ShieldCheckIcon },
   { name: "Invites", href: "/dashboard/invites", icon: UsersIcon },
];

export function Sidebar() {
  const pathname = usePathname();
  const [user, setUser] = useState<{ name?: string; email?: string; role?: string; accountType?: string }>({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = parseLocalJSON("user", {} as any);
    if (stored && Object.keys(stored).length > 0) {
      setUser(stored);
    } else {
      // Fallback: try to decode token payload to recover user info
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split(".")[1]));
          const fallbackUser = {
            email: payload.email,
            name: payload.name || payload.email || payload.sub,
            role: payload.role,
            accountType: payload.accountType || payload.account_type || undefined,
          };
          setUser(fallbackUser);
          // Persist for later reads
          localStorage.setItem("user", JSON.stringify(fallbackUser));
        } catch (e) {
          console.warn("Failed to decode token payload", e);
        }
      }
    }

    setMounted(true);
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;";
    window.location.href = "/login";
  };

  // Evita erro de hidratação carregando apenas no cliente
  if (!mounted) {
    return (
      <div className="w-64 border-r bg-card flex flex-col h-screen animate-pulse">
        <div className="p-6">
          <div className="h-8 w-32 bg-muted rounded"></div>
        </div>
        <div className="flex-1 px-4 space-y-4">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-10 bg-muted rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-64 border-r bg-card flex flex-col h-screen">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-primary tracking-tighter">GCloud</h1>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        <p className="px-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">
          Menu Principal
        </p>
        {menuItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200",
              pathname === item.href
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                : "text-muted-foreground hover:bg-secondary hover:text-primary"
            )}
          >
            <item.icon className="w-5 h-5" />
            {item.name}
          </Link>
        ))}

        {user.role === "ADMIN" && (
          <div className="mt-8">
            <p className="px-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">
              Administração
            </p>
                {(() => {
              // Enterprise admins should only see Invites; global admins see full admin menu
              const itemsToShow = (user.role === "ADMIN" && user.accountType === "ENTERPRISE")
                ? adminItems.filter(i => i.name === "Invites")
                : adminItems;

              return itemsToShow.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200",
                    pathname === item.href
                      ? "bg-secondary text-primary"
                      : "text-muted-foreground hover:bg-secondary hover:text-primary"
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  {item.name}
                </Link>
              ));
            })()}
          </div>
        )}
      </nav>

      <div className="p-4 border-t bg-muted/30 space-y-3">
        <div className="px-3 py-2 bg-card rounded-xl border border-primary/5 shadow-sm">
          <p className="text-sm font-bold text-foreground truncate">{user.name || "Usuário"}</p>
          <p className="text-[10px] text-muted-foreground truncate font-medium">{user.email}</p>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-destructive hover:bg-destructive/10 rounded-xl h-11 transition-colors"
          onClick={logout}
        >
          <LogOutIcon className="w-5 h-5" />
          <span className="font-bold">Sair</span>
        </Button>
      </div>
    </div>
  );
}
