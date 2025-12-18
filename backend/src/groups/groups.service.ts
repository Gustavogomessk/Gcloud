import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class GroupsService {
  constructor(private prisma: PrismaService) {}

  async createGroup(name: string, description: string, ownerId: string) {
    return this.prisma.group.create({
      data: {
        name,
        description,
        members: {
          create: {
            userId: ownerId,
            role: "OWNER",
          },
        },
      },
    });
  }

  async listGroups(userId: string) {
    return this.prisma.group.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      include: {
        _count: { select: { members: true } },
      },
    });
  }

  async addMember(groupId: string, email: string, adminId: string, permission: "READ_ONLY" | "MODIFY" = "READ_ONLY") {
    const admin = await this.prisma.groupMember.findFirst({
      where: { groupId, userId: adminId, role: { in: ["OWNER", "ADMIN"] } },
    });

    if (!admin) {
      throw new ForbiddenException("Apenas administradores do grupo podem adicionar membros");
    }

    const userToAdd = await this.prisma.user.findUnique({ where: { email } });
    if (!userToAdd) {
      throw new NotFoundException("Usuário não encontrado");
    }

    // Verificar se já é membro
    const existing = await this.prisma.groupMember.findFirst({
      where: { groupId, userId: userToAdd.id },
    });

    if (existing) {
      throw new ForbiddenException("Usuário já é membro deste grupo");
    }

    return this.prisma.groupMember.create({
      data: {
        groupId,
        userId: userToAdd.id,
        role: "MEMBER",
        permission,
      },
    });
  }

  async removeMember(groupId: string, memberId: string, adminId: string) {
    const admin = await this.prisma.groupMember.findFirst({
      where: { groupId, userId: adminId, role: { in: ["OWNER", "ADMIN"] } },
    });

    if (!admin) {
      throw new ForbiddenException("Apenas administradores do grupo podem remover membros");
    }

    const member = await this.prisma.groupMember.findFirst({
      where: { id: memberId, groupId },
    });

    if (!member) {
      throw new NotFoundException("Membro não encontrado");
    }

    // Não pode remover o OWNER
    if (member.role === "OWNER") {
      throw new ForbiddenException("Não é possível remover o criador do grupo");
    }

    return this.prisma.groupMember.delete({
      where: { id: memberId },
    });
  }

  async updateMemberPermission(groupId: string, memberId: string, permission: "READ_ONLY" | "MODIFY", adminId: string) {
    const admin = await this.prisma.groupMember.findFirst({
      where: { groupId, userId: adminId, role: { in: ["OWNER", "ADMIN"] } },
    });

    if (!admin) {
      throw new ForbiddenException("Apenas administradores do grupo podem modificar permissões");
    }

    return this.prisma.groupMember.update({
      where: { id: memberId },
      data: { permission },
    });
  }

  async canInviteMembers(groupId: string, userId: string): Promise<boolean> {
    const member = await this.prisma.groupMember.findFirst({
      where: { groupId, userId, role: { in: ["OWNER", "ADMIN"] } },
    });
    return !!member;
  }

  async getMembers(groupId: string, userId: string) {
    const member = await this.prisma.groupMember.findFirst({
      where: { groupId, userId },
    });

    if (!member) {
      throw new ForbiddenException("Você não pertence a este grupo");
    }

    // Todos os membros podem ver a lista de membros
    return this.prisma.groupMember.findMany({
      where: { groupId },
      include: { user: { select: { name: true, email: true } } },
      orderBy: [
        { role: "asc" },
        { createdAt: "asc" },
      ],
    });
  }

  async getGroupFiles(groupId: string, userId: string) {
    const member = await this.prisma.groupMember.findFirst({
      where: { groupId, userId },
    });

    if (!member) {
      throw new ForbiddenException("Você não pertence a este grupo");
    }

    // Buscar arquivos de todos os membros do grupo
    const groupMembers = await this.prisma.groupMember.findMany({
      where: { groupId },
      select: { userId: true },
    });

    const userIds = groupMembers.map(m => m.userId);

    const files = await this.prisma.file.findMany({
      where: {
        userId: { in: userIds },
        folderId: null, // Apenas arquivos na raiz do grupo
      },
      include: {
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const folders = await this.prisma.folder.findMany({
      where: {
        groupId,
        parentId: null, // Apenas pastas na raiz
      },
      orderBy: { name: "asc" },
    });

    return { files, folders };
  }

  async canViewMembers(groupId: string, userId: string): Promise<boolean> {
    const member = await this.prisma.groupMember.findFirst({
      where: { groupId, userId },
    });
    return member?.role === "OWNER";
  }

  async deleteGroup(groupId: string, userId: string, userRole: string) {
    const group = await this.prisma.group.findUnique({
      where: { id: groupId },
      include: {
        members: {
          where: { userId },
        },
      },
    });

    if (!group) {
      throw new NotFoundException("Grupo não encontrado");
    }

    const member = group.members[0];
    
    // Apenas OWNER ou ADMIN pode deletar
    if (!member && userRole !== "ADMIN") {
      throw new ForbiddenException("Você não pertence a este grupo");
    }

    if (member?.role !== "OWNER" && userRole !== "ADMIN") {
      throw new ForbiddenException("Apenas o criador do grupo ou administrador pode excluí-lo");
    }

    // Deletar grupo (cascade deleta membros automaticamente)
    return this.prisma.group.delete({
      where: { id: groupId },
    });
  }

  async isOwner(groupId: string, userId: string): Promise<boolean> {
    const member = await this.prisma.groupMember.findFirst({
      where: { groupId, userId, role: "OWNER" },
    });
    return !!member;
  }
}

