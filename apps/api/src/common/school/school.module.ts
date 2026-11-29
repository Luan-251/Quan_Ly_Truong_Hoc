import { Global, Module } from '@nestjs/common';
import { SchoolContextService } from './school-context.service';

/** Module toàn cục: mọi module khác dùng được SchoolContextService mà không cần import. */
@Global()
@Module({ providers: [SchoolContextService], exports: [SchoolContextService] })
export class SchoolModule {}
