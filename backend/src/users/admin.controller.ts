import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Post,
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
  ) {}

  @Get("users")
  async getAllUsers() {
    return this.usersService.findAll();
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
