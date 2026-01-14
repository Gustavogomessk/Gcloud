import { Injectable, BadRequestException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import * as bcrypt from "bcrypt";

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async createUser(
    email: string, 
    password: string, 
    name?: string, 
    accountType: "PERSONAL" | "ENTERPRISE" = "PERSONAL",
    companyAdminEmail?: string
  ) {
    const exists = await this.prisma.user.findUnique({
      where: { email },
    });

    if (exists) {
      throw new BadRequestException("E-mail já cadastrado");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        accountType,
        companyAdminEmail: accountType === "ENTERPRISE" ? companyAdminEmail : null,
      },
    });

    // Se for conta empresarial, criar convite pendente
    if (accountType === "ENTERPRISE" && companyAdminEmail) {
      // Buscar empresa pelo email do admin
      const admin = await this.prisma.user.findUnique({
        where: { email: companyAdminEmail },
        include: { company: true },
      });

      if (admin && admin.company) {
        await this.prisma.companyInvite.create({
          data: {
            companyId: admin.company.id,
            userEmail: email,
            status: "PENDING",
          },
        });
      }
    }

    return user;
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  // Admin Methods
  async findAll() {
    // Try selecting with the new column; if the DB schema hasn't been migrated yet,
    // gracefully fallback to a compatible select to avoid crashing the server.
    try {
      return await this.prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          name: true,
          isActive: true,
          role: true,
          accountType: true,
          contractActive: true,
          companyId: true,
          company: {
            select: {
              id: true,
              name: true,
            },
          },
          createdAt: true,
          _count: {
            select: { files: true },
          },
        },
      });
    } catch (err: any) {
      // Prisma P2022 = column does not exist. Fallback to a safe select without contractActive
      if (err?.code === 'P2022') {
        // eslint-disable-next-line no-console
        console.warn("Prisma schema mismatch detected (missing User.contractActive). Returning users without contractActive. Run 'npx prisma migrate dev --name add-contract-active' and 'npx prisma generate'.");
        return this.prisma.user.findMany({
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            email: true,
            name: true,
            isActive: true,
            role: true,
            accountType: true,
            companyId: true,
            company: {
              select: {
                id: true,
                name: true,
              },
            },
            createdAt: true,
            _count: {
              select: { files: true },
            },
          },
        });
      }
      throw err;
    }
  }

  async toggleUserStatus(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("Usuário não encontrado");

    return this.prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
    });
  }

  async updateRole(id: string, role: "USER" | "ADMIN") {
    return this.prisma.user.update({
      where: { id },
      data: { role },
    });
  }

  async updatePassword(id: string, newPassword: string) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    return this.prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
    });
  }

  async getStats() {
    const totalUsers = await this.prisma.user.count();
    const totalFiles = await this.prisma.file.count();
    const totalSize = await this.prisma.file.aggregate({
      _sum: { size: true },
    });

    return {
      totalUsers,
      totalFiles,
      totalSize: totalSize._sum.size || 0,
    };
  }
}
