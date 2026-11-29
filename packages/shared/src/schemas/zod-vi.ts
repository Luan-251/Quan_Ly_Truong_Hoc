import { z, ZodIssueCode, type ZodErrorMap } from 'zod';

/**
 * Thông báo lỗi mặc định của Zod bằng tiếng Việt (dùng chung cho web và api).
 * Schema nào tự ghi thông báo riêng (VD: .min(1, '...')) thì vẫn ưu tiên thông báo riêng.
 */
export const vietnameseErrorMap: ZodErrorMap = (issue, ctx) => {
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === 'undefined' || issue.received === 'null') {
        return { message: 'Bắt buộc nhập' };
      }
      return { message: 'Sai kiểu dữ liệu' };
    case ZodIssueCode.invalid_enum_value:
      return { message: `Giá trị không hợp lệ (chỉ nhận: ${issue.options.join(', ')})` };
    case ZodIssueCode.too_small:
      if (issue.type === 'string') return { message: `Tối thiểu ${issue.minimum} ký tự` };
      if (issue.type === 'number') return { message: `Giá trị tối thiểu là ${issue.minimum}` };
      return { message: `Cần ít nhất ${issue.minimum} phần tử` };
    case ZodIssueCode.too_big:
      if (issue.type === 'string') return { message: `Tối đa ${issue.maximum} ký tự` };
      if (issue.type === 'number') return { message: `Giá trị tối đa là ${issue.maximum}` };
      return { message: `Tối đa ${issue.maximum} phần tử` };
    case ZodIssueCode.invalid_string:
      return { message: 'Định dạng không hợp lệ' };
    case ZodIssueCode.invalid_date:
      return { message: 'Ngày không hợp lệ' };
    default:
      return { message: ctx.defaultError };
  }
};

z.setErrorMap(vietnameseErrorMap);
