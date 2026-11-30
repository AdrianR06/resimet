import { useParams } from 'react-router-dom';
import PlaceholderPage from '../components/PlaceholderPage';

export default function DetalleResidencia() {
  const { id } = useParams();

  return (
    <PlaceholderPage
      badge={`Unidad #${id}`}
      title="Ficha de detalle de la residencia"
      description="Aquí se mostrará la galería de fotos, los servicios del inmueble, las comodidades de la unidad, condiciones, mapa y botones de consulta/favoritos."
      actionTo="/catalogo"
      actionLabel="Volver al catálogo"
    />
  );
}
