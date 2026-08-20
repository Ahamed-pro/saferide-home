import React, { useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';


const ICON_BASE = 'https://unpkg.com/leaflet@1.9.4/dist/images';
const pickupIcon = L.icon({ iconUrl: `${ICON_BASE}/marker-icon-2x.png`, shadowUrl: `${ICON_BASE}/marker-shadow.png`, iconSize: [25, 41], iconAnchor: [12, 41] });
const dropIcon = L.icon({ iconUrl: `${ICON_BASE}/marker-icon-2x.png`, shadowUrl: `${ICON_BASE}/marker-shadow.png`, iconSize: [25, 41], iconAnchor: [12, 41], className: 'sr-drop-marker' });

const COLOMBO_CENTER = [6.9271, 79.8612];


async function fetchRouteGeometry(pickup, drop) {
  const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${drop.lng},${drop.lat}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('route lookup failed');
  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes?.length) throw new Error('no route found');
  return data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
}


export default function RideMap({ pickup, drop, activeField, onPick }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const pickupMarkerRef = useRef(null);
  const dropMarkerRef = useRef(null);
  const routeLineRef = useRef(null);
  const activeFieldRef = useRef(activeField);

  useEffect(() => { activeFieldRef.current = activeField; }, [activeField]);

  const handleDrag = useCallback((field) => (e) => {
    const { lat, lng } = e.target.getLatLng();
    onPick(field, lat, lng);
  }, [onPick]);

  useEffect(() => {
    if (mapRef.current) return;
    const map = L.map(containerRef.current).setView(COLOMBO_CENTER, 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    map.on('click', (e) => onPick(activeFieldRef.current, e.latlng.lat, e.latlng.lng));
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };

  }, []);

  useEffect(() => {
    if (!mapRef.current || !pickup?.lat || !pickup?.lng) return;
    const pos = [pickup.lat, pickup.lng];
    if (pickupMarkerRef.current) {
      pickupMarkerRef.current.setLatLng(pos);
    } else {
      pickupMarkerRef.current = L.marker(pos, { draggable: true, icon: pickupIcon })
        .addTo(mapRef.current)
        .bindTooltip('Pickup')
        .on('dragend', handleDrag('pickup'));
    }
  }, [pickup?.lat, pickup?.lng, handleDrag]);

  useEffect(() => {
    if (!mapRef.current || !drop?.lat || !drop?.lng) return;
    const pos = [drop.lat, drop.lng];
    if (dropMarkerRef.current) {
      dropMarkerRef.current.setLatLng(pos);
    } else {
      dropMarkerRef.current = L.marker(pos, { draggable: true, icon: dropIcon })
        .addTo(mapRef.current)
        .bindTooltip('Drop-off')
        .on('dragend', handleDrag('drop'));
    }
  }, [drop?.lat, drop?.lng, handleDrag]);


  useEffect(() => {
    if (!mapRef.current || !pickup?.lat || !drop?.lat) return;
    let cancelled = false;

    fetchRouteGeometry(pickup, drop)
      .then((latlngs) => {
        if (cancelled || !mapRef.current) return;
        if (routeLineRef.current) mapRef.current.removeLayer(routeLineRef.current);
        routeLineRef.current = L.polyline(latlngs, { color: '#f0a63a', weight: 4, opacity: 0.85 }).addTo(mapRef.current);
        mapRef.current.fitBounds(routeLineRef.current.getBounds(), { padding: [40, 40] });
      })
      .catch(() => {
        if (!mapRef.current) return;
        const bounds = L.latLngBounds([[pickup.lat, pickup.lng], [drop.lat, drop.lng]]);
        mapRef.current.fitBounds(bounds, { padding: [40, 40] });
      });

    return () => { cancelled = true; };
  }, [pickup?.lat, pickup?.lng, drop?.lat, drop?.lng]);

  return <div ref={containerRef} className="map-container" />;
}