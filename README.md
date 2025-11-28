# 🚀 Multi-Agent Data Ops for Content Teams

A production-grade multi-agent AI pipeline that transforms Product Requirements Documents (PRDs) into polished blog posts using LangGraph for stateful agent orchestration.

![Multi-Agent Pipeline](https://img.shields.io/badge/Agents-5-blue)
![LangGraph](https://img.shields.io/badge/LangGraph-Powered-purple)
![Next.js](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4-green)

## ✨ Features

- **🔗 LangGraph Orchestration**: Stateful, graph-based multi-agent workflow
  - Declarative graph structure with nodes and edges
  - Conditional routing for fact-check retries
  - State management across the entire pipeline

- **🔐 User Authentication**: Secure login/signup with Supabase Auth
  - Each user has their own private workspace
  - Data isolated per user with Row Level Security

- **Multi-Agent Pipeline**: 5 specialized agents collaborate in sequence
  - 🔍 **Researcher** - Gathers facts and background information
  - ✍️ **Writer** - Drafts the blog post with citations
  - ✅ **Fact-Checker** - Verifies claims against sources
  - 🎨 **Style-Polisher** - Refines tone and clarity
  - ⭐ **Grader** - Scores quality on multiple dimensions

- **Automatic Rollback**: If fact-checking fails, LangGraph routes back to Writer (up to 2 retries)

- **Quality Metrics**: AI-powered rubric scoring on accuracy, clarity, completeness, and style

- **Visual Timeline**: See exactly what each agent did, with timestamps and token usage

- **Metrics Dashboard**: Track runs, costs, and quality scores over time

- **🌙 Dark/Light Mode**: Beautiful UI with theme toggle

## 🛠️ Tech Stack

| Component | Technology |
|-----------|------------|
| **Agent Framework** | LangGraph, LangChain |
| Frontend | Next.js 15, React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Auth & Database | Supabase (PostgreSQL + Auth) |
| AI/LLM | OpenAI GPT-4o & GPT-4o-mini |
| Charts | Recharts |
| Icons | Lucide React |

## 🔗 LangGraph Architecture

The pipeline is built using LangGraph's `StateGraph` for declarative agent orchestration:

```typescript
// Graph Structure
const graph = new StateGraph(PipelineState)
  .addNode('initialize', initializeNode)
  .addNode('researcher', researcherNode)
  .addNode('writer', writerNode)
  .addNode('factChecker', factCheckerNode)
  .addNode('stylePolisher', stylePolisherNode)
  .addNode('grader', graderNode)
  .addNode('finalize', finalizeNode)
  
  // Linear flow
  .addEdge('__start__', 'initialize')
  .addEdge('initialize', 'researcher')
  .addEdge('researcher', 'writer')
  .addEdge('writer', 'factChecker')
  
  // Conditional routing for retries
  .addConditionalEdges('factChecker', shouldRetryOrContinue, {
    writer: 'writer',           // Retry if fact-check fails
    stylePolisher: 'stylePolisher',  // Continue if passes
  })
  
  .addEdge('stylePolisher', 'grader')
  .addEdge('grader', 'finalize')
  .addEdge('finalize', '__end__');
```

### Graph Visualization

```
   [START]
      │
      ▼
   [initialize] ─── Create DB record
      │
      ▼
   [researcher] ─── GPT-4o-mini
      │
      ▼
   [writer] ◄────────┐
      │              │
      ▼              │ (conditional edge)
   [factChecker] ────┘ ─── GPT-4o
      │
      ▼ (if passes or max retries)
   [stylePolisher] ─── GPT-4o-mini
      │
      ▼
   [grader] ─── GPT-4o
      │
      ▼
   [finalize] ─── Update DB
      │
      ▼
    [END]
```

### Key LangGraph Concepts Used

1. **State Annotation**: Type-safe state definition using `Annotation.Root()`
2. **Nodes**: Each agent is a node that receives state and returns updates
3. **Edges**: Define the flow between nodes
4. **Conditional Edges**: Dynamic routing based on state (fact-check retry logic)
5. **Compiled Graph**: Graph is compiled once and reused for efficiency

## 📋 Prerequisites

- Node.js 18+
- npm or yarn
- OpenAI API Key
- Supabase Account

## 🚀 Quick Start

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd Multi-Agent-Data-Ops-for-Content-Teams
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env.local` file in the root directory:

```env
# OpenAI
OPENAI_API_KEY=sk-your-key-here

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
SUPABASE_SECRET_KEY=sb_secret_xxx
```

### 4. Set up Supabase Database

1. Go to your Supabase project dashboard
2. Open the **SQL Editor** (left sidebar)
3. Click "New Query"
4. Copy and run the contents of `supabase-setup.sql`
5. Verify: Go to **Authentication > Providers** and ensure Email is enabled

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Create an account

1. You'll be redirected to the login page
2. Click "Create an account"
3. Sign up with your email and password
4. Check your email for confirmation (or use Supabase dashboard to confirm)

## 📁 Project Structure

```
src/
├── agents/                    # Individual agent implementations
│   ├── researcher.ts
│   ├── writer.ts
│   ├── factChecker.ts
│   ├── stylePolisher.ts
│   └── grader.ts
├── app/                       # Next.js App Router
│   ├── api/
│   │   ├── generate/          # Blog generation endpoint
│   │   └── runs/              # Run history endpoint
│   ├── dashboard/             # Metrics dashboard
│   ├── login/                 # Login page
│   ├── signup/                # Signup page
│   ├── forgot-password/       # Password reset request
│   ├── reset-password/        # Password reset form
│   └── timeline/              # Run timeline view
├── components/
│   ├── AuthProvider.tsx       # Auth context
│   ├── Navigation.tsx         # Nav bar with user menu
│   ├── PRDForm.tsx           # PRD input form
│   └── ThemeProvider.tsx
└── lib/
    ├── langgraph-orchestrator.ts  # 🔗 LangGraph pipeline
    ├── orchestrator.ts            # Legacy custom orchestrator
    ├── openai.ts                  # OpenAI client
    ├── supabase.ts                # Supabase server client
    ├── supabase-browser.ts        # Supabase browser client
    └── types.ts                   # TypeScript types
middleware.ts                      # Auth middleware
```

## 🔄 Pipeline Flow

```
PRD Input
    │
    ▼
┌─────────────┐
│ Researcher  │ → Gather facts & context (GPT-4o-mini)
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Writer    │ → Draft blog post (GPT-4o-mini)
└──────┬──────┘
       │
       ▼
┌─────────────┐     ┌───────────────┐
│ Fact-Checker│ ──▶ │ Issues Found? │ (GPT-4o)
└──────┬──────┘     └───────┬───────┘
       │                    │
       │ PASS          FAIL │ (LangGraph conditional edge)
       │                    │
       ▼                    └──▶ Back to Writer (up to 2x)
┌─────────────┐
│Style-Polisher│ → Refine & polish (GPT-4o-mini)
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Grader    │ → Score quality (GPT-4o)
└──────┬──────┘
       │
       ▼
  Final Blog Post + Metrics
```

## 📊 API Endpoints

### POST `/api/generate`
Generate a blog post from a PRD using LangGraph. **Requires authentication.**

**Request:**
```json
{
  "prdTitle": "My Product",
  "prdContent": "# PRD Content..."
}
```

**Response:**
```json
{
  "runId": "uuid",
  "status": "completed",
  "finalOutput": "# Blog Post...",
  "rubricScore": {
    "accuracy": 9,
    "clarity": 8,
    "completeness": 9,
    "style": 8
  },
  "factCheckAttempts": 1,
  "totalTokens": 4523,
  "framework": "langgraph"
}
```

### GET `/api/runs`
Get all runs for the current user, or a specific run. **Requires authentication.**

**Query params:**
- `runId` (optional): Get a specific run with its logs

## 🔐 Authentication

The app uses Supabase Auth with:
- Email/password authentication
- Password reset via email
- Row Level Security (RLS) - users can only see their own data
- Middleware for route protection
- Automatic session refresh

## 💰 Cost Estimation

| Model | Usage | Estimated Cost |
|-------|-------|---------------|
| GPT-4o-mini | Research, Writing, Polishing | ~$0.00015/1K tokens |
| GPT-4o | Fact-checking, Grading | ~$0.005/1K tokens |

Average cost per blog post: **$0.05 - $0.20**

## 🎨 Screenshots

The application features:
- Clean, modern UI with gradient accents
- Dark and light mode support
- Visual timeline of agent steps
- Interactive dashboard with charts
- Responsive design for all devices

## 🚀 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import the project in Vercel
3. Add environment variables
4. Deploy!

### Environment Variables for Production

```
OPENAI_API_KEY=sk-xxx
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
SUPABASE_SECRET_KEY=sb_secret_xxx
```

## 🧠 Skills Demonstrated

This project showcases:

- **LangGraph**: Stateful multi-agent orchestration with conditional routing
- **LangChain**: LLM integration and message handling
- **Next.js 15**: App Router, Server Components, API Routes
- **TypeScript**: Full type safety across the codebase
- **Supabase**: Auth, PostgreSQL, Row Level Security
- **AI/LLM**: GPT-4o, prompt engineering, structured outputs
- **Full-Stack Development**: Frontend, Backend, Database, Auth

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

MIT License - feel free to use this project for your portfolio!

---
