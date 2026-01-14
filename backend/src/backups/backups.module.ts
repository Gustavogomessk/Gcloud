import { Module } from "@nestjs/common";
import { BackupsService } from "./backups.service";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  providers: [BackupsService],
  exports: [BackupsService],
})
export class BackupsModule {}
