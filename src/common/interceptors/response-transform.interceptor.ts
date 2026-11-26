import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

@Injectable()
export class ResponseTransformInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next.handle().pipe(
      map((data) => {
        // No envolver si ya tiene estructura estándar (meta, success, data, pagination)
        if (data && typeof data === 'object') {
          if ('meta' in data || 'success' in data || 'pagination' in data) {
            return data;
          }
        }
        return { data };
      }),
    );
  }
}
