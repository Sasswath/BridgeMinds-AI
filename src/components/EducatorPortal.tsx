import React, { useState, useEffect } from 'react';
import { 
  Users, 
  CheckCircle, 
  RefreshCw, 
  AlertTriangle, 
  Cpu, 
  Send, 
  Database,
  Sparkles
} from 'lucide-react';
import { getRegisteredStudents, forceResolveTask, dispatchCurriculum } from '../services/db';

interface SyncTaskItem {
  studentName: string;
  taskId: string;
  taskType: 'Inquiry' | 'Resume Check' | 'Mock Interview';
  status: 'pending' | 'synced' | 'failed';
  query: string;
  timestamp: string;
}

export default function EducatorPortal() {
  const [students, setStudents] = useState<any[]>([]);
  const [syncQueue, setSyncQueue] = useState<SyncTaskItem[]>([]);
  
  // Curriculum Dispatcher states
  const [topicInput, setTopicInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedSyllabus, setGeneratedSyllabus] = useState<string[] | null>(null);

  // Load telemetry data
  const loadTelemetry = () => {
    const studentList = getRegisteredStudents();
    setStudents(studentList);

    // Retrieve all offline student queues from localStorage
    const allTasks: SyncTaskItem[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('bridgeminds_sync_queue_')) {
        const name = key.replace('bridgeminds_sync_queue_', '');
        try {
          const queue = JSON.parse(localStorage.getItem(key) || '[]');
          queue.forEach((task: any) => {
            let type: 'Inquiry' | 'Resume Check' | 'Mock Interview' = 'Inquiry';
            const qLower = (task.query || '').toLowerCase();
            if (qLower.includes('resume') || qLower.includes('optimize')) {
              type = 'Resume Check';
            } else if (qLower.includes('mock') || qLower.includes('interview') || qLower.includes('dsa') || qLower.includes('joins')) {
              type = 'Mock Interview';
            }
            
            allTasks.push({
              studentName: name,
              taskId: task.id,
              taskType: type,
              status: task.status,
              query: task.query,
              timestamp: task.timestamp || new Date().toISOString()
            });
          });
        } catch {}
      }
    }
    // Sort tasks by timestamp desc
    allTasks.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    setSyncQueue(allTasks);
  };

  useEffect(() => {
    loadTelemetry();
    
    // Listen for custom events to refresh telemetry
    window.addEventListener('bridgeminds_queue_updated', loadTelemetry);
    window.addEventListener('placementScoreUpdated', loadTelemetry);
    return () => {
      window.removeEventListener('bridgeminds_queue_updated', loadTelemetry);
      window.removeEventListener('placementScoreUpdated', loadTelemetry);
    };
  }, []);

  // Force resolve handler
  const handleForceResolve = (studentName: string, taskId: string) => {
    const success = forceResolveTask(studentName, taskId);
    if (success) {
      loadTelemetry();
      alert(`Success! Task ${taskId} for student "${studentName}" has been forced to resolved status.`);
    } else {
      alert('Error: Failed to force resolve task.');
    }
  };

  // Dispatch curriculum handler
  const handleDispatchCurriculum = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicInput.trim()) return;

    setIsGenerating(true);
    setGeneratedSyllabus(null);

    // Simulate AI Curriculum synthesis
    setTimeout(() => {
      dispatchCurriculum(topicInput);
      setGeneratedSyllabus([
        'Introduction: Core theoretical concepts and paradigms.',
        'Practical Study: Scenarios, configurations, and diagnostics.',
        'Socratic Assessment: Local agent verification challenges.'
      ]);
      setIsGenerating(false);
      loadTelemetry();
    }, 1500);
  };

  // Math helper metrics
  const activeStudents = students.filter(s => s.role === 'student');
  const avgScore = activeStudents.length > 0 
    ? Math.round(activeStudents.reduce((acc, s) => acc + s.score, 0) / activeStudents.length) 
    : 100;
  
  const pendingActions = syncQueue.filter(t => t.status === 'pending').length;

  // Count alert students (no sync in over 4 days)
  const lowBwAlerts = activeStudents.filter(s => {
    const lastSyncMs = new Date(s.lastSynced).getTime();
    const diffDays = (Date.now() - lastSyncMs) / (1000 * 60 * 60 * 24);
    return diffDays > 4;
  }).length;

  return (
    <div className="space-y-6">
      
      {/* Portal Header */}
      <div className="bg-brand-card rounded-2xl border border-brand-border p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-indigo-500" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <Cpu className="h-5 w-5 text-purple-400" />
              <span>Educator & System Admin Control Center</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Monitor classroom telemetry, manage offline student synchronization, and push AI-generated curriculum caches.
            </p>
          </div>
          <button 
            onClick={loadTelemetry}
            className="flex items-center space-x-1.5 self-start sm:self-auto bg-slate-800 hover:bg-slate-700 text-slate-200 border border-brand-border text-xs px-3.5 py-2 rounded-xl transition duration-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh Telemetry</span>
          </button>
        </div>
      </div>

      {/* Classroom Analytics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Active Students */}
        <div className="bg-brand-card border border-brand-border rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 bottom-0 w-1 bg-blue-500" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Students</span>
            <Users className="h-4 w-4 text-blue-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white font-mono">{activeStudents.length}</div>
            <div className="text-[9px] text-slate-500 mt-1">Students registered on this portal</div>
          </div>
        </div>

        {/* Avg Socratic Score */}
        <div className="bg-brand-card border border-brand-border rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 bottom-0 w-1 bg-emerald-500" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Avg Socratic Score</span>
            <CheckCircle className="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white font-mono">{avgScore}%</div>
            <div className="text-[9px] text-slate-500 mt-1">Average evaluation correctness</div>
          </div>
        </div>

        {/* Total Pending Sync Actions */}
        <div className="bg-brand-card border border-brand-border rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 bottom-0 w-1 bg-amber-500" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Pending Offline Actions</span>
            <Database className="h-4 w-4 text-amber-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white font-mono">{pendingActions}</div>
            <div className="text-[9px] text-slate-500 mt-1">Queued items awaiting sync</div>
          </div>
        </div>

        {/* Low-Bandwidth Alert */}
        <div className="bg-brand-card border border-brand-border rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 left-0 bottom-0 w-1 bg-rose-500" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Low-Bandwidth Alerts</span>
            <AlertTriangle className="h-4 w-4 text-rose-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-rose-400 font-mono">{lowBwAlerts}</div>
            <div className="text-[9px] text-slate-500 mt-1">Students inactive &gt; 4 days</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Student Sync Queue Administrator (Col span 7) */}
        <div className="lg:col-span-7 bg-brand-card border border-brand-border rounded-2xl p-5 shadow-xl flex flex-col justify-between min-h-[380px]">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-brand-border/60 pb-3 mb-4 flex items-center space-x-1.5">
              <Database className="h-4 w-4 text-purple-400" />
              <span>Student Sync Queue Administrator</span>
            </h3>
            
            <div className="overflow-x-auto max-h-[340px]">
              {syncQueue.length === 0 ? (
                <div className="text-center py-16 text-slate-500 text-xs italic">
                  No sync payloads detected in local cache database.
                </div>
              ) : (
                <table className="w-full text-xs text-left text-slate-350">
                  <thead className="text-[10px] uppercase text-slate-500 bg-brand-dark/40 border-b border-brand-border/50">
                    <tr>
                      <th className="py-2 px-3">Student</th>
                      <th className="py-2 px-3">Action Type</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {syncQueue.map((item) => (
                      <tr key={item.taskId} className="border-b border-brand-border/30 hover:bg-brand-dark/20 transition">
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-white block">{item.studentName}</span>
                          <span className="text-[9px] text-slate-500 font-mono block">{item.taskId}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-medium text-slate-200">{item.taskType}</span>
                          <span className="text-[9px] text-slate-400 block truncate max-w-[150px]">{item.query}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-bold ${
                            item.status === 'pending' ? 'bg-amber-500/10 text-amber-400' :
                            item.status === 'synced' ? 'bg-emerald-500/10 text-emerald-400' :
                            'bg-rose-500/10 text-rose-400'
                          }`}>
                            {item.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {item.status === 'pending' && (
                            <button
                              onClick={() => handleForceResolve(item.studentName, item.taskId)}
                              className="bg-purple-600/10 hover:bg-purple-600 text-purple-400 hover:text-white border border-purple-500/20 px-2 py-1 rounded-md text-[9px] font-bold transition active:scale-95"
                            >
                              Force Resolve
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: AI-Generated Curriculum Dispatcher (Col span 5) */}
        <div className="lg:col-span-5 bg-brand-card border border-brand-border rounded-2xl p-5 shadow-xl flex flex-col justify-between min-h-[380px]">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-brand-border/60 pb-3 mb-4 flex items-center space-x-1.5">
              <Sparkles className="h-4 w-4 text-purple-400 animate-pulse" />
              <span>AI-Generated Curriculum Dispatcher</span>
            </h3>
            <p className="text-[10px] text-slate-400 mb-4 leading-relaxed">
              Design a topic syllabus and push it directly into local cache networks. Pushed lessons dynamically populate course catalogs for student offline study.
            </p>

            <form onSubmit={handleDispatchCurriculum} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Target Subject Topic</label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={topicInput}
                    onChange={(e) => setTopicInput(e.target.value)}
                    placeholder="e.g. Advanced SQL Joins for Placements"
                    className="flex-1 bg-brand-dark border border-brand-border rounded-xl px-3 py-2 text-slate-105 placeholder-slate-600 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition duration-200"
                    disabled={isGenerating}
                  />
                  <button
                    type="submit"
                    disabled={isGenerating || !topicInput.trim()}
                    className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold px-4 py-2 rounded-xl transition flex items-center space-x-1.5 shadow"
                  >
                    {isGenerating ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <span>Dispatch</span>
                        <Send className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>

            {/* Generated Details */}
            {isGenerating && (
              <div className="bg-brand-dark/30 border border-brand-border/40 p-4 rounded-xl mt-6 text-center text-slate-500 animate-pulse">
                AI Master Agent synthesizing syllabus data fragments...
              </div>
            )}

            {generatedSyllabus && (
              <div className="bg-purple-950/10 border border-purple-500/20 p-4 rounded-xl mt-6 animate-fadeIn">
                <span className="text-[10px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded font-bold uppercase tracking-wider mb-2 inline-block">
                  Broadcast Success
                </span>
                <h4 className="text-xs font-bold text-white mb-2">Dispatched Syllabus Topics:</h4>
                <ul className="space-y-1.5 text-xs text-slate-350">
                  {generatedSyllabus.map((step, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <span className="h-4 w-4 bg-purple-500/10 text-purple-400 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
