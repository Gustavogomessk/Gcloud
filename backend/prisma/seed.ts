import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";
import 'dotenv/config'

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Iniciando seed do banco de dados...");

  // Verificar se já existe um admin
  const existingAdmin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
  });

  if (existingAdmin) {
    console.log("✅ Admin já existe no banco de dados");
    return;
  }

  // Criar admin padrão
  const adminPassword = await bcrypt.hash("admin123", 10);
  
  const admin = await prisma.user.create({
    data: {
      email: "admin@gcloud.com",
      password: adminPassword,
      name: "Administrador GCloud",
      role: "ADMIN",
      accountType: "PERSONAL",
      isActive: true,
    },
  });

  console.log("✅ Admin criado com sucesso!");
  console.log("📧 Email: admin@gcloud.com");
  console.log("🔑 Senha: admin123");
  console.log("⚠️  IMPORTANTE: Altere a senha após o primeiro login!");
}

main()
  .catch((e) => {
    console.error("❌ Erro ao executar seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

