import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../api/http', () => ({ ApiError: class extends Error { status: number; constructor(message: string, status: number) { super(message); this.status = status; } } }));
const submit = vi.fn();
const getOne = vi.fn();
vi.mock('../../api/checklistInstances', () => ({ checklistInstanceApi: { submit, getOne } }));
const { submitRun } = await import('./submitRun');
const { ApiError } = await import('../../api/http');

describe('submitRun', () => {
  beforeEach(() => { submit.mockReset(); getOne.mockReset(); });

  it('counts it as in when only the reply was lost', async () => {
    submit.mockRejectedValue(new TypeError('Failed to fetch'));
    getOne.mockResolvedValue({ data: { id: 'r1', verificationStatus: 'APPROVED' } });
    await expect(submitRun('r1')).resolves.toEqual({ data: { id: 'r1', verificationStatus: 'APPROVED' } });
  });

  it('still fails when it never went in, or the run cannot be read', async () => {
    const offline = new TypeError('Failed to fetch');
    submit.mockRejectedValue(offline);
    getOne.mockResolvedValueOnce({ data: { verificationStatus: 'NOT_SUBMITTED' } }).mockRejectedValueOnce(offline);
    await expect(submitRun('r1')).rejects.toBe(offline);
    await expect(submitRun('r1')).rejects.toBe(offline);
  });

  it('does not look when the person is not allowed', async () => {
    submit.mockRejectedValue(new ApiError('No', 403));
    await expect(submitRun('r1')).rejects.toThrow('No');
    expect(getOne).not.toHaveBeenCalled();
  });
});
