import { Controller, Get, Res } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';
import { readFileSync } from 'fs';
import { join } from 'path';

@ApiTags('security')
@Controller()
export class SecurityController {
  private readonly securityTxt: string;

  constructor() {
    // Load the tracked public file. Both endpoints below serve this content,
    // so a second ignored copy under public/.well-known is unnecessary.
    const filePath = join(
      __dirname,
      '..',
      '..',
      '..',
      'public',
      'security.txt',
    );
    this.securityTxt = readFileSync(filePath, 'utf-8');
  }

  @Public()
  @Get('.well-known/security.txt')
  @ApiOperation({ summary: 'Get a security text archive (Public route)' })
  getSecurityTxtWellKnown(@Res() res: Response) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
    res.send(this.securityTxt);
  }

  @Public()
  @Get('security.txt')
  @ApiOperation({ summary: 'Get a security text archive (Direct archive)' })
  getSecurityTxtRoot(@Res() res: Response) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
    res.send(this.securityTxt);
  }
}
