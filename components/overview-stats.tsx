import { Activity, ArrowUpRight, CircleCheck, Users } from "lucide-react";

export function OverviewStats({ applicationCount }: { applicationCount: number }) {
  return (
    <div className="stats-grid">
      <div className="stat-card"><div className="stat-card-label"><span>Total users</span><Users size={15} color="#707887" /></div><div className="stat-card-value">2,840</div><span className="stat-trend">↗ 12.4% this month</span></div>
      <div className="stat-card"><div className="stat-card-label"><span>Sign-ins</span><Activity size={15} color="#707887" /></div><div className="stat-card-value">18.6k</div><span className="stat-trend">↗ 8.2% this month</span></div>
      <div className="stat-card"><div className="stat-card-label"><span>Applications</span><ArrowUpRight size={15} color="#707887" /></div><div className="stat-card-value">{applicationCount}</div><span className="stat-trend">All environments</span></div>
      <div className="stat-card"><div className="stat-card-label"><span>System uptime</span><CircleCheck size={15} color="#707887" /></div><div className="stat-card-value">99.99%</div><span className="stat-trend">All systems healthy</span></div>
    </div>
  );
}
