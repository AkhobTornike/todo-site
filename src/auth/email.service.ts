import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class EmailService {
  constructor(private readonly mailerService: MailerService) {}

  async sendWelcomeEmail(email: string, name: string): Promise<void> {
    await this.mailerService.sendMail({
      to: email,
      subject: 'Welcome to Todo App! 🎉',
      template: 'welcome',
      context: {
        name: name || 'User',
        email: email,
        appUrl: process.env.FRONTEND_URL || 'http://localhost:3001',
      },
    });
  }

  async sendPasswordResetEmail(
    email: string,
    name: string,
    token: string,
  ): Promise<void> {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3001'}/reset-password?token=${token}`;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Password Reset Request 🔒',
      template: 'reset-password',
      context: {
        name: name || 'User',
        resetUrl: resetUrl,
        token: token,
      },
    });
  }
}
