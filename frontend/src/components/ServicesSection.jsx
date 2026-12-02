import React, { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import { getServiceVisual } from '../utils/serviceVisuals';

export default function ServicesSection({ onBook }) {
  const [services, setServices] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/services')
      .then(response => setServices(response.data.data || []))
      .catch(err => setError(getErrorMessage(err, 'No se pudieron cargar los tratamientos.')));
  }, []);

  const featuredServices = services.filter(service => /ceja|labio|ojos|l[ií]nea|capilar|remoci[oó]n|l[aá]ser/i.test(service.nombre || ''));

  return (
    <section className="services-section" id="servicios">
      <div className="section-heading centered">
        <p className="eyebrow">BELLEZA · PRECISIÓN · ARMONÍA</p>
        <h2 className="gold-gradient-text">Tratamientos exclusivos</h2>
        <p className="muted">Técnicas especializadas para realzar tu belleza natural.</p>
      </div>

      {error && <p className="alert error">{error}</p>}
      {!services.length && !error && <p className="empty-state">Cargando tratamientos…</p>}
      {!!services.length && !featuredServices.length && <p className="empty-state">No hay tratamientos destacados disponibles en este momento.</p>}

      <div className="service-grid">
        {featuredServices.map((service, index) => {
          const visual = getServiceVisual(service, index);
          return (
            <article className="service-card" key={service.id}>
              <div className={`service-image service-image-${visual.fallback}`}>
                <img
                  src={visual.image}
                  alt={service.nombre}
                  loading="lazy"
                  onError={event => { event.currentTarget.style.display = 'none'; }}
                />
                <span className="service-tag">{visual.label}</span>
              </div>
              <div className="service-content">
                <p className="service-duration">{Number(service.duracion_minutos || 0)} MINUTOS</p>
                <h3>{service.nombre}</h3>
                <p className="service-description">{service.descripcion || 'Un tratamiento personalizado realizado por profesionales.'}</p>
                <blockquote>{visual.quote}</blockquote>
                <div className="service-footer">
                  <div>
                    <span className="muted price-caption">Desde</span>
                    <strong>{Number(service.precio).toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })}</strong>
                  </div>
                  <button type="button" className="btn-primary btn-book" onClick={() => onBook?.(service.id)}>
                    Reservar
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
