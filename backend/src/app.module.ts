import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { FilesModule } from './files/files.module';
import { UsersModule } from './users/users.module';
import { GroupsModule } from './groups/groups.module';
import { ChatsModule } from './chats/chats.module';
import { CompaniesModule } from './companies/companies.module';
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from './prisma/prisma.module';
import { BackupsModule } from './backups/backups.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,   // 🔴 SEM ISSO QUEBRA
    }),
    PrismaModule,
    AuthModule, 
    FilesModule, 
    UsersModule, 
    GroupsModule,
    ChatsModule,
    CompaniesModule,
    BackupsModule,
  ],
})
export class AppModule {}
