import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Query,
  UseGuards,
  UploadedFile,
  UseInterceptors,
  Req,
  Body,
  Res,
  NotFoundException,
} from "@nestjs/common";
import type { Response } from "express";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { extname, join } from "path";
import * as fs from "fs";
import { FilesService } from "./files.service";

@Controller("files")
@UseGuards(JwtAuthGuard)
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get()
  async listFiles(@Req() req: any, @Query("folderId") folderId?: string) {
    const userId = req.user.sub;
    const files = await this.filesService.listFiles(userId, folderId);
    const folders = await this.filesService.listFolders(userId, folderId);
    return { files, folders };
  }

  @Get(":id/download")
  async downloadFile(@Req() req: any, @Param("id") id: string, @Res() res: Response) {
    const userId = req.user.sub;
    const file = await this.filesService.getFile(userId, id);
    const filePath = join(process.cwd(), "uploads", "users", userId, file.fileName);
    
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException("Arquivo físico não encontrado");
    }

    res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.originalName)}"`);
    res.setHeader('Content-Length', file.size.toString());
    
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  }

  @Get(":id/view")
  async viewFile(@Req() req: any, @Param("id") id: string, @Res() res: Response) {
    const userId = req.user.sub;
    const file = await this.filesService.getFile(userId, id);
    const filePath = join(process.cwd(), "uploads", "users", userId, file.fileName);
    
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException("Arquivo físico não encontrado");
    }

    res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalName)}"`);
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  }

  @Get(":id/activities")
  async getFileActivities(@Req() req: any, @Param("id") id: string) {
    const userId = req.user.sub;
    return this.filesService.getFileActivities(userId, id);
  }

  @Post("upload")
  @UseInterceptors(
    FileInterceptor("file", {
      storage: diskStorage({
        destination: (req: any, file, cb) => {
          const userId = req.user.sub;
          const userPath = `uploads/users/${userId}`;

          if (!fs.existsSync(userPath)) {
            fs.mkdirSync(userPath, { recursive: true });
          }

          cb(null, userPath);
        },
        filename: (req, file, cb) => {
          const uniqueName = `${Date.now()}-${Math.round(
            Math.random() * 1e9
          )}`;
          cb(null, uniqueName + extname(file.originalname));
        },
      }),
    })
  )
  async uploadFile(
    @UploadedFile() file: any,
    @Req() req: any,
    @Body("folderId") folderId?: string
  ) {
    const userId = req.user.sub;

    await this.filesService.saveFile({
      userId,
      fileName: file.filename,
      originalName: file.originalname,
      size: file.size,
      folderId: folderId === "null" ? undefined : folderId,
      mimeType: file.mimetype,
    });

    return {
      message: "Upload realizado com sucesso",
    };
  }

  @Get("activities")
  async getActivities(@Req() req: any) {
    const userId = req.user.sub;
    return this.filesService.getActivities(userId);
  }

  @Post("folders")
  async createFolder(
    @Req() req: any,
    @Body("name") name: string,
    @Body("parentId") parentId?: string,
    @Body("groupId") groupId?: string
  ) {
    const userId = req.user.sub;
    return this.filesService.createFolder(userId, name, parentId, groupId);
  }

  @Delete("folders/:folderId")
  async deleteFolder(@Req() req: any, @Param("folderId") folderId: string) {
    const userId = req.user.sub;
    return this.filesService.deleteFolder(userId, folderId);
  }

  @Delete(":id")
  async deleteFile(@Req() req: any, @Param("id") id: string) {
    const userId = req.user.sub;
    return this.filesService.deleteFile(userId, id);
  }
}
