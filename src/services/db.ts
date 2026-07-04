export interface StudentRecord {
  username: string;
  role: string;
  streak: number;
  score: number;
  queueLength: number;
  pendingSyncCount: number;
  lastSynced: string;
}

export function getRegisteredStudents(): StudentRecord[] {
  let accounts = [];
  const storedAccounts = localStorage.getItem('bridgeminds_users');
  if (storedAccounts) {
    try {
      accounts = JSON.parse(storedAccounts);
    } catch {
      accounts = [];
    }
  }
  
  // Default fallback seeds if no users exist
  if (accounts.length === 0) {
    accounts = [
      { username: 'student_001', password: 'password123', role: 'student' },
      { username: 'offline_scholar', password: 'password123', role: 'student' }
    ];
    localStorage.setItem('bridgeminds_users', JSON.stringify(accounts));
    
    // Set streaks & scores
    localStorage.setItem('bridgeminds_streak_student_001', '5');
    localStorage.setItem('bridgeminds_score_student_001', '90');
    localStorage.setItem('bridgeminds_last_synced_student_001', new Date(Date.now() - 3600000 * 2).toISOString()); // 2 hours ago
    
    localStorage.setItem('bridgeminds_streak_offline_scholar', '12');
    localStorage.setItem('bridgeminds_score_offline_scholar', '82');
    // Sync occurred 5 days ago
    localStorage.setItem('bridgeminds_last_synced_offline_scholar', new Date(Date.now() - 86400000 * 5).toISOString());
    
    // Add a pending task for offline_scholar
    const scholarQueue = [
      { id: 'task_scholar_1', query: 'What is the role of an OS kernel?', status: 'pending', timestamp: new Date(Date.now() - 86400000 * 5).toISOString() }
    ];
    localStorage.setItem('bridgeminds_sync_queue_offline_scholar', JSON.stringify(scholarQueue));
  }

  return accounts.map((acc: any) => {
    const streakVal = localStorage.getItem(`bridgeminds_streak_${acc.username}`) || '0';
    const scoreVal = localStorage.getItem(`bridgeminds_score_${acc.username}`) || '100';
    
    // Default to 5 days ago if not set to show warnings on initial setups
    const lastSyncedVal = localStorage.getItem(`bridgeminds_last_synced_${acc.username}`) || new Date(Date.now() - 86400000 * 5).toISOString();
    
    let qLen = 0;
    let pendingCount = 0;
    const qVal = localStorage.getItem(`bridgeminds_sync_queue_${acc.username}`);
    if (qVal) {
      try {
        const queue = JSON.parse(qVal);
        qLen = queue.length;
        pendingCount = queue.filter((t: any) => t.status === 'pending').length;
      } catch {
        qLen = 0;
        pendingCount = 0;
      }
    }
    
    return {
      username: acc.username,
      role: acc.role,
      streak: parseInt(streakVal, 10),
      score: parseInt(scoreVal, 10),
      queueLength: qLen,
      pendingSyncCount: pendingCount,
      lastSynced: lastSyncedVal
    };
  });
}

export function forceResolveTask(studentName: string, taskId: string): boolean {
  const key = `bridgeminds_sync_queue_${studentName}`;
  const savedQueue = localStorage.getItem(key);
  if (!savedQueue) return false;

  try {
    const queue = JSON.parse(savedQueue);
    const updated = queue.map((t: any) => 
      t.id === taskId ? { ...t, status: 'synced' as const } : t
    );
    localStorage.setItem(key, JSON.stringify(updated));
    
    // Also update student's last synced timestamp when resolving tasks
    localStorage.setItem(`bridgeminds_last_synced_${studentName}`, new Date().toISOString());
    
    // Dispatch events to notify listeners of queue update
    window.dispatchEvent(new Event('bridgeminds_queue_updated'));
    return true;
  } catch {
    return false;
  }
}

export function dispatchCurriculum(topic: string): any {
  const newCourse = {
    id: `custom_dispatched_${Date.now()}`,
    title: topic,
    description: `Dispatched learning syllabus covering ${topic}. Compressed for low-bandwidth distribution.`,
    subject: 'Computer Science',
    progress: 0,
    sampleQuery: `Begin Socratic lesson on ${topic}`,
    lessons: [
      'Fundamental Concepts & Definitions',
      'Practical Scenarios & Applications',
      'Self-Verification Knowledge Quiz'
    ],
    estimatedTime: '2 Hours',
    weightage: 'Medium'
  };

  // Load custom courses catalog
  let customCourses = [];
  const stored = localStorage.getItem('bridgeminds_custom_courses');
  if (stored) {
    try {
      customCourses = JSON.parse(stored);
    } catch {}
  }

  customCourses.push(newCourse);
  localStorage.setItem('bridgeminds_custom_courses', JSON.stringify(customCourses));
  
  // Seed mock materials
  const materials = {
    material: `### Course: ${topic}\n\nThis module covers standard details for **${topic}**.\n\n#### Key Objectives\n1. Define core terminology.\n2. Detail architectural implications.\n3. Solve technical mock challenges.`,
    practiceQuestions: [
      `Begin Socratic lesson on ${topic}`,
      `Solve design scenario on ${topic}`,
      `Quiz me on standard properties of ${topic}`
    ]
  };
  
  localStorage.setItem(`bridgeminds_course_material_${newCourse.id}`, JSON.stringify(materials));
  
  // Dispatch custom window event to notify other components
  window.dispatchEvent(new Event('bridgeminds_catalog_updated'));
  return newCourse;
}
