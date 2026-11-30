import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Configuración de Vite: habilita JSX/Fast Refresh de React y el motor oficial de Tailwind CSS v4.
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
