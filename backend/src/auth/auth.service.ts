import { Injectable, UnauthorizedException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { authenticator } from "otplib";
import * as qrcode from "qrcode";
import { UsersService } from "../users/users.service";

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private usersService: UsersService
  ) {}

  async register(
    email: string, 
    password: string, 
    name?: string, 
    accountType: "PERSONAL" | "ENTERPRISE" = "PERSONAL",
    companyAdminEmail?: string
  ) {
    return this.usersService.createUser(email, password, name, accountType, companyAdminEmail);
  }

  async login(email: string, password: string, twoFACode?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException("Credenciais inválidas ou conta desativada");
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      throw new UnauthorizedException("Credenciais inválidas");
    }

    if (user.twoFAEnabled) {
      if (!twoFACode) {
        return { requires2FA: true };
      }

      const isValid = authenticator.verify({
        token: twoFACode,
        secret: user.twoFASecret!,
      });

      if (!isValid) {
        throw new UnauthorizedException("Código 2FA inválido");
      }
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      accountType: user.accountType,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        accountType: user.accountType,
        companyId: user.companyId,
      },
    };
  }

  async generate2FASecret(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new BadRequestException("Usuário não encontrado");

    const secret = authenticator.generateSecret();
    const otpauthUrl = authenticator.keyuri(user.email, "Gcloud", secret);

    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFASecret: secret },
    });

    const qrCodeImage = await qrcode.toDataURL(otpauthUrl);
    return { secret, qrCodeImage };
  }

  async enable2FA(userId: string, code: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.twoFASecret) throw new BadRequestException("2FA não configurado");

    const isValid = authenticator.verify({
      token: code,
      secret: user.twoFASecret!,
    });

    if (!isValid) throw new BadRequestException("Código inválido");

    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFAEnabled: true },
    });

    return { message: "2FA habilitado com sucesso" };
  }
}
