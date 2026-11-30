import PlaceholderPage from '../components/PlaceholderPage';

export default function NoEncontrado() {
  return (
    <PlaceholderPage
      badge="Error 404"
      title="Página no encontrada"
      description="La dirección que buscas no existe o fue movida."
      actionTo="/"
      actionLabel="Ir al inicio"
    />
  );
}
