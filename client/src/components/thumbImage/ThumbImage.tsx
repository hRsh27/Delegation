import { useState, type ImgHTMLAttributes } from 'react';
import { withWidth } from './withWidth';

type ThumbImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt' | 'width'> & {
  src: string;
  alt: string;
  width?: number;
};

export const ThumbImage = ({ src, alt, width = 320, ...rest }: ThumbImageProps) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return <img loading="lazy" decoding="async" {...rest} src={failedSrc === src ? src : withWidth(src, width)} alt={alt} onError={() => setFailedSrc(src)} />;
};
