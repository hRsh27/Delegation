import { ApiError } from '../../api/http';
import { checklistInstanceApi, type ChecklistInstance } from '../../api/checklistInstances';
import { isSubmittedStatus } from './instance/PhotoRemovalContext';

/** The server never saw it for these, so there is nothing to look up. */
const REFUSED = [401, 403, 404, 429];

/**
 * Submits a run. A weak connection can lose the reply after the server took it, and a second try is then refused.
 * So before saying it failed, the run is read once: if it is in, it is in.
 */
export const submitRun = async (id: string): Promise<{ data: ChecklistInstance }> => {
  try {
    return await checklistInstanceApi.submit(id);
  } catch (error) {
    if (error instanceof ApiError && REFUSED.includes(error.status)) throw error;
    const run = await checklistInstanceApi.getOne(id).catch(() => null);
    if (run && isSubmittedStatus(run.data.verificationStatus)) return run;
    throw error;
  }
};
