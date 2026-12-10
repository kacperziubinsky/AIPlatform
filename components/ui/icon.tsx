import Image from "next/image";

interface IconProps {
  src: string;
  width: number;
  height: number;
  box?: number;
  className?: string;
}

export default function Icon({ src, width, height, box, className }: IconProps) {
  const image = (
    <Image
      src={src}
      alt=""
      aria-hidden="true"
      width={Math.round(width)}
      height={Math.round(height)}
      className={box ? undefined : className}
      style={{ width, height }}
    />
  );

  if (!box) return image;
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center ${className ?? ""}`}
      style={{ width: box, height: box }}
    >
      {image}
    </span>
  );
}
