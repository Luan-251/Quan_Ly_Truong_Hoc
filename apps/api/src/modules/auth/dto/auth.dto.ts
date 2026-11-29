import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ROLES, type Role } from '@school/shared';

/*
 * Các class DTO dưới đây chỉ dùng để mô tả API trong Swagger (/api/docs).
 * Việc kiểm tra dữ liệu thật sự do schema Zod trong packages/shared đảm nhận
 * (cùng một schema với form ở frontend).
 */

export class LoginDto {
  @ApiProperty({ enum: ROLES, example: 'STUDENT' })
  role!: Role;

  @ApiProperty({
    example: 'HS2025113',
    description: 'Mã học sinh / mã giáo viên / tài khoản quản trị',
  })
  username!: string;

  @ApiProperty({ example: 'saomai2026' })
  password!: string;

  @ApiPropertyOptional({
    default: false,
    description: 'Ghi nhớ đăng nhập (refresh token sống lâu hơn)',
  })
  remember?: boolean;
}

export class RefreshDto {
  @ApiProperty()
  refreshToken!: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  currentPassword!: string;

  @ApiProperty({ description: 'Tối thiểu 8 ký tự, có chữ và số' })
  newPassword!: string;

  @ApiProperty()
  confirmPassword!: string;
}
