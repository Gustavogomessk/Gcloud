import { Controller, Get, Req, UseGuards, NotFoundException } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PrismaService } from "../prisma/prisma.service";

@Controller("users")
export class UsersController {
  constructor(private prisma: PrismaService) {}

  @Get("me")
  @UseGuards(JwtAuthGuard)
  async me(@Req() req: any) {
    const user = await this.prisma.user.findUnique({
      where: { id: req.user.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        accountType: true,
        companyId: true,
        company: { select: { id: true, name: true } },
        twoFAEnabled: true,
      },
    });
    if (!user) throw new NotFoundException("Usuário não encontrado");
    return user;
  }
}
