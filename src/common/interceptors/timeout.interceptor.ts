import {
    Injectable,
    NestInterceptor,
    ExecutionContext,
    CallHandler,
    RequestTimeoutException,
} from '@nestjs/common';
import { Observable, throwError, TimeoutError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';
import { ErrorCodes } from '../constants/error-codes.js';

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
    private readonly timeoutMs: number;

    constructor(timeoutMs = 30000) {
        this.timeoutMs = timeoutMs;
    }

    intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
        return next.handle().pipe(
            timeout(this.timeoutMs),
            catchError((err) => {
                if (err instanceof TimeoutError) {
                    return throwError(
                        () =>
                            new RequestTimeoutException({
                                code: ErrorCodes.REQUEST_TIMEOUT,
                                message: 'Request timeout',
                            }),
                    );
                }
                return throwError(() => err);
            }),
        );
    }
}
