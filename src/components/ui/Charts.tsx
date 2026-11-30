import React from 'react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { formatCurrency } from '../../lib/utils'

type RevenuePoint = { month: string; revenue: number; jobs: number }
type StatusPoint = { name: string; value: number; color: string }
type PerformancePoint = { name: string; performance: number }

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(247,243,240,0.96)',
  border: '1px solid rgba(50,50,50,0.2)',
  borderRadius: '12px',
  color: '#323232',
  fontSize: '12px',
  backdropFilter: 'blur(20px)',
  boxShadow: '0 8px 24px rgba(50,50,50,0.12)',
}

export function RevenueChart({ data }: { data: RevenuePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
        <defs>
          <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#323232" stopOpacity={0.28} />
            <stop offset="95%" stopColor="#323232" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(50,50,50,0.08)" />
        <XAxis dataKey="month" stroke="rgba(50,50,50,0.3)" tick={{ fontSize: 11, fill: 'rgba(50,50,50,0.65)' }} />
        <YAxis stroke="rgba(50,50,50,0.3)" tick={{ fontSize: 11, fill: 'rgba(50,50,50,0.65)' }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          formatter={(v: number) => [formatCurrency(v), 'Revenue']}
        />
        <Area type="monotone" dataKey="revenue" stroke="#323232" strokeWidth={2} fill="url(#revenueGrad)" dot={{ fill: '#323232', r: 3 }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function JobsBarChart({ data }: { data: RevenuePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
        <defs>
          <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#323232" />
            <stop offset="95%" stopColor="#666666" />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(50,50,50,0.08)" />
        <XAxis dataKey="month" stroke="rgba(50,50,50,0.3)" tick={{ fontSize: 11, fill: 'rgba(50,50,50,0.65)' }} />
        <YAxis stroke="rgba(50,50,50,0.3)" tick={{ fontSize: 11, fill: 'rgba(50,50,50,0.65)' }} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Bar dataKey="jobs" fill="url(#barGrad)" radius={[6, 6, 0, 0]} />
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
          innerRadius={55}
          outerRadius={80}
          paddingAngle={3}
          dataKey="value"
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.color} opacity={0.85} />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend
          formatter={(v) => <span style={{ color: 'rgba(50,50,50,0.75)', fontSize: 11 }}>{v}</span>}
          iconSize={8}
          iconType="circle"
        />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function PerformanceChart({ data }: { data: PerformancePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="perfGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="5%" stopColor="#323232" />
            <stop offset="95%" stopColor="#5C5753" />
          </linearGradient>
        </defs>
        <XAxis type="number" domain={[0, 100]} stroke="rgba(50,50,50,0.3)" tick={{ fontSize: 10, fill: 'rgba(50,50,50,0.65)' }} />
        <YAxis type="category" dataKey="name" stroke="rgba(50,50,50,0.3)" tick={{ fontSize: 11, fill: 'rgba(50,50,50,0.65)' }} width={45} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v}%`, 'Performance']} />
        <Bar dataKey="performance" fill="url(#perfGrad)" radius={[0, 6, 6, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function MiniLineChart({ data, color = '#323232' }: { data: number[]; color?: string }) {
  const chartData = data.map((v, i) => ({ v, i }))
  return (
    <ResponsiveContainer width="100%" height={50}>
      <LineChart data={chartData}>
        <defs>
          <linearGradient id="miniGrad" x1="0" y1="0" x2="1" y2="0">
            <stop stopColor={color} stopOpacity={0.5} />
            <stop offset="100%" stopColor={color} stopOpacity={1} />
          </linearGradient>
        </defs>
        <Line type="monotone" dataKey="v" stroke={`url(#miniGrad)`} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}
