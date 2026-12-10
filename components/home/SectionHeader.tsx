import Icon from "@/components/ui/icon";
import Link from "next/link";

interface SectionHeaderProps {
  id: string;
  title: string;
  subtitle: string;
  linkHref: string;
  linkLabel: string;
}

export default function SectionHeader({ id, title, subtitle, linkHref, linkLabel }: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1.5">
        <h2 id={id} className="text-[26px] font-bold tracking-[-0.01em] text-gray-900 sm:text-[32px]">
          {title}
        </h2>
        <p className="text-base text-gray-600">{subtitle}</p>
      </div>
      <Link
        href={linkHref}
        className="group inline-flex items-center gap-1.5 text-[15px] font-semibold whitespace-nowrap text-blue-700 hover:text-blue-800"
      >
        {linkLabel}
        <span className="flex size-4 items-center justify-center transition-transform group-hover:translate-x-0.5">
          <Icon src="/icons/arrow-right.svg" width={11.3333} height={10} />
        </span>
      </Link>
    </div>
  );
}
