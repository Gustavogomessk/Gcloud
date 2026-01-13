import { Global, Module } from "@nestjs/common";
//import { PrismaModule } from "./prisma/prisma.module";
import { PrismaService } from "./prisma.service";

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
