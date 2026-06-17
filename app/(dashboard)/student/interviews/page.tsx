'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { StatusBadge } from '@/components/applications/StatusBadge';
import { formatDateTime } from '@/lib/utils';
import { Calendar, Video, MapPin, ChevronRight } from 'lucide-react';
import { Interview } from '@/lib/types';

import { getOrCreateStudentProfile } from '@/lib/supabase/student';

export default function StudentInterviewsPage() {
  const { user } = useAuth();
  const supabase = createClient();

  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading]       = useState(true);
  const [tab, setTab]               = useState<'upcoming' | 'past'>('upcoming');

  const fetchInterviews = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const student = await getOrCreateStudentProfile(supabase, user);
    if (!student) { setLoading(false); return; }

    const { data } = await supabase
      .from('interviews')
      .select(`
        *,
        applications (
          status,
          jobs ( title, job_type, companies ( name ) )
        )
      `)
      .in('application_id', (
        await supabase.from('applications').select('id').eq('student_id', student.id)
      ).data?.map((a: { id: string }) => a.id) ?? [])
      .order('scheduled_at', { ascending: true });

    setInterviews((data ?? []) as unknown as Interview[]);
    setLoading(false);
  }, [user, supabase]);

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchInterviews();
    }
  }, [user, fetchInterviews]);

  const now = new Date();
  const upcoming = interviews.filter((i) => i.scheduled_at && new Date(i.scheduled_at) >= now);
  const past     = interviews.filter((i) => i.scheduled_at && new Date(i.scheduled_at) < now);
  const displayed = tab === 'upcoming' ? upcoming : past;

  const roundColors: Record<string, string> = {
    technical:        'bg-blue-500/10 text-blue-600 border-blue-200',
    hr:               'bg-purple-500/10 text-purple-600 border-purple-200',
    group_discussion: 'bg-orange-500/10 text-orange-600 border-orange-200',
    aptitude:         'bg-teal-500/10 text-teal-600 border-teal-200',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Interview Schedule</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {upcoming.length} upcoming · {past.length} completed
        </p>
      </div>

      {/* Tabs */}
      <div className="flex bg-muted rounded-xl p-1 w-fit gap-1">
        <button
          onClick={() => setTab('upcoming')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'upcoming' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
          }`}
        >
          Upcoming ({upcoming.length})
        </button>
        <button
          onClick={() => setTab('past')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'past' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
          }`}
        >
          Past ({past.length})
        </button>
      </div>

      {/* Interviews List */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <div key={i} className="h-36 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : displayed.length === 0 ? (
        <div className="text-center py-16">
          <Calendar className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-semibold mb-1">No {tab} interviews</h3>
          <p className="text-muted-foreground text-sm">
            {tab === 'upcoming'
              ? 'Keep applying and get shortlisted to schedule interviews!'
              : 'No past interviews on record.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map((interview) => {
            const isUpcoming = new Date(interview.scheduled_at!) >= now;
            const colorClass = roundColors[interview.interview_type] ?? 'bg-muted text-foreground border-border';

            return (
              <div key={interview.id}
                className={`p-5 rounded-xl border bg-card transition-all ${
                  isUpcoming ? 'border-primary/30 shadow-sm shadow-primary/5' : 'border-border opacity-80'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${colorClass}`}>
                        Round {interview.round_number} · {interview.interview_type?.replace('_', ' ')}
                      </span>
                      <StatusBadge status={interview.result} />
                    </div>
                    <h3 className="font-semibold">{interview.applications?.jobs?.title}</h3>
                    <p className="text-sm text-muted-foreground">{interview.applications?.jobs?.companies?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-foreground">
                      {formatDateTime(interview.scheduled_at)}
                    </p>
                    {isUpcoming && (
                      <p className="text-xs text-primary mt-0.5">Upcoming</p>
                    )}
                  </div>
                </div>

                {/* Location / Meeting */}
                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                  {interview.location && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3" />
                      {interview.location}
                    </span>
                  )}
                  {interview.meeting_link && (
                    <a
                      href={interview.meeting_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-primary hover:underline font-medium"
                    >
                      <Video className="w-3 h-3" />
                      Join Online Meeting
                      <ChevronRight className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {/* Notes */}
                {interview.notes && (
                  <div className="mt-3 p-3 rounded-lg bg-muted/50 text-xs text-muted-foreground">
                    📝 {interview.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
