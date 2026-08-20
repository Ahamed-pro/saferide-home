import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

const ICON_BASE = 'https://unpkg.com/leaflet@1.9.4/dist/images';
const carIcon = L.icon({ iconUrl: `${ICON_BASE}/marker-icon-2x.png`, shadowUrl: `${ICON_BASE}/marker-shadow.png`, iconSize: [25, 41], iconAnchor: [12, 41] });


export default function LiveTrackerMap({ lat, lng }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (mapRef.current || !containerRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: false }).setView([lat, lng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors', maxZoom: 19,
    }).addTo(map);
    markerRef.current = L.marker([lat, lng], { icon: carIcon }).addTo(map);
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };

  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([lat, lng]);
    mapRef.current.panTo([lat, lng]);
  }, [lat, lng]);

  return <div ref={containerRef} className="map-container-sm" />;
}