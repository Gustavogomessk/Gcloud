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

  async getCompanyInvites(userId: string) {
    const adminUser = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!adminUser) throw new NotFoundException("Usuário não encontrado");

    const company = await this.prisma.company.findFirst({
      where: {
        OR: [
          { adminId: adminUser.id },
          { id: adminUser.companyId || undefined },
        ],
      },
      include: {
        invites: {
          where: { status: "PENDING" },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!company) {
      return [];
    }

    return company.invites;
  }

  async getCompanyInvitesWithAccepted(userId: string) {
    const adminUser = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!adminUser) throw new NotFoundException("Usuário não encontrado");

    const company = await this.prisma.company.findFirst({
      where: {
        OR: [
          { adminId: adminUser.id },
          { id: adminUser.companyId || undefined },
        ],
      },
      include: {
        invites: {
          where: { status: { in: ["PENDING", "APPROVED"] } },
          orderBy: { createdAt: "desc" },
          include: {
            invitedBy: {
              select: { id: true, email: true, name: true }
            }
          }
        },
      },
    });

    if (!company) {
      return [];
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

    const company = invite.company;

    // Permitir aprovação se for o admin primário ou um admin pertencente à empresa (SUBADMIN)
    const adminUser = await this.prisma.user.findUnique({ where: { id: adminId } });
    if (!adminUser) throw new ForbiddenException("Você não tem permissão para aprovar este convite");

    const isPrimaryAdmin = company.adminId === adminUser.id;
    const isCompanyAdminMember = adminUser.companyId === company.id && adminUser.role === "ADMIN";

    if (!isPrimaryAdmin && !isCompanyAdminMember) {
      throw new ForbiddenException("Você não tem permissão para aprovar este convite");
    }

    if (invite.status !== "PENDING") {
      throw new BadRequestException("Este convite já foi processado");
    }

    // Buscar usuário pelo email
    const user = await this.prisma.user.findUnique({ where: { email: invite.userEmail } });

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

    const company = invite.company;
    const adminUser = await this.prisma.user.findUnique({ where: { id: adminId } });
    if (!adminUser) throw new ForbiddenException("Você não tem permissão para rejeitar este convite");

    const isPrimaryAdmin = company.adminId === adminUser.id;
    const isCompanyAdminMember = adminUser.companyId === company.id && adminUser.role === "ADMIN";

    if (!isPrimaryAdmin && !isCompanyAdminMember) {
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

  async disableUserFromInvite(inviteId: string, adminId: string) {
    const invite = await this.prisma.companyInvite.findUnique({
      where: { id: inviteId },
      include: { company: true },
    });

    if (!invite) throw new NotFoundException('Convite não encontrado');

    if (invite.status !== 'APPROVED') {
      throw new BadRequestException('Só é possível desativar usuários de convites já aprovados');
    }

    const company = invite.company;
    const adminUser = await this.prisma.user.findUnique({ where: { id: adminId } });
    if (!adminUser) throw new ForbiddenException('Você não tem permissão para desativar este usuário');

    const isPrimaryAdmin = company.adminId === adminUser.id;
    const isCompanyAdminMember = adminUser.companyId === company.id && adminUser.role === 'ADMIN';

    if (!isPrimaryAdmin && !isCompanyAdminMember) {
      throw new ForbiddenException('Você não tem permissão para desativar este usuário');
    }

    // Find user by email
    const user = await this.prisma.user.findUnique({ where: { email: invite.userEmail } });
    if (!user) throw new NotFoundException('Usuário não encontrado para o email do convite');

    // Update isActive to false
    await this.prisma.user.update({ where: { id: user.id }, data: { isActive: false } });

    return { message: 'Usuário desativado com sucesso' };
  }

  async enableUserFromInvite(inviteId: string, adminId: string) {
    const invite = await this.prisma.companyInvite.findUnique({
      where: { id: inviteId },
      include: { company: true },
    });

    if (!invite) throw new NotFoundException('Convite não encontrado');

    if (invite.status !== 'APPROVED') {
      throw new BadRequestException('Só é possível ativar usuários de convites já aprovados');
    }

    const company = invite.company;
    const adminUser = await this.prisma.user.findUnique({ where: { id: adminId } });
    if (!adminUser) throw new ForbiddenException('Você não tem permissão para ativar este usuário');

    const isPrimaryAdmin = company.adminId === adminUser.id;
    const isCompanyAdminMember = adminUser.companyId === company.id && adminUser.role === 'ADMIN';

    if (!isPrimaryAdmin && !isCompanyAdminMember) {
      throw new ForbiddenException('Você não tem permissão para ativar este usuário');
    }

    // Find user by email
    const user = await this.prisma.user.findUnique({ where: { email: invite.userEmail } });
    if (!user) throw new NotFoundException('Usuário não encontrado para o email do convite');

    // Update isActive to true
    await this.prisma.user.update({ where: { id: user.id }, data: { isActive: true } });

    return { message: 'Usuário ativado com sucesso' };
  }

  async getCompanyByAdmin(adminId: string) {
    // Allow fetching by primary admin OR by a company member (companyId on user)
    const adminUser = await this.prisma.user.findUnique({ where: { id: adminId } });
    if (!adminUser) throw new NotFoundException("Usuário não encontrado");

    const company = await this.prisma.company.findFirst({
      where: {
        OR: [
          { adminId: adminUser.id },
          { id: adminUser.companyId || undefined },
        ],
      },
      include: {
        users: {
          select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
          },
        },
        invites: {
          where: { status: 'APPROVED' },
          orderBy: { updatedAt: 'desc' },
          include: {
            invitedBy: {
              select: { id: true, email: true, name: true }
            }
          }
        }
      },
    });

    return company;
  }

  async getCompanyUsers(companyId: string) {
    return this.prisma.user.findMany({
      where: { companyId },
      select: { id: true, email: true, name: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
  }
}

