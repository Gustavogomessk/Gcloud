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
  BadRequestException,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { UsersService } from "./users.service";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { PrismaService } from "../prisma/prisma.service";
import { BackupsService } from "../backups/backups.service";
import * as bcrypt from "bcrypt";

@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminController {
  constructor(
    private readonly usersService: UsersService,
    private prisma: PrismaService,
    private backupsService: BackupsService,
  ) { }

  private assertGlobalAdmin(req: any) {
    if (req?.user?.accountType === 'ENTERPRISE') {
      throw new ForbiddenException('Acesso restrito a administradores globais');
    }
  }

  @Get("users")
  async getAllUsers(@Req() req: any) {
    this.assertGlobalAdmin(req);
    return this.usersService.findAll();
  }


  @Post("create-enterprise-admin")
  async createEnterpriseAdmin(@Req() req: any, @Body() body: { email: string; name: string; password?: string; companyId?: string; companyName?: string; contractActive?: boolean }) {
    this.assertGlobalAdmin(req);

    // Check existing user (handle schema mismatch gracefully)
    try {
      const existing = await this.prisma.user.findFirst({
        where: { email: body.email, accountType: "ENTERPRISE" }
      });
      if (existing) throw new ForbiddenException("Já existe um Admin empresarial com este email");
    } catch (err: any) {
      if (err?.code === 'P2022') {
        throw new BadRequestException("Database schema mismatch: missing column 'contractActive'. Run `npx prisma migrate dev --name add-contract-active` and `npx prisma generate`. Has the migration been applied?");
      }
      throw err;
    }

    let companyId = body.companyId;
    let createdCompany: any = null;

    // If companyId not provided but companyName is, try to find the company
    if (!companyId && body.companyName) {
      const company = await this.prisma.company.findFirst({ where: { name: body.companyName } });
      if (company) {
        companyId = company.id;
      }
    }

    // If still no companyId and companyName provided, create the company after creating the user
    // We'll create the user first (without companyId), then create the company with adminId set to user.id,
    // then update the user with companyId.

    // Hash password
    const hashedPassword = await bcrypt.hash(body.password ?? "TEMP1234", 10);

    try {
      if (!companyId && body.companyName) {
        // Create user first
        const user = await this.prisma.user.create({
          data: {
            email: body.email,
            name: body.name,
            accountType: "ENTERPRISE",
            role: "ADMIN",
            contractActive: body.contractActive ?? true,
            password: hashedPassword,
          },
        });

        // Create company with this user as primary admin
        createdCompany = await this.prisma.company.create({
          data: {
            name: body.companyName,
            adminId: user.id,
          },
        });

        // Update user with companyId
        const updatedUser = await this.prisma.user.update({
          where: { id: user.id },
          data: { companyId: createdCompany.id },
          include: { company: true },
        });

        return updatedUser;
      }

      if (!companyId) throw new BadRequestException("companyId ou companyName é obrigatório");

      // companyId is present - just create the user attached to existing company
      const user = await this.prisma.user.create({
        data: {
          email: body.email,
          name: body.name,
          accountType: "ENTERPRISE",
          role: "ADMIN",
          companyId,
          contractActive: body.contractActive ?? true,
          password: hashedPassword,
        },
        include: { company: true },
      });

      return user;
    } catch (err: any) {
      if (err?.code === 'P2022') {
        throw new BadRequestException("Database schema mismatch: missing column 'contractActive'. Run `npx prisma migrate dev --name add-contract-active` and `npx prisma generate`. Has the migration been applied?");
      }
      throw err;
    }
  }


  @Patch("users/:id/status")
  async toggleStatus(@Param("id") id: string, @Req() req: any) {
    this.assertGlobalAdmin(req);
    return this.usersService.toggleUserStatus(id);
  }

  @Patch("users/:id/role")
  async updateRole(@Param("id") id: string, @Body("role") role: "USER" | "ADMIN", @Req() req: any) {
    this.assertGlobalAdmin(req);
    return this.usersService.updateRole(id, role);
  }

  @Get("stats")
  async getStats(@Req() req: any) {
    this.assertGlobalAdmin(req);
    return this.usersService.getStats();
  }

  @Get("backups")
  async getBackups(@Req() req: any) {
    this.assertGlobalAdmin(req);
    return this.prisma.backupLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    });
  }


  @Post("backups/trigger")
  async triggerBackupPost(@Body("type") type: string, @Req() req: any) {
    this.assertGlobalAdmin(req);
    return this.backupsService.triggerBackup(type);
  }

  @Patch("backups/trigger")
  async triggerBackupPatch(@Body("type") type: string, @Req() req: any) {
    this.assertGlobalAdmin(req);
    return this.backupsService.triggerBackup(type);
  }
  @Delete('users/:id')
  async deleteUser(@Param('id') id: string, @Req() req: any) {
    let user;
    try {
      user = await this.prisma.user.findUnique({ where: { id } });
    } catch (err: any) {
      if (err?.code === 'P2022') {
        throw new BadRequestException("Database schema mismatch: missing column 'contractActive'. Run `npx prisma migrate dev --name add-contract-active` and `npx prisma generate`.");
      }
      throw err;
    }

    if (!user) throw new NotFoundException('Usuário não encontrado');

     if (user.role === 'ADMIN' && user.accountType == 'PERSONAL') {
      throw new ForbiddenException('Não é possível apagar o Admin global!');
    } 
    const admin = await this.prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!admin || admin.role !== 'ADMIN') {
      throw new ForbiddenException('Apenas administradores podem excluir usuários');
    }

    // Only global admins can delete users
    if (admin.accountType === 'ENTERPRISE') {
      throw new ForbiddenException('Apenas administradores globais podem excluir usuários');
    }

    try {
      return await this.prisma.user.delete({ where: { id } });
    } catch (error) {
      console.error('Erro ao deletar usuário:', error);
      throw new ForbiddenException('Não é possível apagar este usuário devido a dependências');
    } finally{}
  }
}
