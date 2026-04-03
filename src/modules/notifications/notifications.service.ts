import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job, Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import nodemailer from 'nodemailer';

import { NotificationRepository } from 'src/modules/notifications/repositories/notification.repository';

interface EmailJobData {
  to: string;
  subject: string;
  text: string;
}

@Injectable()
export class NotificationsService {
  private readonly transporter;
  private readonly queue: Queue<EmailJobData>;

  constructor(
    private readonly configService: ConfigService,
    private readonly notificationRepository: NotificationRepository,
  ) {
    const smtpHost =
      this.configService.get<string>('SMTP_HOST') ?? process.env.SMTP_HOST ?? 'localhost';
    const smtpPort = Number(
      this.configService.get<string>('SMTP_PORT') ?? process.env.SMTP_PORT ?? '587',
    );
    const smtpUser = this.configService.get<string>('SMTP_USER') ?? process.env.SMTP_USER ?? '';
    const smtpPass = this.configService.get<string>('SMTP_PASS') ?? process.env.SMTP_PASS ?? '';

    this.transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const connection = new Redis(
      this.configService.get<string>('redis.url', 'redis://localhost:6379'),
    );
    this.queue = new Queue<EmailJobData>('email-jobs', { connection });

    const workerConnection = new Redis(
      this.configService.get<string>('redis.url', 'redis://localhost:6379'),
      { maxRetriesPerRequest: null },
    );
    void new Worker<EmailJobData>(
      'email-jobs',
      async (job: Job<EmailJobData>) => this.sendEmailNow(job.data),
      { connection: workerConnection },
    );
  }

  /** Lists in-app notifications for a user in tenant. */
  async list(tenantId: string, userId: string) {
    return this.notificationRepository.listByUser(tenantId, userId);
  }

  /** Marks one notification as read. */
  async markRead(id: string): Promise<void> {
    await this.notificationRepository.markRead(id);
  }

  /** Marks all notifications as read for active user. */
  async markAllRead(tenantId: string, userId: string): Promise<void> {
    await this.notificationRepository.markAllRead(tenantId, userId);
  }

  /** Queues email delivery with retries and backoff. */
  async queueEmail(to: string, subject: string, text: string): Promise<void> {
    await this.queue.add(
      'send-email',
      { to, subject, text },
      {
        attempts: 5,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
      },
    );
  }

  private async sendEmailNow(data: EmailJobData): Promise<void> {
    const fromEmail =
      this.configService.get<string>('EMAIL_FROM') ??
      process.env.EMAIL_FROM ??
      'noreply@example.com';

    await this.transporter.sendMail({
      from: fromEmail,
      to: data.to,
      subject: data.subject,
      text: data.text,
    });
  }
}
