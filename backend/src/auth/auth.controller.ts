import { Controller, Post, Body, UseGuards, Req, UnauthorizedException, NotFoundException } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import * as bcrypt from 'bcryptjs';
import { PrismaService } from "../prisma/prisma.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService, private prisma: PrismaService) { }

 @Post("register")
async register(@Body() body: { name: string; email: string; password: string; accountType: "PERSONAL" | "ENTERPRISE"; companyEmail?: string }) {
  const { name, email, password, accountType, companyEmail } = body;

  // Hash da senha
  const hashedPassword = await bcrypt.hash(password, 10);

  // Criar usuário
  const user = await this.prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      accountType,
      companyAdminEmail: accountType === "ENTERPRISE" ? companyEmail : null,
    }
  });

  // Se ENTERPRISE, criar convite
  if (accountType === "ENTERPRISE") {
    const company = await this.prisma.company.findFirst({ where: { admin: { email: companyEmail } } });
    if (company) {
      await this.prisma.companyInvite.create({
        data: {
          companyId: company.id,
          userEmail: email,
        }
      });
    }
  }

  return { message: "Usuário registrado com sucesso", userId: user.id };
}


  @Post("login")
  async login(@Body() body: { email: string; password: string; twoFACode?: string }) {
    const { email, password, twoFACode } = body;

    // Buscar usuários com esse email
    const users = await this.prisma.user.findMany({ where: { email } });

    if (users.length === 0) {
      throw new UnauthorizedException("Email ou senha inválidos");
    }

    // Se houver mais de 1 usuário com mesmo email
    if (users.length > 1) {
      // Retornar uma resposta especial pedindo escolha de ambiente
      return {
        selectEnvironment: true,
        users: users.map(u => ({
          id: u.id,
          role: u.role,
          accountType: u.accountType, // <-- aqui
        })),
      };
    }

    // Defer to authService.login which handles 2FA logic
    return this.authService.login(email, password, twoFACode);
  }

  @Post("select-environment")
  async selectEnvironment(@Body() body: { userId: string }) {
    const user = await this.prisma.user.findUnique({ where: { id: body.userId } });
    if (!user) throw new NotFoundException("Usuário não encontrado");

    return this.authService.generateToken(user);
  }



  @Post("2fa/generate")
  @UseGuards(JwtAuthGuard)
  async generate2FA(@Req() req: any) {
    return this.authService.generate2FASecret(req.user.sub);
  }

  @Post("2fa/enable")
  @UseGuards(JwtAuthGuard)
  async enable2FA(@Req() req: any, @Body("code") code: string) {
    return this.authService.enable2FA(req.user.sub, code);
  }

  @Post("2fa/disable")
  @UseGuards(JwtAuthGuard)
  async disable2FA(@Req() req: any, @Body("code") code: string) {
    return this.authService.disable2FA(req.user.sub, code);
  }

  @Post("change-password")
  @UseGuards(JwtAuthGuard)
  async changePassword(@Req() req: any, @Body() body: { currentPassword: string; newPassword: string }) {
    const { currentPassword, newPassword } = body;
    return this.authService.changePassword(req.user.sub, currentPassword, newPassword);
  }
}
