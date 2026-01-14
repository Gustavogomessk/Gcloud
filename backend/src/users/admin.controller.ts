import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Post,
  Req,
  Delete,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { UsersService } from "./users.service";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { PrismaService } from "../prisma/prisma.service";

@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminController {
  constructor(
    private readonly usersService: UsersService,
    private prisma: PrismaService
  ) { }

  @Get("users")
  async getAllUsers() {
    return this.usersService.findAll();
  }
  @Delete('users/:id')
  async deleteUser(@Param('id') id: string, @Req() req: any) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuário não encontrado');

    if (user.role === 'ADMIN') {
      throw new ForbiddenException('Não é possível apagar o Admin global');
    }

    const admin = await this.prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!admin || admin.role !== 'ADMIN') {
      throw new ForbiddenException('Apenas administradores podem excluir usuários');
    }

    try {
      return await this.prisma.user.delete({ where: { id } });
    } catch (error) {
      console.error('Erro ao deletar usuário:', error);
      throw new ForbiddenException('Não é possível apagar este usuário devido a dependências');
    }
  }

  @Post("create-enterprise-admin")
  async createEnterpriseAdmin(@Body() body: { email: string; name: string; companyId: string }) {
    const existing = await this.prisma.user.findFirst({
      where: { email: body.email, accountType: "ENTERPRISE" }
    });
    if (existing) throw new ForbiddenException("Já existe um Admin empresarial com este email");

    const user = await this.prisma.user.create({
      data: {
        email: body.email,
        name: body.name,
        accountType: "ENTERPRISE",
        role: "ADMIN",
        companyId: body.companyId,
        password: "TEMP1234", // Senha inicial temporária
      },
    });

    return user;
  }


  @Patch("users/:id/status")
  async toggleStatus(@Param("id") id: string) {
    return this.usersService.toggleUserStatus(id);
  }

  @Patch("users/:id/role")
  async updateRole(@Param("id") id: string, @Body("role") role: "USER" | "ADMIN") {
    return this.usersService.updateRole(id, role);
  }

  @Get("stats")
  async getStats() {
    return this.usersService.getStats();
  }

  @Get("backups")
  async getBackups() {
    return this.prisma.backupLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    });
  }


  @Post("backups/trigger")
  async triggerBackup(@Body("type") type: string) {
    // Simular o início de um backup
    return this.prisma.backupLog.create({
      data: {
        type,
        status: "SUCCESS",
        message: `Backup ${type} realizado com sucesso via console admin.`,
      },
    });
  }
}
