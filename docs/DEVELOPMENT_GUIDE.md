# DevLife Development Guide

## Development Setup

### Prerequisites

- **Node.js**: Version 18 or higher
- **npm**: Latest stable version
- **Git**: For version control

### Installation Steps

1. **Clone Repository**

   ```bash
   git clone <repository-url>
   cd devLife
   ```

2. **Install Dependencies**

   ```bash
   npm install
   ```

3. **Start Development Server**

   ```bash
   npm run dev
   ```

4. **Open Browser**
   Navigate to `http://localhost:5173` (or the URL shown in terminal)

## Available Scripts

### Development Commands

```bash
npm run dev        # Start development server with HMR
npm run build      # Compile TypeScript and build for production
npm run preview    # Preview production build locally
npm run lint       # Run ESLint code quality checks
```

### Build Process

- **TypeScript Compilation**: Type checking and transpilation
- **Vite Bundling**: Optimized production builds
- **Asset Processing**: Static file optimization
- **Code Splitting**: Route-based chunk generation

## Code Conventions

### TypeScript Standards

- **Strict Mode**: All type checking enabled
- **Type Imports**: Use `import type` for type-only imports
- **Interface Definitions**: Clear, descriptive type contracts
- **Generic Types**: Properly constrained generics

```typescript
// Correct type import
import type { Player } from "../gameEngine/interfaces/Player";

// Interface example
export interface Job {
  id: string;
  title: string;
  requirements: JobRequirements;
}
```

### React Patterns

- **Functional Components**: Use function components with hooks
- **Props Typing**: Strict prop type definitions
- **State Management**: Zustand for global state
- **Custom Hooks**: Extract reusable logic

```typescript
// Component example
const JobSection = () => {
  const { currentJob, currentJobTask } = useGameStore();

  return (
    <div className="flex flex-col gap-2">
      {/* Component JSX */}
    </div>
  );
};
```

### Styling Conventions

- **Tailwind CSS**: Utility-first approach
- **Component Classes**: Consistent class organization
- **Responsive Design**: Mobile-first breakpoints
- **Color System**: Consistent color palette

```typescript
// Styling example
<div className="flex flex-col items-stretch gap-2 bg-gradient-to-r from-slate-800 to-slate-900 text-white">
  {/* Content */}
</div>
```

## File Organization

### Directory Structure

```
src/
├── components/          # Reusable UI components
├── routes/             # Page components
├── store/              # State management
├── gameEngine/         # Game logic and systems
│   ├── interfaces/     # Type definitions
│   └── *.ts           # Game logic files
├── data/              # Static data and templates
├── utils/             # Helper functions
└── assets/            # Static resources
```

### Naming Conventions

- **Files**: PascalCase for components, camelCase for utilities
- **Components**: Descriptive names with clear purpose
- **Functions**: camelCase with descriptive verbs
- **Variables**: camelCase with meaningful names
- **Constants**: UPPER_SNAKE_CASE for static values

## State Management

### Zustand Store Patterns

- **Slice Organization**: Group related state and actions
- **Immutable Updates**: Use spread operators for state changes
- **Action Functions**: Clear, descriptive action names
- **Type Safety**: Fully typed store interfaces

```typescript
// Store example
export const useGameStore = create<GameState>((set) => ({
  player: initialPlayer,
  currentJob: null,

  advanceWeek: () =>
    set((state) => ({
      currentWeek: state.currentWeek + 1,
    })),

  applyToJob: (job) => set({ currentJob: job }),
}));
```

## Game Development Guidelines

### Adding New Features

1. **Define Interfaces**: Create type definitions first
2. **Implement Game Logic**: Add to gameEngine directory
3. **Create UI Components**: Build reusable components
4. **Update State**: Add to Zustand store
5. **Add Routes**: Create page components if needed
6. **Test Manually**: Verify functionality in development

### Game Balance Considerations

- **Skill Progression**: Ensure balanced advancement curves
- **Difficulty Scaling**: Appropriate challenge increases
- **Reward Systems**: Fair and motivating incentives
- **Stat Impact**: Meaningful consequences for choices

### Data Management

- **Template System**: Use data-driven approach for game content
- **Generation Logic**: Centralized content creation
- **Configuration**: Externalize game parameters
- **Validation**: Ensure data integrity

## Code Quality

### ESLint Configuration

- **React Hooks**: Proper hook usage rules
- **TypeScript**: Type checking enforcement
- **Import Order**: Consistent import organization
- **Code Style**: Uniform formatting standards

### Prettier Integration

- **Automatic Formatting**: Consistent code style
- **Tailwind Plugin**: Proper class sorting
- **Config**: `.prettierrc` for style rules

## Testing Approach

### Current Strategy

- **Manual Testing**: Development server verification
- **Type Checking**: TypeScript compilation validation
- **Linting**: Automated code quality checks

### Future Testing Plans

- **Unit Tests**: Game logic and utility functions
- **Component Tests**: React component behavior
- **Integration Tests**: System interactions
- **E2E Tests**: Complete user workflows

## Debugging

### Development Tools

- **React DevTools**: Component inspection
- **Zustand DevTools**: State management debugging
- **Router DevTools**: Navigation and routing inspection
- **Browser Console**: Error tracking and logging

### Common Issues

- **State Updates**: Ensure immutable update patterns
- **Type Errors**: Check interface definitions
- **Routing**: Verify route configuration
- **Styling**: Confirm Tailwind class usage

## Performance Optimization

### React Best Practices

- **Component Memoization**: Use React.memo when appropriate
- **State Segmentation**: Minimize re-render scope
- **Lazy Loading**: Implement code splitting
- **Key Props**: Proper list rendering keys

### Game Engine Optimization

- **Algorithm Efficiency**: Optimize generation functions
- **Memory Management**: Efficient data structures
- **Calculation Caching**: Store computed values
- **Update Batching**: Group state changes

## Contributing Guidelines

### Before Contributing

1. **Read Documentation**: Understand project structure
2. **Setup Development**: Verify local environment
3. **Review Code**: Understand existing patterns
4. **Plan Changes**: Consider impact on game balance

### Pull Request Process

1. **Create Branch**: Feature-specific naming
2. **Implement Changes**: Follow code conventions
3. **Test Thoroughly**: Verify functionality
4. **Update Documentation**: Include relevant changes
5. **Submit PR**: Clear description of changes

### Code Review Standards

- **Functionality**: Does it work as intended?
- **Code Quality**: Follows project conventions?
- **Game Balance**: Appropriate for gameplay?
- **Documentation**: Sufficient explanation provided?
