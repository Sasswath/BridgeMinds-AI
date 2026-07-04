# BridgeMinds AI - Offline-First Socratic & Career Placement Hub

BridgeMinds AI is a premium, high-fidelity educational and career placement portal optimized to run in low-bandwidth and completely offline environments. It features a local Socratic reasoning agent, a mock interview sandbox, an ATS resume builder, an offline job application queue, and an Educator Control Panel.

---

## 📊 Application Architecture & Synchronization Flow

The following flow diagram illustrates the relationship between the Student Canvas, the local sync queue, the network states, the Educator Control Panel, and the Model Context Protocol (MCP) server:

```mermaid
graph TD
    subgraph StudentCanvas["Student Canvas (Frontend Client)"]
        Tutor["Socratic AI Tutor"]
        Resume["ATS Resume Builder"]
        Mock["Mock Interview Recruiter Sandbox"]
        Jobs["Offline Job Board"]
        Score["Placement Readiness Score (0-100%)"]
        Queue[("Local Sync Queue")]
        
        Tutor --> Queue
        Resume --> Score
        Mock --> Score
        Jobs --> Queue
    end
    
    subgraph ConnectivityControl["Connectivity Control"]
        Online["Online: Direct Sync"]
        LowBW["Low-BW: 90% Payload Compaction"]
        Offline["Offline: Local Queue Cache"]
    end
    
    Queue --> Connectivity{"Network Status?"}
    Connectivity -->|Offline| Queue
    Connectivity -->|Online / Low-BW| MCPClient["SetuSync JSON-RPC Client"]
    
    subgraph EducatorMentorPortal["Educator & Mentor Portal"]
        Analytics["Classroom Analytics Grid"]
        QueueAdmin["Sync Queue Administrator"]
        Dispatcher["Curriculum Dispatcher"]
    end
    
    MCPClient -->|stdio transport / JSON-RPC 2.0| MCPServer["Node.js MCP Server backend"]
    QueueAdmin -->|Force Resolve Action| Queue
    Dispatcher -->|Broadcast Syllabus| Catalog["Student Course Catalog"]
    
    subgraph BackendSystem["Backend System"]
        MCPServer --> DB[("mock_db.json")]
    end
```

---

## 🌟 Key Features

### 1. Socratic AI Tutor & Inquiry Panel
- Guides students step-by-step using interactive query prompts.
- Prevents outright answers by providing hints, encouraging critical thinking.
- Displays active reasoning spinners and loading states while compiling lesson structures.

### 2. Placement & Career Hub
- **AI Resume Optimizer**: Analyzes resume content for key technology keywords (React, TypeScript, SQL, Systems Design) and calculates a real-time **ATS Score**.
- **Placement Readiness Score (0-100%)**: Tracks student progress dynamically. The score starts at `0%` and increases based on resume optimization (+40%), interview question replies (+40%), and submitted job applications (+20%).
- **Mock Interview Sandbox**: Chat interface simulating recruiter personas (FAANG Recruiter or Core Lead) probing subjects like DSA, Systems Design, and Operating Systems. Recognizes "I don't know" (idk) responses and switches to a helpful Socratic tutorial mode.
- **Offline Job Board**: An internship/job board with an "Easy Apply" system that queues applications into the sync buffer when offline.

### 3. Educator & Mentor Portal
- **Classroom Analytics Grid**: Monitors active student rosters, average Socratic scores, and counts students flagged with "Low-Bandwidth Alerts" (no sync activity in over 4 days).
- **Sync Queue Administrator**: Allows teachers to view all students' pending sync logs and perform **"Force Resolve"** actions to sync queues manually.
- **AI Curriculum Dispatcher**: Allows teachers to synthesize a custom syllabus (e.g. "Advanced SQL Joins") and broadcast it as a new course module directly into the student catalog.

---

## 🚀 Getting Started Locally

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- npm

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/Sasswath/BridgeMinds-AI.git
   cd BridgeMinds-AI
   ```
2. Install project dependencies:
   ```bash
   npm install
   ```

### Running the App
1. Start the local frontend development server:
   ```bash
   npm run dev -- --host
   ```
2. Open your browser and navigate to the local URL (usually `http://localhost:5173/`).

### Building for Production
To compile type-safe production assets for deployment (outputs into the `/dist` directory):
```bash
npm run build
```

---

## 🛠️ Model Context Protocol (MCP) Server

The backend directory (`/mcp-server`) hosts the self-contained stdio MCP sync server.

### Tools Exported
- `verify_integrity`: Schema checks and path traversal protection for local sync queue files.
- `sync_offline_queue`: Reads pending sync arrays and logs updates inside `mock_db.json`.

---

## 👥 Contributors & Collaborative Team
Created by the **BridgeMinds AI Team**.
- **Sasswath** & Collaborators.
