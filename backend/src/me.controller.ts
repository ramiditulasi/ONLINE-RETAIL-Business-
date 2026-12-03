import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthUser } from './auth/auth.guard';
import { CurrentUser } from './auth/current-user.decorator';

@Controller('me')
@UseGuards(AuthGuard)
export class MeController {
  /** Frontend calls this after login to learn the role (customer / admin). */
  @Get()
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
