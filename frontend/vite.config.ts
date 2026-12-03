import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    // Relative asset paths work at a domain root or under a repository path.
    base: './',
    plugins: [react()],
    resolve: {
        alias: { '@': path.resolve(__dirname, '.') },
    },
});
