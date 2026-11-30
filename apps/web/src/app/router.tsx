import { ROLE_PATH_PREFIX, ROLES, type Role } from '@school/shared';
import { lazy, type ReactElement } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ChangePasswordPage } from '@/features/auth/pages/ChangePasswordPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { homePathOf } from '@/features/auth/hooks';
import { useCurrentUser } from '@/features/auth/store';
import { HomePage } from '@/features/dashboard/pages/HomePage';
import { ComingSoonPage } from '@/features/dashboard/pages/ComingSoonPage';
import { NotFoundPage } from '@/features/dashboard/pages/NotFoundPage';
import { GuestOnly, RequireAuth, RequireRole } from './guards';
import { AppLayout } from './layouts/AppLayout';
import { AuthLayout } from './layouts/AuthLayout';

// Tách gói theo trang: chỉ tải trang khi người dùng mở
const StudentAttendancePage = lazy(() =>
  import('@/features/attendance/pages/StudentAttendancePage').then((m) => ({
    default: m.StudentAttendancePage,
  })),
);
const TeacherAttendancePage = lazy(() =>
  import('@/features/attendance/pages/TeacherAttendancePage').then((m) => ({
    default: m.TeacherAttendancePage,
  })),
);
const ProctoringPage = lazy(() =>
  import('@/features/exams/pages/ProctoringPage').then((m) => ({ default: m.ProctoringPage })),
);
const StudentExamsPage = lazy(() =>
  import('@/features/exams/pages/StudentExamsPage').then((m) => ({ default: m.StudentExamsPage })),
);
const StudentFeesPage = lazy(() =>
  import('@/features/fees/pages/StudentFeesPage').then((m) => ({ default: m.StudentFeesPage })),
);
const HomeroomPage = lazy(() =>
  import('@/features/homeroom/pages/HomeroomPage').then((m) => ({ default: m.HomeroomPage })),
);
const MessagesPage = lazy(() =>
  import('@/features/messages/pages/MessagesPage').then((m) => ({ default: m.MessagesPage })),
);
const NewsPage = lazy(() =>
  import('@/features/news/pages/NewsPage').then((m) => ({ default: m.NewsPage })),
);
const TeacherProfilePage = lazy(() =>
  import('@/features/profile/pages/TeacherProfilePage').then((m) => ({
    default: m.TeacherProfilePage,
  })),
);
const StudentProfilePage = lazy(() =>
  import('@/features/profile/pages/StudentProfilePage').then((m) => ({
    default: m.StudentProfilePage,
  })),
);
const SendReminderPage = lazy(() =>
  import('@/features/reminders/pages/SendReminderPage').then((m) => ({
    default: m.SendReminderPage,
  })),
);
const StudentRemindersPage = lazy(() =>
  import('@/features/reminders/pages/StudentRemindersPage').then((m) => ({
    default: m.StudentRemindersPage,
  })),
);
const AdminTeachersPage = lazy(() =>
  import('@/features/admin/pages/AdminTeachersPage').then((m) => ({
    default: m.AdminTeachersPage,
  })),
);
const AdminClassesPage = lazy(() =>
  import('@/features/admin/pages/AdminClassesPage').then((m) => ({ default: m.AdminClassesPage })),
);
const AdminTimetablePage = lazy(() =>
  import('@/features/admin/pages/AdminTimetablePage').then((m) => ({
    default: m.AdminTimetablePage,
  })),
);
const AdjustmentsPanel = lazy(() =>
  import('@/features/admin/components/AdjustmentsPanel').then((m) => ({
    default: m.AdjustmentsPanel,
  })),
);
const AdminAuditLogPage = lazy(() =>
  import('@/features/admin/pages/AdminAuditLogPage').then((m) => ({
    default: m.AdminAuditLogPage,
  })),
);
const AdminSettingsPage = lazy(() =>
  import('@/features/admin/pages/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  })),
);
const AdminAccountsPage = lazy(() =>
  import('@/features/admin/pages/AdminAccountsPage').then((m) => ({
    default: m.AdminAccountsPage,
  })),
);
const AdminAnnouncementsPage = lazy(() =>
  import('@/features/admin/pages/AdminAnnouncementsPage').then((m) => ({
    default: m.AdminAnnouncementsPage,
  })),
);
const AdminExamsPage = lazy(() =>
  import('@/features/admin/pages/AdminExamsPage').then((m) => ({ default: m.AdminExamsPage })),
);
const AdminSchoolYearPage = lazy(() =>
  import('@/features/admin/pages/AdminSchoolYearPage').then((m) => ({
    default: m.AdminSchoolYearPage,
  })),
);
const AdminStudentsPage = lazy(() =>
  import('@/features/admin/pages/AdminStudentsPage').then((m) => ({
    default: m.AdminStudentsPage,
  })),
);
const ExcelActions = lazy(() =>
  import('@/features/grades/components/ExcelActions').then((m) => ({ default: m.ExcelActions })),
);
const GradeEntryPage = lazy(() =>
  import('@/features/grades/pages/GradeEntryPage').then((m) => ({ default: m.GradeEntryPage })),
);
const StudentResultsPage = lazy(() =>
  import('@/features/grades/pages/StudentResultsPage').then((m) => ({
    default: m.StudentResultsPage,
  })),
);
const SurveysPage = lazy(() =>
  import('@/features/surveys/pages/SurveysPage').then((m) => ({ default: m.SurveysPage })),
);
const TeacherSchedulePage = lazy(() =>
  import('@/features/timetable/pages/TeacherSchedulePage').then((m) => ({
    default: m.TeacherSchedulePage,
  })),
);
const StudentTimetablePage = lazy(() =>
  import('@/features/timetable/pages/StudentTimetablePage').then((m) => ({
    default: m.StudentTimetablePage,
  })),
);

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
