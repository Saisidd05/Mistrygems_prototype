import React from 'react'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { formatCurrency } from '../../lib/utils'

type RevenuePoint = { month: string; revenue: number; jobs: number }
type StatusPoint = { name: string; value: number; color: string }
type PerformancePoint = { name: string; performance: number }

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--mg-card)',
  border: '1px solid var(--mg-border-strong)',
  borderRadius: '14px',
  color: 'var(--mg-text)',
  fontSize: '12px',
  boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
}

export function RevenueChart({ data }: { data: RevenuePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 4 }}>
        <defs>
          <linearGradient id="mgRevenueGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#22C3E6" stopOpacity={0.32} />
            <stop offset="95%" stopColor="#0B1F4D" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--mg-border)" vertical={false} />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: 'var(--mg-muted)' }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: 'var(--mg-muted)' }}
          tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(v: number) => [formatCurrency(v), 'Revenue']}
        />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke="#22C3E6"
          strokeWidth={2.5}
          fill="url(#mgRevenueGrad)"
          dot={{ fill: '#0B1F4D', stroke: '#22C3E6', strokeWidth: 2, r: 4 }}
          activeDot={{ r: 6, fill: '#22C3E6' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function JobsBarChart({ data }: { data: RevenuePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 4 }}>
        <defs>
          <linearGradient id="mgBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22C3E6" />
            <stop offset="100%" stopColor="#0B1F4D" />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--mg-border)" vertical={false} />
        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--mg-muted)' }} />
        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--mg-muted)' }} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Bar dataKey="jobs" fill="url(#mgBarGrad)" radius={[8, 8, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function StatusPieChart({ data }: { data: StatusPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={56}
          outerRadius={82}
          paddingAngle={3}
          dataKey="value"
          stroke="none"
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function PerformanceChart({ data }: { data: PerformancePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="mgPerfGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0B1F4D" />
            <stop offset="100%" stopColor="#22C3E6" />
          </linearGradient>
        </defs>
        <XAxis type="number" domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--mg-muted)' }} />
        <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--mg-muted)' }} width={56} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={v => [`${v}%`, 'Performance']} />
        <Bar dataKey="performance" fill="url(#mgPerfGrad)" radius={[0, 8, 8, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function MiniLineChart({ data, color = '#22C3E6' }: { data: number[]; color?: string }) {
  const chartData = data.map((v, i) => ({ v, i }))
  return (
    <ResponsiveContainer width="100%" height={50}>
      <LineChart data={chartData}>
        <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}
