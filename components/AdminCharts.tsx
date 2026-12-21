"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  DailyCategoryViewPoint,
  MonthlyVisitorPoint,
} from "@/lib/visitors";

interface AdminChartsProps {
  monthlyVisitors: MonthlyVisitorPoint[];
  categoryViews: DailyCategoryViewPoint[];
}

export function AdminCharts({
  monthlyVisitors,
  categoryViews,
}: AdminChartsProps) {
  const totals = categoryViews.reduce(
    (acc, day) => ({
      Paintings: acc.Paintings + day.Paintings,
      Drawings: acc.Drawings + day.Drawings,
      Photography: acc.Photography + day.Photography,
    }),
    { Paintings: 0, Drawings: 0, Photography: 0 }
  );

  const topCategory = (
    Object.entries(totals) as [keyof typeof totals, number][]
  ).sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Lifetime Monthly Visitors */}
      <div className="rounded-2xl border border-border bg-surface-elevated p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
        <div className="mb-6 flex items-baseline justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl font-medium text-foreground">
              Lifetime Monthly Visitors
            </h3>
            <p className="mt-1 text-xs text-muted">
              Unique new visitors recorded per month
            </p>
          </div>
        </div>

        <div className="h-[280px] w-full">
          {monthlyVisitors.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted">
              Visitor history will appear once MongoDB records visits.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={monthlyVisitors}
                margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="monthlyVisitorsFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  strokeOpacity={0.25}
                />
                <XAxis
                  dataKey="label"
                  fontSize={12}
                  minTickGap={16}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  fontSize={12}
                  domain={[0, (dataMax: number) => Math.max(dataMax, 5)]}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ stroke: "#059669", strokeOpacity: 0.25 }}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "none",
                    boxShadow: "0 4px 15px rgba(0,0,0,0.12)",
                    backgroundColor: "#1A1816",
                    color: "#FFFFFF",
                    fontSize: "12px",
                  }}
                  labelStyle={{ color: "#FFFFFF", fontWeight: 600 }}
                />
                <Area
                  type="monotone"
                  dataKey="visitors"
                  name="Visitors"
                  stroke="#059669"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#monthlyVisitorsFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Most Opened Art Categories (Whole Month Daily Breakdown) */}
      <div className="rounded-2xl border border-border bg-surface-elevated p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl font-medium text-foreground">
              Most Opened Art Categories
            </h3>
            <p className="mt-1 text-xs text-muted">
              Daily unique opens this month
              {topCategory && topCategory[1] > 0
                ? ` · Top: ${topCategory[0]} (${topCategory[1]})`
                : ""}
            </p>
          </div>
          <p className="text-[11px] text-muted">
            P: {totals.Paintings} &middot; D: {totals.Drawings} &middot; Ph:{" "}
            {totals.Photography}
          </p>
        </div>

        <div className="h-[296px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={categoryViews}
              margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id="paintingsViewsFill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#d97706" stopOpacity={0.42} />
                  <stop offset="95%" stopColor="#d97706" stopOpacity={0.03} />
                </linearGradient>
                <linearGradient
                  id="drawingsViewsFill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#0284c7" stopOpacity={0.42} />
                  <stop offset="95%" stopColor="#0284c7" stopOpacity={0.03} />
                </linearGradient>
                <linearGradient
                  id="photographyViewsFill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.42} />
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                strokeOpacity={0.25}
              />
              <XAxis
                dataKey="label"
                fontSize={11}
                minTickGap={22}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                allowDecimals={false}
                fontSize={12}
                domain={[0, (dataMax: number) => Math.max(dataMax, 5)]}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ stroke: "#1A1816", strokeOpacity: 0.2 }}
                contentStyle={{
                  borderRadius: "12px",
                  border: "none",
                  boxShadow: "0 4px 15px rgba(0,0,0,0.12)",
                  backgroundColor: "#1A1816",
                  color: "#FFFFFF",
                  fontSize: "12px",
                }}
                labelStyle={{ color: "#FFFFFF", fontWeight: 600 }}
              />
              <Legend verticalAlign="top" height={32} iconType="circle" />
              <Area
                type="monotone"
                dataKey="Paintings"
                stroke="#d97706"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#paintingsViewsFill)"
              />
              <Area
                type="monotone"
                dataKey="Drawings"
                stroke="#0284c7"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#drawingsViewsFill)"
              />
              <Area
                type="monotone"
                dataKey="Photography"
                stroke="#7c3aed"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#photographyViewsFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
