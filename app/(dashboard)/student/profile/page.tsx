'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useForm, Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Student } from '@/lib/types';
import { DEPARTMENTS, SKILLS_LIST, GRADUATION_YEARS } from '@/lib/constants';
import { Loader2, Upload, X, CheckCircle2, FileText, User, Link2 } from 'lucide-react';
import { getInitials } from '@/lib/utils';

const profileSchema = z.object({
  full_name:       z.string().min(2, 'Name is required'),
  phone:           z.string().optional(),
  department:      z.string().min(1, 'Department is required'),
  roll_number:     z.string().regex(/^\d+$/, 'Roll number must contain only numbers').min(1, 'Roll number is required'),
  cgpa:            z.coerce.number().min(0).max(10),
  graduation_year: z.coerce.number().min(2024).max(2030),
  linkedin_url:    z.string().url('Enter valid LinkedIn URL').optional().or(z.literal('')),
  github_url:      z.string().url('Enter valid GitHub URL').optional().or(z.literal('')),
  address:         z.string().optional(),
  skills:          z.array(z.string()).default([]),
});

type ProfileForm = z.infer<typeof profileSchema>;

import { getOrCreateStudentProfile } from '@/lib/supabase/student';

export default function StudentProfilePage() {
  const { user, profile } = useAuth();
  const supabase = createClient();

  const [student, setStudent]       = useState<Student | null>(null);
  const [saving, setSaving]         = useState(false);
  const [saved, setSaved]           = useState(false);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [uploading, setUploading]   = useState(false);
  const [resumeUrl, setResumeUrl]   = useState<string | null>(null);
  const [skillSearch, setSkillSearch] = useState('');
  const [toast, setToast]           = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema) as unknown as Resolver<ProfileForm>,
  });

  const fetchStudent = useCallback(async () => {
    const data = await getOrCreateStudentProfile(supabase, user!);

    if (data) {
      setStudent(data as unknown as Student);
      setSelectedSkills(data.skills ?? []);
      setResumeUrl(data.resume_url);
      reset({
        full_name:       profile?.full_name ?? '',
        phone:           data.phone ?? '',
        department:      data.department ?? '',
        roll_number:     data.roll_number ?? '',
        cgpa:            data.cgpa ?? 0,
        graduation_year: data.graduation_year ?? 2025,
        linkedin_url:    data.linkedin_url ?? '',
        github_url:      data.github_url ?? '',
        address:         data.address ?? '',
        skills:          data.skills ?? [],
      });
    }
  }, [user, supabase, profile, reset]);

  // Load existing student data
  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStudent();
  }, [user, fetchStudent]);

  // Toggle skill selection
  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  // Handle resume PDF upload to Supabase Storage
  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') { alert('Only PDF files are allowed.'); return; }
    if (file.size > 5 * 1024 * 1024)    { alert('File size must be under 5MB.'); return; }
    if (!user)                          { alert('You must be logged in to upload a resume.'); return; }

    setUploading(true);
    try {
      const filePath = `${user.id}/resume.pdf`;
      const { error: uploadError } = await supabase.storage
        .from('resumes')
        .upload(filePath, file, { upsert: true });

      if (uploadError) { alert('Upload failed: ' + uploadError.message); return; }

      // Get public URL and save to student record
      const { data: urlData } = supabase.storage.from('resumes').getPublicUrl(filePath);
      const url = urlData.publicUrl;

      await supabase.from('students').update({ resume_url: url }).eq('profile_id', user.id);
      setResumeUrl(url);
    } finally {
      setUploading(false);
    }
  };

  // Save profile
  const onSubmit = async (data: ProfileForm) => {
    if (!user) return;
    setSaving(true);
    try {
      // Update profile name
      const { error: profileError } = await supabase.from('profiles').update({ full_name: data.full_name }).eq('id', user.id);
      if (profileError) throw profileError;

      // Update student record
      const { error: studentError } = await supabase.from('students').update({
        phone:           data.phone,
        department:      data.department,
        roll_number:     data.roll_number,
        cgpa:            data.cgpa,
        graduation_year: data.graduation_year,
        linkedin_url:    data.linkedin_url,
        github_url:      data.github_url,
        address:         data.address,
        skills:          selectedSkills,
        updated_at:      new Date().toISOString(),
      }).eq('profile_id', user.id);
      if (studentError) throw studentError;

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      console.error('Failed to save profile:', err);
      let errMsg = err.message || 'An unexpected error occurred.';
      if (err.code === '23505' && (err.message?.includes('roll_number') || err.details?.includes('roll_number'))) {
        errMsg = 'The Roll Number you entered is already registered by another student.';
      }
      setToast('❌ ' + errMsg);
      setTimeout(() => setToast(''), 5000);
    } finally {
      setSaving(false);
    }
  };

  const filteredSkills = SKILLS_LIST.filter((s) =>
    s.toLowerCase().includes(skillSearch.toLowerCase())
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Toast notification */}
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-primary text-primary-foreground px-4 py-3 rounded-lg shadow-lg text-sm font-medium animate-fade-in">
          {toast}
        </div>
      )}
      {/* Avatar & Quick Info */}
      <div className="p-6 rounded-xl border border-border bg-card flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-primary text-2xl font-bold shrink-0">
          {getInitials(profile?.full_name)}
        </div>
        <div>
          <h2 className="text-xl font-bold">{profile?.full_name ?? 'Student'}</h2>
          <p className="text-muted-foreground text-sm">{profile?.email}</p>
          {student?.is_placed && (
            <span className="text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 px-2 py-0.5 rounded-full font-semibold mt-1 inline-block">
              ✓ Placed
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Personal Info */}
        <div className="p-6 rounded-xl border border-border bg-card space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <User className="w-4 h-4 text-primary" />
            <h3 className="font-semibold">Personal Information</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Full Name *</label>
              <input {...register('full_name')} className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              {errors.full_name && <p className="text-destructive text-xs mt-1">{errors.full_name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Phone Number</label>
              <input {...register('phone')} placeholder="+91 98765 43210" className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Roll Number *</label>
              <input {...register('roll_number')} className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              {errors.roll_number && <p className="text-destructive text-xs mt-1">{errors.roll_number.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Department *</label>
              <select {...register('department')} className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                <option value="">Select department</option>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              {errors.department && <p className="text-destructive text-xs mt-1">{errors.department.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">CGPA</label>
              <input type="number" step="0.01" min="0" max="10" {...register('cgpa')} className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              {errors.cgpa && <p className="text-destructive text-xs mt-1">{errors.cgpa.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Graduation Year</label>
              <select {...register('graduation_year')} className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                {GRADUATION_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Address</label>
            <textarea {...register('address')} rows={2} placeholder="Your city, state" className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
          </div>
        </div>

        {/* Social Links */}
        <div className="p-6 rounded-xl border border-border bg-card space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Link2 className="w-4 h-4 text-primary" />
            <h3 className="font-semibold">Social Links</h3>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">LinkedIn URL</label>
              <input {...register('linkedin_url')} placeholder="https://linkedin.com/in/username" className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              {errors.linkedin_url && <p className="text-destructive text-xs mt-1">{errors.linkedin_url.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">GitHub URL</label>
              <input {...register('github_url')} placeholder="https://github.com/username" className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              {errors.github_url && <p className="text-destructive text-xs mt-1">{errors.github_url.message}</p>}
            </div>
          </div>
        </div>

        {/* Skills Selection */}
        <div className="p-6 rounded-xl border border-border bg-card space-y-4">
          <h3 className="font-semibold">Skills</h3>
          <input
            placeholder="Search skills..."
            value={skillSearch}
            onChange={(e) => setSkillSearch(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {/* Selected skills tags */}
          {selectedSkills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedSkills.map((skill) => (
                <span key={skill} className="flex items-center gap-1 bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-medium">
                  {skill}
                  <button type="button" onClick={() => toggleSkill(skill)} className="hover:text-destructive">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          {/* Skill buttons grid */}
          <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
            {filteredSkills.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => toggleSkill(skill)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                  selectedSkills.includes(skill)
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border text-muted-foreground hover:border-primary hover:text-primary'
                }`}
              >
                {skill}
              </button>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <button
          id="save-profile-btn"
          type="submit"
          disabled={saving}
          className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {saving ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
          ) : saved ? (
            <><CheckCircle2 className="w-4 h-4 text-green-300" /> Saved!</>
          ) : (
            'Save Profile'
          )}
        </button>
      </form>

      {/* Resume Upload Section */}
      <div className="p-6 rounded-xl border border-border bg-card space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          <h3 className="font-semibold">Resume / CV</h3>
        </div>

        {resumeUrl ? (
          <div className="flex items-center justify-between p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
            <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
              <CheckCircle2 className="w-4 h-4" />
              Resume uploaded successfully
            </div>
            <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">View PDF</a>
          </div>
        ) : (
          <div className="p-4 rounded-lg bg-muted/50 border-2 border-dashed border-border text-center">
            <p className="text-sm text-muted-foreground">No resume uploaded yet</p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleResumeUpload}
          className="hidden"
          id="resume-file-input"
        />
        <button
          id="upload-resume-btn"
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-full py-2.5 rounded-lg border-2 border-dashed border-primary/40 text-primary text-sm font-medium hover:bg-primary/5 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {uploading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</>
          ) : (
            <><Upload className="w-4 h-4" /> Upload PDF Resume (max 5MB)</>
          )}
        </button>
      </div>
    </div>
  );
}
