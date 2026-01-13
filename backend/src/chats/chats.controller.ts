import { Controller, Post, Get, Body, Param, UseGuards, Req } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ChatsService } from "./chats.service";

@Controller("chats")
@UseGuards(JwtAuthGuard)
export class ChatsController {
  constructor(private readonly chatsService: ChatsService) { }

  @Post("private")
  async createPrivateChat(@Req() req: any, @Body("userId") otherUserId: string) {
    return this.chatsService.createPrivateChat(req.user.sub, otherUserId);
  }

  @Post("group")
  async createGroupChat(@Req() req: any, @Body() body: { name: string; description?: string }) {
    return this.chatsService.createGroupChat(req.user.sub, body.name, body.description);
  }
  @Get("users")
  async listUsers(@Req() req: any) {
    return this.chatsService.listUsersForChat(req.user.sub);
  }

  @Get()
  async listChats(@Req() req: any) {
    return this.chatsService.listChats(req.user.sub);
  }

  @Get(":id")
  async getChat(@Req() req: any, @Param("id") id: string) {
    return this.chatsService.getChat(id, req.user.sub);
  }

  @Post(":id/messages")
  async sendMessage(
    @Req() req: any,
    @Param("id") id: string,
    @Body() body: { content: string; type?: "TEXT" | "IMAGE" | "FILE" | "VIDEO"; fileId?: string }
  ) {
    return this.chatsService.sendMessage(id, req.user.sub, body.content, body.type || "TEXT", body.fileId);
  }

  @Post(":id/members")
  async addMember(@Req() req: any, @Param("id") id: string, @Body("email") email: string) {
    return this.chatsService.addMemberToGroup(id, email, req.user.sub);
  }

  @Post(":id/messages/:messageId/read")
  async markAsRead(@Req() req: any, @Param("id") id: string, @Param("messageId") messageId: string) {
    return this.chatsService.markAsRead(id, req.user.sub, messageId);
  }



}

