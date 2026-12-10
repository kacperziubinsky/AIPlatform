const LOGO_COLORS = ["bg-emerald-700", "bg-blue-600", "bg-gray-900", "bg-orange-600", "bg-pink-700", "bg-cyan-700"];

export function logoColorFor(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return LOGO_COLORS[hash % LOGO_COLORS.length];
}

interface CompanyLogoProps {
  name: string;
  color?: string;
  size?: "sm" | "md" | "row" | "lg" | "xl";
}

const SIZE_CLASSES = {
  sm: "size-10 rounded-[10px] text-base",
  md: "size-11 rounded-[11px] text-lg",
  row: "size-[52px] rounded-[14px] text-[21px]",
  lg: "size-14 rounded-[15px] text-[22px]",
  xl: "size-16 rounded-[18px] text-[28px] sm:size-[88px] sm:rounded-[23px] sm:text-[35px]",
} as const;

export default function CompanyLogo({ name, color, size = "md" }: CompanyLogoProps) {
  const sizeClass = SIZE_CLASSES[size];
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center font-bold text-white ${sizeClass} ${color ?? logoColorFor(name)}`}
    >
      {name.trim().charAt(0) || "?"}
    </span>
  );
}
