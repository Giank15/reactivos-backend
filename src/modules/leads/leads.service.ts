import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class LeadsService {
  private readonly logger = new Logger(LeadsService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }

  async sendManagerLeadNotification(params: {
    to: string;
    managerName: string;
    leadName: string;
    leadEmail: string;
    leadPhone?: string;
    leadMessage?: string;
  }) {
    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: params.to,
        subject: `Nueva consulta: ${params.managerName}`,
        text: [
          `Nombre: ${params.leadName}`,
          `Email: ${params.leadEmail}`,
          `Teléfono: ${params.leadPhone || 'No proporcionado'}`,
          '',
          'Mensaje:',
          params.leadMessage || '(sin mensaje)',
        ].join('\n'),
      });
      this.logger.log(`Correo enviado a ${params.to} por lead de encargado/a`);
    } catch (err) {
      this.logger.error(`Error enviando correo a ${params.to}`, err as Error);
    }
  }

  async sendEventLeadNotification(params: {
    to: string;
    eventTitle: string;
    leadName: string;
    leadEmail: string;
    leadPhone?: string;
    leadMessage?: string;
  }) {
    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: params.to,
        subject: `Nueva notificación: ${params.eventTitle}`,
        text: [
          `Nombre: ${params.leadName}`,
          `Email: ${params.leadEmail}`,
          `Teléfono: ${params.leadPhone || 'No proporcionado'}`,
          '',
          'Mensaje:',
          params.leadMessage || '(sin mensaje)',
        ].join('\n'),
      });
      this.logger.log(`Correo enviado a ${params.to} por lead de evento`);
    } catch (err) {
      this.logger.error(`Error enviando correo a ${params.to}`, err as Error);
    }
  }
}