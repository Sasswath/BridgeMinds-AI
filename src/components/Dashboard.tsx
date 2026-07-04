import React, { useState, useEffect } from 'react';
import { 
  Wifi, 
  WifiOff, 
  Database, 
  RefreshCw, 
  Send, 
  Sparkles, 
  HelpCircle, 
  ArrowRight, 
  Cpu, 
  Binary,
  User,
  Lock,
  Mail,
  BookOpen,
  Settings,
  LogOut,
  Trophy,
  Clock,
  Briefcase,
  UserCheck
} from 'lucide-react';
import { SetuCoordinator } from '../agents/coordinator';
import type { CoordinatorResponse } from '../agents/coordinator';
import CourseCatalog from './CourseCatalog';
import PlacementHub from './PlacementHub';
import EducatorPortal from './EducatorPortal';
import { getRegisteredStudents } from '../services/db';

// Define the interface for the tasks in the local offline queue
interface QueueTask {
  id: string;
  query: string;
  status: 'pending' | 'synced' | 'failed';
  timestamp: string;
  originalSize?: number;
  compactedSize?: number;
  savingsRatio?: number;
}

// Course interface for the catalogs
interface Course {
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

const courseMaterials: {
  [key: string]: {
    material: string;
    practiceQuestions: string[];
  };
} = {
  algebra_101: {
    material: `### Isolating Variables in Linear Equations

In algebra, our main goal is to find the unknown value, usually represented by **x**. Think of an equation like a balanced scale. To keep it balanced, **whatever operation you perform on one side, you must perform on the other side**.

#### The Core Strategy: Reverse Operations
To isolate **x**, we undo the operations surrounding it in reverse order:
1. **Undo Addition/Subtraction first**: If you see \`+ 12\`, subtract \`12\` from both sides.
2. **Undo Multiplication/Division second**: If you see \`3x\` (which means 3 times x), divide both sides by \`3\`.

#### Step-by-Step Example:
Solve: 3x + 6 = 18
- **Step 1 (Subtract 6)**: 3x = 18 - 6 => 3x = 12
- **Step 2 (Divide by 3)**: x = 12 / 3 => x = 4`,
    practiceQuestions: [
      'solve 3x + 12 = 27',
      'solve 2x + 10 = 20',
      'solve 5x - 5 = 20'
    ]
  },
  forces_motion: {
    material: `### Gravity, Weight, and Mass

Gravity is a force of attraction that acts between any two objects with mass. 

#### Gravity depends on two main factors:
1. **Mass**: The more massive an object is, the stronger its gravitational pull. Since the Earth has a massive size, its pull keeps us anchored to the ground.
2. **Distance**: The closer objects are, the stronger the pull.

#### Weight vs. Mass:
- **Mass** is the actual amount of matter in your body, which never changes.
- **Weight** is the force gravity exerts on you. On the Moon, which has only 1/6th of Earth's mass, gravity is much weaker, so your weight decreases by 6 times!`,
    practiceQuestions: [
      'How does gravity keep things on Earth?',
      'Why do we weigh less on the Moon?',
      'What is the difference between mass and weight?'
    ]
  },
  plant_biology: {
    material: `### Photosynthesis: How Plants Feed Themselves

Plants cannot eat food like air and soil alone; instead, they capture solar energy to convert water and carbon dioxide into sugars.

#### The Chemical Process of Life:
Carbon Dioxide (CO2) + Water (H2O) + Sunlight => Glucose (Sugar) + Oxygen (O2)

#### Key Mechanisms:
- **Roots & Xylem**: Roots absorb water and minerals from the soil. The xylem transport network acts like straws, pulling water up the stem to the leaves.
- **Stomata**: Microscopic pores on the underside of leaves that open to absorb CO2 and release Oxygen.
- **Chloroplasts**: Organelles filled with green chlorophyll that absorb sunlight.`,
    practiceQuestions: [
      'How does photosynthesis feed a plant?',
      'What gas is released during photosynthesis?',
      'How do roots transport water to leaves?'
    ]
  },
  dsa_prep: {
    material: `### Data Structures & Algorithms Prep

Data Structures and Algorithms are the foundation of technical recruitment. This lesson covers core data structures, sorting algorithms, and space/time complexities.

#### Time Complexity (Big O)
- **O(1)**: Constant time (e.g. array lookup by index).
- **O(log N)**: Logarithmic time (e.g. binary search).
- **O(N)**: Linear time (e.g. linear search).
- **O(N log N)**: Linearithmic time (e.g. Merge Sort).
- **O(N^2)**: Quadratic time (e.g. Bubble Sort).

#### Recursion & Divide-and-Conquer
Recursion is a process where a function calls itself. Divide-and-Conquer algorithms break a problem into smaller subproblems, solve them recursively, and combine the results (e.g., Merge Sort).`,
    practiceQuestions: [
      'Explain Merge Sort recursively',
      'What is the time complexity of Quick Sort?',
      'How does Binary Search work?'
    ]
  },
  os_network: {
    material: `### Operating Systems & Networking

This module covers process execution, deadlock avoidance, memory paging, and TCP/IP protocol architectures.

#### Understanding Deadlocks
A deadlock occurs when a set of processes are blocked because each process is holding a resource and waiting for another resource held by some other process.
- **Mutual Exclusion**: At least one resource must be held in non-shareable mode.
- **Hold and Wait**: A process must hold a resource and wait for another.
- **No Preemption**: Resources cannot be preempted.
- **Circular Wait**: A process waits for a resource held by another in a chain.`,
    practiceQuestions: [
      'How does an OS handle Deadlocks?',
      'Explain process scheduling in OS',
      'What is the difference between TCP and UDP?'
    ]
  },
  system_design: {
    material: `### System Design Essentials

Learn horizontal scaling, caching strategies, load balancing, and database optimization techniques for enterprise platforms.

#### Database Joins and Sharding
- **INNER JOIN**: Returns records that have matching values in both tables.
- **LEFT JOIN**: Returns all records from the left table and matched from the right.
- **RIGHT JOIN**: Returns all records from the right table and matched from the left.
- **Sharding**: A database partitioning pattern that splits a single database into smaller, faster, more manageable pieces called shards.`,
    practiceQuestions: [
      'Mock test me on DBMS Joins',
      'How does horizontal scaling differ from vertical scaling?',
      'What is the purpose of a Load Balancer?'
    ]
  }
};

export default function Dashboard() {
  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [userRole, setUserRole] = useState<'student' | 'educator'>('student');
  const [loginError, setLoginError] = useState<string>('');

  // Forgot password recovery states
  const [forgotStep, setForgotStep] = useState<number>(1);
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [recoveryCode, setRecoveryCode] = useState<string>('');
  const [inputCode, setInputCode] = useState<string>('');

  // Dynamic student record stats to prevent user data overrides
  const [streak, setStreak] = useState<number>(0);
  const [score, setScore] = useState<number>(100);
  const [courseProgress, setCourseProgress] = useState<{ [key: string]: number }>({});
  const [placementScore, setPlacementScore] = useState<number>(0);
  const [placementSubTab, setPlacementSubTab] = useState<'resume' | 'interview' | 'jobs'>('resume');

  // Custom Socratic tutor hints and detailed course navigation state
  const [stepHints, setStepHints] = useState<{ [key: number]: string }>({});
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  // Educator Portal states
  const [registeredUsers, setRegisteredUsers] = useState<any[]>([]);
  const [customCourses, setCustomCourses] = useState<Course[]>([]);
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseSubject, setNewCourseSubject] = useState('Mathematics');
  const [newCourseDesc, setNewCourseDesc] = useState('');
  const [newCourseQuery, setNewCourseQuery] = useState('');

  // App Navigation & Network State
  const [activeTab, setActiveTab] = useState<'tutor' | 'courses' | 'profile' | 'mcp' | 'placement' | 'educator_portal'>('tutor');
  const [networkState, setNetworkState] = useState<'online' | 'low-bandwidth' | 'offline'>('online');
  const [query, setQuery] = useState('');
  const [currentResponse, setCurrentResponse] = useState<CoordinatorResponse | null>(null);
  const [queue, setQueue] = useState<QueueTask[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [stepStates, setStepStates] = useState<{ [key: number]: { submitted: boolean; answer: string; feedback: string } }>({});
  
  // MCP Console simulation logs
  const [mcpLogs, setMcpLogs] = useState<{ type: 'in' | 'out' | 'info'; text: string; time: string }[]>([]);
  
  // Socratic student interactive states
  const [activeStep, setActiveStep] = useState<number>(0);
  const [studentAnswers, setStudentAnswers] = useState<{ [key: number]: string }>({});
  
  // Coordinator reference
  const coordinator = new SetuCoordinator();

  // Course database seed
  const courses: Course[] = [
    {
      id: 'algebra_101',
      title: 'Algebra Foundations',
      description: 'Master linear equations and variable isolation techniques.',
      subject: 'Mathematics',
      progress: 40,
      sampleQuery: 'solve 3x + 12 = 27',
      lessons: ['Variables and Constants', 'Isolating x (Add/Sub)', 'Isolating x (Mul/Div)', 'Quadratic Formulas'],
      estimatedTime: '4 Hours',
      weightage: 'Low'
    },
    {
      id: 'forces_motion',
      title: 'Forces & Newtonian Physics',
      description: 'Explore the rules of motion, gravity, and simple forces.',
      subject: 'Physics',
      progress: 25,
      sampleQuery: 'How does gravity keep things on Earth?',
      lessons: ['Newton\'s First Law', 'Gravity and Mass', 'Friction and Drag', 'Kinetic Energy'],
      estimatedTime: '5 Hours',
      weightage: 'Medium'
    },
    {
      id: 'plant_biology',
      title: 'Plant Science and Ecosystems',
      description: 'Understand plant metabolism, chlorophyll reactions, and solar capture.',
      subject: 'Biology',
      progress: 75,
      sampleQuery: 'How does photosynthesis feed a plant?',
      lessons: ['Chloroplast Structures', 'The Carbon Dioxide Cycle', 'Water Uptake Mechanism', 'Stomata Gas Exchange'],
      estimatedTime: '6 Hours',
      weightage: 'Medium'
    },
    {
      id: 'dsa_prep',
      title: 'Data Structures & Algorithms',
      description: 'Master arrays, linked lists, trees, and algorithm complexities for placement tests.',
      subject: 'Computer Science',
      progress: 0,
      sampleQuery: 'Explain Merge Sort recursively',
      lessons: ['Big O Complexity', 'Recursion & Backtracking', 'Sorting & Searching', 'Trees & Graphs'],
      estimatedTime: '12 Hours',
      weightage: 'High'
    },
    {
      id: 'os_network',
      title: 'Operating Systems & Networking Foundations',
      description: 'Understand process scheduling, deadlocks, memory management, and TCP/IP networking.',
      subject: 'Computer Science',
      progress: 0,
      sampleQuery: 'How does an OS handle Deadlocks?',
      lessons: ['Process Management', 'Deadlock Avoidance', 'Memory Paging', 'TCP/IP Protocol Suite'],
      estimatedTime: '8 Hours',
      weightage: 'Medium'
    },
    {
      id: 'system_design',
      title: 'System Design Essentials',
      description: 'Learn load balancing, horizontal scaling, caching strategies, and database sharding.',
      subject: 'Computer Science',
      progress: 0,
      sampleQuery: 'Mock test me on DBMS Joins',
      lessons: ['Scale & Load Balancing', 'Caching & CDN', 'SQL vs NoSQL Sharding', 'Microservices Architecture'],
      estimatedTime: '10 Hours',
      weightage: 'High'
    }
  ];

  // Listen to placement score updates from child
  useEffect(() => {
    const handleScoreUpdate = () => {
      const sessionUser = localStorage.getItem('bridgeminds_session_user');
      if (sessionUser) {
        const scoreVal = localStorage.getItem(`bridgeminds_placement_score_${sessionUser}`);
        if (scoreVal) setPlacementScore(parseInt(scoreVal, 10));
      }
    };
    window.addEventListener('placementScoreUpdated', handleScoreUpdate);
    return () => window.removeEventListener('placementScoreUpdated', handleScoreUpdate);
  }, []);

  // Listen to custom catalog updates and queue resolutions from educator portal
  useEffect(() => {
    const refreshData = () => {
      const storedCustom = localStorage.getItem('bridgeminds_custom_courses');
      if (storedCustom) {
        try {
          setCustomCourses(JSON.parse(storedCustom));
        } catch {}
      }
      
      const sessionUser = localStorage.getItem('bridgeminds_session_user');
      if (sessionUser) {
        const cachedQueue = localStorage.getItem(`bridgeminds_sync_queue_${sessionUser}`);
        if (cachedQueue) {
          try {
            setQueue(JSON.parse(cachedQueue));
          } catch {}
        }
      }
    };
    window.addEventListener('bridgeminds_catalog_updated', refreshData);
    window.addEventListener('bridgeminds_queue_updated', refreshData);
    return () => {
      window.removeEventListener('bridgeminds_catalog_updated', refreshData);
      window.removeEventListener('bridgeminds_queue_updated', refreshData);
    };
  }, []);

  // Load cache queue on mount
  useEffect(() => {
    // Check local session state
    const sessionUser = localStorage.getItem('bridgeminds_session_user');
    const role = localStorage.getItem('bridgeminds_session_role') as 'student' | 'educator';
    
    if (sessionUser) {
      setIsLoggedIn(true);
      setUsername(sessionUser);
      if (role) setUserRole(role);
      
      // Load user-specific queue to prevent data overrides
      const cachedQueue = localStorage.getItem(`bridgeminds_sync_queue_${sessionUser}`);
      if (cachedQueue) {
        try {
          setQueue(JSON.parse(cachedQueue));
        } catch (e) {
          setQueue([]);
        }
      } else {
        const initialSeed: QueueTask[] = [
          { id: 'task_1', query: 'solve 2x + 4 = 10', status: 'synced', timestamp: new Date(Date.now() - 3600000 * 2).toISOString() },
          { id: 'task_2', query: 'Why does gravity pull things down?', status: 'synced', timestamp: new Date(Date.now() - 3600000 * 1).toISOString() }
        ];
        localStorage.setItem(`bridgeminds_sync_queue_${sessionUser}`, JSON.stringify(initialSeed));
        setQueue(initialSeed);
      }

      // Load user-specific stats
      const userStreak = localStorage.getItem(`bridgeminds_streak_${sessionUser}`);
      setStreak(userStreak ? parseInt(userStreak, 10) : 0);

      const userScore = localStorage.getItem(`bridgeminds_score_${sessionUser}`);
      setScore(userScore ? parseInt(userScore, 10) : 100);

      const storedPlac = localStorage.getItem(`bridgeminds_placement_score_${sessionUser}`);
      setPlacementScore(storedPlac ? parseInt(storedPlac, 10) : 78);

      const userProgress = localStorage.getItem(`bridgeminds_progress_${sessionUser}`);
      if (userProgress) {
        try {
          setCourseProgress(JSON.parse(userProgress));
        } catch {
          setCourseProgress({ algebra_101: 0, forces_motion: 0, plant_biology: 0 });
        }
      } else {
        const initialProgress = { algebra_101: 0, forces_motion: 0, plant_biology: 0 };
        localStorage.setItem(`bridgeminds_progress_${sessionUser}`, JSON.stringify(initialProgress));
        setCourseProgress(initialProgress);
      }
    }

    // Load custom course modules
    const storedCustom = localStorage.getItem('bridgeminds_custom_courses');
    if (storedCustom) {
      try {
        setCustomCourses(JSON.parse(storedCustom));
      } catch {}
    }

    // Load classroom students list
    setRegisteredUsers(getRegisteredStudents());

    addMcpLog('info', 'SetuSyncMCP Client bridge loaded. Ready for stdio transport.');
  }, []);

  const addMcpLog = (type: 'in' | 'out' | 'info', text: string) => {
    const time = new Date().toLocaleTimeString();
    setMcpLogs(prev => [...prev, { type, text, time }].slice(-50));
  };

  // User-specific queue saving to prevent data overrides
  const saveQueue = (updatedQueue: QueueTask[]) => {
    setQueue(updatedQueue);
    if (username) {
      localStorage.setItem(`bridgeminds_sync_queue_${username}`, JSON.stringify(updatedQueue));
    }
  };

  // getRegisteredStudents is imported from db service

  // Seed classroom student database with 3 mock students
  const handleSeedClassroom = () => {
    let accounts = [];
    const storedAccounts = localStorage.getItem('bridgeminds_users');
    if (storedAccounts) {
      try {
        accounts = JSON.parse(storedAccounts);
      } catch {
        accounts = [];
      }
    }
    
    const dummyStudents = [
      { username: 'rohit_kumar', password: 'password123', role: 'student', streak: 5, score: 92, progress: { algebra_101: 50, forces_motion: 25, plant_biology: 100 } },
      { username: 'priya_sharma', password: 'password123', role: 'student', streak: 8, score: 96, progress: { algebra_101: 75, forces_motion: 75, plant_biology: 100 } },
      { username: 'aniket_patel', password: 'password123', role: 'student', streak: 3, score: 85, progress: { algebra_101: 25, forces_motion: 0, plant_biology: 50 } }
    ];
    
    for (const student of dummyStudents) {
      if (!accounts.some((u: any) => u.username.toLowerCase() === student.username.toLowerCase())) {
        accounts.push({ username: student.username, password: student.password, role: student.role });
        localStorage.setItem(`bridgeminds_streak_${student.username}`, student.streak.toString());
        localStorage.setItem(`bridgeminds_score_${student.username}`, student.score.toString());
        localStorage.setItem(`bridgeminds_progress_${student.username}`, JSON.stringify(student.progress));
        
        const dummyQueue = [
          { id: `task_1_${student.username}`, query: 'solve 3x + 12 = 27', status: 'synced' as const, timestamp: new Date(Date.now() - 3600000).toISOString() }
        ];
        localStorage.setItem(`bridgeminds_sync_queue_${student.username}`, JSON.stringify(dummyQueue));
      }
    }
    
    localStorage.setItem('bridgeminds_users', JSON.stringify(accounts));
    addMcpLog('info', 'Educator seeded 3 simulated student profiles into the local database.');
    setRegisteredUsers(getRegisteredStudents());
  };

  // Publish custom courses
  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseTitle.trim() || !newCourseDesc.trim() || !newCourseQuery.trim()) {
      alert('All course fields are required.');
      return;
    }
    
    const newCourse: Course = {
      id: `course_${Date.now()}`,
      title: newCourseTitle,
      description: newCourseDesc,
      subject: newCourseSubject,
      progress: 0,
      sampleQuery: newCourseQuery,
      lessons: ['Overview', 'Concept Introduction', 'Guided Practice', 'Assessment']
    };

    const updated = [...customCourses, newCourse];
    setCustomCourses(updated);
    localStorage.setItem('bridgeminds_custom_courses', JSON.stringify(updated));
    
    setNewCourseTitle('');
    setNewCourseDesc('');
    setNewCourseQuery('');
    addMcpLog('info', `Educator published new lesson module: "${newCourseTitle}" (Subject: ${newCourseSubject})`);
    alert(`Success! Lesson module "${newCourseTitle}" is now active in the Course Catalog.`);
  };

  // Combine default catalog seeds with educator's custom courses
  const allCourses = [...courses, ...customCourses];

  // Auth Operations
  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setLoginError('Username and password are required.');
      return;
    }
    
    setIsLoading(true);
    setLoginError('');

    setTimeout(() => {
      let accounts = [];
      const storedAccounts = localStorage.getItem('bridgeminds_users');
      if (storedAccounts) {
        try {
          accounts = JSON.parse(storedAccounts);
        } catch {
          accounts = [];
        }
      }

      if (accounts.length === 0) {
        accounts.push({ username: 'student_001', password: 'password123', role: 'student' });
        localStorage.setItem('bridgeminds_users', JSON.stringify(accounts));
      }

      if (authMode === 'login') {
        const userRec = accounts.find((u: any) => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
        if (userRec) {
          if (userRec.role !== userRole) {
            setLoginError(`This account is registered as a ${userRec.role}. Please toggle back to the correct Portal to sign in.`);
            setIsLoading(false);
            return;
          }
          setIsLoggedIn(true);
          setUserRole(userRec.role);
          localStorage.setItem('bridgeminds_session_user', username);
          localStorage.setItem('bridgeminds_session_role', userRec.role);
          addMcpLog('info', `User '${username}' logged in successfully (Role: ${userRec.role}).`);
          
          // Load user-specific queue
          const userQueue = localStorage.getItem(`bridgeminds_sync_queue_${username}`);
          if (userQueue) {
            try {
              setQueue(JSON.parse(userQueue));
            } catch {
              setQueue([]);
            }
          } else {
            const initialSeed: QueueTask[] = [
              { id: 'task_1', query: 'solve 2x + 4 = 10', status: 'synced', timestamp: new Date(Date.now() - 3600000 * 2).toISOString() },
              { id: 'task_2', query: 'Why does gravity pull things down?', status: 'synced', timestamp: new Date(Date.now() - 3600000 * 1).toISOString() }
            ];
            localStorage.setItem(`bridgeminds_sync_queue_${username}`, JSON.stringify(initialSeed));
            setQueue(initialSeed);
          }

          // Load user-specific stats
          const userStreak = localStorage.getItem(`bridgeminds_streak_${username}`);
          setStreak(userStreak ? parseInt(userStreak, 10) : 0);

          const userScore = localStorage.getItem(`bridgeminds_score_${username}`);
          setScore(userScore ? parseInt(userScore, 10) : 100);

          const userProgress = localStorage.getItem(`bridgeminds_progress_${username}`);
          if (userProgress) {
            try {
              setCourseProgress(JSON.parse(userProgress));
            } catch {
              setCourseProgress({ algebra_101: 0, forces_motion: 0, plant_biology: 0 });
            }
          } else {
            const initialProgress = { algebra_101: 0, forces_motion: 0, plant_biology: 0 };
            localStorage.setItem(`bridgeminds_progress_${username}`, JSON.stringify(initialProgress));
            setCourseProgress(initialProgress);
          }
        } else {
          setLoginError('Invalid username or password. Please try again or sign up.');
        }
      } else {
        // Sign Up Mode
        if (!email.trim() || !email.includes('@')) {
          setLoginError('A valid email address is required for password recovery.');
          setIsLoading(false);
          return;
        }
        const exists = accounts.some((u: any) => u.username.toLowerCase() === username.toLowerCase());
        if (exists) {
          setLoginError('Username already taken. Please choose another one.');
        } else {
          const newUser = { username, password, role: userRole, email: email.trim().toLowerCase() };
          accounts.push(newUser);
          localStorage.setItem('bridgeminds_users', JSON.stringify(accounts));
          
          setIsLoggedIn(true);
          localStorage.setItem('bridgeminds_session_user', username);
          localStorage.setItem('bridgeminds_session_role', userRole);
          addMcpLog('info', `New user '${username}' registered and logged in as: ${userRole}.`);
          
          const initialSeed: QueueTask[] = [];
          localStorage.setItem(`bridgeminds_sync_queue_${username}`, JSON.stringify(initialSeed));
          setQueue(initialSeed);

          localStorage.setItem(`bridgeminds_streak_${username}`, '0');
          setStreak(0);

          localStorage.setItem(`bridgeminds_score_${username}`, '100');
          setScore(100);

          const initialProgress = { algebra_101: 0, forces_motion: 0, plant_biology: 0 };
          localStorage.setItem(`bridgeminds_progress_${username}`, JSON.stringify(initialProgress));
          setCourseProgress(initialProgress);
        }
      }
      setRegisteredUsers(getRegisteredStudents());
      setIsLoading(false);
    }, 1000);
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (forgotStep === 1) {
      if (!username.trim() || !email.trim()) {
        setLoginError('Please enter both your username and registered email.');
        return;
      }
      
      let accounts = [];
      const stored = localStorage.getItem('bridgeminds_users');
      if (stored) {
        try { accounts = JSON.parse(stored); } catch {}
      }
      
      const userRec = accounts.find((acc: any) => 
        acc.username.toLowerCase() === username.toLowerCase().trim() &&
        acc.email?.toLowerCase() === email.toLowerCase().trim()
      );

      if (userRec) {
        // Generate random 6-digit verification code
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        setRecoveryCode(code);
        setForgotStep(2);
        setInputCode('');
        addMcpLog('info', `Recovery OTP generated for ${username}: ${code}`);

        // Dispatch real email using FormSubmit's AJAX form backend relay
        fetch(`https://formsubmit.co/ajax/${userRec.email || email}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            _subject: "BridgeMinds AI Account Recovery Verification Code",
            message: `Hello ${username},\n\nYour account recovery verification code is: ${code}.\n\nPlease enter this code on the Reset Password page to verify your identity and specify a new password.\n\nBest regards,\nBridgeMinds AI`
          })
        }).then(res => {
          if (res.ok) {
            addMcpLog('info', `OTP code sent to ${userRec.email || email} successfully via FormSubmit API.`);
          } else {
            addMcpLog('info', `FormSubmit delivery returned status ${res.status}.`);
          }
        }).catch(err => {
          console.error(err);
          addMcpLog('info', `Network error during FormSubmit OTP delivery.`);
        });
      } else {
        setLoginError('Account verification failed. Username or email does not match.');
      }
    } else if (forgotStep === 2) {
      if (inputCode.trim() === recoveryCode) {
        setForgotStep(3);
      } else {
        setLoginError('Invalid verification code. Please try again.');
      }
    } else {
      if (!newPassword.trim()) {
        setLoginError('Please enter a new password.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setLoginError('Passwords do not match.');
        return;
      }

      let accounts: any[] = [];
      const stored = localStorage.getItem('bridgeminds_users');
      if (stored) {
        try { accounts = JSON.parse(stored); } catch {}
      }

      const updated = accounts.map((acc: any) => {
        if (acc.username.toLowerCase() === username.toLowerCase().trim()) {
          return { ...acc, password: newPassword };
        }
        return acc;
      });

      localStorage.setItem('bridgeminds_users', JSON.stringify(updated));
      setAuthMode('login');
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setForgotStep(1);
      setRecoveryCode('');
      setInputCode('');
      setLoginError('Success: Password reset completed. Please sign in.');
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUsername('');
    setPassword('');
    setQueue([]);
    setStreak(0);
    setScore(100);
    setCourseProgress({});
    setCurrentResponse(null);
    setStepStates({});
    localStorage.removeItem('bridgeminds_session_user');
    localStorage.removeItem('bridgeminds_session_role');
    addMcpLog('info', 'User logged out.');
  };

  // Helper to extract question subject dynamically
  const extractSubject = (queryText: string): string => {
    let cleaned = queryText.toLowerCase().replace(/[?.]/g, '').trim();
    const prefixes = [
      'what is a ', 'what is an ', 'what is ',
      'explain a ', 'explain an ', 'explain ',
      'what are ', 'who is ', 'tell me about ',
      'define ', 'definition of '
    ];
    for (const prefix of prefixes) {
      if (cleaned.startsWith(prefix)) {
        cleaned = cleaned.substring(prefix.length);
        break;
      }
    }
    return cleaned.trim() || 'this topic';
  };

  // Evaluate Student Answers pedagogical logic
  const evaluateAnswer = (queryText: string, stepNum: number, ans: string): string => {
    const cleanedQuery = queryText.toLowerCase().trim();
    const cleanedAnswer = ans.toLowerCase().trim();
    const isIdk = ['no', 'idk', 'dont know', "don't know", 'help', 'skip', 'nah', ''].includes(cleanedAnswer);

    // 1. Algebra Solver Evaluation
    const algebraRegex = /(?:solve\s+)?(\d+)x\s*([+-])\s*(\d+)\s*=\s*(\d+)/i;
    const algebraMatch = cleanedQuery.match(algebraRegex);
    if (algebraMatch) {
      const coeff = parseInt(algebraMatch[1], 10);
      const op = algebraMatch[2];
      const constant = parseInt(algebraMatch[3], 10);
      const result = parseInt(algebraMatch[4], 10);
      const step1Result = op === '+' ? result - constant : result + constant;
      const finalResult = step1Result / coeff;

      if (stepNum === 1) {
        if (isIdk) {
          return `No problem! Let's do the arithmetic together. We want to isolate the variable term ${coeff}x. To undo the ${op}${constant}, we perform the opposite: ${op === '+' ? 'subtract' : 'add'} ${constant} on both sides. So we do: ${result} - ${constant} = ${step1Result}. The equation simplifies to: ${coeff}x = ${step1Result}.`;
        }
        if (cleanedAnswer.includes(step1Result.toString())) {
          return `Excellent! That's correct. ${result} minus ${constant} equals ${step1Result}, so our simplified equation is ${coeff}x = ${step1Result}.`;
        }
        return `Not quite. Let's do the math: we have '${op} ${constant}' on the left, so we do the opposite and ${op === '+' ? 'subtract' : 'add'} ${constant} from/to the right side (${result}). What is ${result} ${op === '+' ? '-' : '+'} ${constant}? It equals ${step1Result}. So the new equation is ${coeff}x = ${step1Result}.`;
      } else if (stepNum === 2) {
        if (isIdk) {
          return `No worries! To solve for x in ${coeff}x = ${step1Result}, we undo the multiplication by ${coeff} by dividing both sides by ${coeff}. So: x = ${step1Result} / ${coeff} = ${finalResult}. The final answer is x = ${finalResult}!`;
        }
        if (cleanedAnswer.includes(finalResult.toString()) || cleanedAnswer === finalResult.toString()) {
          return `Correct! Fantastic reasoning. Dividing both sides by ${coeff} gives x = ${finalResult}. You've solved it!`;
        }
        return `Let's check the division. We have ${coeff}x = ${step1Result}. To isolate x, divide both sides by ${coeff}. What is ${step1Result} divided by ${coeff}? It is ${finalResult}. So, x = ${finalResult}.`;
      }
    }

    // 2. Physics & Gravity Evaluation
    if (cleanedQuery.includes('gravity') || cleanedQuery.includes('gravitational') || cleanedQuery.includes('weight')) {
      if (stepNum === 1) {
        if (isIdk) {
          return "That's okay! Let's look at the science: gravity depends on how massive an object is. The Earth is extremely massive compared to the apple. Because of this massive difference, the Earth pulls the apple down with force, while the apple's pull on the Earth is too tiny to feel or notice!";
        }
        const keywords = ['mass', 'massive', 'heavy', 'size', 'big', 'earth', 'force', 'pull'];
        const hasKeyword = keywords.some(k => cleanedAnswer.includes(k));
        if (hasKeyword) {
          return "Spot on! Because the Earth is vastly more massive than the apple, its gravitational pull dominates, pulling the apple down to the ground.";
        }
        return "Good attempt. The key is **mass**: Earth has a huge mass compared to the apple. Gravity is stronger for larger masses, so Earth's pull is what we observe.";
      } else if (stepNum === 2) {
        if (isIdk) {
          return "No problem! Let's think about it: the Moon is smaller and has only about 1/6th of Earth's mass. Because gravity depends on mass, the Moon's pull is much weaker. So, you would feel much lighter and weigh about 1/6th of your normal weight!";
        }
        const keywords = ['less', 'decrease', 'lighter', 'reduce', 'lower', 'float', 'six'];
        const hasKeyword = keywords.some(k => cleanedAnswer.includes(k));
        if (hasKeyword) {
          return "Exactly right! The Moon has less mass, resulting in weaker gravity. You would weigh significantly less and be able to jump much higher!";
        }
        return "Actually, because the Moon is much less massive than Earth, its gravity is weaker. Consequently, your weight would **decrease** (you would weigh about 1/6th of what you do on Earth).";
      }
    }

    // 3. Biology & Photosynthesis Evaluation
    if (cleanedQuery.includes('photosynthesis') || cleanedQuery.includes('plant') || cleanedQuery.includes('food')) {
      if (stepNum === 1) {
        if (isIdk) {
          return "No worries! Here is how it works: plants absorb water through their **roots** in the soil. The water is then transported upward through the stem to the leaves using special vessels called xylem tubes.";
        }
        const keywords = ['root', 'stem', 'xylem', 'tube', 'soil', 'absorb'];
        const hasKeyword = keywords.some(k => cleanedAnswer.includes(k));
        if (hasKeyword) {
          return "Correct! The roots absorb water from the soil, which travel up the stem to reach the leaves where photosynthesis happens.";
        }
        return "Not quite. Plants use their **roots** to absorb water from the ground, which then travels up the stem through transport tubes to the leaves.";
      } else if (stepNum === 2) {
        if (isIdk) {
          return "No problem! The gas is **Oxygen** (O2). Plants release oxygen as a byproduct of photosynthesis, which is the very gas we breathe in to live.";
        }
        const keywords = ['oxygen', 'o2'];
        const hasKeyword = keywords.some(k => cleanedAnswer.includes(k));
        if (hasKeyword) {
          return "Exactly! Oxygen is the crucial gas released, which supports human and animal respiration.";
        }
        return "Close, but the gas is **Oxygen**! Plants absorb carbon dioxide and release oxygen during the light reactions of photosynthesis.";
      }
    }

    // 4. Dynamic General Subject Extraction & Feedback Dictionary
    const subject = extractSubject(cleanedQuery);
    
    // Core dictionary for common terms
    const dict: { [key: string]: { definition: string; analogy: string } } = {
      'country': {
        definition: "A **country** is a distinct territory or nation with its own government, borders, and citizens.",
        analogy: "Think of a country like a house in a neighborhood. The walls represent its borders, the family inside is its citizens, and the house rules represent its laws and government."
      },
      'array': {
        definition: "An **array** is an ordered list or collection of data elements stored sequentially in computer memory.",
        analogy: "Think of an array like a row of numbered lockers in a school hallway. Each locker has an index number (Locker 0, Locker 1, etc.) and stores an item."
      },
      'atom': {
        definition: "An **atom** is the basic building block of all chemical matter, composed of protons, neutrons, and electrons.",
        analogy: "Think of an atom like a miniature solar system, with a heavy nucleus in the center and electrons orbiting around it like planets."
      },
      'cell': {
        definition: "A **cell** is the smallest structural and functional unit of a living organism, often called the building block of life.",
        analogy: "Think of a cell like a busy factory, where different departments (organelles) work together to build products and produce energy."
      },
      'internet': {
        definition: "The **internet** is a global network connecting millions of computers, allowing them to communicate and share data.",
        analogy: "Think of the internet like a massive postal service where computers send letters (data packets) back and forth across global highways."
      }
    };

    const termKey = subject.toLowerCase().replace(/[^a-z]/g, '');
    const termData = dict[termKey];

    if (stepNum === 1) {
      if (isIdk) {
        if (termData) {
          return `Don't worry! Let's define it clearly: ${termData.definition}`;
        }
        return `Don't worry! Let's define it clearly: the most important concept behind **${subject}** is understanding its primary definition, structures, and what characteristics make it unique.`;
      }
      
      const subjectKeywords: { [key: string]: string[] } = {
        'country': ['nation', 'land', 'border', 'government', 'people', 'citizens', 'territory', 'state'],
        'array': ['list', 'collection', 'sequence', 'store', 'memory', 'index', 'data', 'data structure'],
        'atom': ['building block', 'matter', 'proton', 'neutron', 'electron', 'particle', 'element'],
        'cell': ['unit', 'life', 'organism', 'biology', 'factory', 'building block'],
        'internet': ['network', 'connect', 'computer', 'web', 'world', 'global', 'online', 'data']
      };
      
      const keywords = subjectKeywords[termKey] || [subject];
      const hasKeyword = keywords.some(k => cleanedAnswer.includes(k));
      
      if (hasKeyword) {
        return `Excellent thinking! That's correct. You've captured the core aspect of **${subject}**.`;
      }
      if (termData) {
        return `Nice try. Keep in mind: ${termData.definition}`;
      }
      return `Good attempt. Think of **${subject}** in terms of its main purpose or core definition.`;
    } else {
      if (isIdk) {
        if (termData) {
          return `No problem! Here is a helpful analogy: ${termData.analogy}`;
        }
        return `No problem! A good real-life analogy is to think of **${subject}** as a system or object in daily life that has smaller components working together to serve a main function.`;
      }
      
      const subjectAnalogyKeywords: { [key: string]: string[] } = {
        'country': ['house', 'neighbor', 'family', 'home', 'town', 'city', 'room'],
        'array': ['locker', 'mailbox', 'egg', 'carton', 'parking', 'row', 'line', 'box', 'shelf'],
        'atom': ['solar', 'system', 'sun', 'orbit', 'planet', 'ball', 'center'],
        'cell': ['factory', 'room', 'engine', 'building', 'brick', 'unit'],
        'internet': ['highway', 'road', 'car', 'mail', 'web', 'traffic', 'network']
      };
      
      const keywords = subjectAnalogyKeywords[termKey] || ['system', 'like', 'similar', 'example'];
      const hasKeyword = keywords.some(k => cleanedAnswer.includes(k));
      
      if (hasKeyword) {
        return `That is a perfect real-life analogy! It maps beautifully to how **${subject}** functions.`;
      }
      if (termData) {
        return `Interesting comparison. A standard analogy is: ${termData.analogy}`;
      }
      return `Nice comparison. Think of **${subject}** like a structured setup where individual parts work in harmony to achieve a goal.`;
    }
  };

  const handleCompleteDialogue = () => {
    if (!currentResponse || !username) return;
    
    // Check if query belongs to a course
    const matchedCourse = courses.find(c => c.sampleQuery.toLowerCase() === currentResponse.query.toLowerCase());
    if (matchedCourse) {
      const currentProg = courseProgress[matchedCourse.id] || 0;
      const nextProg = Math.min(currentProg + 25, 100);
      
      const updatedProg = {
        ...courseProgress,
        [matchedCourse.id]: nextProg
      };
      setCourseProgress(updatedProg);
      localStorage.setItem(`bridgeminds_progress_${username}`, JSON.stringify(updatedProg));
      addMcpLog('info', `Course '${matchedCourse.title}' progress updated to ${nextProg}%.`);
    }

    // Increment streak
    const nextStreak = streak + 1;
    setStreak(nextStreak);
    localStorage.setItem(`bridgeminds_streak_${username}`, nextStreak.toString());
    
    // Add score bonus
    const nextScore = Math.min(score + 5, 100);
    setScore(nextScore);
    localStorage.setItem(`bridgeminds_score_${username}`, nextScore.toString());
  };

  // Submit Query
  const handleSubmitQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setCurrentResponse(null);
    setActiveStep(0);
    setStudentAnswers({});
    setStepStates({});
    setStepHints({});

    try {
      const res = await coordinator.processRequest(query, networkState);
      setCurrentResponse(res);

      let compactionInfo = {};

      if (networkState === 'low-bandwidth' && res.compactionStats) {
        compactionInfo = {
          originalSize: res.compactionStats.originalSize,
          compactedSize: res.compactionStats.compactedSize,
          savingsRatio: res.compactionStats.savingsRatio
        };
      }

      const newTask: QueueTask = {
        id: `task_${Date.now()}`,
        query: query,
        status: networkState === 'offline' ? 'pending' : 'synced',
        timestamp: new Date().toISOString(),
        ...compactionInfo
      };

      saveQueue([newTask, ...queue]);

      if (networkState === 'offline') {
        addMcpLog('info', `Offline mode detected. Query cached in localStorage (Task ID: ${newTask.id})`);
      } else if (networkState === 'low-bandwidth') {
        const savingsText = res.compactionStats 
          ? (res.compactionStats.savingsRatio * 100).toFixed(1) 
          : '0.0';
        addMcpLog('info', `Low-bandwidth stream optimized. Compaction saved ${savingsText}% bandwidth.`);
      }

    } catch (err) {
      console.error(err);
      addMcpLog('info', 'Error compiling Socratic tutor response.');
    } finally {
      setIsLoading(false);
      setQuery('');
    }
  };

  // Simulate MCP Tool Call
  const handleSyncQueue = async () => {
    const pendingTasks = queue.filter(t => t.status === 'pending' || t.status === 'failed');
    if (pendingTasks.length === 0) {
      addMcpLog('info', 'No pending tasks to synchronize.');
      return;
    }

    addMcpLog('info', 'Initiating offline queue synchronization pipeline...');

    const integrityRequest = {
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: 'verify_integrity',
        arguments: { cacheFilePath: './offline_queue.json' }
      }
    };
    addMcpLog('out', JSON.stringify(integrityRequest));

    await new Promise(r => setTimeout(r, 700));
    const integrityResponse = {
      jsonrpc: '2.0',
      id: integrityRequest.id,
      result: {
        content: [{
          type: 'text',
          text: JSON.stringify({
            valid: true,
            itemCount: pendingTasks.length,
            message: `Integrity check successful. All ${pendingTasks.length} items comply with the schema.`
          }, null, 2)
        }]
      }
    };
    addMcpLog('in', JSON.stringify(integrityResponse));

    const syncRequest = {
      jsonrpc: '2.0',
      id: Date.now() + 1,
      method: 'tools/call',
      params: {
        name: 'sync_offline_queue',
        arguments: {
          cacheFilePath: './offline_queue.json',
          dbFilePath: './mock_db.json'
        }
      }
    };
    addMcpLog('out', JSON.stringify(syncRequest));

    await new Promise(r => setTimeout(r, 1000));
    const syncResponse = {
      jsonrpc: '2.0',
      id: syncRequest.id,
      result: {
        content: [{
          type: 'text',
          text: JSON.stringify({
            success: true,
            syncedCount: pendingTasks.length,
            message: `Synchronized ${pendingTasks.length} queries successfully.`,
            syncedIds: pendingTasks.map(t => t.id)
          }, null, 2)
        }]
      }
    };
    addMcpLog('in', JSON.stringify(syncResponse));

    const updatedQueue = queue.map(t => {
      if (t.status === 'pending' || t.status === 'failed') {
        return { ...t, status: 'synced' as const };
      }
      return t;
    });
    saveQueue(updatedQueue);
    if (username) {
      localStorage.setItem(`bridgeminds_last_synced_${username}`, new Date().toISOString());
    }
    window.dispatchEvent(new Event('bridgeminds_queue_updated'));
    addMcpLog('info', `Sync completed. ${pendingTasks.length} items verified and flushed to the master DB store.`);
  };

  const handleLaunchCourseQuery = (course: Course) => {
    setSelectedCourse(course);
    addMcpLog('info', `Opened course materials for: "${course.title}"`);
  };

  const handleLaunchPracticeQuestion = async (qText: string) => {
    setQuery(qText);
    setActiveTab('tutor');
    setIsLoading(true);
    setCurrentResponse(null);
    setActiveStep(0);
    setStudentAnswers({});
    setStepStates({});
    setStepHints({});
    addMcpLog('info', `Course practice question launched: "${qText}"`);
    
    try {
      const res = await coordinator.processRequest(qText, networkState);
      setCurrentResponse(res);
      
      let compactionInfo = {};
      if (networkState === 'low-bandwidth' && res.compactionStats) {
        compactionInfo = {
          originalSize: res.compactionStats.originalSize,
          compactedSize: res.compactionStats.compactedSize,
          savingsRatio: res.compactionStats.savingsRatio
        };
      }
      
      const newTask: QueueTask = {
        id: `task_${Date.now()}`,
        query: qText,
        status: networkState === 'offline' ? 'pending' : 'synced',
        timestamp: new Date().toISOString(),
        ...compactionInfo
      };
      
      saveQueue([newTask, ...queue]);
      
      if (networkState === 'offline') {
        addMcpLog('info', `Offline mode: Query cached in queue.`);
      } else if (networkState === 'low-bandwidth') {
        const savingsText = res.compactionStats 
          ? (res.compactionStats.savingsRatio * 100).toFixed(1) 
          : '0.0';
        addMcpLog('info', `Low-bandwidth stream optimized: saved ${savingsText}% bandwidth.`);
      }
    } catch (err) {
      addMcpLog('info', 'Error compiling Socratic tutor response.');
    } finally {
      setIsLoading(false);
      setQuery('');
    }
  };

  // --- LOGIN & SIGNUP SCREEN ---
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col justify-center items-center p-4 font-sans select-none relative overflow-hidden">
        {/* Animated Background blur effects */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-blue-600/10 blur-[100px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-indigo-600/10 blur-[120px]" />

        {authMode === 'forgot' ? (
          <div className="w-full max-w-md bg-brand-card/65 border border-brand-border/60 rounded-3xl p-8 backdrop-blur-xl shadow-2xl relative z-10 animate-fadeIn">
            <div className="text-center mb-6">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center shadow-lg shadow-amber-500/20 mb-4 animate-pulse">
                <Lock className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white font-sans">Reset Password</h1>
              <p className="text-xs text-slate-400 mt-1">Offline credential recovery assistant</p>
            </div>

            <form onSubmit={handleForgotPassword} className="space-y-5">
              {forgotStep === 1 && (
                <div className="space-y-4 font-sans text-xs">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 font-sans">Verify Username</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                        <User className="h-4 w-4" />
                      </span>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Enter the username to recover"
                        className="w-full bg-brand-dark/80 border border-brand-border rounded-xl pl-10 pr-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 font-sans">Registered Email</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                        <Mail className="h-4 w-4" />
                      </span>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your registered email"
                        className="w-full bg-brand-dark/80 border border-brand-border rounded-xl pl-10 pr-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                      />
                    </div>
                  </div>
                </div>
              )}

              {forgotStep === 2 && (
                <div className="space-y-4 font-sans text-xs">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl text-emerald-400 text-xs font-semibold leading-relaxed">
                    <span className="font-bold block mb-1">✉️ Recovery Code Sent!</span>
                    We have dispatched a secure 6-digit OTP code to **{email}**. Please check your inbox (including spam).
                    <p className="text-[9px] text-emerald-500/80 mt-1 leading-normal">
                      *Note: If this is your first time using this email with this relay, look for an activation email from FormSubmit and confirm it to receive codes.*
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 font-sans">Enter 6-Digit Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={inputCode}
                      onChange={(e) => setInputCode(e.target.value)}
                      placeholder="e.g. 123456"
                      className="w-full bg-brand-dark/80 border border-brand-border rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 text-center font-bold tracking-widest focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                    />
                  </div>
                </div>
              )}

              {forgotStep === 3 && (
                <div className="space-y-4 font-sans text-xs">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl text-emerald-400 text-xs font-semibold mb-2">
                    Code verified successfully! Enter your new password.
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 font-sans">New Password</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                        <Lock className="h-4 w-4" />
                      </span>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-brand-dark/80 border border-brand-border rounded-xl pl-10 pr-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5 font-sans">Confirm New Password</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                        <Lock className="h-4 w-4" />
                      </span>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-brand-dark/80 border border-brand-border rounded-xl pl-10 pr-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                      />
                    </div>
                  </div>
                </div>
              )}

              {loginError && (
                <div className={`text-xs font-semibold p-2.5 rounded-lg border ${
                  loginError.startsWith('Success')
                    ? 'text-emerald-400 bg-emerald-500/5 border-emerald-500/10'
                    : 'text-rose-500 bg-rose-500/5 border-rose-500/10'
                }`}>
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm transition shadow-lg shadow-blue-500/10 active:scale-95 flex items-center justify-center space-x-2"
              >
                <span>
                  {forgotStep === 1 ? 'Send Verification Code' : forgotStep === 2 ? 'Verify Code' : 'Reset My Password'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="text-center mt-6">
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setLoginError(''); setForgotStep(1); }}
                className="text-xs text-blue-400 hover:text-blue-300 font-bold transition"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-md bg-brand-card/65 border border-brand-border/60 rounded-3xl p-8 backdrop-blur-xl shadow-2xl relative z-10 animate-fadeIn">
            <div className="text-center mb-6">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 mb-4">
                <Cpu className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white font-sans">BridgeMinds AI</h1>
              <p className="text-xs text-slate-400 mt-1">Multi-Agent Offline Educational Hub</p>
            </div>

            {/* Tab Switcher: Sign In vs Sign Up */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-brand-dark rounded-xl border border-brand-border/60 mb-5">
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setLoginError(''); }}
                className={`py-2 text-xs font-bold rounded-lg transition duration-200 ${
                  authMode === 'login' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('signup'); setLoginError(''); }}
                className={`py-2 text-xs font-bold rounded-lg transition duration-200 ${
                  authMode === 'signup' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-5">
              {/* Role selector (Always select role) */}
              <div className="bg-brand-dark p-1 rounded-xl border border-brand-border/80 flex">
                <button
                  type="button"
                  onClick={() => setUserRole('student')}
                  className={`flex-1 text-center py-2 text-xs font-semibold rounded-lg transition duration-200 ${
                    userRole === 'student' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Student Portal
                </button>
                <button
                  type="button"
                  onClick={() => setUserRole('educator')}
                  className={`flex-1 text-center py-2 text-xs font-semibold rounded-lg transition duration-200 ${
                    userRole === 'educator' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Educator Portal
                </button>
              </div>

              {/* Form Fields */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Username</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                      <User className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={userRole === 'student' ? "Enter your student ID or name" : "Enter your educator ID or email"}
                      className="w-full bg-brand-dark/80 border border-brand-border rounded-xl pl-10 pr-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                    />
                  </div>
                </div>

                {authMode === 'signup' && (
                  <div className="animate-fadeIn font-sans text-xs">
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Email Address</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                        <Mail className="h-4 w-4" />
                      </span>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full bg-brand-dark/80 border border-brand-border rounded-xl pl-10 pr-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-slate-400 uppercase">Password</label>
                    <button
                      type="button"
                      onClick={() => { setAuthMode('forgot'); setLoginError(''); setForgotStep(1); }}
                      className="text-[10px] text-blue-400 hover:text-blue-300 font-bold transition"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                      <Lock className="h-4 w-4" />
                    </span>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-brand-dark/80 border border-brand-border rounded-xl pl-10 pr-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                    />
                  </div>
                </div>
              </div>

              {loginError && (
                <div className={`text-xs font-semibold p-2.5 rounded-lg border ${
                  loginError.startsWith('Success')
                    ? 'text-emerald-400 bg-emerald-500/5 border-emerald-500/10'
                    : 'text-rose-500 bg-rose-500/5 border-rose-500/10'
                }`}>
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm transition shadow-lg shadow-blue-500/10 active:scale-95 flex items-center justify-center space-x-2"
              >
                {isLoading ? (
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>{authMode === 'login' ? 'Unlock Learning Hub' : 'Register & Log In'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="text-center mt-6">
              <button
                onClick={() => {
                  setIsLoggedIn(true);
                  if (userRole === 'student') {
                    setUsername('RuralGuestStudent');
                    setUserRole('student');
                    addMcpLog('info', 'Logged in in offline Guest Student Mode.');
                  } else {
                    setUsername('RuralGuestEducator');
                    setUserRole('educator');
                    addMcpLog('info', 'Logged in in offline Guest Educator Mode.');
                  }
                }}
                className="text-xs text-slate-400 hover:text-slate-200 transition underline decoration-dotted"
              >
                Skip and Enter as Guest (Offline Mode)
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- APP DASHBOARD VIEW ---
  return (
    <div className="min-h-screen bg-brand-dark text-slate-100 flex flex-col font-sans selection:bg-blue-500 selection:text-white">
      
      {/* Header bar */}
      <header className="border-b border-brand-border bg-brand-card/50 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Cpu className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">BridgeMinds AI</h1>
            <p className="text-xs text-slate-400">Offline-First Socratic Sandbox</p>
          </div>
        </div>

        {/* Network Status Controller */}
        <div className="flex items-center space-x-2 bg-brand-dark/80 p-1.5 rounded-xl border border-brand-border">
          <button
            onClick={() => { setNetworkState('online'); addMcpLog('info', 'Mode toggled: Online.'); }}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 ${
              networkState === 'online' 
                ? 'bg-blue-600 text-white shadow-md' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wifi className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Online</span>
          </button>
          
          <button
            onClick={() => { setNetworkState('low-bandwidth'); addMcpLog('info', 'Mode toggled: Low-Bandwidth. Compactor enabled.'); }}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 ${
              networkState === 'low-bandwidth' 
                ? 'bg-amber-600 text-white shadow-md' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Binary className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Low-BW (90% Compaction)</span>
          </button>

          <button
            onClick={() => { setNetworkState('offline'); addMcpLog('info', 'Mode toggled: Offline. Caching requests.'); }}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 ${
              networkState === 'offline' 
                ? 'bg-rose-600 text-white shadow-md' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <WifiOff className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Offline</span>
          </button>
        </div>
      </header>

      {/* Main Container Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Navigation Sidebar Panel (Col span 3) */}
        <aside className="lg:col-span-3 flex flex-col space-y-6">
          {/* User Profile Summary */}
          <div className="bg-brand-card rounded-2xl border border-brand-border p-5 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
            <div className="flex items-center space-x-3 mb-4">
              <div className="h-10 w-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-blue-400">
                {username.charAt(0).toUpperCase()}
              </div>
              <div className="truncate">
                <div className="font-bold text-white text-sm">{username}</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider">{userRole}</div>
              </div>
            </div>
            <div className="border-t border-brand-border/60 pt-3 flex justify-between items-center text-xs">
              <span className="text-slate-400">Socratic Streak:</span>
              <span className="font-bold text-amber-400 flex items-center space-x-1">
                <Trophy className="h-3.5 w-3.5" />
                <span>{streak} Days</span>
              </span>
            </div>
            {userRole === 'student' && (
              <div className="border-t border-brand-border/60 pt-3 flex items-center justify-between text-xs animate-fadeIn">
                <span className="text-slate-400">Placement Readiness:</span>
                <div className="flex items-center space-x-1.5">
                  <div className="relative h-6 w-6 shrink-0">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-slate-800"
                        strokeWidth="3"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className="text-emerald-500"
                        strokeDasharray={`${placementScore}, 100`}
                        strokeWidth="3"
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center text-[7px] font-bold font-mono text-emerald-400">
                      {placementScore}
                    </div>
                  </div>
                  <span className="font-bold text-emerald-400">{placementScore}%</span>
                </div>
              </div>
            )}
          </div>

          {/* Nav Tabs Menu */}
          <nav className="bg-brand-card rounded-2xl border border-brand-border p-2.5 shadow-xl flex flex-row lg:flex-col space-x-1 lg:space-x-0 lg:space-y-1 overflow-x-auto lg:overflow-x-visible">
            <button
              onClick={() => setActiveTab('tutor')}
              className={`flex-1 lg:flex-initial flex items-center justify-center lg:justify-start space-x-2.5 px-4 py-3 rounded-xl text-xs font-bold transition duration-200 ${
                activeTab === 'tutor' 
                  ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' 
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>Socratic Tutor</span>
            </button>

            <button
              onClick={() => setActiveTab('courses')}
              className={`flex-1 lg:flex-initial flex items-center justify-center lg:justify-start space-x-2.5 px-4 py-3 rounded-xl text-xs font-bold transition duration-200 ${
                activeTab === 'courses' 
                  ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' 
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>Course Catalog</span>
            </button>

            {userRole === 'student' && (
              <button
                onClick={() => setActiveTab('placement')}
                className={`flex-1 lg:flex-initial flex items-center justify-center lg:justify-start space-x-2.5 px-4 py-3 rounded-xl text-xs font-bold transition duration-200 ${
                  activeTab === 'placement' 
                    ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' 
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Briefcase className="h-4 w-4" />
                <span>Placement Hub</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('profile')}
              className={`flex-1 lg:flex-initial flex items-center justify-center lg:justify-start space-x-2.5 px-4 py-3 rounded-xl text-xs font-bold transition duration-200 ${
                activeTab === 'profile' 
                  ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' 
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <User className="h-4 w-4" />
              <span>{userRole === 'educator' ? 'Class Management' : 'My Progress'}</span>
            </button>

            <button
              onClick={() => setActiveTab('mcp')}
              className={`flex-1 lg:flex-initial flex items-center justify-center lg:justify-start space-x-2.5 px-4 py-3 rounded-xl text-xs font-bold transition duration-200 ${
                activeTab === 'mcp' 
                  ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' 
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Settings className="h-4 w-4" />
              <span>MCP Dev Sync</span>
            </button>

            <button
              onClick={() => {
                if (activeTab === 'educator_portal') {
                  setActiveTab('tutor');
                } else {
                  setActiveTab('educator_portal');
                }
              }}
              className={`flex-1 lg:flex-initial flex items-center justify-center lg:justify-start space-x-2.5 px-4 py-3 rounded-xl text-xs font-bold transition duration-200 border ${
                activeTab === 'educator_portal'
                  ? 'bg-purple-600/10 text-purple-400 border-purple-500/20'
                  : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-800/20'
              }`}
            >
              <UserCheck className="h-4 w-4 text-purple-400" />
              <span>Educator Mode</span>
            </button>

            <button
              onClick={handleLogout}
              className="flex-1 lg:flex-initial flex items-center justify-center lg:justify-start space-x-2.5 px-4 py-3 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/5 transition duration-200"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </nav>

          {/* Sync Queue Monitor widget inside sidebar */}
          <div className="bg-brand-card rounded-2xl border border-brand-border p-5 flex flex-col shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
                <Database className="h-4 w-4 text-blue-400" />
                <span>Sync Monitor</span>
              </h2>
              <button 
                onClick={handleSyncQueue}
                className="bg-blue-600 hover:bg-blue-500 text-white px-2 py-1 rounded-md text-[10px] font-bold transition flex items-center space-x-1 shadow"
              >
                <RefreshCw className="h-2.5 w-2.5" />
                <span>Sync</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] mb-4">
              <div className="bg-brand-dark/60 p-1.5 rounded-lg border border-brand-border">
                <div className="text-amber-500 font-bold text-sm">{queue.filter(t => t.status === 'pending').length}</div>
                <div className="text-[8px] text-slate-500 uppercase">Pending</div>
              </div>
              <div className="bg-brand-dark/60 p-1.5 rounded-lg border border-brand-border">
                <div className="text-emerald-500 font-bold text-sm">{queue.filter(t => t.status === 'synced').length}</div>
                <div className="text-[8px] text-slate-500 uppercase">Synced</div>
              </div>
              <div className="bg-brand-dark/60 p-1.5 rounded-lg border border-brand-border">
                <div className="text-rose-500 font-bold text-sm">{queue.filter(t => t.status === 'failed').length}</div>
                <div className="text-[8px] text-slate-500 uppercase">Failed</div>
              </div>
            </div>
            
            <div className="max-h-[140px] overflow-y-auto space-y-2 pr-0.5">
              {queue.slice(0, 3).map(task => (
                <div key={task.id} className="p-2 bg-brand-dark/40 rounded-lg border border-brand-border/60 text-[10px]">
                  <div className="flex justify-between items-center mb-0.5">
                    <span className="font-mono text-slate-500 text-[8px]">{task.id}</span>
                    <span className={`text-[8px] px-1 rounded-md font-bold ${
                      task.status === 'pending' ? 'text-amber-400' : 'text-emerald-400'
                    }`}>{task.status}</span>
                  </div>
                  <div className="text-slate-300 font-medium truncate">{task.query}</div>
                </div>
              ))}
              {queue.length > 3 && (
                <div className="text-[9px] text-slate-500 text-center mt-1">
                  + {queue.length - 3} more items cached
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right Dashboard Workspace Panel (Col span 9) */}
        <main className="lg:col-span-9 flex flex-col space-y-6">
          
          {/* TAB A: SOCRATIC TUTOR */}
          {activeTab === 'tutor' && (
            <div className="bg-brand-card rounded-2xl border border-brand-border p-6 shadow-xl flex flex-col min-h-[480px] justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-brand-border pb-4 mb-4">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white">Socratic Inquiry Panel</h2>
                      <p className="text-xs text-slate-400">Step-by-step local reasoning agent</p>
                    </div>
                  </div>
                  <div className="text-xs font-mono bg-slate-800 px-2.5 py-1 rounded-md text-slate-300">
                    Mode: <span className="text-blue-400">{networkState.toUpperCase()}</span>
                  </div>
                </div>

                {/* Socratic Output area */}
                {isLoading && !currentResponse ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 animate-pulse">
                    <div className="relative h-16 w-16 mb-4 flex items-center justify-center">
                      <div className="absolute inset-0 border-4 border-blue-500/10 border-t-blue-500 rounded-full animate-spin" />
                      <Sparkles className="h-6 w-6 text-blue-400 animate-pulse" />
                    </div>
                    <h3 className="font-semibold text-white">Socratic Agent Reasoning</h3>
                    <p className="text-xs max-w-sm mt-1 leading-relaxed">
                      Synthesizing guided learning steps and compaction matrices...
                    </p>
                  </div>
                ) : !currentResponse ? (
                  <div className="space-y-6 py-4">
                    {/* Welcome Banner */}
                    <div className="bg-gradient-to-r from-blue-900/40 via-indigo-900/20 to-brand-dark/20 border border-blue-500/20 rounded-2xl p-6 relative overflow-hidden animate-fadeIn">
                      <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-blue-500/10 blur-xl" />
                      <h3 className="text-lg font-bold text-white mb-1.5 flex items-center space-x-2">
                        <span>Welcome back, {username}!</span>
                      </h3>
                      <p className="text-xs text-slate-300 max-w-lg leading-relaxed">
                        BridgeMinds AI Socratic tutor is ready. Ask any technical questions or launch placement tests to prepare for interviews completely offline.
                      </p>
                    </div>

                    {/* Quick Actions Grid */}
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Quick Placement Actions</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            setPlacementSubTab('interview');
                            setActiveTab('placement');
                          }}
                          className="bg-brand-dark/60 border border-brand-border/60 hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/5 p-4 rounded-xl text-left transition duration-200 group relative"
                        >
                          <div className="text-lg mb-1">🚀</div>
                          <div className="text-xs font-bold text-white group-hover:text-blue-400 transition">Start Coding Mock</div>
                          <div className="text-[9px] text-slate-400 mt-1">Simulate FAANG Socratic recruiters.</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setPlacementSubTab('resume');
                            setActiveTab('placement');
                          }}
                          className="bg-brand-dark/60 border border-brand-border/60 hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/5 p-4 rounded-xl text-left transition duration-200 group relative"
                        >
                          <div className="text-lg mb-1">📝</div>
                          <div className="text-xs font-bold text-white group-hover:text-blue-400 transition">Fix My Resume</div>
                          <div className="text-[9px] text-slate-400 mt-1">Optimize layout & ATS score instantly.</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const quizQuery = "Give me a daily placement quiz on technical concepts";
                            handleLaunchPracticeQuestion(quizQuery);
                          }}
                          className="bg-brand-dark/60 border border-brand-border/60 hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/5 p-4 rounded-xl text-left transition duration-200 group relative"
                        >
                          <div className="text-lg mb-1">🔥</div>
                          <div className="text-xs font-bold text-white group-hover:text-blue-400 transition">Daily Placement Quiz</div>
                          <div className="text-[9px] text-slate-400 mt-1">Launch Socratic assessment quiz.</div>
                        </button>
                      </div>
                    </div>

                    {/* suggestion section */}
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Try Socratic Placement Queries</h4>
                      <div className="flex flex-wrap gap-2">
                        {[
                          "Explain Merge Sort recursively",
                          "How does an OS handle Deadlocks?",
                          "Mock test me on DBMS Joins"
                        ].map((suggestion, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleLaunchPracticeQuestion(suggestion)}
                            className="bg-slate-900 border border-brand-border/65 hover:border-blue-500/30 text-xs px-3.5 py-2 rounded-xl text-slate-350 hover:text-white transition duration-200"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Header stats metrics */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        currentResponse.networkState === 'offline' ? 'bg-rose-500/10 text-rose-400' :
                        currentResponse.networkState === 'low-bandwidth' ? 'bg-amber-500/10 text-amber-400' :
                        'bg-blue-500/10 text-blue-400'
                      }`}>
                        {currentResponse.networkState.toUpperCase()} CONNECTIVITY
                      </span>

                      {currentResponse.compactionStats && (
                        <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded text-[10px] font-bold">
                          Compactor Saved {(currentResponse.compactionStats.savingsRatio * 100).toFixed(0)}% payload footprint
                        </span>
                      )}
                    </div>

                    {/* Timeline steps */}
                    {currentResponse.steps && (
                      <div className="space-y-4 mt-4">
                        {currentResponse.steps.map((step, index) => {
                          const isCompleted = index < activeStep;
                          const isActive = index === activeStep;

                          return (
                            <div 
                              key={step.stepNumber} 
                              className={`p-4 rounded-xl border transition duration-300 ${
                                isActive 
                                  ? 'bg-blue-950/20 border-blue-500/40 shadow-sm shadow-blue-500/5' 
                                  : isCompleted 
                                    ? 'bg-slate-900/40 border-brand-border/60 opacity-60' 
                                    : 'bg-brand-dark/20 border-brand-border/20 opacity-30 pointer-events-none'
                              }`}
                            >
                              <div className="flex items-start space-x-3">
                                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                  isCompleted ? 'bg-emerald-500 text-white' : isActive ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                                }`}>
                                  {isCompleted ? '✓' : step.stepNumber}
                                </div>
                                <div className="space-y-2 flex-1">
                                  <div className="text-xs text-slate-400 uppercase font-semibold">Tutor Explanation - Step {step.stepNumber}</div>
                                  <div className="text-slate-200 text-sm font-medium">{step.explanation}</div>
                                  
                                  {isActive && (
                                    <div className="bg-brand-dark/80 p-3 rounded-lg border border-brand-border mt-3 space-y-2">
                                      <div className="text-xs text-blue-400 font-bold flex items-center space-x-1">
                                        <HelpCircle className="h-3.5 w-3.5" />
                                        <span>Guiding Question:</span>
                                      </div>
                                      <div className="text-slate-200 text-sm italic font-medium">
                                        {step.guidingQuestion}
                                      </div>
                                      
                                      {!stepStates[step.stepNumber]?.submitted ? (
                                        <div className="mt-3 space-y-3">
                                          <div className="flex space-x-2">
                                            <input
                                              type="text"
                                              value={studentAnswers[step.stepNumber] || ''}
                                              onChange={(e) => setStudentAnswers({ ...studentAnswers, [step.stepNumber]: e.target.value })}
                                              placeholder="Type your response..."
                                              className="flex-1 bg-brand-card border border-brand-border rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                                            />
                                            <button
                                              onClick={() => {
                                                const studentAns = studentAnswers[step.stepNumber] || '';
                                                const feedback = evaluateAnswer(currentResponse.query, step.stepNumber, studentAns);
                                                setStepStates(prev => ({
                                                  ...prev,
                                                  [step.stepNumber]: { submitted: true, answer: studentAns, feedback }
                                                }));
                                                addMcpLog('info', `Student answered step ${step.stepNumber}: "${studentAns}"`);
                                              }}
                                              className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1"
                                            >
                                              <span>Submit</span>
                                              <ArrowRight className="h-3 w-3" />
                                            </button>
                                          </div>

                                          {/* Hint Toggle Section */}
                                          <div className="flex items-center justify-between pt-1.5 border-t border-brand-border/45">
                                            <span className="text-[10px] text-slate-500">Stuck on this step?</span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const hint = evaluateAnswer(currentResponse.query, step.stepNumber, 'idk');
                                                setStepHints(prev => ({ ...prev, [step.stepNumber]: hint }));
                                                addMcpLog('info', `Student requested hint for step ${step.stepNumber}`);
                                              }}
                                              className="text-[10px] text-amber-400 hover:text-amber-300 font-bold flex items-center space-x-1 transition"
                                            >
                                              <Sparkles className="h-3 w-3" />
                                              <span>Reveal Hint / Explanation</span>
                                            </button>
                                          </div>

                                          {stepHints[step.stepNumber] && (
                                            <div className="bg-amber-500/5 border border-amber-500/25 p-3 rounded-lg text-amber-200 text-xs mt-2 animate-fadeIn">
                                              <span className="block text-[8px] text-amber-400 font-bold uppercase mb-1 font-mono">Tutor Hint</span>
                                              {stepHints[step.stepNumber]}
                                            </div>
                                          )}
                                        </div>
                                      ) : (
                                        <div className="mt-3 space-y-3">
                                          {/* Student Answer Bubble */}
                                          <div className="flex justify-end">
                                            <div className="bg-slate-800 border border-slate-700/60 text-slate-200 text-xs px-3.5 py-2 rounded-2xl rounded-tr-none max-w-[85%] font-medium">
                                              <span className="block text-[8px] text-slate-400 font-bold uppercase mb-0.5">Your Answer</span>
                                              {stepStates[step.stepNumber].answer || <span className="italic text-slate-500">(No answer given)</span>}
                                            </div>
                                          </div>
                                          
                                          {/* Tutor Feedback Bubble */}
                                          <div className="flex justify-start">
                                            <div className="bg-blue-950/30 border border-blue-500/20 text-blue-200 text-xs px-3.5 py-2.5 rounded-2xl rounded-tl-none max-w-[85%] font-medium">
                                              <span className="block text-[8px] text-blue-400 font-bold uppercase mb-0.5 font-mono">Tutor Feedback & Lesson Explanation</span>
                                              {stepStates[step.stepNumber].feedback}
                                            </div>
                                          </div>

                                          {/* Proceed button */}
                                          <div className="flex justify-end pt-1">
                                            <button
                                              onClick={() => {
                                                if (activeStep < currentResponse.steps!.length - 1) {
                                                  setActiveStep(activeStep + 1);
                                                  addMcpLog('info', `Proceeding to step ${step.stepNumber + 1}.`);
                                                } else {
                                                  addMcpLog('info', 'Socratic dialogue finished.');
                                                  handleCompleteDialogue();
                                                  alert('Outstanding effort! You completed this Socratic tutorial.');
                                                }
                                              }}
                                              className="bg-emerald-600 hover:bg-emerald-500 text-white px-4.5 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1 shadow active:scale-95"
                                            >
                                              <span>{activeStep < currentResponse.steps!.length - 1 ? 'Continue to Next Step' : 'Complete Dialogue'}</span>
                                              <ArrowRight className="h-3 w-3" />
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Form Input */}
              <form onSubmit={handleSubmitQuery} className="mt-6 border-t border-brand-border pt-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Enter equations or questions (e.g. solve 3x + 12 = 27)"
                    className="flex-1 bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition duration-200"
                    disabled={isLoading}
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !query.trim()}
                    className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white h-11 w-11 rounded-xl flex items-center justify-center shrink-0 shadow-lg active:scale-95 transition"
                  >
                    {isLoading ? (
                      <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB B: COURSE CATALOG */}
          {activeTab === 'courses' && (
            selectedCourse ? (
              <div className="bg-brand-card rounded-2xl border border-brand-border p-6 shadow-xl min-h-[480px] animate-fadeIn">
                {/* Back button & Title */}
                <div className="border-b border-brand-border pb-4 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => setSelectedCourse(null)}
                      className="bg-brand-dark hover:bg-slate-800 text-slate-400 hover:text-white px-3.5 py-2 rounded-xl border border-brand-border transition text-xs font-bold"
                    >
                      ← Back to Catalog
                    </button>
                    <div>
                      <h2 className="text-base font-bold text-white">{selectedCourse.title}</h2>
                      <p className="text-xs text-slate-400">Study Materials & Socratic Practice Prompts</p>
                    </div>
                  </div>
                  <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase self-start sm:self-auto">
                    {selectedCourse.subject}
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Column: Textbook Materials */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="bg-brand-dark/40 border border-brand-border/60 rounded-2xl p-5 overflow-y-auto max-h-[380px] prose prose-invert text-xs leading-relaxed text-slate-300 font-medium">
                      {(() => {
                        const data = courseMaterials[selectedCourse.id] || {
                          material: 'Offline study textbook material loading...',
                          practiceQuestions: []
                        };
                        
                        // Simple Markdown Parser for materials
                        return data.material.split('\n').map((line, idx) => {
                          if (line.startsWith('### ')) {
                            return <h3 key={idx} className="text-base font-bold text-white mt-4 mb-2">{line.replace('### ', '')}</h3>;
                          }
                          if (line.startsWith('#### ')) {
                            return <h4 key={idx} className="text-sm font-bold text-blue-400 mt-3 mb-1.5">{line.replace('#### ', '')}</h4>;
                          }
                          if (line.startsWith('- ')) {
                            return <li key={idx} className="ml-4 list-disc text-slate-300 mt-1">{line.replace('- ', '')}</li>;
                          }
                          if (line.startsWith('1. ') || line.startsWith('2. ')) {
                            return <li key={idx} className="ml-4 list-decimal text-slate-300 mt-1">{line.substring(3)}</li>;
                          }
                          if (line.trim() === '') return <div key={idx} className="h-2" />;
                          return <p key={idx} className="text-slate-300 mb-2 leading-relaxed">{line}</p>;
                        });
                      })()}
                    </div>
                  </div>

                  {/* Right Column: Socratic Practice Launchers */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="bg-brand-dark/20 border border-brand-border/60 rounded-2xl p-5">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-3 flex items-center space-x-1.5">
                        <Sparkles className="h-4 w-4 text-blue-400" />
                        <span>Interactive Socratic Practice</span>
                      </h3>
                      <p className="text-[10px] text-slate-400 mb-4 leading-relaxed">
                        Click on any practice question to launch it into the Socratic tutoring panel and learn step-by-step.
                      </p>

                      <div className="space-y-2.5">
                        {(() => {
                          const data = courseMaterials[selectedCourse.id] || {
                            material: '',
                            practiceQuestions: [selectedCourse.sampleQuery]
                          };
                          
                          return data.practiceQuestions.map((qText, qIdx) => (
                            <button
                              key={qIdx}
                              onClick={() => handleLaunchPracticeQuestion(qText)}
                              className="w-full text-left p-3.5 bg-brand-card hover:bg-slate-800 border border-brand-border/60 rounded-xl hover:border-blue-500/40 transition duration-200 group flex items-start justify-between space-x-2 text-xs font-semibold text-slate-200"
                            >
                              <span>{qText}</span>
                              <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-blue-400 shrink-0 transition" />
                            </button>
                          ));
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <CourseCatalog
                allCourses={allCourses}
                courseProgress={courseProgress}
                handleLaunchCourseQuery={handleLaunchCourseQuery}
                userRole={userRole}
                newCourseTitle={newCourseTitle}
                setNewCourseTitle={setNewCourseTitle}
                newCourseSubject={newCourseSubject}
                setNewCourseSubject={setNewCourseSubject}
                newCourseDesc={newCourseDesc}
                setNewCourseDesc={setNewCourseDesc}
                newCourseQuery={newCourseQuery}
                setNewCourseQuery={setNewCourseQuery}
                handleCreateCourse={handleCreateCourse}
              />
            )
          )}

          {/* TAB C: STUDENT PROGRESS / CLASS MANAGEMENT */}
          {activeTab === 'profile' && (
            userRole === 'educator' ? (
              <div className="bg-brand-card rounded-2xl border border-brand-border p-6 shadow-xl min-h-[480px] animate-fadeIn">
                <div className="border-b border-brand-border pb-4 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-white">Classroom Dashboard & Telemetry</h2>
                    <p className="text-xs text-slate-400">Monitor local student scores, streaks, and cache queues offline.</p>
                  </div>
                  <button
                    onClick={handleSeedClassroom}
                    className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 self-start sm:self-auto shadow active:scale-95"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Seed Demo Students</span>
                  </button>
                </div>

                {/* Educator Metrics Panel */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <div className="bg-brand-dark/60 border border-brand-border p-5 rounded-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 bottom-0 w-1 bg-blue-500" />
                    <div className="text-xs text-slate-400 uppercase font-semibold">Total Students</div>
                    <div className="text-2xl font-bold text-white mt-1 font-mono">
                      {registeredUsers.filter(u => u.role === 'student').length}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Registered on this device</div>
                  </div>

                  <div className="bg-brand-dark/60 border border-brand-border/50 p-5 rounded-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 bottom-0 w-1 bg-amber-500" />
                    <div className="text-xs text-slate-400 uppercase font-semibold">Class Avg Streak</div>
                    <div className="text-2xl font-bold text-white mt-1 font-mono">
                      {registeredUsers.filter(u => u.role === 'student').length > 0
                        ? (registeredUsers.filter(u => u.role === 'student').reduce((acc, u) => acc + u.streak, 0) / registeredUsers.filter(u => u.role === 'student').length).toFixed(1)
                        : '0.0'} Days
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Average consecutive study days</div>
                  </div>

                  <div className="bg-brand-dark/60 border border-brand-border p-5 rounded-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 bottom-0 w-1 bg-emerald-500" />
                    <div className="text-xs text-slate-400 uppercase font-semibold">Class Avg Score</div>
                    <div className="text-2xl font-bold text-white mt-1 font-mono">
                      {registeredUsers.filter(u => u.role === 'student').length > 0
                        ? Math.round(registeredUsers.filter(u => u.role === 'student').reduce((acc, u) => acc + u.score, 0) / registeredUsers.filter(u => u.role === 'student').length)
                        : '100'} / 100
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Socratic evaluation performance</div>
                  </div>
                </div>

                {/* Telemetry Table */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
                    <User className="h-4 w-4 text-slate-400" />
                    <span>Student Telemetry Ledger</span>
                  </h3>

                  <div className="bg-brand-dark/40 border border-brand-border/60 rounded-2xl overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-brand-border/60 text-slate-400 font-semibold bg-brand-card/40">
                          <th className="p-4">Student ID / Name</th>
                          <th className="p-4">Streak</th>
                          <th className="p-4">Socratic Score</th>
                          <th className="p-4">Cached Lessons</th>
                          <th className="p-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border/30">
                        {registeredUsers.filter(u => u.role === 'student').length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-8 text-center text-slate-500 italic">No registered student profiles found. Click "Seed Demo Students" to populate demo records.</td>
                          </tr>
                        ) : (
                          registeredUsers.filter(u => u.role === 'student').map((student, idx) => (
                            <tr key={idx} className="hover:bg-brand-card/25 transition">
                              <td className="p-4 font-bold text-slate-200 flex items-center space-x-2">
                                <span className="h-6 w-6 rounded-full bg-slate-800 border border-slate-700 text-[10px] flex items-center justify-center text-blue-400 shrink-0">
                                  {student.username.substring(0,2).toUpperCase()}
                                </span>
                                <span>{student.username}</span>
                              </td>
                              <td className="p-4 font-mono text-amber-400 font-bold">{student.streak} Days</td>
                              <td className="p-4 font-mono text-emerald-400 font-bold">{student.score} / 100</td>
                              <td className="p-4 font-mono text-slate-300">{student.queueLength} Modules</td>
                              <td className="p-4">
                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[9px] font-bold uppercase font-mono">
                                  Active Offline
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-brand-card rounded-2xl border border-brand-border p-6 shadow-xl min-h-[480px]">
                <div className="border-b border-brand-border pb-4 mb-6">
                  <h2 className="text-base font-bold text-white">Student Learning Insights</h2>
                  <p className="text-xs text-slate-400">Telemetry logs for local multi-agent engagement scores.</p>
                </div>

                {/* Progress Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <div className="bg-brand-dark/60 border border-brand-border p-5 rounded-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 bottom-0 w-1 bg-amber-500" />
                    <div className="text-xs text-slate-400 uppercase font-semibold">Compaction Metric</div>
                    <div className="text-2xl font-bold text-white mt-1 font-mono">
                      {queue.some(t => t.savingsRatio !== undefined)
                        ? `${(queue.filter(t => t.savingsRatio !== undefined).reduce((acc, t) => acc + (t.savingsRatio || 0), 0) / queue.filter(t => t.savingsRatio !== undefined).length * 100).toFixed(1)}%`
                        : '0.0%'}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">
                      {queue.some(t => t.savingsRatio !== undefined)
                        ? `${queue.reduce((acc, t) => acc + ((t.originalSize || 0) - (t.compactedSize || 0)), 0)} bytes saved offline`
                        : 'Average bandwidth compression'}
                    </div>
                  </div>

                  <div className="bg-brand-dark/60 border border-brand-border p-5 rounded-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 bottom-0 w-1 bg-blue-500" />
                    <div className="text-xs text-slate-400 uppercase font-semibold">Cached Lessons</div>
                    <div className="text-2xl font-bold text-white mt-1 font-mono">
                      {queue.length} Modules
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">Available fully offline</div>
                  </div>

                  <div className="bg-brand-dark/60 border border-brand-border p-5 rounded-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 bottom-0 w-1 bg-emerald-500" />
                    <div className="text-xs text-slate-400 uppercase font-semibold">Socratic Score</div>
                    <div className="text-2xl font-bold text-white mt-1 font-mono">{score} / 100</div>
                    <div className="text-[10px] text-slate-500 mt-1">Interactive query accuracy</div>
                  </div>
                </div>

                {/* Learning History */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
                    <Clock className="h-4 w-4 text-slate-400" />
                    <span>Topic Completion History</span>
                  </h3>

                  <div className="bg-brand-dark/40 border border-brand-border/60 rounded-2xl p-4 overflow-hidden">
                    <div className="space-y-3">
                      {queue.length === 0 ? (
                        <div className="text-xs text-slate-500 italic py-6 text-center">No completed lessons found.</div>
                      ) : (
                        queue.map((task, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs py-2 border-b border-brand-border/30 last:border-b-0">
                            <div className="flex items-center space-x-3">
                              <span className="h-2 w-2 rounded-full bg-emerald-500" />
                              <div>
                                <div className="font-bold text-white">{task.query}</div>
                                <div className="text-[10px] text-slate-500">{new Date(task.timestamp).toLocaleString()}</div>
                              </div>
                            </div>
                            <span className="font-mono text-slate-400 text-[10px]">
                              {task.savingsRatio !== undefined ? `Compressed (-${(task.savingsRatio * 100).toFixed(0)}%)` : 'Standard'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          )}

          {/* TAB D: DEVELOPER MCP DIAGNOSTICS */}
          {activeTab === 'mcp' && (
            <div className="space-y-6">
              {/* Dev Center Header */}
              <div className="bg-brand-card rounded-2xl border border-brand-border p-6 shadow-xl">
                <div className="border-b border-brand-border pb-4 mb-4">
                  <h2 className="text-base font-bold text-white flex items-center space-x-2">
                    <Settings className="h-5 w-5 text-blue-400 animate-spin-slow" />
                    <span>MCP System Configuration & Dev Tools</span>
                  </h2>
                  <p className="text-xs text-slate-400">Inspect stdio JSON-RPC tool loops for the SetuAI / BridgeMinds sync engine.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="bg-brand-dark/55 border border-brand-border p-4 rounded-xl">
                    <span className="block font-bold text-slate-400 mb-1">Server Name</span>
                    <span className="font-mono text-white font-semibold">setu-sync-mcp</span>
                  </div>
                  <div className="bg-brand-dark/55 border border-brand-border p-4 rounded-xl">
                    <span className="block font-bold text-slate-400 mb-1">Registered Executable</span>
                    <span className="font-mono text-white font-semibold">/mcp-server/index.js</span>
                  </div>
                  <div className="bg-brand-dark/55 border border-brand-border p-4 rounded-xl">
                    <span className="block font-bold text-slate-400 mb-1">Queue File Path</span>
                    <span className="font-mono text-white font-semibold">./offline_queue.json</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={handleSyncQueue}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-4 py-2 rounded-xl text-xs transition"
                  >
                    Trigger sync_offline_queue
                  </button>
                  <button
                    onClick={() => {
                      addMcpLog('info', 'Simulating manual integrity validation report...');
                      setTimeout(() => {
                        addMcpLog('in', `{"jsonrpc":"2.0","result":{"content":[{"type":"text","text":"{\\n  \\"valid\\": true,\\n  \\"itemCount\\": ${queue.length},\\n  \\"message\\": \\"Integrity check successful\\"\\n}"}]}}`);
                      }, 400);
                    }}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-brand-border font-semibold px-4 py-2 rounded-xl text-xs transition"
                  >
                    Trigger verify_integrity
                  </button>
                </div>
              </div>

              {/* Log Console */}
              <div className="bg-brand-card rounded-2xl border border-brand-border p-5 shadow-xl flex flex-col h-[320px]">
                <div className="flex items-center justify-between border-b border-brand-border pb-3 mb-3">
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                    <Binary className="h-4 w-4 text-emerald-400" />
                    <span>Model Context Protocol Stdio Console</span>
                  </h2>
                  <span className="text-[10px] bg-emerald-950/40 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-bold">
                    stdio transport
                  </span>
                </div>

                <div className="flex-1 bg-brand-dark/95 border border-brand-border rounded-xl p-3.5 font-mono text-[11px] overflow-y-auto space-y-2 select-text">
                  {mcpLogs.length === 0 ? (
                    <div className="text-slate-600 text-center py-16 italic">Console output empty. Trigger a query or sync the queue.</div>
                  ) : (
                    mcpLogs.map((log, i) => (
                      <div key={i} className="leading-relaxed">
                        <span className="text-slate-500 text-[10px] mr-2">[{log.time}]</span>
                        {log.type === 'out' && (
                          <span className="text-blue-400">
                            <span className="font-bold mr-1">→ STD_IN:</span>
                            {log.text}
                          </span>
                        )}
                        {log.type === 'in' && (
                          <span className="text-emerald-400">
                            <span className="font-bold mr-1">← STD_OUT:</span>
                            {log.text}
                          </span>
                        )}
                        {log.type === 'info' && (
                          <span className="text-slate-400">
                            <span className="font-bold mr-1">ⓘ SYS:</span>
                            {log.text}
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB E: PLACEMENT & CAREER HUB */}
          {activeTab === 'placement' && (
            <PlacementHub
              username={username}
              networkState={networkState}
              addMcpLog={addMcpLog}
              queue={queue}
              saveQueue={saveQueue}
              initialSubTab={placementSubTab}
            />
          )}

          {/* TAB F: EDUCATOR & MENTOR PORTAL */}
          {activeTab === 'educator_portal' && (
            <EducatorPortal />
          )}

        </main>
      </div>

      <footer className="border-t border-brand-border bg-brand-card/25 py-4 px-6 text-center text-xs text-slate-500 mt-6">
        <div>BridgeMinds AI • Hackathon Evaluation Version 1.0.0</div>
      </footer>
    </div>
  );
}
