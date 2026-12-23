import { Body, Controller, Post, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { AuthGuard } from '../../common/guards/auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { clearAuthCookies } from '../auth/auth-cookies';
import type { UserDocument } from '../auth/schemas/user.schema';
import { AdminService } from './admin.service';
import { DeleteAccountDto } from './dto/admin.dto';

/**
 * What a member does to their own account that needs the deletion an admin
 * also has. It lives here because that deletion does.
 */
@Controller('users')
export class AccountController {
  constructor(
    private readonly admin: AdminService,
    private readonly config: ConfigService,
  ) {}

  @Post('me/delete')
  @UseGuards(AuthGuard)
  async deleteOwnAccount(
    @CurrentUser() user: UserDocument,
    @Body() dto: DeleteAccountDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.admin.deleteOwnAccount(
      user,
      dto.username,
      dto.password,
    );
    clearAuthCookies(res, this.config);
    return result;
  }
}
