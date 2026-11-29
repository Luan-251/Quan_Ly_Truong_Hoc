import { Outlet } from 'react-router-dom';
import { Icon, ThemeSwitch } from '@/components/ui';

const FEATURES = [
  'Thời khóa biểu, lịch thi cập nhật theo từng buổi',
  'Kết quả học tập theo từng học kỳ (Thông tư 22)',
  'Sổ liên lạc điện tử giữa nhà trường và phụ huynh',
  'Phân quyền riêng cho học sinh, giáo viên và quản trị',
];

/** Khung màn hình đăng nhập / đổi mật khẩu: bên trái giới thiệu trường, bên phải biểu mẫu. */
export function AuthLayout() {
  return (
    <div className="relative grid min-h-full grid-cols-1 nav:grid-cols-[1fr_600px]">
      <div className="fixed right-4 top-4 z-[60]">
        <ThemeSwitch />
      </div>
      <section
        className="flex flex-col justify-between gap-10 px-6 py-10 text-white nav:px-[72px] nav:py-16"
        style={{ background: 'linear-gradient(140deg, #1757d8 0%, #0b1f55 100%)' }}
      >
        <div className="flex items-center gap-3">
          <div className="grid h-[46px] w-[46px] place-items-center rounded-[10px] bg-white/15">
            <Icon name="school" size={30} />
          </div>
          <div>
            <div className="text-lg font-bold">TRƯỜNG THPT SAO MAI</div>
            <div className="text-[13px] text-[#c9daff]">Cổng thông tin học đường</div>
          </div>
        </div>
        <div>
          <h2 className="m-0 mb-4 max-w-[560px] text-[30px] font-bold leading-tight nav:text-[40px]">
            Học tập minh bạch, kết nối gia đình và nhà trường
          </h2>
          <p className="m-0 max-w-[500px] text-base text-[#c9daff]">
            Tra cứu thời khóa biểu, lịch thi, điểm số và nhắc nhở ở cùng một nơi. Dành cho học sinh,
            giáo viên và ban quản trị nhà trường.
          </p>
          <ul className="mt-7 flex list-none flex-col gap-3 p-0">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2.5 font-medium">
                <span className="grid h-[22px] w-[22px] flex-none place-items-center rounded-full bg-white/20">
                  <Icon name="check" size={14} />
                </span>
                {f}
              </li>
            ))}
          </ul>
        </div>
        <div className="text-xs text-[#9db6e8]">
          © 2026 Trường THPT Sao Mai · Hỗ trợ: phongdaotao@saomai.edu.vn · 028 3812 4567
        </div>
      </section>
      <section className="grid place-items-center px-6 py-10">
        <Outlet />
      </section>
    </div>
  );
}
