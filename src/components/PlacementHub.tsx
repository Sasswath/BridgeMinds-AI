import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Send, 
  Sparkles, 
  CheckCircle, 
  Compass, 
  ArrowRight, 
  FileText,
  AlertCircle
} from 'lucide-react';

interface PlacementHubProps {
  username: string;
  networkState: 'online' | 'low-bandwidth' | 'offline';
  addMcpLog: (type: 'in' | 'out' | 'info', text: string) => void;
  queue: any[];
  saveQueue: (updated: any[]) => void;
  initialSubTab?: 'resume' | 'interview' | 'jobs';
}

interface JobPost {
  id: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  type: string;
  skillsRequired: string[];
}

export default function PlacementHub({
  username,
  networkState,
  addMcpLog,
  queue,
  saveQueue,
  initialSubTab
}: PlacementHubProps) {
  // Navigation states
  const [activeSubTab, setActiveSubTab] = useState<'resume' | 'interview' | 'jobs'>('resume');

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Resume builder states
  const [resumeText, setResumeText] = useState('');
  const [atsScore, setAtsScore] = useState(0);
  const [formattedResume, setFormattedResume] = useState<string | null>(null);
  const [atsSuggestions, setAtsSuggestions] = useState<string[]>([]);
  const [isOptimizing, setIsOptimizing] = useState(false);

  // Mock Interview states
  const [recruiterRole, setRecruiterRole] = useState<'FAANG Recruiter' | 'Core Engineering Lead'>('FAANG Recruiter');
  const [interviewTopic, setInterviewTopic] = useState<'DSA' | 'System Design' | 'OS & Networking'>('DSA');
  const [interviewChat, setInterviewChat] = useState<{ sender: 'recruiter' | 'user'; text: string }[]>([
    { 
      sender: 'recruiter', 
      text: "Welcome to your technical assessment. I'm your Socratic recruiter. Let's start with a foundational question. Can you explain what a Hash Table is and its average search complexity?" 
    }
  ]);
  const [interviewInput, setInterviewInput] = useState('');
  const [isInterviewLoading, setIsInterviewLoading] = useState(false);
  const [interviewProgress, setInterviewProgress] = useState(1); // Step count

  // Job feed states
  const [appliedJobs, setAppliedJobs] = useState<string[]>([]);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  const mockJobs: JobPost[] = [
    {
      id: 'job_1',
      title: 'Associate Software Engineer (Vite/React)',
      company: 'SetuSystems Inc.',
      location: 'Remote (Rural Placement Network)',
      salary: '₹6.5 - ₹8.0 LPA',
      type: 'Full-Time',
      skillsRequired: ['React', 'TypeScript', 'TailwindCSS']
    },
    {
      id: 'job_2',
      title: 'Database Reliability Engineer (OfflineSync)',
      company: 'RuralNet Sync Tech',
      location: 'Hybrid (Bangalore / Local Hubs)',
      salary: '₹8.0 - ₹10.0 LPA',
      type: 'Full-Time',
      skillsRequired: ['SQLite', 'IndexedDB', 'Process Tuning']
    },
    {
      id: 'job_3',
      title: 'Backend Engineering Intern',
      company: 'BridgeMinds Cloud Division',
      location: 'Remote',
      salary: '₹25,000 / Month',
      type: 'Internship',
      skillsRequired: ['Node.js', 'REST APIs', 'SQL']
    }
  ];

  // Calculate combined placement score dynamically
  const updatePlacementScore = (currentAts: number, currentProgress: number, currentApplied: string[]) => {
    const resumeContribution = (currentAts / 100) * 40;
    // Each Socratic recruiting question completed adds 15 points (up to 40% max)
    const interviewContribution = Math.min(40, (currentProgress - 1) * 15);
    // Each job application adds 10 points (up to 20% max)
    const jobContribution = Math.min(20, currentApplied.length * 10);
    const totalScore = Math.min(100, Math.round(resumeContribution + interviewContribution + jobContribution));
    
    localStorage.setItem(`bridgeminds_placement_score_${username}`, totalScore.toString());
    window.dispatchEvent(new Event('placementScoreUpdated'));
  };

  // Load applied jobs and resume from localstorage on mount
  useEffect(() => {
    let applied: string[] = [];
    const savedApplied = localStorage.getItem(`bridgeminds_applied_${username}`);
    if (savedApplied) {
      try {
        applied = JSON.parse(savedApplied);
        setAppliedJobs(applied);
      } catch {}
    }

    const savedAts = localStorage.getItem(`bridgeminds_ats_score_${username}`);
    const ats = savedAts ? parseInt(savedAts, 10) : 0;
    setAtsScore(ats);

    const savedResume = localStorage.getItem(`bridgeminds_resume_text_${username}`);
    if (savedResume) {
      setResumeText(savedResume);
    }

    // Set initial dynamic placement score
    updatePlacementScore(ats, interviewProgress, applied);
  }, [username]);

  // AI Resume Scanner & Score Evaluator
  const handleOptimizeResume = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeText.trim()) return;

    setIsOptimizing(true);
    setTimeout(() => {
      const lower = resumeText.toLowerCase();
      let score = 30; // base score
      const suggestions = [];

      // Keyword scanning
      const techKeywords = [
        { word: 'react', weight: 10, label: 'React.js' },
        { word: 'typescript', weight: 12, label: 'TypeScript' },
        { word: 'sql', weight: 10, label: 'Database/SQL queries' },
        { word: 'offline', weight: 8, label: 'Offline-First Architectures' },
        { word: 'system design', weight: 12, label: 'System Design Principles' },
        { word: 'algorithms', weight: 10, label: 'Data Structures & Algorithms' },
        { word: 'docker', weight: 8, label: 'Docker Containerization' }
      ];

      techKeywords.forEach(k => {
        if (lower.includes(k.word)) {
          score += k.weight;
        } else {
          suggestions.push(`Add experiences involving "${k.label}" to boost your matching rate.`);
        }
      });

      // Structural suggestions
      if (resumeText.length < 150) {
        score = Math.max(10, score - 15);
        suggestions.push("Your profile detail is too short. Include core projects and academic details.");
      }
      if (!lower.includes('project') && !lower.includes('experience')) {
        score = Math.max(15, score - 10);
        suggestions.push("Explicitly list a 'Projects' or 'Experience' section to pass parser rules.");
      }

      const finalScore = Math.min(100, score);
      setAtsScore(finalScore);
      setAtsSuggestions(suggestions);

      // Save to localStorage
      localStorage.setItem(`bridgeminds_ats_score_${username}`, finalScore.toString());
      localStorage.setItem(`bridgeminds_resume_text_${username}`, resumeText);

      // Generate a formatted Markdown-styled resume representation
      const formatted = `
# RESUME: ${username.toUpperCase()}
Email: ${username.toLowerCase()}@bridgeminds.edu | Placement Code: BM-2026

## PROFESSIONAL SUMMARY
Dedicated engineer trained in local, low-bandwidth, and offline-first system coordination.
Experienced in designing reliable applications for distributed environments.

## TECHNICAL SKILLS
- Languages: JavaScript, HTML5, CSS3, SQL
- Frameworks & Libraries: React, Node.js, Express
- Offline Sync Systems: IndexedDB, SQLite, LocalStorage

## CAPSTONES & PROJECTS
- **BridgeMinds AI Learning Client**: Programmed Socratic dialogue pipelines and Node.js synchronization servers.
${resumeText ? `\n## EXPERIENCE & ACCOMPLISHMENTS\n${resumeText}` : ''}
      `.trim();

      setFormattedResume(formatted);
      setIsOptimizing(false);
      addMcpLog('info', `ATS Resume builder processed. Calculated score: ${finalScore}%`);

      // Update combined placement readiness score
      updatePlacementScore(finalScore, interviewProgress, appliedJobs);
    }, 1200);
  };

  // Mock Recruiter Chat Socratic Handler
  const handleSendInterviewMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewInput.trim()) return;

    const userMsg = interviewInput.trim();
    const updatedChat = [...interviewChat, { sender: 'user' as const, text: userMsg }];
    setInterviewChat(updatedChat);
    setInterviewInput('');
    setIsInterviewLoading(true);

    setTimeout(() => {
      let recruiterReply = '';
      const nextStep = interviewProgress + 1;
      const isClueless = /^(idk|i don't know|i dont know|no clue|no idea|skip|help|hint|explain|what is|don't know|dont know|not sure|no)/i.test(userMsg.trim());

      if (interviewTopic === 'DSA') {
        if (interviewProgress === 1) {
          if (isClueless) {
            recruiterReply = `No worries! A Hash Table is a data structure that maps keys to values using a hash function, with O(1) average lookup. Socratic question: What is the worst-case time complexity of a Hash Table search, and what causes it?`;
          } else {
            recruiterReply = `Interesting explanation. Socratic question: You mentioned search is O(1) average. What is the worst-case time complexity of a Hash Table search, and what causes it?`;
          }
        } else if (interviewProgress === 2) {
          if (isClueless) {
            recruiterReply = `That's okay! The worst-case is O(N) which happens when multiple keys map to the same slot, causing "hash collisions". Socratic question: How would you resolve these collisions? (Hint: chaining or probing)`;
          } else {
            recruiterReply = `Correct, it is O(N) when hash collisions occur. Socratic question: How would you resolve hash collisions? Can you name two common strategies?`;
          }
        } else {
          if (isClueless) {
            recruiterReply = `No problem! The standard strategies are Chaining (using linked lists) and Open Addressing (probing). You have finished this DSA round. Keep practicing!`;
          } else {
            recruiterReply = `Excellent. Chaining (linked lists) and Open Addressing (linear probing) are standard. You did very well in this DSA round! Let's conclude this session.`;
          }
        }
      } else if (interviewTopic === 'System Design') {
        if (interviewProgress === 1) {
          if (isClueless) {
            recruiterReply = `No problem! A Load Balancer distributes incoming network traffic across a group of backend servers. Socratic question: How does a Load Balancer ensure it doesn't send requests to a server that has crashed?`;
          } else {
            recruiterReply = `A Load Balancer splits traffic. Socratic question: How does a Load Balancer ensure it doesn't send requests to a crashed server?`;
          }
        } else {
          if (isClueless) {
            recruiterReply = `It uses periodic "health checks" or heartbeats to ping servers and verify status. We've completed the System Design overview. Good job!`;
          } else {
            recruiterReply = `Correct, it uses periodic health checks. You've demonstrated a solid foundational grasp of System Design load distribution! Session complete.`;
          }
        }
      } else {
        // OS & Networking
        if (interviewProgress === 1) {
          if (isClueless) {
            recruiterReply = `No worries! A Deadlock is a state where processes wait for resources held by each other. Socratic question: How does the Banker's Algorithm avoid Deadlocks?`;
          } else {
            recruiterReply = `Deadlock is indeed resource mutual blocking. Socratic question: How does the Banker's Algorithm avoid Deadlocks?`;
          }
        } else {
          if (isClueless) {
            recruiterReply = `The Banker's Algorithm avoids deadlocks by checking if resource allocation keeps the system in a "safe state". Solid operating systems review! Session complete.`;
          } else {
            recruiterReply = `Correct, it verifies if allocating resources leaves the system in a 'safe state'. Solid operating systems comprehension! Session complete.`;
          }
        }
      }

      setInterviewChat([...updatedChat, { sender: 'recruiter' as const, text: recruiterReply }]);
      setInterviewProgress(nextStep);
      setIsInterviewLoading(false);
      addMcpLog('info', `Mock interview sandbox processed message step ${nextStep}`);
      updatePlacementScore(atsScore, nextStep, appliedJobs);
    }, 1000);
  };

  // Offline Job Apply Queue Sync Handler
  const handleApplyJob = (job: JobPost) => {
    if (appliedJobs.includes(job.id)) return;

    // Add to applied jobs state
    const updatedApplied = [...appliedJobs, job.id];
    setAppliedJobs(updatedApplied);
    localStorage.setItem(`bridgeminds_applied_${username}`, JSON.stringify(updatedApplied));

    // Queue application task
    const newTask = {
      id: `apply_${Date.now()}`,
      query: `Submit job application for ${username} to ${job.company} (${job.title})`,
      status: networkState === 'offline' ? 'pending' : 'synced',
      timestamp: new Date().toISOString(),
      originalSize: 150,
      compactedSize: 50,
      savingsRatio: 0.67
    };

    saveQueue([newTask, ...queue]);
    addMcpLog('info', `Offline Job Application queued for ${job.company} - ${job.title}`);
    updatePlacementScore(atsScore, interviewProgress, updatedApplied);

    if (networkState === 'offline') {
      setSyncStatusMsg(`Applied offline! Application to ${job.company} added to sync queue.`);
    } else {
      setSyncStatusMsg(`Successfully applied to ${job.company}! Recruiter has been notified.`);
    }

    setTimeout(() => setSyncStatusMsg(null), 5000);
  };

  return (
    <div className="bg-brand-card rounded-2xl border border-brand-border p-6 shadow-xl min-h-[520px] animate-fadeIn">
      {/* Tab Switcher Headers */}
      <div className="border-b border-brand-border pb-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center space-x-2">
            <Briefcase className="h-5 w-5 text-blue-400" />
            <span>Placement & Career Readiness Center</span>
          </h2>
          <p className="text-xs text-slate-400">Build resumes, mock test Socratic recruitment logic, and apply offline.</p>
        </div>
        
        {/* Inner sub-tabs */}
        <div className="flex space-x-2 p-1 bg-brand-dark rounded-xl border border-brand-border/60">
          <button
            onClick={() => setActiveSubTab('resume')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
              activeSubTab === 'resume' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            AI Resume Builder
          </button>
          <button
            onClick={() => setActiveSubTab('interview')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
              activeSubTab === 'interview' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Mock Recruiter
          </button>
          <button
            onClick={() => setActiveSubTab('jobs')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
              activeSubTab === 'jobs' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Offline Job Feed
          </button>
        </div>
      </div>

      {syncStatusMsg && (
        <div className="bg-blue-600/10 border border-blue-500/20 text-blue-400 text-xs px-4 py-2.5 rounded-xl mb-4 flex items-center space-x-2 animate-fadeIn">
          <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{syncStatusMsg}</span>
        </div>
      )}

      {/* SUBTAB 1: RESUME BUILDER & OPTIMIZER */}
      {activeSubTab === 'resume' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form Column */}
          <form onSubmit={handleOptimizeResume} className="lg:col-span-6 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
              <FileText className="h-4 w-4 text-slate-400" />
              <span>Resume Summary & Skills Editor</span>
            </h3>
            <p className="text-[10px] text-slate-400">
              Type your summary, technical projects, or experiences. The AI parser will scan keywords in real-time to compute ATS scoring metrics.
            </p>
            <div>
              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Example: Final year CS student. Built a React native offline ledger. Highly skilled in TypeScript, JavaScript algorithms, and SQLite."
                rows={8}
                className="w-full bg-brand-dark/80 border border-brand-border rounded-xl p-3.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500 transition"
              />
            </div>
            <button
              type="submit"
              disabled={isOptimizing || !resumeText.trim()}
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition shadow flex items-center justify-center space-x-1.5 active:scale-95 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isOptimizing ? 'Evaluating Resume...' : 'Analyze & Optimize ATS Score'}</span>
            </button>
          </form>

          {/* ATS Gauge Widget & Suggestions Column */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-brand-dark/50 border border-brand-border p-5 rounded-2xl flex items-center space-x-6">
              {/* ATS Gauge Indicator */}
              <div className="relative h-24 w-24 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-800"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-blue-500 transition-all duration-1000"
                    strokeDasharray={`${atsScore}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute font-mono text-xl font-bold text-white">
                  {atsScore}<span className="text-xs text-blue-400">%</span>
                </div>
              </div>
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">ATS Optimization Index</h4>
                <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                  Calculates keyword index density matching standard tech requirements. Target a score &gt;75% for placement shortlists.
                </p>
              </div>
            </div>

            {/* Suggestions list */}
            <div className="bg-brand-dark/30 border border-brand-border p-4 rounded-xl space-y-3">
              <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
                <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                <span>AI Parser Recommendations:</span>
              </h4>
              {atsSuggestions.length === 0 ? (
                <div className="text-xs text-slate-400 italic">No recommendations. Analyze your resume to generate tips.</div>
              ) : (
                <ul className="space-y-2">
                  {atsSuggestions.map((s, idx) => (
                    <li key={idx} className="text-[11px] text-slate-300 flex items-start space-x-1.5">
                      <span className="text-amber-500 font-bold shrink-0">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {formattedResume && (
              <div className="bg-brand-dark/45 border border-brand-border/60 rounded-xl p-4 overflow-hidden max-h-56 overflow-y-auto">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Resume Preview (Markdown)</div>
                <pre className="font-mono text-[10px] text-slate-300 whitespace-pre-wrap">{formattedResume}</pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2: MOCK INTERVIEW RECIPROCATOR */}
      {activeSubTab === 'interview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Options side panel (Col span 4) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-brand-dark/50 border border-brand-border p-4 rounded-xl space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Recruiter Persona</label>
                <select
                  value={recruiterRole}
                  onChange={(e) => {
                    setRecruiterRole(e.target.value as any);
                    setInterviewChat([
                      { 
                        sender: 'recruiter', 
                        text: `Welcome! I'm your Socratic recruiter from ${e.target.value === 'FAANG Recruiter' ? 'a FAANG firm' : 'a Core Engineering team'}. Let's begin the review.` 
                      }
                    ]);
                    setInterviewProgress(1);
                  }}
                  className="w-full bg-brand-card border border-brand-border rounded-xl px-2 py-1.5 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="FAANG Recruiter">FAANG Recruiter</option>
                  <option value="Core Engineering Lead">Core Engineering Lead</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Technical Subject</label>
                <select
                  value={interviewTopic}
                  onChange={(e) => {
                    setInterviewTopic(e.target.value as any);
                    let initialQ = "";
                    if (e.target.value === 'DSA') {
                      initialQ = "Let's start with a foundational question. Can you explain what a Hash Table is and its average search complexity?";
                    } else if (e.target.value === 'System Design') {
                      initialQ = "Let's review scalability. Can you explain what a Load Balancer does and how it benefits a backend cluster?";
                    } else {
                      initialQ = "Let's cover System processes. Can you define what an Operating System Deadlock is?";
                    }
                    setInterviewChat([
                      { 
                        sender: 'recruiter', 
                        text: `Welcome to the assessment. I'm your Socratic recruiter. ${initialQ}` 
                      }
                    ]);
                    setInterviewProgress(1);
                  }}
                  className="w-full bg-brand-card border border-brand-border rounded-xl px-2 py-1.5 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="DSA">Data Structures & Algorithms</option>
                  <option value="System Design">System Design</option>
                  <option value="OS & Networking">OS & Networking</option>
                </select>
              </div>

              <div className="border-t border-brand-border/60 pt-3">
                <span className="text-[10px] text-slate-400 block font-bold uppercase">Assessment Rules:</span>
                <p className="text-[9px] text-slate-500 mt-1 leading-relaxed">
                  Write detailed answers. The recruiter evaluates step-by-step using Socratic probing rather than immediate scoring.
                </p>
              </div>
            </div>
          </div>

          {/* Chat Column (Col span 8) */}
          <div className="lg:col-span-8 flex flex-col h-[380px] bg-brand-dark/40 border border-brand-border/60 rounded-2xl overflow-hidden justify-between">
            <div className="p-4 overflow-y-auto space-y-4 flex-1">
              {interviewChat.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
                  <div className={`max-w-[85%] text-xs px-3.5 py-2.5 rounded-2xl ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-none'
                      : 'bg-brand-card border border-brand-border/60 text-slate-200 rounded-tl-none'
                  }`}>
                    <span className="block text-[8px] opacity-60 font-bold uppercase mb-1">
                      {msg.sender === 'user' ? username : recruiterRole}
                    </span>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isInterviewLoading && (
                <div className="flex justify-start">
                  <div className="bg-brand-card border border-brand-border/60 text-slate-400 text-xs px-3 py-2.5 rounded-2xl rounded-tl-none animate-pulse">
                    Thinking...
                  </div>
                </div>
              )}
            </div>

            {/* Input form */}
            <form onSubmit={handleSendInterviewMessage} className="border-t border-brand-border/60 p-3 bg-brand-card flex items-center space-x-2">
              <input
                type="text"
                value={interviewInput}
                onChange={(e) => setInterviewInput(e.target.value)}
                placeholder="Type your explanation or response..."
                className="flex-1 bg-brand-dark border border-brand-border rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={isInterviewLoading || !interviewInput.trim()}
                className="bg-blue-600 hover:bg-blue-500 text-white p-2 rounded-xl transition disabled:opacity-50 shrink-0"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SUBTAB 3: OFFLINE JOB FEED */}
      {activeSubTab === 'jobs' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Placement Board</h3>
            <span className="text-[10px] text-slate-500 flex items-center gap-1 font-semibold">
              <Compass className="h-3 w-3 text-slate-500" />
              Applying uses offline IndexedDB sync
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {mockJobs.map(job => (
              <div 
                key={job.id} 
                className="bg-brand-dark/45 border border-brand-border p-5 rounded-2xl flex flex-col justify-between hover:border-blue-500/20 transition"
              >
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className="bg-slate-800 border border-slate-700 text-slate-300 px-2 py-0.5 rounded text-[8px] font-bold">
                      {job.type}
                    </span>
                    <span className="font-mono text-emerald-400 font-bold text-[10px]">{job.salary}</span>
                  </div>
                  <h4 className="font-bold text-white text-sm line-clamp-1">{job.title}</h4>
                  <p className="text-[11px] text-slate-400 font-medium mt-0.5">{job.company}</p>
                  <p className="text-[10px] text-slate-500 mt-1 italic">{job.location}</p>

                  {/* Skills required */}
                  <div className="mt-3 flex flex-wrap gap-1">
                    {job.skillsRequired.map((s, idx) => (
                      <span key={idx} className="bg-brand-card border border-brand-border text-slate-400 px-1.5 py-0.5 rounded text-[9px]">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <button
                    onClick={() => handleApplyJob(job)}
                    disabled={appliedJobs.includes(job.id)}
                    className={`w-full py-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 ${
                      appliedJobs.includes(job.id)
                        ? 'bg-emerald-600/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-blue-600 hover:bg-blue-500 text-white shadow'
                    }`}
                  >
                    {appliedJobs.includes(job.id) ? (
                      <>
                        <CheckCircle className="h-3.5 w-3.5" />
                        <span>Applied</span>
                      </>
                    ) : (
                      <>
                        <span>Easy Apply</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
