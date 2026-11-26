import { Module, Global } from '@nestjs/common';
import { PaginationService } from './pagination.service.js';

@Global()
@Module({
    providers: [PaginationService],
    exports: [PaginationService],
})
export class PaginationModule { }
