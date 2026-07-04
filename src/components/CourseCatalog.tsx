import React from 'react';
import { CheckSquare, Clock, ArrowRight, Sparkles } from 'lucide-react';

export interface Course {
  id: string;
  title: string;
  description: string;
  subject: string;
  progress: number;
  sampleQuery: string;
  lessons: string[];
  estimatedTime?: string;
  weightage?: 'High' | 'Medium' | 'Low';
}

interface CourseCatalogProps {
  allCourses: Course[];
  courseProgress: { [key: string]: number };
  handleLaunchCourseQuery: (course: Course) => void;
  userRole: 'student' | 'educator';
  newCourseTitle: string;
  setNewCourseTitle: (val: string) => void;
  newCourseSubject: string;
  setNewCourseSubject: (val: string) => void;
  newCourseDesc: string;
  setNewCourseDesc: (val: string) => void;
  newCourseQuery: string;
  setNewCourseQuery: (val: string) => void;
  handleCreateCourse: (e: React.FormEvent) => void;
}

export default function CourseCatalog({
  allCourses,
  courseProgress,
  handleLaunchCourseQuery,
  userRole,
  newCourseTitle,
  setNewCourseTitle,
  newCourseSubject,
  setNewCourseSubject,
  newCourseDesc,
  setNewCourseDesc,
  newCourseQuery,
  setNewCourseQuery,
  handleCreateCourse
}: CourseCatalogProps) {
  return (
    <div className="space-y-6">
      {/* Educator Module Publisher */}
      {userRole === 'educator' && (
        <div className="bg-brand-card rounded-2xl border border-brand-border p-6 shadow-xl animate-fadeIn relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
          <h3 className="text-sm font-bold text-white mb-3 uppercase tracking-wider flex items-center space-x-1.5">
            <Sparkles className="h-4 w-4 text-blue-400 animate-pulse" />
            <span>Publish Custom Socratic Lesson</span>
          </h3>
          <form onSubmit={handleCreateCourse} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Course Title</label>
              <input
                type="text"
                value={newCourseTitle}
                onChange={(e) => setNewCourseTitle(e.target.value)}
                placeholder="e.g. Chemical Bonding Basics"
                className="w-full bg-brand-dark/80 border border-brand-border rounded-xl px-3 py-2.5 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Subject Area</label>
              <select
                value={newCourseSubject}
                onChange={(e) => setNewCourseSubject(e.target.value)}
                className="w-full bg-brand-dark/80 border border-brand-border rounded-xl px-3 py-2.5 text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="Mathematics">Mathematics</option>
                <option value="Physics">Physics</option>
                <option value="Biology">Biology</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Computer Science">Computer Science</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Lesson Description</label>
              <input
                type="text"
                value={newCourseDesc}
                onChange={(e) => setNewCourseDesc(e.target.value)}
                placeholder="Provide a short description of learning objectives..."
                className="w-full bg-brand-dark/80 border border-brand-border rounded-xl px-3 py-2.5 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Socratic Sample Prompt (Query)</label>
              <input
                type="text"
                value={newCourseQuery}
                onChange={(e) => setNewCourseQuery(e.target.value)}
                placeholder="e.g. solve 4x - 6 = 14 or what is covalent bond?"
                className="w-full bg-brand-dark/80 border border-brand-border rounded-xl px-3 py-2.5 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl font-bold transition shadow active:scale-95 text-xs"
              >
                Publish Lesson Module
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Courses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {allCourses.map(course => (
          <div 
            key={course.id} 
            className="bg-brand-card rounded-2xl border border-brand-border p-6 flex flex-col justify-between hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/5 transition duration-300 relative overflow-hidden"
          >
            <div>
              {/* Header metrics */}
              <div className="flex flex-wrap justify-between items-start gap-2 mb-3">
                <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider">
                  {course.subject}
                </span>
                
                <div className="flex items-center space-x-2">
                  {course.weightage && (
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${
                      course.weightage === 'High' 
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    }`}>
                      {course.weightage} Weight
                    </span>
                  )}
                  <span className="text-[9px] text-slate-400 flex items-center gap-1 font-semibold">
                    <CheckSquare className="h-3 w-3 text-emerald-400 shrink-0" />
                    Offline Cached
                  </span>
                </div>
              </div>

              <h3 className="text-base font-bold text-white mb-2 leading-tight">{course.title}</h3>
              <p className="text-xs text-slate-400 mb-4 line-clamp-2">{course.description}</p>
              
              {/* Lessons breakdown */}
              <div className="mb-5 bg-brand-dark/40 border border-brand-border/40 rounded-xl p-3">
                <div className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
                  <span>Socratic Syllabus:</span>
                  {course.estimatedTime && (
                    <span className="flex items-center text-slate-400 font-medium normal-case gap-1">
                      <Clock className="h-2.5 w-2.5 text-slate-500" />
                      {course.estimatedTime}
                    </span>
                  )}
                </div>
                <ul className="space-y-1.5">
                  {course.lessons.slice(0, 4).map((lesson, idx) => (
                    <li key={idx} className="text-[11px] text-slate-300 flex items-center space-x-2">
                      <span className="h-1 w-1 rounded-full bg-blue-500 shrink-0" />
                      <span className="truncate">{lesson}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              {/* Progress bar */}
              <div className="space-y-1.5 mb-4">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Course Progress</span>
                  <span className="font-mono font-bold text-blue-400">{courseProgress[course.id] || 0}%</span>
                </div>
                <div className="h-1.5 w-full bg-brand-dark rounded-full overflow-hidden border border-brand-border/30">
                  <div className="h-full bg-blue-500 rounded-full transition-all duration-300" style={{ width: `${courseProgress[course.id] || 0}%` }} />
                </div>
              </div>

              <button
                onClick={() => handleLaunchCourseQuery(course)}
                className="w-full bg-blue-600/10 hover:bg-blue-600 hover:text-white border border-blue-500/20 py-2.5 rounded-xl text-xs font-bold text-blue-400 transition flex items-center justify-center space-x-2 active:scale-[0.98]"
              >
                <span>Start Lesson & Materials</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
