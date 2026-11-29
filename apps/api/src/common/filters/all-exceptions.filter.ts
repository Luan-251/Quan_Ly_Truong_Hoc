import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';
import type { ApiError } from '@school/shared';

/**
 * Chuẩn hóa mọi lỗi trả về theo dạng { statusCode, message, errors? }
 * để frontend hiển thị thống nhất. Lỗi không lường trước → 500, chi tiết chỉ ghi log server.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exception');

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const body = this.toApiError(exception);
    if (body.statusCode >= 500) this.logger.error(exception);
    res.status(body.statusCode).json(body);
  }

  toApiError(exception: unknown): ApiError {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const r = exception.getResponse();
      if (typeof r === 'string') return { statusCode: status, message: r };
      const obj = r as { message?: string | string[]; errors?: ApiError['errors'] };
      const message = Array.isArray(obj.message) ? obj.message.join('; ') : obj.message;
      return {
        statusCode: status,
        message: message ?? exception.message,
        ...(obj.errors ? { errors: obj.errors } : {}),
      };
    }
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      // P2002: trùng ràng buộc unique; P2025: không tìm thấy bản ghi
      if (exception.code === 'P2002') {
        return { statusCode: HttpStatus.CONFLICT, message: 'Dữ liệu đã tồn tại (bị trùng)' };
      }
      if (exception.code === 'P2025') {
        return { statusCode: HttpStatus.NOT_FOUND, message: 'Không tìm thấy dữ liệu' };
      }
    }
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Lỗi hệ thống, vui lòng thử lại',
    };
  }
}
