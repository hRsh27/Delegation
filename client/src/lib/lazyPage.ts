import { createElement, lazy, useState, type FunctionComponent } from 'react';

/**
 * A page whose code arrives on its own, like `lazy`. Once `preload` has brought it, it shows at once: `lazy` alone would
 * still flash its loading state, and React keeps one of those up for 300ms.
 */
export const lazyPage = <Props extends object>(load: () => Promise<FunctionComponent<Props>>) => {
  let ready: FunctionComponent<Props> | undefined;
  const preload = async () => {
    ready ??= await load();
    return { default: ready };
  };
  const Loading = lazy(preload);
  const Page = (props: Props) => {
    const [View] = useState<FunctionComponent<Props>>(() => ready ?? Loading);
    return createElement(View, props);
  };
  return Object.assign(Page, { preload });
};
