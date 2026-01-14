import { Injectable, UnauthorizedException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { authenticator } from "otplib";
import * as qrcode from "qrcode";
import { UsersService } from "../users/users.service";
import { hash } from "node_modules/bcryptjs/umd/types";

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private usersService: UsersService
  ) { }

  // auth.service.ts ou auth.controller.ts (dependendo de onde cria o usuário)
  async registerUser(data: {
    email: string;
    password: string;
    name?: string;
    accountType: "PERSONAL" | "ENTERPRISE";
    companyAdminEmail?: string;
  }) {
    // 1️⃣ Criar usuário
    const hashedPassword = await bcrypt.hash(data.password, 10);
    const newUser = await this.prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword, // ✅ agora é string
        name: data.name,
        accountType: data.accountType,
      },
    });

    // 2️⃣ Se for empresarial, criar convite
    if (data.accountType === "ENTERPRISE" && data.companyAdminEmail) {
      // 1️⃣ Encontrar o usuário administrador pelo email
      const adminUser = await this.prisma.user.findUnique({
        where: { email: data.companyAdminEmail },
      });

      if (!adminUser) {
        throw new BadRequestException("Administrador da empresa não encontrado");
      }

      // 2️⃣ Buscar a empresa dele
      const company = await this.prisma.company.findFirst({
        where: { adminId: adminUser.id },
      });

      if (!company) {
        throw new BadRequestException("Empresa do administrador não encontrada");
      }

      // 3️⃣ Criar convite
      await this.prisma.companyInvite.create({
        data: {
          companyId: company.id,
          userEmail: newUser.email,
        },
      });
    }


    return newUser;
  }

  generateToken(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      accountType: user.accountType, // <--- aqui
    };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async login(email: string, password: string, twoFACode?: string) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: email! } // garante que não é null
    });
    const user = existingUser;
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
