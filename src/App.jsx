import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import Inicio from './pages/Inicio';
import QuienesSomos from './pages/QuienesSomos';
import Recomendaciones from './pages/Recomendaciones';
import Catalogo from './pages/Catalogo';
import DetalleResidencia from './pages/DetalleResidencia';
import Documentos from './pages/Documentos';
import Formularios from './pages/Formularios';
import Contacto from './pages/Contacto';
import Guia from './pages/Guia';
import Acceso from './pages/Acceso';
import Cuenta from './pages/Cuenta';
import Admin from './pages/Admin';
import NoEncontrado from './pages/NoEncontrado';

// Guía visual del tema: solo existe en desarrollo (npm run dev).
// En el build de producción import.meta.env.DEV es false y Vite elimina este código.
const Estilos = import.meta.env.DEV ? lazy(() => import('./pages/Estilos')) : null;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            {/* Rutas públicas */}
            <Route index element={<Inicio />} />
            <Route path="quienes-somos" element={<QuienesSomos />} />
            <Route path="recomendaciones" element={<Recomendaciones />} />
            <Route path="catalogo" element={<Catalogo />} />
            <Route path="catalogo/:id" element={<DetalleResidencia />} />
            <Route path="documentos" element={<Documentos />} />
            <Route path="formularios" element={<Formularios />} />
            <Route path="contacto" element={<Contacto />} />
            <Route path="guia" element={<Guia />} />

            {/* Acceso y rutas privadas */}
            <Route path="acceso" element={<Acceso />} />
            <Route path="cuenta" element={<Cuenta />} />
            <Route path="admin" element={<Admin />} />

            {Estilos && (
              <Route
                path="estilos"
                element={
                  <Suspense fallback={null}>
                    <Estilos />
                  </Suspense>
                }
              />
            )}

            {/* Fallback 404 */}
            <Route path="*" element={<NoEncontrado />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
