"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { SERIES } from "@/lib/palette";
const axis = { stroke: "#6d6554", fontSize: 11, tickLine: false, axisLine: false } as const;
const tip = { contentStyle: { background: "#13110d", border: "1px solid #2c271d", borderRadius: 10, fontSize: 12 }, labelStyle: { color: "#a59c88" } };

export function LinesChart({ data, series, height = 280 }: { data: Record<string, number | string>[]; series: { key: string; name: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="#2c271d" vertical={false} />
        <XAxis dataKey="day" {...axis} minTickGap={16} />
        <YAxis {...axis} allowDecimals={false} />
        <Tooltip {...tip} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {series.map((s, i) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={SERIES[i % SERIES.length]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />)}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function AreaTotal({ data, series, height = 280 }: { data: Record<string, number | string>[]; series: { key: string; name: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
        <defs>
          {series.map((s, i) => (
            <linearGradient key={s.key} id={`ga-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={SERIES[i]} stopOpacity={0.35} /><stop offset="1" stopColor={SERIES[i]} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid stroke="#2c271d" vertical={false} />
        <XAxis dataKey="day" {...axis} minTickGap={16} />
        <YAxis {...axis} allowDecimals={false} />
        <Tooltip {...tip} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {series.map((s, i) => <Area key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={SERIES[i]} fill={`url(#ga-${s.key})`} strokeWidth={2} />)}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function Bars({ data, series, height = 260, stacked = false }: { data: Record<string, number | string>[]; series: { key: string; name: string }[]; height?: number; stacked?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="#2c271d" vertical={false} />
        <XAxis dataKey="day" {...axis} minTickGap={16} />
        <YAxis {...axis} />
        <Tooltip {...tip} cursor={{ fill: "#ffffff08" }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.name} fill={SERIES[i]} stackId={stacked ? "a" : undefined} radius={stacked ? 0 : [3, 3, 0, 0]} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}
