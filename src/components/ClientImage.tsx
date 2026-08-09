"use client";

import { useCallback, useEffect, useState } from "react";
import type { ImgHTMLAttributes } from "react";

interface ClientImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "onError"> {
  fallbackSrc?: string;
}

export default function ClientImage({
  src,
  alt,
  fallbackSrc = "/covers/game-cover.svg",
  className,
  ...props
}: ClientImageProps) {
  const [currentSrc, setCurrentSrc] = useState(src);

  useEffect(() => {
    setCurrentSrc(src);
  }, [src]);

  const handleError = useCallback(() => {
    if (currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    }
  }, [currentSrc, fallbackSrc]);

  return <img src={currentSrc} alt={alt} className={className} onError={handleError} {...props} />;
}
