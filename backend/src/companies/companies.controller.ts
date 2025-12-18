import { Controller, Get, Post, Patch, Param, Body, UseGuards, Req, ForbiddenException } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CompaniesService } from "./companies.service";
import { PrismaService } from "../prisma/prisma.service";

@Controller("companies")
@UseGuards(JwtAuthGuard)
export class CompaniesController {
  constructor(
    private readonly companiesService: CompaniesService,
    private prisma: PrismaService
  ) {}

  @Post()
  async createCompany(@Req() req: any, @Body() body: { name: string; domain?: string }) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user || user.role !== "ADMIN") {
      throw new ForbiddenException("Apenas administradores podem criar empresas");
    }
    return this.companiesService.createCompany(body.name, req.user.sub, body.domain);
  }

  @Get("invites")
  async getInvites(@Req() req: any) {
    return this.companiesService.getCompanyInvites(req.user.sub);
  }

  @Patch("invites/:id/approve")
  async approveInvite(@Req() req: any, @Param("id") id: string) {
    return this.companiesService.approveInvite(id, req.user.sub);
  }

  @Patch("invites/:id/reject")
  async rejectInvite(@Req() req: any, @Param("id") id: string) {
    return this.companiesService.rejectInvite(id, req.user.sub);
  }

  @Get("my-company")
  async getMyCompany(@Req() req: any) {
    return this.companiesService.getCompanyByAdmin(req.user.sub);
  }
}

