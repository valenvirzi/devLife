# DevLife Technical Architecture

## Technology Stack

### Frontend Framework

- **React 19**: Modern React with latest features and optimizations
- **TypeScript 5.8**: Type-safe development with strict mode configuration
- **Vite 7**: Fast build tool and development server with HMR

### Styling & UI

- **Tailwind CSS 4**: Utility-first CSS framework with Vite integration
- **Lucide React**: Icon library for UI components
- **Recharts**: Data visualization library for stats and progress charts

### State Management

- **Zustand 5**: Lightweight state management for game state
- **TanStack Router 1**: Type-safe routing with navigation and dev tools

## Application Architecture

### Component Structure

```
src/
├── components/          # Reusable UI components
│   ├── Header.tsx      # Application header
│   ├── JobSection.tsx  # Job display component
│   ├── JobTask.tsx     # Task management component
│   └── MainStatsSection.tsx  # Player stats display
├── routes/             # Page components and routing
│   ├── index.tsx       # Main dashboard
│   ├── jobs.tsx        # Job browsing page
│   └── __root.tsx      # Root layout component
└── store/              # State management
    └── useGameStore.ts # Central game state
```

### Game Engine Architecture

```
src/gameEngine/
├── interfaces/          # Type definitions
│   ├── Player.ts       # Player interface
│   ├── Job.ts          # Job interface
│   ├── Task.ts         # Task interface
│   ├── Game.ts         # Game state interface
│   ├── Course.ts       # Course interface
│   └── Item.ts         # Item interface
├── jobsGeneration.ts   # Dynamic job creation
├── taskGeneration.ts   # Task assignment logic
├── coursesGeneration.ts # Course creation system
└── itemsGeneration.ts  # Item generation system
```

## State Management

### Zustand Store Structure

```typescript
interface GameState {
  // Game State
  player: Player;
  currentWeek: number;
  currentJob: Job | null;
  currentJobTask: Task | null;
  availableJobs: Job[];
  currentCourse: Course | null;

  // Game Logic Functions
  advanceWeek: () => void;
  applyToJob: (job: Job) => void;
  generateNewJobTask: () => void;
  addProgressToCurrentJobTask: (bonusProgress?: number) => void;
  claimJobTaskRewards: () => void;
}
```

### Data Flow

1. **User Actions** → Store Functions
2. **Store Updates** → Component Re-renders
3. **Game Logic** → State Calculations
4. **Persistence** → Local Storage (planned)

## Routing System

### TanStack Router Configuration

- **File-based Routing**: Route definitions from file structure
- **Type Safety**: Fully typed navigation and parameters
- **Nested Routes**: Layout components and route hierarchies
- **Dev Tools**: Development debugging and inspection

### Route Structure

```typescript
// Root route with layout
createFileRoute("/")({
  component: RouteComponent,
});

// Jobs page
createFileRoute("/jobs")({
  component: RouteComponent,
});
```

## Game Systems

### Job Generation Algorithm

```typescript
function getBestFitTemplate(
  player: Player,
  templates: JobTemplate[],
): JobTemplate {
  // Score calculation based on:
  // - Experience matching
  // - Specialization alignment
  // - Language proficiency
  // - Framework knowledge
  // - Random modifier for variety
}
```

### Task Generation System

```typescript
function generateTask(player: Player, currentJob: Job): Task {
  // Dynamic task creation based on:
  // - Player skill level
  // - Job requirements
  // - Difficulty scaling
  // - Energy cost calculation
}
```

## Data Management

### Static Data Templates

- **Job Templates**: Base job definitions with requirements
- **Company Data**: Employer characteristics and modifiers
- **Skill Definitions**: Language, framework, and specialization data

### Dynamic Game State

- **Player Progress**: Evolving skills and experience
- **Active Jobs**: Current employment and tasks
- **Market Data**: Available opportunities and offers

## Performance Considerations

### React Optimizations

- **Component Memoization**: Prevent unnecessary re-renders
- **State Segmentation**: Efficient state updates
- **Lazy Loading**: Route-based code splitting

### Game Engine Efficiency

- **Procedural Generation**: Algorithm-based content creation
- **State Calculations**: Optimized stat computations
- **Memory Management**: Efficient data structures

## Development Configuration

### TypeScript Configuration

```json
{
  "compilerOptions": {
    "strict": true,
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true
  }
}
```

### Build Tools

- **Vite**: Fast development and optimized builds
- **SWC**: Rapid TypeScript compilation
- **ESLint**: Code quality and consistency
- **Prettier**: Code formatting and style

## Testing Strategy

### Current Status

- **Manual Testing**: Development server verification
- **Type Checking**: TypeScript compilation validation
- **Linting**: Code quality enforcement

### Future Plans

- **Unit Tests**: Game logic and utility functions
- **Integration Tests**: Component interactions
- **E2E Tests**: Complete user workflows
