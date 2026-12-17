import Image from "next/image";
import Link from "next/link";

import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  imageClassName?: string;
  compact?: boolean;
  priority?: boolean;
  href?: string;
};

const Logo = ({
  className,
  imageClassName,
  compact = false,
  priority = false,
  href = "/",
}: LogoProps) => {
  const image = (
    <Image
      src={compact ? brand.logoMarkPath : brand.logoWebpPath}
      alt={compact ? `${brand.name} logo` : `${brand.name} — ${brand.tagline}`}
      width={compact ? 284 : 1022}
      height={compact ? 289 : 303}
      priority={priority}
      sizes={compact ? "48px" : "(max-width: 768px) 138px, 170px"}
      className={cn(
        compact ? "h-11 w-11 object-contain" : "h-auto w-[138px] sm:w-[150px] lg:w-[170px]",
        imageClassName
      )}
    />
  );

  if (!href) return <span className={cn("inline-flex", className)}>{image}</span>;

  return (
    <Link href={href} className={cn("inline-flex", className)} aria-label={`Accueil ${brand.name}`}>
      {image}
    </Link>
  );
};

export default Logo;
