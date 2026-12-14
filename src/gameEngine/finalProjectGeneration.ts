import type { Course } from "./interfaces/Course";
import type { FinalProject } from "./interfaces/FinalProject";

const LANGUAGES_PROJECTS = {
  html: [
    {
      name: "The Digital Business Card",
      description:
        "Create a static profile page using basic headings, paragraphs, and links to establish a web presence.",
    },
    {
      name: "The Gourmet Recipe Book",
      description:
        "Build a multi-recipe page utilizing ordered lists, tables for nutrition data, and images.",
    },
    {
      name: "The Semantic Blog Layout",
      description:
        "Construct a multi-page website using semantic tags like header, nav, article, and footer to optimize structure.",
    },
    {
      name: "The Accessible Survey Form",
      description:
        "Design a complex data-entry form with validation attributes and full ARIA accessibility support.",
    },
    {
      name: "The Multimedia Dashboard",
      description:
        "Embed video, audio, and interactive SVGs into a dashboard structure optimized for SEO and performance.",
    },
  ],
  css: [
    {
      name: "The Stylized Letter",
      description:
        "Apply colors, fonts, and text formatting to a plain text document to master basic selectors.",
    },
    {
      name: "The Flexbox Photo Gallery",
      description:
        "Create an image grid that aligns perfectly using the Flexible Box Module for modern layouts.",
    },
    {
      name: "The Responsive Landing Page",
      description:
        "Build a product page that adapts seamlessly to mobile, tablet, and desktop screens using Media Queries.",
    },
    {
      name: "The Solar System Animation",
      description:
        "Use keyframes, transitions, and transforms to create a moving planetary system without using JavaScript.",
    },
    {
      name: "The Parallax Art Portfolio",
      description:
        "Implement complex 3D transforms, Z-index layering, and CSS variables for a high-performance visual experience.",
    },
  ],
  javaScript: [
    {
      name: "The Logic Calculator",
      description:
        "Build a functional calculator using basic variables, functions, and arithmetic operators.",
    },
    {
      name: "The Interactive Drum Kit",
      description:
        "Play sounds based on keyboard events and handle basic DOM manipulation to trigger visual effects.",
    },
    {
      name: "The 'Local' To-Do List",
      description:
        "Create a task manager that persists data between sessions using the Browser LocalStorage API.",
    },
    {
      name: "The Weather Forecaster",
      description:
        "Fetch live data from an external REST API using Async/Await and handle JSON responses to display weather.",
    },
    {
      name: "The Single Page Application (SPA)",
      description:
        "Build a client-side router and state management system from scratch to emulate a modern framework.",
    },
  ],
  typeScript: [
    {
      name: "The Strongly-Typed Address Book",
      description:
        "Refactor a basic JS script to use primitive types and function return types to prevent basic errors.",
    },
    {
      name: "The RPG Inventory System",
      description:
        "Use Interfaces and Enums to define weapon types, armor, and inventory slots with strict structure.",
    },
    {
      name: "The Generic Data Mapper",
      description:
        "Create a utility library capable of handling various data models using Generics to maintain type safety.",
    },
    {
      name: "The Decorator Validator",
      description:
        "Implement experimental decorators to validate class properties at runtime for robust data handling.",
    },
    {
      name: "The Ultimate E-Commerce Engine",
      description:
        "Utilize advanced mapped types, utility types, and type narrowing to ensure a crash-proof cart system.",
    },
  ],
  sql: [
    {
      name: "The Library Catalog",
      description:
        "Create a database with basic SELECT, INSERT, and DELETE commands to track book inventory.",
    },
    {
      name: "The Sales Report Generator",
      description:
        "Use Aggregate functions like SUM and AVG combined with GROUP BY to analyze sales data.",
    },
    {
      name: "The Social Network Schema",
      description:
        "Design a normalized database (3NF) handling complex JOINS between users, posts, and comments.",
    },
    {
      name: "The Bank Ledger System",
      description:
        "Write ACID-compliant transactions and Stored Procedures to handle money transfers safely.",
    },
    {
      name: "The Big Data Optimizer",
      description:
        "Optimize slow queries on a massive dataset using specific Indexing strategies, Views, and Triggers.",
    },
  ],
  java: [
    {
      name: "The Console Number Guesser",
      description:
        "Handle user input, loops, and conditionals in the command line to create a logic game.",
    },
    {
      name: "The University Management System",
      description:
        "Implement Classes, Inheritance, and Polymorphism to manage hierarchical data like Students and Professors.",
    },
    {
      name: "The ATM Simulator",
      description:
        "Handle Exceptions, File I/O for printing receipts, and the Collections Framework for secure account storage.",
    },
    {
      name: "The Multithreaded Chat Server",
      description:
        "Use Sockets and Threads to allow multiple clients to talk to a server simultaneously.",
    },
    {
      name: "The Enterprise Booking Engine",
      description:
        "Design a comprehensive system using Design Patterns (Singleton, Factory) and dependency injection.",
    },
  ],
  python: [
    {
      name: "The Unit Converter",
      description:
        "Write a script using functions and input/output to convert temperature and distance metrics.",
    },
    {
      name: "The Hangman Game",
      description:
        "Manipulate Strings, Lists, and control flow to build a robust text-based interactive game.",
    },
    {
      name: "The Automated File Organizer",
      description:
        "Interact with the OS file system to sort a messy downloads folder into subfolders by file extension.",
    },
    {
      name: "The Price Tracker Bot",
      description:
        "Use scraping libraries to monitor a website and automatically email the user when a price drops.",
    },
    {
      name: "The Predictive Data Model",
      description:
        "Use Pandas and NumPy to clean a dataset and generate a visualization or prediction based on the data.",
    },
  ],
};
const FRAMEWORKS_PROJECTS = {
  react: [
    {
      name: "The Static Component Library",
      description:
        "Create a set of reusable, stateless UI components (Buttons, Cards, Inputs) passing data via Props.",
    },
    {
      name: "The Interactive Counter",
      description:
        "Build a counter with increment/decrement logic using the useState hook to understand basic State management.",
    },
    {
      name: "The Infinite Image Scroll",
      description:
        "Implement the useEffect hook to fetch images from an API and handle side effects and cleanups.",
    },
    {
      name: "The Context Theme Switcher",
      description:
        "Manage global state by building a light/dark mode toggle that persists across components using React Context.",
    },
    {
      name: "The Optimized Dashboard",
      description:
        "Refactor a slow app using useMemo, useCallback, and React.lazy for performance optimization.",
    },
  ],
  nextJS: [
    {
      name: "The Static Blog",
      description:
        "Build a blog using Static Site Generation (SSG) to render markdown files into HTML at build time.",
    },
    {
      name: "The Dynamic News Feed",
      description:
        "Create a news listing that uses Server-Side Rendering (SSR) to fetch fresh data on every request.",
    },
    {
      name: "The API Route Handler",
      description:
        "Develop a backend functionality within the frontend app using Next.js API Routes to handle form submissions.",
    },
    {
      name: "The Image Optimization Gallery",
      description:
        "Utilize the Next.js Image component and Font optimization to achieve a perfect Core Web Vitals score.",
    },
    {
      name: "The Hybrid E-Commerce Store",
      description:
        "Combine SSG, SSR, and ISR (Incremental Static Regeneration) to handle product catalogs and cart data efficiently.",
    },
  ],
  tailwind: [
    {
      name: "The Utility Card",
      description:
        "Style a simple profile card using only utility classes without writing a single line of custom CSS.",
    },
    {
      name: "The Responsive Grid",
      description:
        "Create a complex grid layout that changes column counts based on breakpoints (sm, md, lg, xl).",
    },
    {
      name: "The Dark Mode Form",
      description:
        "Implement a login form that automatically adapts colors using the 'dark:' variant modifier.",
    },
    {
      name: "The Custom Config System",
      description:
        "Extend the tailwind.config.js file to add custom brand colors, fonts, and animation presets.",
    },
    {
      name: "The Component Plugin",
      description:
        "Write a custom Tailwind plugin to inject complex component classes and utilities into the build process.",
    },
  ],
  spring: [
    {
      name: "The Hello World Controller",
      description:
        "Set up a Spring Boot application and create a basic REST Controller that returns a string.",
    },
    {
      name: "The Dependency Injection Demo",
      description:
        "Use @Autowired, @Component, and @Service to manage bean lifecycles and decouple business logic.",
    },
    {
      name: "The JPA CRUD API",
      description:
        "Connect to a database using Spring Data JPA and Hibernate to perform full CRUD operations on entities.",
    },
    {
      name: "The Secured User Portal",
      description:
        "Implement Spring Security to handle JWT authentication and role-based access control (RBAC).",
    },
    {
      name: "The Microservice Ecosystem",
      description:
        "Build two communicating services using Spring Cloud, Eureka (Discovery), and OpenFeign.",
    },
  ],
  django: [
    {
      name: "The Polls App",
      description:
        "Create a basic survey application using Django's built-in views, templates, and URL routing.",
    },
    {
      name: "The Admin Dashboard",
      description:
        "Customize the Django Admin panel to manage database models with filters, search, and custom actions.",
    },
    {
      name: "The ORM Data Analyzer",
      description:
        "Write complex database queries using the Django ORM (Q objects, F objects, and aggregation).",
    },
    {
      name: "The RESTful API Service",
      description:
        "Convert a standard Django app into an API using the Django Rest Framework (DRF) and serializers.",
    },
    {
      name: "The Real-Time Chat Room",
      description:
        "Implement WebSockets using Django Channels to allow asynchronous, real-time communication.",
    },
  ],
  node: [
    {
      name: "The File System Script",
      description:
        "Use the native 'fs' module to read, write, and manipulate files on the server asynchronously.",
    },
    {
      name: "The Express Web Server",
      description:
        "Set up an Express.js server with middleware to handle routing, logging, and error management.",
    },
    {
      name: "The MongoDB Connector",
      description:
        "Integrate Mongoose to define schemas and connect your Node application to a NoSQL database.",
    },
    {
      name: "The Authentication Middleware",
      description:
        "Write custom middleware to verify JSON Web Tokens (JWT) and protect private API routes.",
    },
    {
      name: "The Real-Time Streamer",
      description:
        "Build a video streaming server using Node Streams and Buffers to handle large data chunks efficiently.",
    },
  ],
};
const SPECIALIZATIONS_PROJECTS = {
  frontEnd: [
    {
      name: "The Pixel-Perfect Portfolio",
      description:
        "Convert a provided Figma design into a responsive, accessible website using HTML, CSS, and vanilla JavaScript.",
    },
    {
      name: "The Movie Database Search",
      description:
        "Build an application that consumes a public API to search, filter, and display media with pagination.",
    },
    {
      name: "The PWA E-Commerce Store",
      description:
        "Create a Progressive Web App with offline capabilities, a service worker cache, and a functional shopping cart.",
    },
    {
      name: "The Real-Time Collaboration Board",
      description:
        "Develop a whiteboard application using WebSockets and Canvas API allowing multiple users to draw simultaneously.",
    },
  ],
  backEnd: [
    {
      name: "The RESTful To-Do API",
      description:
        "Build a simple server handling CRUD operations with in-memory storage or a simple JSON file.",
    },
    {
      name: "The Auth-Secured Blog",
      description:
        "Implement a database-backed API with hashed passwords, JWT authentication, and role-based route protection.",
    },
    {
      name: "The Caching Proxy Server",
      description:
        "Create a middleware service that caches external API responses using Redis to reduce latency and rate limits.",
    },
    {
      name: "The Event-Driven Microservice",
      description:
        "Architect a system where order processing and email notifications run as separate services communicating via a message queue (e.g., RabbitMQ).",
    },
  ],
  teamLead: [
    {
      name: "The Code Standard Enforcer",
      description:
        "Write a comprehensive ESLint and Prettier configuration script that automatically fixes style violations in a codebase.",
    },
    {
      name: "The Git Hook Governor",
      description:
        "Create a system of Git Hooks (Husky) to block commits that fail tests or lack proper message formatting.",
    },
    {
      name: "The Onboarding Documentation",
      description:
        "Structure a Wiki-style internal tool that generates standardized documentation from code comments and architecture files.",
    },
    {
      name: "The Technical Debt Analyzer",
      description:
        "Build a CLI tool that scans a repo for 'TODO' comments, unused dependencies, and complexity hotspots to generate a health report.",
    },
  ],
  devOps: [
    {
      name: "The Automated Backup Script",
      description:
        "Write a Bash or Python script that compresses database dumps and uploads them to S3 on a nightly schedule.",
    },
    {
      name: "The CI/CD Pipeline",
      description:
        "Configure a GitHub Actions workflow that runs tests, builds a Docker image, and pushes it to a registry upon push.",
    },
    {
      name: "The Infrastructure as Code (IaC)",
      description:
        "Use Terraform or CloudFormation to provision a load-balanced server environment from scratch via code.",
    },
    {
      name: "The Self-Healing Cluster",
      description:
        "Deploy a Kubernetes cluster with health checks and auto-scaling rules that automatically restarts failed pods.",
    },
  ],
  gameDev: [
    {
      name: "The 2D Endless Runner",
      description:
        "Create a basic loop with player jumping physics, obstacle spawning, and score tracking.",
    },
    {
      name: "The Top-Down RPG",
      description:
        "Implement a tile-based world with character movement, collision detection, and an inventory system.",
    },
    {
      name: "The Pathfinding AI",
      description:
        "Build an enemy AI that uses A* (A-Star) or NavMesh algorithms to hunt the player through a complex maze.",
    },
    {
      name: "The Multiplayer Arena",
      description:
        "Develop a networked game client/server architecture with lag compensation and state synchronization for multiple players.",
    },
  ],
};

export function generateFinalProject(currentCourse: Course): FinalProject {
  let projectsMap: Record<string, { name: string; description: string }[]>;

  if (currentCourse.category === "languages") {
    projectsMap = LANGUAGES_PROJECTS;
  } else if (currentCourse.category === "frameworks") {
    projectsMap = FRAMEWORKS_PROJECTS;
  } else if (currentCourse.category === "specializations") {
    projectsMap = SPECIALIZATIONS_PROJECTS;
  } else {
    throw new Error(`Unknown course category: ${currentCourse.category}`);
  }

  const techProjects =
    projectsMap[currentCourse.tech as keyof typeof projectsMap];
  if (!techProjects) {
    throw new Error(
      `No projects found for tech: ${currentCourse.tech} in category: ${currentCourse.category}`,
    );
  }

  const projectIndex = Math.min(
    Math.floor(currentCourse.difficulty - 1),
    techProjects.length - 1,
  );
  const selectedProject = techProjects[projectIndex];

  const PROJECT_BASE_REQUIRED_PROGRESS = 100;
  const PROJECT_BASE_REQUIRED_PROGRESS_MODIFIER = 1;
  const PROJECT_STARTING_PROGRESS = 0;

  const generatedFinalProject: FinalProject = {
    id: `finalProject-${currentCourse.id}`,
    title: selectedProject.name,
    description: selectedProject.description,
    requiredProgress:
      PROJECT_BASE_REQUIRED_PROGRESS *
      PROJECT_BASE_REQUIRED_PROGRESS_MODIFIER *
      currentCourse.difficulty,
    currentProgress: PROJECT_STARTING_PROGRESS,
    difficulty: currentCourse.difficulty,
  };

  return generatedFinalProject;
}

// export interface FinalProject {
//   id: string;
//   title: string;
//   description: string;
//   requiredProgress: number;
//   currentProgress: number;
//   difficulty: number;
// }
