'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getInitials } from '@/lib/utils';
import { Search, GraduationCap, Download } from 'lucide-react';
import { Student } from '@/lib/types';

export default function AdminStudentsPage() {
  const supabase = createClient();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterPlaced, setFilterPlaced] = useState('');

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('students')
      .select('*, profiles(full_name, email, avatar_url)')
      .order('created_at', { ascending: false });
    setStudents(data ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStudents();
  }, [fetchStudents]);

  const markPlaced = async (studentId: string, placed: boolean) => {
    await supabase.from('students').update({ is_placed: placed }).eq('id', studentId);
    fetchStudents();
  };

  const departments = [...new Set(students.map((s) => s.department).filter(Boolean) as string[])];

  const filtered = students.filter((s) => {
    const name  = s.profiles?.full_name?.toLowerCase() ?? '';
    const roll  = s.roll_number?.toLowerCase() ?? '';
    const email = s.profiles?.email?.toLowerCase() ?? '';
    const matchSearch = !search || name.includes(search.toLowerCase()) ||
      roll.includes(search.toLowerCase()) || email.includes(search.toLowerCase());
    const matchDept   = !filterDept   || s.department === filterDept;
    const matchPlaced = !filterPlaced || String(s.is_placed) === filterPlaced;
    return matchSearch && matchDept && matchPlaced;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Students</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {students.length} registered · {students.filter((s) => s.is_placed).length} placed
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            id="student-search"
            placeholder="Search by name, roll number, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          id="dept-filter"
          value={filterDept}
          onChange={(e) => setFilterDept(e.target.value)}
          className="px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All Departments</option>
          {departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select
          id="placed-filter"
          value={filterPlaced}
          onChange={(e) => setFilterPlaced(e.target.value)}
          className="px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All Students</option>
          <option value="true">Placed</option>
          <option value="false">Not Placed</option>
        </select>
      </div>

      {/* Students Table */}
      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Student</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Roll No.</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Department</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">CGPA</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Resume</th>
                  <th className="text-left px-4 py-3 text-muted-foreground font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center">
                      <GraduationCap className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                      <p className="text-muted-foreground text-sm">No students found</p>
                    </td>
                  </tr>
                ) : filtered.map((student) => (
                  <tr key={student.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                          {getInitials(student.profiles?.full_name)}
                        </div>
                        <div>
                          <p className="font-medium">{student.profiles?.full_name ?? '—'}</p>
                          <p className="text-xs text-muted-foreground">{student.profiles?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{student.roll_number ?? '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{student.department ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${(student.cgpa ?? 0) >= 7.5 ? 'text-emerald-500' : (student.cgpa ?? 0) >= 6 ? 'text-yellow-500' : 'text-red-500'}`}>
                        {student.cgpa ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        student.is_placed
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-muted text-muted-foreground'
                      }`}>
                        {student.is_placed ? '✓ Placed' : 'Not Placed'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {student.resume_url ? (
                        <a href={student.resume_url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-primary text-xs hover:underline">
                          <Download className="w-3 h-3" /> View PDF
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">None</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        id={`toggle-placed-${student.id}`}
                        onClick={() => markPlaced(student.id, !student.is_placed)}
                        className={`text-xs px-2.5 py-1 rounded-md font-medium transition-colors ${
                          student.is_placed
                            ? 'bg-muted text-muted-foreground hover:bg-red-100 hover:text-red-600'
                            : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400'
                        }`}
                      >
                        {student.is_placed ? 'Unmark' : 'Mark Placed'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
