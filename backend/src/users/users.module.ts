import { Module } from "@nestjs/common";
import { UsersService } from "./users.service";
import { AdminController } from "./admin.controller";
import { BackupsModule } from "../backups/backups.module";

@Module({
  imports: [BackupsModule],
  providers: [UsersService],
  controllers: [AdminController],
  exports: [UsersService],
})
export class UsersModule {}
