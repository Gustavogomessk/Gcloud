import { Module } from "@nestjs/common";
import { UsersService } from "./users.service";
import { AdminController } from "./admin.controller";

@Module({
  providers: [UsersService],
  controllers: [AdminController],
  exports: [UsersService],
})
export class UsersModule {}
