import { Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import * as fs from "fs";
import { join } from "path";

@Injectable()
export class FilesService {
  constructor(private prisma: PrismaService) {}

  async saveFile(data: {
    userId: string;
    fileName: string;
    originalName: string;
    size: number;
    folderId?: string;
    mimeType?: string;
  }) {
    const file = await this.prisma.file.create({
      data: {
        userId: data.userId,
        fileName: data.fileName,
        originalName: data.originalName,
        size: data.size,
        folderId: data.folderId,
        mimeType: data.mimeType,
      },
    });

    // Registrar atividade
    await this.prisma.activity.create({
      data: {
        type: "UPLOAD",
        description: `Arquivo ${data.originalName} enviado.`,
        userId: data.userId,
        fileId: file.id,
      },
    });

    return file;
  }

  async listFiles(userId: string, folderId?: string) {
    return this.prisma.file.findMany({
      where: {
        userId,
        folderId: folderId || null,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        versions: true,
      },
    });
  }

  async createFolder(userId: string, name: string, parentId?: string, groupId?: string) {
    return this.prisma.folder.create({
      data: {
        name,
        userId,
        parentId: parentId || null,
        groupId: groupId || null,
      },
    });
  }

  async listFolders(userId: string, parentId?: string, groupId?: string) {
    return this.prisma.folder.findMany({
      where: {
        userId,
        parentId: parentId || null,
        groupId: groupId || null,
      },
      orderBy: {
        name: "asc",
      },
    });
  }

  async deleteFolder(userId: string, folderId: string) {
    // Buscar pasta - pode ser do usuário ou de um grupo
    const folder = await this.prisma.folder.findUnique({
      where: { id: folderId },
      include: {
        files: true,
        subFolders: true,
        group: {
          include: {
            members: {
              where: { userId },
            },
          },
        },
      },
    });

    if (!folder) {
      throw new NotFoundException("Pasta não encontrada");
    }

    // Verificar permissão
    // Se a pasta pertence ao usuário diretamente, pode deletar
    if (folder.userId === userId) {
      // OK - pode deletar
    } 
    // Se a pasta pertence a um grupo, verificar permissão
    else if (folder.groupId && folder.group) {
      const member = folder.group.members[0];
      if (!member) {
        throw new ForbiddenException("Você não tem permissão para deletar esta pasta");
      }
      // Verificar se tem permissão MODIFY ou é ADMIN/OWNER
      if (member.permission !== "MODIFY" && member.role !== "ADMIN" && member.role !== "OWNER") {
        throw new ForbiddenException("Você não tem permissão para deletar esta pasta");
      }
    } else {
      throw new ForbiddenException("Você não tem permissão para deletar esta pasta");
    }

    // Deletar arquivos dentro da pasta primeiro
    for (const file of folder.files) {
      const filePath = join(process.cwd(), "uploads", "users", file.userId, file.fileName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      await this.prisma.file.delete({ where: { id: file.id } });
    }

    // Deletar subpastas recursivamente
    for (const subFolder of folder.subFolders) {
      await this.deleteFolder(userId, subFolder.id);
    }

    await this.prisma.activity.create({
      data: {
        type: "DELETE",
        description: `Pasta ${folder.name} deletada.`,
        userId,
      },
    });

    return this.prisma.folder.delete({
      where: { id: folderId },
    });
  }

  async getActivities(userId: string) {
    return this.prisma.activity.findMany({
      where: { userId },
      include: { file: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  }

  async getFile(userId: string, fileId: string) {
    const file = await this.prisma.file.findFirst({
      where: { id: fileId, userId },
    });
    if (!file) throw new NotFoundException("Arquivo não encontrado");
    return file;
  }

  async getFileActivities(userId: string, fileId: string) {
    return this.prisma.activity.findMany({
      where: { userId, fileId },
      orderBy: { createdAt: "desc" },
    });
  }

  async deleteFile(userId: string, fileId: string) {
    const file = await this.prisma.file.findFirst({
      where: { id: fileId, userId },
    });

    if (!file) {
      throw new NotFoundException("Arquivo não encontrado");
    }

    // Deletar arquivo físico
    const filePath = join(process.cwd(), "uploads", "users", userId, file.fileName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Registrar atividade antes de deletar o arquivo do DB (ou manter o log)
    await this.prisma.activity.create({
      data: {
        type: "DELETE",
        description: `Arquivo ${file.originalName} deletado.`,
        userId,
      },
    });

    return this.prisma.file.delete({
      where: { id: fileId },
    });
  }
}
