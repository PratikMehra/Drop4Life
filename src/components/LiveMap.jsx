import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

function LiveMap({ hospitalCoords, volunteerCoords, hospitalName = 'Hospital', volunteerName = 'Volunteer' }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const hospitalMarkerRef = useRef(null);
  const volunteerMarkerRef = useRef(null);
  const routeLineRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const hLat = hospitalCoords?.lat || 23.2067;
    const hLng = hospitalCoords?.lng || 77.4590;

    const map = L.map(mapContainerRef.current, {
      center: [hLat, hLng],
      zoom: 13,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const hLat = hospitalCoords?.lat || 23.2067;
    const hLng = hospitalCoords?.lng || 77.4590;
    const vLat = volunteerCoords?.lat || 23.2295;
    const vLng = volunteerCoords?.lng || 77.4385;

    const hospitalIcon = L.divIcon({
      className: 'custom-map-pin',
      html: `<div style="display:flex;flex-direction:column;align-items:center;">
        <div style="background:#dc2626;color:#fff;font-size:10px;font-weight:800;padding:3px 7px;border-radius:8px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.3);">${hospitalName}</div>
        <div style="width:14px;height:14px;background:#dc2626;border:3px solid #fff;border-radius:50%;margin-top:3px;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>
      </div>`,
      iconSize: [120, 40],
      iconAnchor: [60, 34],
    });

    const volunteerIcon = L.divIcon({
      className: 'custom-map-pin',
      html: `<div style="display:flex;flex-direction:column;align-items:center;">
        <div style="background:#2563eb;color:#fff;font-size:10px;font-weight:800;padding:3px 7px;border-radius:8px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.3);">${volunteerName}</div>
        <div style="width:16px;height:16px;background:#2563eb;border:3px solid #fff;border-radius:50%;margin-top:3px;box-shadow:0 0 0 6px rgba(37,99,235,0.25);"></div>
      </div>`,
      iconSize: [120, 40],
      iconAnchor: [60, 34],
    });

    if (hospitalMarkerRef.current) {
      hospitalMarkerRef.current.setLatLng([hLat, hLng]).setIcon(hospitalIcon);
    } else {
      hospitalMarkerRef.current = L.marker([hLat, hLng], { icon: hospitalIcon }).addTo(map);
    }

    if (volunteerMarkerRef.current) {
      volunteerMarkerRef.current.setLatLng([vLat, vLng]).setIcon(volunteerIcon);
    } else {
      volunteerMarkerRef.current = L.marker([vLat, vLng], { icon: volunteerIcon }).addTo(map);
    }

    // Real road route fetch via OSRM (fallback: dashed direct route)
    const drawRoute = async () => {
      let points = [
        [vLat, vLng],
        [hLat, hLng],
      ];
      try {
        const res = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${vLng},${vLat};${hLng},${hLat}?overview=full&geometries=geojson`
        );
        const data = await res.json();
        if (data?.routes?.[0]?.geometry?.coordinates) {
          points = data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        }
      } catch {
        // Offline / OSRM timeout fallback
      }

      if (routeLineRef.current) {
        routeLineRef.current.setLatLngs(points);
      } else {
        routeLineRef.current = L.polyline(points, {
          color: '#2563eb',
          weight: 4,
          opacity: 0.85,
          dashArray: '8, 6',
        }).addTo(map);
      }

      const bounds = L.latLngBounds([
        [hLat, hLng],
        [vLat, vLng],
      ]);
      map.fitBounds(bounds, { padding: [55, 55], maxZoom: 15 });
    };

    drawRoute();
  }, [hospitalCoords?.lat, hospitalCoords?.lng, volunteerCoords?.lat, volunteerCoords?.lng, hospitalName, volunteerName]);

  return <div ref={mapContainerRef} className="w-full h-full z-0" />;
}

export default LiveMap;