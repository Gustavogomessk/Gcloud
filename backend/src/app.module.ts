import { AuthModule } from "./auth/auth.module";
import { Module } from "@nestjs/common";
import { FilesModule } from './files/files.module';

@Module({
  imports: [AuthModule, FilesModule],
})
export class AppModule {}
