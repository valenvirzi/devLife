# DevLife - Developer Career Simulation Game

DevLife is a text-based RPG/simulation game built with React, TypeScript, and Vite that simulates a software developer's career journey.

## 📖 Documentation

For comprehensive project information, see the [docs/](./docs/) directory:

- **[Project Overview](./docs/PROJECT_OVERVIEW.md)** - Complete project analysis and features
- **[Gameplay Mechanics](./docs/GAMEPLAY_MECHANICS.md)** - Detailed game systems and mechanics
- **[Technical Architecture](./docs/TECHNICAL_ARCHITECTURE.md)** - Technology stack and implementation
- **[Development Guide](./docs/DEVELOPMENT_GUIDE.md)** - Setup instructions and conventions

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Open your browser to the local development server to start playing.

## 🛠️ Technical Stack

This project uses modern web technologies:

- **React 19** + **TypeScript** - Frontend framework with type safety
- **Vite** - Fast build tool and development server
- **Tailwind CSS** - Utility-first styling framework
- **Zustand** - Lightweight state management
- **TanStack Router** - Type-safe routing

---

## React + TypeScript + Vite

This project is built with the React + TypeScript + Vite template.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default tseslint.config([
  globalIgnores(["dist"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      ...tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      ...tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      ...tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ["./tsconfig.node.json", "./tsconfig.app.json"],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
]);
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from "eslint-plugin-react-x";
import reactDom from "eslint-plugin-react-dom";

export default tseslint.config([
  globalIgnores(["dist"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs["recommended-typescript"],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ["./tsconfig.node.json", "./tsconfig.app.json"],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
]);
```
