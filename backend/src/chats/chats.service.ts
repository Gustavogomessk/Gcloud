import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ChatsService {
  constructor(private prisma: PrismaService) { }
  async listUsersForChat(currentUserId: string) {
    return this.prisma.user.findMany({
      where: {
        id: { not: currentUserId }, // não retorna o próprio usuário
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
      orderBy: {
        name: "asc",
      },
    });
  }


  async createPrivateChat(userId: string, otherUserId: string) {
    // Verificar se já existe chat privado
    const existingChat = await this.prisma.chat.findFirst({
      where: {
        type: "PRIVATE",
        members: {
          every: {
            userId: { in: [userId, otherUserId] },
          },
        },
      },
      include: { members: true },
    });

    if (existingChat && existingChat.members.length === 2) {
      return existingChat;
    }

    return this.prisma.chat.create({
      data: {
        type: "PRIVATE",
        members: {
          create: [
            { userId, role: "MEMBER" },
            { userId: otherUserId, role: "MEMBER" },
          ],
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });
  }

  async createGroupChat(userId: string, name: string, description?: string) {
    return this.prisma.chat.create({
      data: {
        type: "GROUP",
        name,
        description,
        members: {
          create: {
            userId,
            role: "OWNER",
          },
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });
  }

  async listChats(userId: string) {
    return this.prisma.chat.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: { sender: { select: { name: true } } },
        },
        _count: {
          select: { messages: true, members: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  async getChat(chatId: string, userId: string) {
    const member = await this.prisma.chatMember.findFirst({
      where: { chatId, userId },
    });

    if (!member) {
      throw new ForbiddenException("Você não tem acesso a este chat");
    }

    return this.prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        messages: {
          include: {
            sender: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        _count: {
          select: { members: true },
        },
      },
    });
  }

  async sendMessage(chatId: string, senderId: string, content: string, type: "TEXT" | "IMAGE" | "FILE" | "VIDEO" = "TEXT", fileId?: string) {
    const member = await this.prisma.chatMember.findFirst({
      where: { chatId, userId: senderId },
    });

    if (!member) {
      throw new ForbiddenException("Você não tem acesso a este chat");
    }

    return this.prisma.message.create({
      data: {
        chatId,
        senderId,
        content,
        type,
        fileId,
      },
      include: {
        sender: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async addMemberToGroup(chatId: string, email: string, adminId: string) {
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
    });

    if (!chat || chat.type !== "GROUP") {
      throw new ForbiddenException("Apenas grupos podem ter membros adicionados");
    }

    const admin = await this.prisma.chatMember.findFirst({
      where: { chatId, userId: adminId, role: { in: ["OWNER", "ADMIN"] } },
    });

    if (!admin) {
      throw new ForbiddenException("Apenas administradores podem adicionar membros");
    }

    const userToAdd = await this.prisma.user.findUnique({ where: { email } });
    if (!userToAdd) {
      throw new NotFoundException("Usuário não encontrado");
    }

    const existing = await this.prisma.chatMember.findFirst({
      where: { chatId, userId: userToAdd.id },
    });

    if (existing) {
      throw new ForbiddenException("Usuário já é membro deste grupo");
    }

    return this.prisma.chatMember.create({
      data: {
        chatId,
        userId: userToAdd.id,
        role: "MEMBER",
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async markAsRead(chatId: string, userId: string, messageId: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message || message.chatId !== chatId) {
      throw new NotFoundException("Mensagem não encontrada");
    }

    if (!message.readBy.includes(userId)) {
      await this.prisma.message.update({
        where: { id: messageId },
        data: {
          readBy: { push: userId },
        },
      });
    }

    return { success: true };
  }
}

