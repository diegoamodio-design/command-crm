"use client";

import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const NAVY = "#1f2b42";
const GOLD = "#bd8f38";
const PALETTE = ["#1f2b42", "#bd8f38", "#2e3d59", "#dcbb72", "#48597a", "#e9d4a3", "#6f82a4"];

const axisProps = {
  tick: { fontSize: 11, fill: "#374050" },
  tickLine: false,
  axisLine: { stroke: "#e9e3d6" },
};

const tooltipStyle = {
  contentStyle: {
    borderRadius: 12,
    border: "1px solid #e9e3d6",
    fontSize: 12,
    boxShadow: "0 4px 6px -1px rgba(16,23,38,0.06)",
  },
};

export function RevenueAreaChart({
  data,
}: {
  data: { label: string; value: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 10, right: 8, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={GOLD} stopOpacity={0.35} />
            <stop offset="100%" stopColor={GOLD} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f3efe7" vertical={false} />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis {...axisProps} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} width={48} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => [`$${v.toLocaleString()}`, "Revenue"]} />
        <Area type="monotone" dataKey="value" stroke={GOLD} strokeWidth={2} fill="url(#rev)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function SimpleBarChart({
  data,
  color = NAVY,
  height = 240,
  money = false,
}: {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
  money?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 8, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f3efe7" vertical={false} />
        <XAxis dataKey="label" {...axisProps} interval={0} angle={data.length > 6 ? -20 : 0} textAnchor={data.length > 6 ? "end" : "middle"} height={data.length > 6 ? 50 : 30} />
        <YAxis {...axisProps} width={44} tickFormatter={(v) => (money ? `$${(v / 1000).toFixed(0)}k` : `${v}`)} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => [money ? `$${v.toLocaleString()}` : v, "Value"]} cursor={{ fill: "#faf8f4" }} />
        <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendLineChart({
  data,
}: {
  data: { label: string; value: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 10, right: 8, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f3efe7" vertical={false} />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis {...axisProps} width={40} />
        <Tooltip {...tooltipStyle} />
        <Line type="monotone" dataKey="value" stroke={NAVY} strokeWidth={2.5} dot={{ r: 3, fill: GOLD }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({
  data,
  height = 240,
}: {
  data: { label: string; value: number }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="label"
          innerRadius={55}
          outerRadius={85}
          paddingAngle={2}
          stroke="none"
        >
          {data.map((_, i) => (
            <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip {...tooltipStyle} />
        <Legend
          iconType="circle"
          wrapperStyle={{ fontSize: 12, paddingLeft: 8 }}
          layout="vertical"
          align="right"
          verticalAlign="middle"
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
