export interface StandardResponse<T> {
    data: T;
}

export interface PaginatedResponse<T> {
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

export interface ErrorResponse {
    code: string;
    statusCode: number;
    message: string;
    timestamp: string;
    path: string;
}
