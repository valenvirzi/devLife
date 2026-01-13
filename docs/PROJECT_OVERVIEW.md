# DevLife - A Developer Career Simulation Game

**DevLife** is a text-based RPG/simulation game built with React, TypeScript, and Vite that simulates a software developer's career journey. The game features:

## Core Gameplay Mechanics

### Player Character Management

- **Stats**: Manage energy, mental health, skills (programming, soft skills), and technical knowledge
- **Career Progression**: Start from intern/trainee and advance through junior, mid-level, senior, to lead positions
- **Skill Development**: Improve programming skills, learn new languages/frameworks through courses and work experience

### Job System

- **Dynamic Job Generation**: Jobs are generated based on player skills with varying difficulty levels and companies
- **Application Process**: Browse and apply for jobs at different companies with requirements matching your skills
- **Career Advancement**: Progress through different seniority levels with increasing responsibilities and rewards

### Task Management

- **Work Assignments**: Complete work tasks that consume energy and grant experience
- **Progress Tracking**: Monitor task completion and earn rewards
- **Skill Application**: Use your programming skills to complete tasks more efficiently

## Key Features

### Stat Management

- **Energy System**: Balance work performance with personal energy levels
- **Mental Health**: Manage stress and burnout while advancing your career
- **Skill Trees**: Languages, frameworks, and specializations (Frontend, Backend, DevOps, Team Lead)

### Dynamic Content

- **Procedural Job Generation**: Jobs are created based on player attributes and company characteristics
- **Varied Companies**: Work at different companies with varying prestige and salary modifiers
- **Remote/On-site Work**: Different job types affect energy consumption and work-life balance

### Experience & Leveling

- **XP System**: Gain experience from completed tasks to level up
- **Skill Improvement**: Develop technical expertise through work and learning
- **Career Progression**: Unlock new job opportunities as you advance

## Technical Stack

### Frontend Technologies

- **React 19**: Modern React with latest features
- **TypeScript**: Type-safe development with strict mode
- **Tailwind CSS**: Utility-first styling framework
- **Vite**: Fast build tool and development server

### State Management & Routing

- **Zustand**: Lightweight state management for game state
- **TanStack Router**: Type-safe routing with navigation
- **Recharts**: Data visualization for stats and progress

### Development Tools

- **ESLint**: Code quality and linting
- **Prettier**: Code formatting with Tailwind plugin
- **TypeScript**: Strict type checking and compilation

## Game Structure

### Main Dashboard

- **Player Stats**: View current energy, mental health, and skill levels
- **Current Job**: Display active employment and job details
- **Active Tasks**: Show current work assignments and progress

### Job Market

- **Available Positions**: Browse job opportunities matching your skills
- **Company Variety**: Different employers with unique characteristics
- **Application System**: Apply for jobs and track application status

### Task System

- **Work Assignments**: Complete tasks related to your current job
- **Progress Tracking**: Monitor completion and earn rewards
- **Skill Application**: Use your expertise to work more efficiently

### Skill Development

- **Technical Skills**: Improve programming abilities and learn new technologies
- **Languages & Frameworks**: Master specific tech stacks
- **Specializations**: Focus on areas like Frontend, Backend, DevOps, or Team Leadership

## File Organization

### Core Directories

- **`src/gameEngine/`**: Game logic, generation functions, and entity contracts
- **`src/store/`**: State management with Zustand
- **`src/components/`**: React UI components
- **`src/routes/`**: Application routing and page components
- **`src/data/`**: Static templates and configurations
- **`src/utils/`**: Reusable helper functions

### Key Files

- **`useGameStore.ts`**: Central game state management
- **`jobsGeneration.ts`**: Dynamic job creation logic
- **`taskGeneration.ts`**: Work assignment generation
- **`PLAYER.ts`**: Player interface and stats definition
- **`JOB.ts`**: Job interface and requirements

## Game Concept

DevLife simulates the progression of a software developer's career, balancing work performance with personal well-being while building technical expertise and advancing through the corporate hierarchy. The game provides an engaging way to explore career choices, skill development, and the challenges of professional growth in the tech industry.

Players start as junior developers and must manage their energy, mental health, and skill development while navigating job opportunities, completing work tasks, and advancing their careers through various seniority levels and specializations.
