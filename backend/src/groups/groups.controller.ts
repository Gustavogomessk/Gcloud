import { Controller, Post, Get, Delete, Patch, Body, Param, Query, UseGuards, Req, ForbiddenException } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { GroupsService } from "./groups.service";
import { PrismaService } from "../prisma/prisma.service";

@Controller("groups")
@UseGuards(JwtAuthGuard)
export class GroupsController {
  constructor(
    private readonly groupsService: GroupsService,
    private prisma: PrismaService
  ) {}

  @Post()
  async createGroup(@Req() req: any, @Body() body: any) {
    // Qualquer usuário autenticado pode criar grupos
    return this.groupsService.createGroup(body.name, body.description, req.user.sub);
  }

  @Get()
  async listGroups(@Req() req: any) {
    return this.groupsService.listGroups(req.user.sub);
  }

  @Post(":id/members")
  async addMember(@Req() req: any, @Param("id") id: string, @Body() body: { email: string; permission?: "READ_ONLY" | "MODIFY" }) {
    return this.groupsService.addMember(id, body.email, req.user.sub, body.permission || "READ_ONLY");
  }

  @Delete(":id/members/:memberId")
  async removeMember(@Req() req: any, @Param("id") id: string, @Param("memberId") memberId: string) {
    return this.groupsService.removeMember(id, memberId, req.user.sub);
  }

  @Patch(":id/members/:memberId/permission")
  async updatePermission(@Req() req: any, @Param("id") id: string, @Param("memberId") memberId: string, @Body("permission") permission: "READ_ONLY" | "MODIFY") {
    return this.groupsService.updateMemberPermission(id, memberId, permission, req.user.sub);
  }

  @Get(":id/can-invite")
  async canInvite(@Req() req: any, @Param("id") id: string) {
    const canInvite = await this.groupsService.canInviteMembers(id, req.user.sub);
    return { canInvite };
  }

  @Get(":id/members")
  async getMembers(@Req() req: any, @Param("id") id: string) {
    return this.groupsService.getMembers(id, req.user.sub);
  }

  @Get(":id/files")
  async getGroupFiles(@Req() req: any, @Param("id") id: string, @Query("folderId") folderId?: string) {
    const data = await this.groupsService.getGroupFiles(id, req.user.sub);
    
    // Se folderId for fornecido, filtrar arquivos dessa pasta
    if (folderId) {
      const files = await this.prisma.file.findMany({
        where: {
          folderId,
        },
        include: {
          user: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      
      const folders = await this.prisma.folder.findMany({
        where: {
          parentId: folderId,
          groupId: id,
        },
        orderBy: { name: "asc" },
      });
      
      return { files, folders };
    }
    
    return data;
  }

  @Get(":id/can-view-members")
  async canViewMembers(@Req() req: any, @Param("id") id: string) {
    // Todos os membros podem ver outros membros
    return { canView: true };
  }

  @Delete(":id")
  async deleteGroup(@Req() req: any, @Param("id") id: string) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.sub } });
    return this.groupsService.deleteGroup(id, req.user.sub, user?.role || "USER");
  }

  @Get(":id/is-owner")
  async isOwner(@Req() req: any, @Param("id") id: string) {
    const isOwner = await this.groupsService.isOwner(id, req.user.sub);
    const user = await this.prisma.user.findUnique({ where: { id: req.user.sub } });
    return { isOwner: isOwner || user?.role === "ADMIN" };
  }
}

