import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
  Legend,
} from "recharts";
import { EmptyState } from "../ui/EmptyState";
import type { ReportStatistics } from "../../types/report";
import { formatDate } from "../../utils/reports";
const tooltipStyle = {
  background: "#17283f",
  border: "1px solid #385173",
  borderRadius: 8,
  color: "#e7f0ff",
  fontSize: 11,
};
const tick = { fill: "#a4b5cf", fontSize: 9 };
export function CategoryChart({
  data,
}: {
  data: ReportStatistics["categories"];
}) {
  if (!data.some((d) => d.value))
    return (
      <EmptyState
        title="No category data"
        description="Categories will appear when reports are available."
      />
    );
  return (
    <div
      className="chart-frame"
      role="img"
      aria-label={`Issues by category: ${data.map((d) => `${d.name} ${d.value}`).join(", ")}`}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 12, right: 24, bottom: 12, left: 8 }}
          barSize={12}
          accessibilityLayer
        >
          <CartesianGrid horizontal={false} stroke="#ffffff0a" />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={tick}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={103}
            tick={tick}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip cursor={{ fill: "#ffffff04" }} contentStyle={tooltipStyle} />
          <Bar
            isAnimationActive={false}
            dataKey="value"
            name="Reports"
            radius={[0, 4, 4, 0]}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
export function DistributionChart({
  data,
  label = "reports",
}: {
  data: ReportStatistics["severities"];
  label?: string;
}) {
  const total = data.reduce((n, d) => n + d.value, 0);
  if (!total)
    return (
      <EmptyState
        title="No distribution data"
        description="A breakdown will appear when reports are available."
      />
    );
  return (
    <div className="distribution-layout">
      <div
        className="donut-frame"
        role="img"
        aria-label={data.map((d) => `${d.name}: ${d.value}`).join(", ")}
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart accessibilityLayer>
            <Pie
              isAnimationActive={false}
              data={data.filter((d) => d.value > 0)}
              dataKey="value"
              nameKey="name"
              innerRadius="68%"
              outerRadius="92%"
              paddingAngle={5}
              stroke="none"
              startAngle={90}
              endAngle={-270}
            >
              {data
                .filter((d) => d.value > 0)
                .map((d) => (
                  <Cell key={d.name} fill={d.color} />
                ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <strong>{total}</strong>
          <span>{label}</span>
        </div>
      </div>
      <ul className="chart-legend">
        {data.map((d) => (
          <li key={d.name}>
            <span style={{ background: d.color }} />
            <span>{d.name}</span>
            <strong>{d.value}</strong>
            <small>{Math.round((d.value / total) * 100)}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
export function TimelineChart({
  data,
}: {
  data: ReportStatistics["timeline"];
}) {
  if (!data.length)
    return (
      <EmptyState
        title="No timeline data"
        description="The timeline will reflect report creation and resolution dates."
      />
    );
  return (
    <div
      className="timeline-frame"
      role="img"
      aria-label={`Report timeline: ${data.map((d) => `${d.date}: ${d.reports} reported, ${d.resolved} resolved`).join("; ")}`}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart
          data={data}
          margin={{ left: -22, right: 12, top: 20, bottom: 0 }}
          accessibilityLayer
        >
          <defs>
            <linearGradient id="reportsArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5a8dff" stopOpacity={0.2} />
              <stop offset="100%" stopColor="#5a8dff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#ffffff0a" />
          <XAxis
            dataKey="date"
            tick={tick}
            tickLine={false}
            axisLine={false}
            minTickGap={20}
            tickFormatter={(d) =>
              formatDate(d, { day: "numeric", month: "short" })
            }
          />
          <YAxis
            tick={tick}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            labelFormatter={(d) => formatDate(String(d))}
          />
          <Legend wrapperStyle={{ fontSize: 10, paddingTop: 15 }} />
          <Area
            isAnimationActive={false}
            dataKey="reports"
            name="Reports created"
            type="linear"
            stroke="#709fff"
            strokeWidth={2}
            fill="url(#reportsArea)"
          />
          <Area
            isAnimationActive={false}
            dataKey="resolved"
            name="Reports resolved"
            type="linear"
            stroke="#56d3c1"
            strokeWidth={2}
            fill="transparent"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
