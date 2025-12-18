import {
  Controller,
  Post,
  Get,
  UseGuards,
  UploadedFile,
  UseInterceptors,
  Req,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { extname } from "path";
import * as fs from "fs";
import { FilesService } from "./files.service";

@Controller("files")
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  listFiles(@Req() req: any) {
    const userId = req.user.sub;
    return this.filesService.listFiles(userId);
  }

  @Post("upload")
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor("file", {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const userId = req.user.sub;
          const userPath = `uploads/users/${userId}`;

          if (!fs.existsSync(userPath)) {
            fs.mkdirSync(userPath, { recursive: true });
          }

          cb(null, userPath);
        },
        filename: (req, file, cb) => {
          const uniqueName =
            Date.now() + "-" + Math.round(Math.random() * 1e9);
          cb(null, uniqueName + extname(file.originalname));
        },
      }),
    })
  )
  uploadFile(@UploadedFile() file: any) {
    return {
      message: "Upload realizado com sucesso",
      fileName: file.filename,
      originalName: file.originalname,
      size: file.size,
    };
  }
}
