import {
    ExceptionFilter,
    Catch,
    ArgumentsHost,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ErrorCodes } from '../constants/error-codes.js';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(HttpExceptionFilter.name);

    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
        let code: string = ErrorCodes.INTERNAL_ERROR;
        let message = 'Internal server error';

        if (exception instanceof HttpException) {
            statusCode = exception.getStatus();
            const exceptionResponse = exception.getResponse();

            if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
                const resp = exceptionResponse as Record<string, unknown>;
                code = (resp.code as string) || this.getCodeFromStatus(statusCode);
                message = (resp.message as string) || exception.message;

                if (Array.isArray(resp.message)) {
                    message = resp.message.join(', ');
                    code = ErrorCodes.VALIDATION_ERROR;
                }
            } else {
                message = exception.message;
                code = this.getCodeFromStatus(statusCode);
            }
        } else if (exception instanceof Error) {
            message = exception.message;
        }

        const correlationId =
            (request.headers['x-correlation-id'] as string) || 'unknown';

        this.logger.error(
            `[${correlationId}] ${request.method} ${request.url} → ${statusCode} ${code}: ${message}`,
        );

        response.status(statusCode).json({
            code,
            statusCode,
            message,
            timestamp: new Date().toISOString(),
            path: request.url,
        });
    }

    private getCodeFromStatus(status: number): string {
        switch (status) {
            case 400:
                return ErrorCodes.VALIDATION_ERROR;
            case 401:
                return ErrorCodes.UNAUTHORIZED;
            case 403:
                return ErrorCodes.FORBIDDEN;
            case 404:
                return ErrorCodes.NOT_FOUND;
            case 429:
                return ErrorCodes.RATE_LIMIT_EXCEEDED;
            default:
                return ErrorCodes.INTERNAL_ERROR;
        }
    }
}
