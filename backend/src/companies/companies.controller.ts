import { Controller, Get, Post, Patch, Param, Body, UseGuards, Req, ForbiddenException, NotFoundException } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CompaniesService } from "./companies.service";
import { PrismaService } from "../prisma/prisma.service";

@Controller("companies")
@UseGuards(JwtAuthGuard)
export class CompaniesController {
  constructor(
    private readonly companiesService: CompaniesService,
    private prisma: PrismaService
  ) { }

  @Post()
  async createCompany(@Req() req: any, @Body() body: { name: string; domain?: string }) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user || user.role !== "ADMIN") {
      throw new ForbiddenException("Apenas administradores podem criar empresas");
    }
    return this.companiesService.createCompany(body.name, req.user.sub, body.domain);
  }
  @Post("company-invite/request")
  async requestInvite(@Body() body: { email: string; companyDomain: string }) {
    // Buscar empresa pelo domínio
    const company = await this.prisma.company.findFirst({
      where: { domain: body.companyDomain }
    });
    if (!company) throw new NotFoundException("Empresa não encontrada");

    // Verificar se já existe convite
    const existing = await this.prisma.companyInvite.findFirst({
      where: { companyId: company.id, userEmail: body.email }
    });
    if (existing) throw new ForbiddenException("Você já solicitou convite");

    // Criar convite pendente
    const invite = await this.prisma.companyInvite.create({
      data: {
        companyId: company.id,
        userEmail: body.email,
      }
    });

    return { message: "Convite solicitado com sucesso", invite };
  }

  @Get("company-invites/pending")
  @UseGuards(JwtAuthGuard)
  async getPendingInvites(@Req() req: any) {
    // Verifica se é admin de alguma empresa (admin primário ou admin pertencente à empresa)
    const adminUser = await this.prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!adminUser) throw new ForbiddenException("Acesso negado");

    const company = await this.prisma.company.findFirst({
      where: {
        OR: [
          { adminId: adminUser.id },
          { id: adminUser.companyId || undefined },
        ],
      },
    });

    if (!company) return [];

    return this.prisma.companyInvite.findMany({
      where: { companyId: company.id, status: "PENDING" },
    });
  }

  // Returns both pending and accepted invites for the company (enterprise admins)
  @Patch("company-invites/:inviteId/disable")
  @UseGuards(JwtAuthGuard)
  async disableUserFromInvite(@Param('inviteId') inviteId: string, @Req() req: any) {
    return this.companiesService.disableUserFromInvite(inviteId, req.user.sub);
  }

  @Patch("company-invites/:inviteId/enable")
  @UseGuards(JwtAuthGuard)
  async enableUserFromInvite(@Param('inviteId') inviteId: string, @Req() req: any) {
    return this.companiesService.enableUserFromInvite(inviteId, req.user.sub);
  }

  @Get("company-invites")
  @UseGuards(JwtAuthGuard)
  async getCompanyInvites(@Req() req: any) {
    // Return invites with attached user isActive state
    const invites = await this.companiesService.getCompanyInvitesWithAccepted(req.user.sub);
    // Map invites to include user info
    const enriched = await Promise.all(invites.map(async (inv) => {
      const user = await this.prisma.user.findUnique({ where: { email: inv.userEmail }, select: { id: true, isActive: true } });
      return { ...inv, user: user || null };
    }));
    return enriched;
  }

  @Patch("company-invites/:inviteId/approve")
  @UseGuards(JwtAuthGuard)
  async approveInvite(@Param("inviteId") inviteId: string, @Req() req: any) {
    const adminUser = await this.prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!adminUser) throw new ForbiddenException("Acesso negado");

    const invite = await this.prisma.companyInvite.findUnique({ where: { id: inviteId } });
    if (!invite) throw new NotFoundException("Convite não encontrado");

    const company = await this.prisma.company.findUnique({ where: { id: invite.companyId } });
    if (!company) throw new NotFoundException("Empresa não encontrada");

    if (company.adminId !== adminUser.id) throw new ForbiddenException("Você não é o admin");


    // Atualiza convite
    await this.prisma.companyInvite.update({
      where: { id: inviteId },
      data: { status: "APPROVED", invitedById: adminUser.id },
    });

    // Atualiza usuário para entrar na empresa
    const user = await this.prisma.user.findUnique({ where: { email: invite.userEmail } });
    if (user) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { companyId: company.id },
      });
    }

    return { message: "Convite aprovado com sucesso" };
  }

  @Patch("company-invites/:inviteId/reject")
  @UseGuards(JwtAuthGuard)
  async rejectInvite(@Param("inviteId") inviteId: string, @Req() req: any) {
    const adminUser = await this.prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!adminUser) throw new ForbiddenException("Acesso negado");

    const invite = await this.prisma.companyInvite.findUnique({ where: { id: inviteId } });
    if (!invite) throw new NotFoundException("Convite não encontrado");

    const company = await this.prisma.company.findUnique({ where: { id: invite.companyId } });
    if (!company) throw new NotFoundException("Empresa não encontrada");

    if (company.adminId !== adminUser.id) throw new ForbiddenException("Você não é o admin");


    // Atualiza convite
    await this.prisma.companyInvite.update({
      where: { id: inviteId },
      data: { status: "REJECTED", invitedById: adminUser.id },
    });

    return { message: "Convite rejeitado com sucesso" };
  }

  // Convenience endpoints to match frontend route (/companies/invites/:id/approve and /reject)
  @Patch("invites/:inviteId/approve")
  async approveInvitePublic(@Param("inviteId") inviteId: string, @Req() req: any) {
    return this.companiesService.approveInvite(inviteId, req.user.sub);
  }

  @Patch("invites/:inviteId/reject")
  async rejectInvitePublic(@Param("inviteId") inviteId: string, @Req() req: any) {
    return this.companiesService.rejectInvite(inviteId, req.user.sub);
  }


  @Get("invites")
  async getInvites(@Req() req: any) {
    return this.companiesService.getCompanyInvites(req.user.sub);
  }

  // Global admin: list all pending company invites
  @Get("invites/all")
  async getAllInvites(@Req() req: any) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user || user.role !== 'ADMIN' || user.accountType === 'ENTERPRISE') {
      throw new ForbiddenException('Acesso restrito a administradores globais');
    }

    return this.prisma.companyInvite.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      include: { company: true },
    });
  }

  @Get("my-company")
  async getMyCompany(@Req() req: any) {
    return this.companiesService.getCompanyByAdmin(req.user.sub);
  }

  // Global admin: list users for a given company
  @Get(":companyId/users")
  async getCompanyUsers(@Param('companyId') companyId: string, @Req() req: any) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user || user.role !== 'ADMIN' || user.accountType === 'ENTERPRISE') {
      throw new ForbiddenException('Acesso restrito a administradores globais');
    }

    return this.companiesService.getCompanyUsers(companyId);
  }
}

