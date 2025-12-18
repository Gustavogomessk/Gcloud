import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class CompaniesService {
  constructor(private prisma: PrismaService) {}

  async createCompany(name: string, adminId: string, domain?: string) {
    // Verificar se o admin já tem uma empresa
    const existingCompany = await this.prisma.company.findUnique({
      where: { adminId },
    });

    if (existingCompany) {
      throw new BadRequestException("Você já possui uma empresa cadastrada");
    }

    const company = await this.prisma.company.create({
      data: {
        name,
        adminId,
        domain,
      },
      include: {
        admin: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    });

    // Associar o admin à empresa
    await this.prisma.user.update({
      where: { id: adminId },
      data: {
        companyId: company.id,
        accountType: "ENTERPRISE",
      },
    });

    return company;
  }

  async getCompanyInvites(adminId: string) {
    const company = await this.prisma.company.findUnique({
      where: { adminId },
      include: {
        invites: {
          where: { status: "PENDING" },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!company) {
      throw new NotFoundException("Empresa não encontrada");
    }

    return company.invites;
  }

  async approveInvite(inviteId: string, adminId: string) {
    const invite = await this.prisma.companyInvite.findUnique({
      where: { id: inviteId },
      include: { company: true },
    });

    if (!invite) {
      throw new NotFoundException("Convite não encontrado");
    }

    if (invite.company.adminId !== adminId) {
      throw new ForbiddenException("Você não tem permissão para aprovar este convite");
    }

    if (invite.status !== "PENDING") {
      throw new BadRequestException("Este convite já foi processado");
    }

    // Buscar ou criar usuário pelo email
    let user = await this.prisma.user.findUnique({
      where: { email: invite.userEmail },
    });

    if (!user) {
      throw new NotFoundException("Usuário não encontrado. O usuário precisa se registrar primeiro.");
    }

    // Atualizar convite
    await this.prisma.companyInvite.update({
      where: { id: inviteId },
      data: {
        status: "APPROVED",
        invitedById: adminId,
      },
    });

    // Associar usuário à empresa
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        companyId: invite.companyId,
        accountType: "ENTERPRISE",
      },
    });

    return { message: "Convite aprovado com sucesso" };
  }

  async rejectInvite(inviteId: string, adminId: string) {
    const invite = await this.prisma.companyInvite.findUnique({
      where: { id: inviteId },
      include: { company: true },
    });

    if (!invite) {
      throw new NotFoundException("Convite não encontrado");
    }

    if (invite.company.adminId !== adminId) {
      throw new ForbiddenException("Você não tem permissão para rejeitar este convite");
    }

    if (invite.status !== "PENDING") {
      throw new BadRequestException("Este convite já foi processado");
    }

    await this.prisma.companyInvite.update({
      where: { id: inviteId },
      data: {
        status: "REJECTED",
        invitedById: adminId,
      },
    });

    return { message: "Convite rejeitado" };
  }

  async getCompanyByAdmin(adminId: string) {
    return this.prisma.company.findUnique({
      where: { adminId },
      include: {
        users: {
          select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
          },
        },
      },
    });
  }
}

