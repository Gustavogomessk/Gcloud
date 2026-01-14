import { Injectable, Logger } from "@nestjs/common";
import { join } from "path";
import * as fs from "fs";
import { promisify } from "util";
import { exec as _exec } from "child_process";
import { PrismaService } from "../prisma/prisma.service";

const exec = promisify(_exec);

@Injectable()
export class BackupsService {
  private readonly logger = new Logger(BackupsService.name);

  constructor(private prisma: PrismaService) {}

  private ensureDir(dir: string) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  async triggerBackup(type: string) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const baseBackupDir = process.env.BACKUP_DIR || join(process.cwd(), "backups");
    this.ensureDir(baseBackupDir);

    const targetDir = join(baseBackupDir, `${type.toLowerCase()}-${timestamp}`);
    this.ensureDir(targetDir);

    try {
      if (type === "DB") {
        const dbUrl = process.env.DATABASE_URL;
        if (!dbUrl) {
          const msg = "DATABASE_URL not configured";
          await this.prisma.backupLog.create({ data: { type, status: "FAILED", message: msg } });
          return { status: "FAILED", message: msg };
        }

        // Filenames
        const dumpFile = join(targetDir, `db-backup-${timestamp}.dump`);

        // pg_dump must be available on the host. Use --dbname to pass connection URI.
        const cmd = `pg_dump --dbname=\"${dbUrl}\" -F c -f \"${dumpFile}\"`;
        this.logger.log(`Running DB dump: ${cmd}`);

        await exec(cmd, { env: process.env });

        const message = `DB dump created: ${dumpFile}`;
        await this.prisma.backupLog.create({ data: { type, status: "SUCCESS", message } });
        return { status: "SUCCESS", message };
      } else if (type === "SYSTEM") {
        const uploadsDir = join(process.cwd(), "uploads");
        if (!fs.existsSync(uploadsDir)) {
          const msg = "Uploads directory not found";
          await this.prisma.backupLog.create({ data: { type, status: "FAILED", message: msg } });
          return { status: "FAILED", message: msg };
        }

        const dest = join(targetDir, "uploads");

        // Use fs.cp if available (Node >= 16.7). Otherwise fallback to recursive copy
        if ((fs as any).cp) {
          await (fs as any).promises.cp(uploadsDir, dest, { recursive: true });
        } else {
          // simple recursive copy
          await copyDirRecursive(uploadsDir, dest);
        }

        const message = `Uploads copied to: ${dest}`;
        await this.prisma.backupLog.create({ data: { type, status: "SUCCESS", message } });
        return { status: "SUCCESS", message };
      } else {
        const msg = `Tipo de backup inválido: ${type}`;
        await this.prisma.backupLog.create({ data: { type, status: "FAILED", message: msg } });
        return { status: "FAILED", message: msg };
      }
    } catch (error: any) {
      this.logger.error("Backup failed", error?.stack || error?.message || error);
      const message = `Erro no backup: ${error?.message || String(error)}`;
      await this.prisma.backupLog.create({ data: { type, status: "FAILED", message } });
      return { status: "FAILED", message };
    }
  }
}

async function copyDirRecursive(src: string, dest: string) {
  const entries = await fs.promises.readdir(src, { withFileTypes: true });
  await fs.promises.mkdir(dest, { recursive: true });
  for (const entry of entries) {
    const srcPath = join(src, entry.name);
    const destPath = join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDirRecursive(srcPath, destPath);
    } else if (entry.isSymbolicLink()) {
      const link = await fs.promises.readlink(srcPath);
      await fs.promises.symlink(link, destPath);
    } else {
      await fs.promises.copyFile(srcPath, destPath);
    }
  }
}
