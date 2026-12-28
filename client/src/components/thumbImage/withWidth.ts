/** A smaller copy of an uploaded picture. Anything not from our uploads, such as a photo still on the phone, stays as it is. */
export const withWidth = (src: string, width: number) =>
  (src.includes('/uploads/') ? `${src}${src.includes('?') ? '&' : '?'}w=${width}` : src);
