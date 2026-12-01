import { countryName, flagEmoji } from "@/lib/format";

export function Flag({ country, className = "" }: { country: string; className?: string }) {
  return (
    <span
      role="img"
      aria-label={countryName(country)}
      title={countryName(country)}
      className={`font-emoji leading-none ${className}`}
    >
      {flagEmoji(country)}
    </span>
  );
}
