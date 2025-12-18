import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { FilesModule } from './files/files.module';
import { UsersModule } from './users/users.module';
import { GroupsModule } from './groups/groups.module';
import { ChatsModule } from './chats/chats.module';
import { CompaniesModule } from './companies/companies.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule, 
    FilesModule, 
    UsersModule, 
    GroupsModule,
    ChatsModule,
    CompaniesModule
  ],
})
export class AppModule {}
