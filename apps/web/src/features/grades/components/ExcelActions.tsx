import { useQueryClient } from '@tanstack/react-query';
import type { GradeImportPreview, GradeSheetKey } from '@school/shared';
import { useRef, useState, type ReactNode } from 'react';
import { Avatar, Button, Icon, InfoBox, Modal, toast } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { downloadFile } from '@/lib/download';

const MAX_SIZE = 2 * 1024 * 1024;

/** Hình minh họa bố cục file Excel (như bản mẫu) */
function LayoutGuide({ className }: { className: string }) {
  const B = (k: number) => <i className="cl">{k}</i>;
  const rows = [
    ['5', '1', 'HS2025101', 'Nguyễn Văn An', '8', '8,5', '', '7,25', ''],
    ['6', '2', 'HS2025113', 'Nguyễn Minh Anh', '7,5', '', '', '8', ''],
    ['7', '3', 'HS2025102', 'Trần Thị Bích', '9', '7', '', '6,5', ''],
  ];
  return (
    <div className="xlg" role="img" aria-label="Bố cục file Excel mẫu">
      <div className="xr hd">
        {['', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((h, i) => (
          <span key={i}>{h}</span>
        ))}
      </div>
      {[`BẢNG ĐIỂM – LỚP ${className}`, 'Học kỳ · Năm học', ''].map((t, i) => (
        <div key={i} className="xr opt">
          <span className="rn">{i === 0 ? B(1) : i + 1}</span>
          <span className="span">{t}</span>
        </div>
      ))}
      <div className="xr th">
        <span className="rn">{B(2)}</span>
        <span>STT</span>
        <span className="key">{B(3)}Mã HS</span>
        <span>Họ và tên</span>
        <span className="key">{B(4)}TX1</span>
        <span className="key">TX2</span>
        <span className="key">TX3</span>
        <span className="key">Giữa kỳ</span>
        <span className="key">Cuối kỳ</span>
      </div>
      {rows.map((r) => (
        <div key={r[0]} className="xr">
          {r.map((x, i) => (
            <span key={i} className={cn(i === 0 && 'rn', i === 2 && 'idc', i >= 4 && 'sc')}>
              {x}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function Step({ k, title, children }: { k: number; title: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <i className="cl">{k}</i>
      <div>
        <b className="text-[13px]">{title}</b>
        <div className="text-xs text-mut">{children}</div>
      </div>
    </div>
  );
}

const fmt = (v: number | null) => (v === null ? 'trống' : String(v).replace('.', ','));

/**
 * Nút "Nhập từ Excel" + "Xuất Excel" cho trang Nhập điểm.
 * Nhập: hộp hướng dẫn → chọn file → "Kiểm tra trước khi nhập" → xác nhận mới ghi vào CSDL.
 */
export function ExcelActions({
  sheetKey,
  locked,
  className,
}: {
  sheetKey: GradeSheetKey;
  locked: boolean;
  className: string;
}) {
  const qc = useQueryClient();
  const [guide, setGuide] = useState(false);
  const [emptyMode, setEmptyMode] = useState<'keep' | 'clear'>('keep');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<GradeImportPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const params = { ...sheetKey } as Record<string, string>;

  const download = async (template: boolean) => {
    try {
      await downloadFile(
        '/grade-sheets/export',
        { ...params, template: template ? '1' : '0' },
        `BangDiem-${className}.xlsx`,
      );
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const send = async (f: File, apply: boolean) => {
    const form = new FormData();
    form.append('file', f);
    const res = await api.post<GradeImportPreview>('/grade-sheets/import', form, {
      params: { ...params, emptyMode, apply: apply ? '1' : '0' },
    });
    return res.data;
  };

  const pick = async (f: File | undefined) => {
    if (!f) return;
    if (!/\.xlsx$/i.test(f.name)) {
      toast(
        f.name.toLowerCase().endsWith('.xls')
          ? 'File .xls (Excel 97–2003) chưa hỗ trợ. Mở bằng Excel và chọn Lưu thành .xlsx'
          : 'Chỉ nhận file Excel .xlsx',
        'error',
      );
      return;
    }
    if (f.size > MAX_SIZE) return toast('File lớn hơn 2 MB', 'error');
    setBusy(true);
    try {
      setPreview(await send(f, false));
      setFile(f);
      setGuide(false);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const apply = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const r = await send(file, true);
      await qc.invalidateQueries({ queryKey: ['grade-sheets'] });
      toast(`Đã nhập ${r.changeCount} điểm từ Excel`);
      setPreview(null);
      setFile(null);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button icon="upload" disabled={locked} onClick={() => setGuide(true)}>
        Nhập từ Excel
      </Button>
      <Button icon="download" onClick={() => void download(false)}>
        Xuất Excel
      </Button>

      <Modal
        open={guide}
        wide
        title="Nhập bảng điểm từ Excel"
        onClose={() => setGuide(false)}
        footer={
          <>
            <Button icon="download" onClick={() => void download(true)}>
              Tải file mẫu
            </Button>
            <Button onClick={() => setGuide(false)}>Hủy</Button>
            <Button
              variant="primary"
              icon="upload"
              loading={busy}
              onClick={() => input.current?.click()}
            >
              Chọn file Excel…
            </Button>
          </>
        }
      >
        <div className="text-xs text-mut">
          Ứng dụng đọc <b className="text-txt">sheet đầu tiên</b> của file theo bố cục dưới đây.
          Cách dễ nhất:{' '}
          <button
            type="button"
            className="font-medium text-pri"
            onClick={() => void download(true)}
          >
            tải file mẫu lớp {className}
          </button>{' '}
          (đã điền sẵn mã và tên học sinh), nhập điểm rồi tải lên lại.
        </div>
        <LayoutGuide className={className} />
        <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
          <Step k={1} title="Dòng 1–3: tiêu đề (không bắt buộc)">
            Ứng dụng bỏ qua mọi dòng nằm trên dòng tiêu đề cột.
          </Step>
          <Step k={2} title="Dòng tiêu đề cột (bắt buộc)">
            Phải có ô “Mã HS”. Ứng dụng tự tìm dòng này trong 20 dòng đầu. Thứ tự cột tùy ý.
          </Step>
          <Step k={3} title="Cột Mã HS: dùng để ghép học sinh">
            Ghép theo mã, không theo họ tên. Mã không thuộc lớp {className} sẽ được báo và bỏ qua.
          </Step>
          <Step k={4} title="Cột điểm: TX1, TX2, TX3, Giữa kỳ, Cuối kỳ">
            Cũng nhận “GK”, “CK”, tên có dấu hoặc không dấu. Thiếu cột nào thì điểm cột đó giữ
            nguyên.
          </Step>
        </div>
        <div>
          <div className="text-[11px] font-semibold tracking-wide text-dim">QUY TẮC GHI ĐIỂM</div>
          <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-[18px] text-[13px] text-mut">
            <li>
              Thang điểm <b className="text-txt">0 – 10</b>, tối đa 2 chữ số thập phân. Dấu phẩy
              hoặc dấu chấm đều được (8,5 = 8.5).
            </li>
            <li>Các cột STT, Họ và tên, TB môn được bỏ qua. TB môn do ứng dụng tự tính.</li>
            <li>Mỗi học sinh một dòng, mã không trùng nhau. Nhận file .xlsx, tối đa 2 MB.</li>
          </ul>
        </div>
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-1.5 text-[11px] font-semibold tracking-wide text-dim">
            Ô ĐIỂM ĐỂ TRỐNG TRONG FILE
          </legend>
          <div className="flex flex-wrap gap-4 text-xs">
            {(
              [
                ['keep', 'Giữ nguyên điểm đang có'],
                ['clear', 'Xóa điểm đang có'],
              ] as const
            ).map(([k, l]) => (
              <label key={k} className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="radio"
                  name="empty-mode"
                  className="accent-[var(--pri)]"
                  checked={emptyMode === k}
                  onChange={() => setEmptyMode(k)}
                />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
        <label
          className={cn(
            'flex cursor-pointer flex-col items-center gap-1 rounded-[10px] border-[1.5px] border-dashed border-line2 p-[18px] text-center text-mut hover:border-pri',
            drag && 'border-pri',
          )}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            void pick(e.dataTransfer.files[0]);
          }}
        >
          <Icon name="upload" size={22} />
          <b className="text-txt">Kéo thả file vào đây hoặc bấm để chọn</b>
          <span className="text-xs">.xlsx · tối đa 2 MB</span>
          <input
            ref={input}
            type="file"
            hidden
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
        </label>
      </Modal>

      <Modal
        open={!!preview}
        wide
        title="Kiểm tra trước khi nhập"
        onClose={() => setPreview(null)}
        footer={
          <>
            <Button
              onClick={() => {
                setPreview(null);
                setGuide(true);
              }}
            >
              Chọn file khác
            </Button>
            {preview && !preview.blocked ? (
              <Button variant="primary" icon="check" loading={busy} onClick={() => void apply()}>
                Nhập {preview.changeCount} điểm
              </Button>
            ) : (
              <Button variant="primary" onClick={() => setPreview(null)}>
                Đóng
              </Button>
            )}
          </>
        }
      >
        {preview && (
          <>
            <div className="text-xs text-mut">
              <b className="text-txt">{file?.name}</b> · đọc được {preview.totalRows} dòng học sinh
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {(
                [
                  ['Học sinh khớp', `${preview.matched}`, 'text-pri'],
                  ['Điểm sẽ thay đổi', `${preview.changeCount}`, 'text-green'],
                  [
                    'Ô bị lỗi',
                    `${preview.errors.length}`,
                    preview.errors.length ? 'text-red' : 'text-mut',
                  ],
                  [
                    'Mã sai / trùng',
                    `${preview.unknownCodes.length + preview.duplicateCodes.length}`,
                    preview.unknownCodes.length + preview.duplicateCodes.length
                      ? 'text-amber'
                      : 'text-mut',
                  ],
                ] as const
              ).map(([l, v, c]) => (
                <div key={l} className="rounded-lg bg-card2 px-3 py-2.5">
                  <div className={cn('num text-xl font-bold', c)}>{v}</div>
                  <div className="text-xs text-mut">{l}</div>
                </div>
              ))}
            </div>
            {preview.errors.length > 0 && (
              <div>
                <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-red">
                  LỖI · CÁC Ô NÀY SẼ BỊ BỎ QUA
                </div>
                <div className="max-h-[150px] overflow-auto rounded-lg border border-line text-[12.5px]">
                  {preview.errors.map((e, i) => (
                    <div
                      key={i}
                      className="flex gap-2.5 border-b border-line px-2.5 py-1.5 last:border-b-0"
                    >
                      <span className="num">
                        <b>{e.cell}</b> – {e.column}: {e.message}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {(preview.unknownCodes.length > 0 || preview.duplicateCodes.length > 0) && (
              <div>
                <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-amber">
                  DÒNG BỊ BỎ QUA
                </div>
                <div className="max-h-[150px] overflow-auto rounded-lg border border-line text-[12.5px]">
                  {preview.unknownCodes.map((u) => (
                    <div
                      key={`u${u.row}`}
                      className="flex gap-2.5 border-b border-line px-2.5 py-1.5 last:border-b-0"
                    >
                      <b className="num min-w-16">Dòng {u.row}</b>
                      <span>
                        Mã {u.code} không thuộc lớp {className}
                      </span>
                    </div>
                  ))}
                  {preview.duplicateCodes.map((d) => (
                    <div
                      key={`d${d.code}`}
                      className="flex gap-2.5 border-b border-line px-2.5 py-1.5 last:border-b-0"
                    >
                      <b className="num min-w-16">Dòng {d.rows.slice(1).join(', ')}</b>
                      <span>
                        Mã {d.code} trùng với dòng {d.rows[0]} (chỉ lấy dòng đầu)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {preview.missingStudents.length > 0 && (
              <div className="text-xs text-mut">
                {preview.missingStudents.length} học sinh của lớp không có trong file (giữ nguyên
                điểm):{' '}
                {preview.missingStudents
                  .slice(0, 6)
                  .map((s) => s.fullName)
                  .join(', ')}
                {preview.missingStudents.length > 6 ? '…' : ''}
              </div>
            )}
            {preview.changes.length > 0 ? (
              <div>
                <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-dim">
                  THAY ĐỔI SẼ ÁP DỤNG · {preview.changes.length} HỌC SINH
                </div>
                <div className="max-h-[260px] overflow-auto rounded-lg border border-line">
                  {preview.changes.map((c) => (
                    <div
                      key={c.studentId}
                      className="flex flex-wrap items-center gap-2.5 border-b border-line px-2.5 py-[7px] last:border-b-0"
                    >
                      <div className="flex min-w-[190px] items-center gap-2">
                        <Avatar name={c.fullName} color="#2f6fe0" size={24} />
                        <span className="text-xs font-semibold">{c.fullName}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {c.items.map((it) => (
                          <span
                            key={it.column}
                            className="rounded-md border border-line bg-card2 px-[7px] py-0.5 text-xs"
                          >
                            <em className="mr-1 not-italic text-mut">{it.column}</em>
                            {fmt(it.from)} → <b className="text-green">{fmt(it.to)}</b>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <InfoBox tone="dim">Không có điểm nào cần thay đổi.</InfoBox>
            )}
          </>
        )}
      </Modal>
    </>
  );
}
