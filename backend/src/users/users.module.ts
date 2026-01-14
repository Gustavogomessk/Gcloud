import { Module } from "@nestjs/common";
import { UsersService } from "./users.service";
import { AdminController } from "./admin.controller";
import { BackupsModule } from "../backups/backups.module";
import { UsersController } from "./users.controller";

@Module({
  imports: [BackupsModule],
  providers: [UsersService],
  controllers: [AdminController, UsersController],
  exports: [UsersService],
})
export class UsersModule {}
