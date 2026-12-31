import type { ComponentProps } from 'react';
import { HodLateBanner, SmoothShow } from '../../components';

/** The HOD warning, opening gently: it is only known once the runs have loaded, and the list under it must not jump. The margin takes back the parent's own gap. */
export const HodLateNotice = (props: ComponentProps<typeof HodLateBanner>) => (
  <SmoothShow show={props.counts.late > 0} className="-mb-3 sm:-mb-4">
    <div className="pb-3 sm:pb-4"><HodLateBanner {...props} /></div>
  </SmoothShow>
);
