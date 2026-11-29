import type { SurveyQuestion } from '@school/shared';
import { validateAnswers } from './surveys.service';

const questions: SurveyQuestion[] = [
  { id: 'q1', text: 'Giảng bài dễ hiểu', type: 'rating' },
  { id: 'q2', text: 'Môn cần hỗ trợ', type: 'multi', options: ['Toán', 'Văn'] },
  { id: 'q3', text: 'Góp ý', type: 'text' },
];

describe('validateAnswers', () => {
  it('accepts valid answers and an empty optional text', () => {
    expect(validateAnswers(questions, { q1: 4, q2: ['Toán'] })).toBeNull();
  });

  it('rejects missing, out-of-range and unknown answers', () => {
    expect(validateAnswers(questions, { q2: ['Toán'] })).toBe('Câu 1: chưa trả lời');
    expect(validateAnswers(questions, { q1: 6, q2: ['Toán'] })).toBe('Câu 1: chọn mức 1–5');
    expect(validateAnswers(questions, { q1: 3, q2: ['Lý'] })).toBe('Câu 2: lựa chọn không hợp lệ');
    expect(validateAnswers(questions, { q1: 3, q2: ['Toán'], q9: 'x' })).toContain('không tồn tại');
  });
});
