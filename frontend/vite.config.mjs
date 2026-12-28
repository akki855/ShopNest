import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxy = {
  '/api': { target: 'http://127.0.0.1:5000', changeOrigin: true },
  '/uploads': { target: 'http://127.0.0.1:5000', changeOrigin: true }
};
export default defineConfig({
  plugins: [react()],
  server: { port: 3000, strictPort: true, proxy },
  preview: { port: 3000, strictPort: true, proxy },
  build: { outDir: 'build' }
});

// Previous frontend/package.json (JSON cannot contain comments)
// {
//   "name": "frontend",
//   "version": "0.1.0",
//   "author": "Ankit Kumar Gupta",
//   "private": true,
//   "dependencies": {
//     "@reduxjs/toolkit": "^2.1.0",
//     "react": "^18.2.0",
//     "react-dom": "^18.2.0",
//     "react-redux": "^9.1.0",
//     "react-router-dom": "^6.22.0",
//     "react-scripts": "5.0.1",
//     "shopnest": "file:.."
//   },
//   "scripts": {
//     "start": "react-scripts start",
//     "dev": "react-scripts start",
//     "build": "react-scripts build",
//     "test": "react-scripts test",
//     "eject": "react-scripts eject"
//   },
//   "eslintConfig": {
//     "extends": [
//       "react-app"
//     ]
//   },
//   "proxy": "http://localhost:5000",
//   "browserslist": {
//     "production": [
//       ">0.2%",
//       "not dead",
//       "not op_mini all"
//     ],
//     "development": [
//       "last 1 chrome version",
//       "last 1 firefox version",
//       "last 1 safari version"
//     ]
//   }
// }
// 
