import { Injectable } from "@nestjs/common";
import * as fs from "fs";
import * as path from "path";

@Injectable()
export class FilesService {
  listFiles(userId: string) {
    const userPath = path.join("uploads", "users", userId);

    if (!fs.existsSync(userPath)) {
      return [];
    }

    const files = fs.readdirSync(userPath);

    return files.map((fileName) => {
      const filePath = path.join(userPath, fileName);
      const stat = fs.statSync(filePath);

      return {
        fileName,
        originalName: fileName,
        size: stat.size,
      };
    });
  }
}
