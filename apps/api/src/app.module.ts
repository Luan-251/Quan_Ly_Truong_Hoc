import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';
import { PrismaModule } from './common/prisma/prisma.module';
import { SchoolModule } from './common/school/school.module';
import { validateEnv, type Env } from './config/env';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { AuthModule } from './modules/auth/auth.module';
import { AdjustmentsModule } from './modules/adjustments/adjustments.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { ClassesModule } from './modules/classes/classes.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ExamsModule } from './modules/exams/exams.module';
import { HomeroomModule } from './modules/homeroom/homeroom.module';
import { MessagesModule } from './modules/messages/messages.module';
import { NewsModule } from './modules/news/news.module';
import { ProfileRequestsModule } from './modules/profile-requests/profile-requests.module';
import { RemindersModule } from './modules/reminders/reminders.module';
import { FeesModule } from './modules/fees/fees.module';
import { GradesModule } from './modules/grades/grades.module';
import { SchoolYearsModule } from './modules/school-years/school-years.module';
import { StudentsModule } from './modules/students/students.module';
import { SubjectsModule } from './modules/subjects/subjects.module';
import { SurveysModule } from './modules/surveys/surveys.module';
import { TeachersModule } from './modules/teachers/teachers.module';
import { TimetableModule } from './modules/timetable/timetable.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    // Đọc .env ở thư mục gốc monorepo (khi chạy local) hoặc biến môi trường (Docker/CI)
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
      validate: validateEnv,
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        secret: config.get('JWT_ACCESS_SECRET', { infer: true }),
      }),
    }),
    // Giới hạn chung: 120 request / phút / IP. Đăng nhập có giới hạn riêng chặt hơn.
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    PrismaModule,
    SchoolModule,
    AuditLogsModule,
    UsersModule,
    AuthModule,
    SchoolYearsModule,
    TimetableModule,
    GradesModule,
    StudentsModule,
    RemindersModule,
    ExamsModule,
    AttendanceModule,
    DashboardModule,
    ProfileRequestsModule,
    FeesModule,
    MessagesModule,
    SurveysModule,
    NewsModule,
    TeachersModule,
    HomeroomModule,
    ClassesModule,
    SubjectsModule,
    AdjustmentsModule,
  ],
  controllers: [AppController],
  providers: [
    // Thứ tự guard: rate limit → xác thực JWT → kiểm tra vai trò
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
