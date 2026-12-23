import type { Response } from 'express';
import type { ConfigService } from '@nestjs/config';

/** Removes both sign-in cookies, with the options they were set with. */
export function clearAuthCookies(res: Response, config: ConfigService) {
  const isProduction = config.get<string>('NODE_ENV') === 'production';
  for (const name of ['refreshToken', 'accessToken'])
    res.clearCookie(name, {
      path: '/',
      secure: isProduction,
      sameSite: isProduction ? 'none' : 'lax',
    });
}
