import { Icon } from './Icon';
import { Sparkline } from './charts';

interface StatCardProps {
  label: string;
  value: string;
  hint: string;
  icon: string;
  tone?: 'green' | 'teal' | 'violet' | 'amber';
  spark: number[];
  delta?: string;
  deltaTone?: 'up' | 'down' | 'flat';
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'green',
  spark,
  delta,
  deltaTone = 'up',
}: StatCardProps) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-top">
        <span className="stat-icon">
          <Icon name={icon} size={18} />
        </span>
        {delta && <span className={`delta delta-${deltaTone}`}>{delta}</span>}
      </div>
      <p className="stat-label">{label}</p>
      <strong className="stat-value">{value}</strong>
      <div className="stat-bottom">
        <span className="stat-hint">{hint}</span>
        <Sparkline values={spark} />
      </div>
    </div>
  );
}
