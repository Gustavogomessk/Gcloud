import { Controller, Post, Body, UseGuards, Req } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  async register(@Body() body: any) {
    return this.authService.register(
      body.email, 
      body.password, 
      body.name,
      body.accountType || "PERSONAL",
      body.companyAdminEmail
    );
  }

  @Post("login")
  async login(@Body() body: any) {
    return this.authService.login(body.email, body.password, body.twoFACode);
  }

  @Post("2fa/generate")
  @UseGuards(JwtAuthGuard)
  async generate2FA(@Req() req: any) {
    return this.authService.generate2FASecret(req.user.sub);
  }

  @Post("2fa/enable")
  @UseGuards(JwtAuthGuard)
  async enable2FA(@Req() req: any, @Body("code") code: string) {
    return this.authService.enable2FA(req.user.sub, code);
  }
}
