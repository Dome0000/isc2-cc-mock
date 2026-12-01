import { getDomainMeta } from '../constants/domains';

interface DomainBadgeProps {
  domainId: number;
  showWeight?: boolean;
  showName?: boolean;
  className?: string;
}

export function DomainBadge({
  domainId,
  showWeight = false,
  showName = false,
  className = '',
}: DomainBadgeProps) {
  const meta = getDomainMeta(domainId);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass} ${className}`}
    >
      <span>{meta.code}</span>
      {showName && <span>{meta.shortName}</span>}
      {showWeight && <span className="opacity-80">· {meta.weight}</span>}
    </span>
  );
}
