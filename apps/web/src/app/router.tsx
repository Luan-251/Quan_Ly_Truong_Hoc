import { ROLE_PATH_PREFIX, ROLES, type Role } from '@school/shared';
import type { ReactElement } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ChangePasswordPage } from '@/features/auth/pages/ChangePasswordPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { homePathOf } from '@/features/auth/hooks';
import { useCurrentUser } from '@/features/auth/store';
import { HomePage } from '@/features/dashboard/pages/HomePage';
import { ComingSoonPage } from '@/features/dashboard/pages/ComingSoonPage';
import { NotFoundPage } from '@/features/dashboard/pages/NotFoundPage';
import { StudentAttendancePage } from '@/features/attendance/pages/StudentAttendancePage';
import { TeacherAttendancePage } from '@/features/attendance/pages/TeacherAttendancePage';
import { ProctoringPage } from '@/features/exams/pages/ProctoringPage';
import { StudentExamsPage } from '@/features/exams/pages/StudentExamsPage';
import { StudentFeesPage } from '@/features/fees/pages/StudentFeesPage';
import { HomeroomPage } from '@/features/homeroom/pages/HomeroomPage';
import { MessagesPage } from '@/features/messages/pages/MessagesPage';
import { NewsPage } from '@/features/news/pages/NewsPage';
import { TeacherProfilePage } from '@/features/profile/pages/TeacherProfilePage';
import { StudentProfilePage } from '@/features/profile/pages/StudentProfilePage';
import { SendReminderPage } from '@/features/reminders/pages/SendReminderPage';
import { StudentRemindersPage } from '@/features/reminders/pages/StudentRemindersPage';
import { AdminTeachersPage } from '@/features/admin/pages/AdminTeachersPage';
import { AdminClassesPage } from '@/features/admin/pages/AdminClassesPage';
import { AdminTimetablePage } from '@/features/admin/pages/AdminTimetablePage';
import { AdjustmentsPanel } from '@/features/admin/components/AdjustmentsPanel';
import { AdminAuditLogPage } from '@/features/admin/pages/AdminAuditLogPage';
import { AdminSettingsPage } from '@/features/admin/pages/AdminSettingsPage';
import { AdminAccountsPage } from '@/features/admin/pages/AdminAccountsPage';
import { AdminAnnouncementsPage } from '@/features/admin/pages/AdminAnnouncementsPage';
import { AdminExamsPage } from '@/features/admin/pages/AdminExamsPage';
import { AdminSchoolYearPage } from '@/features/admin/pages/AdminSchoolYearPage';
import { AdminStudentsPage } from '@/features/admin/pages/AdminStudentsPage';
import { ExcelActions } from '@/features/grades/components/ExcelActions';
import { GradeEntryPage } from '@/features/grades/pages/GradeEntryPage';
import { StudentResultsPage } from '@/features/grades/pages/StudentResultsPage';
import { SurveysPage } from '@/features/surveys/pages/SurveysPage';
import { TeacherSchedulePage } from '@/features/timetable/pages/TeacherSchedulePage';
import { StudentTimetablePage } from '@/features/timetable/pages/StudentTimetablePage';
import { GuestOnly, RequireAuth, RequireRole } from './guards';
import { AppLayout } from './layouts/AppLayout';
import { AuthLayout } from './layouts/AuthLayout';

/** "/" → trang chủ theo vai trò (hoặc trang đăng nhập nếu chưa đăng nhập). */
function RootRedirect() {
  const user = useCurrentUser();
  return <Navigate to={user ? homePathOf(user.role) : '/dang-nhap'} replace />;
}

/** Các trang chức năng theo vai trò (key = đường dẫn con, khớp với menu trong packages/shared). */
const PAGES: Record<Role, Record<string, ReactElement>> = {
  STUDENT: {
    'thoi-khoa-bieu': <StudentTimetablePage />,
    'ket-qua': <StudentResultsPage />,
    'lich-thi': <StudentExamsPage />,
    'chuyen-can': <StudentAttendancePage />,
    'ho-so': <StudentProfilePage />,
    'hoc-phi': <StudentFeesPage />,
    'so-lien-lac': <MessagesPage role="STUDENT" />,
    'nhac-nho': <StudentRemindersPage />,
    'khao-sat': <SurveysPage role="STUDENT" />,
    'tin-tuc': <NewsPage role="STUDENT" />,
  },
  TEACHER: {
    'lich-day': <TeacherSchedulePage />,
    'diem-danh': <TeacherAttendancePage />,
    'lop-chu-nhiem': <HomeroomPage />,
    'lich-coi-thi': <ProctoringPage />,
    'gui-nhac-nho': <SendReminderPage />,
    'nhap-diem': <GradeEntryPage excelActions={(ctx) => <ExcelActions {...ctx} />} />,
    'ho-so': <TeacherProfilePage />,
    'so-lien-lac': <MessagesPage role="TEACHER" />,
    'khao-sat': <SurveysPage role="TEACHER" />,
    'tin-tuc': <NewsPage role="TEACHER" />,
  },
  ADMIN: {
    'hoc-sinh': <AdminStudentsPage />,
    'giao-vien': <AdminTeachersPage />,
    'lop-mon': <AdminClassesPage />,
    'thoi-khoa-bieu': <AdminTimetablePage />,
    'lich-thi': <AdminExamsPage />,
    'thong-bao': <AdminAnnouncementsPage />,
    'tai-khoan': <AdminAccountsPage />,
    'nhat-ky': <AdminAuditLogPage />,
    'cau-hinh': <AdminSettingsPage />,
    'nam-hoc': <AdminSchoolYearPage adjustments={<AdjustmentsPanel />} />,
  },
};

/** Khu vực của một vai trò: /hs/*, /gv/*, /qt/* */
function roleRoutes(role: Role) {
  return {
    path: `/${ROLE_PATH_PREFIX[role]}`,
    element: (
      <RequireAuth>
        <RequireRole role={role}>
          <AppLayout />
        </RequireRole>
      </RequireAuth>
    ),
    children: [
      { index: true, element: <HomePage /> },
      ...Object.entries(PAGES[role]).map(([path, element]) => ({ path, element })),
      // Trang chưa làm xong: hiện trang "đang xây dựng"
      { path: ':pageKey', element: <ComingSoonPage role={role} /> },
    ],
  };
}

export const router = createBrowserRouter(
  [
    { path: '/', element: <RootRedirect /> },
    {
      element: <AuthLayout />,
      children: [
        {
          path: '/dang-nhap',
          element: (
            <GuestOnly>
              <LoginPage />
            </GuestOnly>
          ),
        },
        {
          path: '/doi-mat-khau',
          element: (
            <RequireAuth>
              <ChangePasswordPage />
            </RequireAuth>
          ),
        },
      ],
    },
    ...ROLES.map(roleRoutes),
    { path: '*', element: <NotFoundPage /> },
  ],
  {
    // Bật sớm hành vi của React Router v7 (dễ nâng cấp sau này)
    future: {
      v7_relativeSplatPath: true,
      v7_fetcherPersist: true,
      v7_normalizeFormMethod: true,
      v7_partialHydration: true,
      v7_skipActionErrorRevalidation: true,
    },
  },
);
