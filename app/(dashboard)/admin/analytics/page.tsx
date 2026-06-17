'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { calcPlacementRate } from '@/lib/utils';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { TrendingUp, GraduationCap, Briefcase, Award } from 'lucide-react';

const CHART_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];

interface DeptChartData {
  dept: string;
  total: number;
  placed: number;
  rate: number;
}

interface StatusChartData {
  name: string;
  value: number;
}

interface CompanyChartData {
  company: string;
  applications: number;
}

interface MonthlyChartData {
  month: string;
  applications: number;
}

interface StudentAnalyticsRow {
  department: string | null;
  cgpa: number | null;
  is_placed: boolean;
  graduation_year: number | null;
}

interface ApplicationAnalyticsRow {
  status: string;
  applied_at: string;
  jobs: {
    companies: {
      name: string;
    } | null;
  } | null;
}

export default function AdminAnalyticsPage() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    totalStudents: 0, placedStudents: 0,
    totalApplications: 0, totalCompanies: 0,
    avgCgpa: 0,
  });
  const [deptData, setDeptData]         = useState<DeptChartData[]>([]);
  const [statusData, setStatusData]     = useState<StatusChartData[]>([]);
  const [companyData, setCompanyData]   = useState<CompanyChartData[]>([]);
  const [monthlyData, setMonthlyData]   = useState<MonthlyChartData[]>([]);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);

    const [students, applications, companies] = await Promise.all([
      supabase.from('students').select('department, cgpa, is_placed, graduation_year'),
      supabase.from('applications').select('status, applied_at, jobs(companies(name))'),
      supabase.from('companies').select('name'),
    ]);

    const studentData = (students.data ?? []) as unknown as StudentAnalyticsRow[];
    const appData     = (applications.data ?? []) as unknown as ApplicationAnalyticsRow[];

    // Summary stats
    const placed   = studentData.filter((s) => s.is_placed).length;
    const totalStudents = studentData.length;
    const avgCgpa  = studentData.length
      ? studentData.reduce((sum, s) => sum + (s.cgpa ?? 0), 0) / studentData.length
      : 0;

    setSummary({
      totalStudents,
      placedStudents:     placed,
      totalApplications:  appData.length,
      totalCompanies:     (companies.data ?? []).length,
      avgCgpa:            Math.round(avgCgpa * 100) / 100,
    });

    // Department-wise placement data
    const deptMap: Record<string, { total: number; placed: number }> = {};
    studentData.forEach((s) => {
      const d = s.department ?? 'Unknown';
      if (!deptMap[d]) deptMap[d] = { total: 0, placed: 0 };
      deptMap[d].total++;
      if (s.is_placed) deptMap[d].placed++;
    });
    setDeptData(Object.entries(deptMap).map(([dept, v]) => ({
      dept: dept.length > 12 ? dept.slice(0, 12) + '…' : dept,
      total: v.total, placed: v.placed,
      rate: calcPlacementRate(v.placed, v.total),
    })));

    // Application status pie data
    const statusMap: Record<string, number> = {};
    appData.forEach((a) => {
      statusMap[a.status] = (statusMap[a.status] ?? 0) + 1;
    });
    setStatusData(Object.entries(statusMap).map(([name, value]) => ({ name, value })));

    // Top companies by applications
    const companyMap: Record<string, number> = {};
    appData.forEach((a) => {
      const name = a.jobs?.companies?.name ?? 'Unknown';
      companyMap[name] = (companyMap[name] ?? 0) + 1;
    });
    setCompanyData(
      Object.entries(companyMap)
        .sort(([, valA], [, valB]) => valB - valA)
        .slice(0, 6)
        .map(([company, applicationsCount]) => ({ company: company.length > 14 ? company.slice(0,14)+'…' : company, applications: applicationsCount }))
    );

    // Monthly applications trend (last 6 months)
    const months: Record<string, number> = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
      months[key] = 0;
    }
    appData.forEach((a) => {
      const d   = new Date(a.applied_at);
      const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
      if (key in months) months[key]++;
    });
    setMonthlyData(Object.entries(months).map(([month, count]) => ({ month, applications: count })));

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-28 rounded-xl bg-muted" />)}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => <div key={i} className="h-64 rounded-xl bg-muted" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Analytics & Reports</h1>
        <p className="text-muted-foreground text-sm mt-1">Placement statistics and insights</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Students',    value: summary.totalStudents,    icon: GraduationCap, color: 'text-blue-500',    bg: 'bg-blue-500/10'    },
          { label: 'Placed Students',   value: summary.placedStudents,   icon: Award,         color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Placement Rate',    value: `${calcPlacementRate(summary.placedStudents, summary.totalStudents)}%`, icon: TrendingUp, color: 'text-purple-500', bg: 'bg-purple-500/10' },
          { label: 'Total Applications',value: summary.totalApplications,icon: Briefcase,     color: 'text-orange-500',  bg: 'bg-orange-500/10'  },
          { label: 'Avg. CGPA',         value: summary.avgCgpa,          icon: GraduationCap, color: 'text-pink-500',    bg: 'bg-pink-500/10'    },
        ].map((item) => (
          <div key={item.label} className="p-5 rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-muted-foreground font-medium">{item.label}</p>
              <div className={`w-8 h-8 rounded-lg ${item.bg} flex items-center justify-center`}>
                <item.icon className={`w-4 h-4 ${item.color}`} />
              </div>
            </div>
            <p className="text-2xl font-bold">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Department Placement Bar Chart */}
        <div className="p-5 rounded-xl border border-border bg-card">
          <h3 className="font-semibold mb-5">Placement by Department</h3>
          {deptData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={deptData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="dept" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }} />
                <Legend />
                <Bar dataKey="total"  name="Total"  fill="#6366f1" radius={[4,4,0,0]} />
                <Bar dataKey="placed" name="Placed" fill="#10b981" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Application Status Pie Chart */}
        <div className="p-5 rounded-xl border border-border bg-card">
          <h3 className="font-semibold mb-5">Application Status Distribution</h3>
          {statusData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${((percent ?? 0)*100).toFixed(0)}%`} labelLine={false}>
                  {statusData.map((_, index) => (
                    <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Monthly Applications Line Chart */}
        <div className="p-5 rounded-xl border border-border bg-card">
          <h3 className="font-semibold mb-5">Applications Trend (Last 6 Months)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={monthlyData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey="month" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }} />
              <Line type="monotone" dataKey="applications" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: '#6366f1', r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Top Companies Bar Chart */}
        <div className="p-5 rounded-xl border border-border bg-card">
          <h3 className="font-semibold mb-5">Top Recruiting Companies</h3>
          {companyData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={companyData} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis dataKey="company" type="category" tick={{ fontSize: 10 }} width={80} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }} />
                <Bar dataKey="applications" fill="#8b5cf6" radius={[0,4,4,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
