import { Injectable } from '@nestjs/common';
import { Query, Document } from 'mongoose';

export interface PaginatedResult<T> {
    data: T[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    };
}

@Injectable()
export class PaginationService {
    async paginate<T extends Document>(
        query: Query<T[], T>,
        countQuery: Query<number, T>,
        page = 1,
        limit = 10,
    ): Promise<PaginatedResult<T>> {
        const safePage = Math.max(1, page);
        const safeLimit = Math.min(100, Math.max(1, limit));
        const skip = (safePage - 1) * safeLimit;

        const [data, total] = await Promise.all([
            query.skip(skip).limit(safeLimit).exec(),
            countQuery.exec(),
        ]);

        const totalPages = Math.ceil(total / safeLimit);

        return {
            data,
            meta: {
                page: safePage,
                limit: safeLimit,
                total,
                totalPages,
                hasNext: safePage < totalPages,
                hasPrev: safePage > 1,
            },
        };
    }
}
