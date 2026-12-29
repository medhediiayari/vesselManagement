'use client';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { feature } from 'topojson-client';
import atlas from 'world-atlas/countries-50m.json';
import { Button } from '@/components/ui/button';
import { isAis, utc, type PositionReport, type TrackedVessel } from './tracking';
import places from './places.json';

const countries = feature(atlas, atlas.objects.countries);

function coordinates(report: PositionReport): L.LatLngTuple {
  return [Number(report.latitude), Number(report.longitude)];
}

function showFleet(map: L.Map, fleet: TrackedVessel[]) {
  const bounds = L.latLngBounds(fleet.flatMap((v) => v.positions.slice(0, 1).map(coordinates)));
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [42, 42], maxZoom: 6, animate: false });
  else map.setView([37, 15], 4);
}

function addLabels(map: L.Map) {
  const labels = L.layerGroup().addTo(map);
  const redraw = () => {
    labels.clearLayers();
    const size = map.getSize();
    const used = [L.bounds([0, 0], [50, 85]), L.bounds([size.x - 180, size.y - 23], size)];
    const bounds = map.getBounds();
    const zoom = map.getZoom();
    for (const kind of ['countries', 'ports', 'cities'] as const) {
      for (const [name, lat, lon, minZoom] of places[kind]) {
        if (Number(minZoom) > zoom) break;
        const point = L.latLng(Number(lat), Number(lon));
        if (!bounds.contains(point)) continue;
        const center = map.latLngToContainerPoint(point);
        const halfWidth = String(name).length * 4 + 12;
        if (center.x < halfWidth || center.x > size.x - halfWidth || center.y < 12 || center.y > size.y - 12) continue;
        const box = L.bounds(center.subtract([halfWidth, 11]), center.add([halfWidth, 11]));
        if (used.some((b) => b.intersects(box))) continue;
        used.push(box);
        const label = document.createElement('span');
        label.textContent = kind === 'ports' ? `⚓\uFE0E ${name}` : kind === 'cities' ? `• ${name}` : String(name);
        label.className = kind === 'countries' ? 'text-xs font-semibold uppercase tracking-wider text-ink-muted'
          : kind === 'ports' ? 'text-xs font-semibold text-action-700' : 'text-xs text-navy';
        label.style.textShadow = '0 0 3px white, 0 0 5px white';
        const icon = L.divIcon({ html: label, className: 'pointer-events-none whitespace-nowrap text-center', iconSize: [halfWidth * 2, 20] });
        L.marker(point, { icon, interactive: false, keyboard: false }).addTo(labels);
      }
    }
  };
  map.on('moveend', redraw);
}

interface MapProps {
  fleet: TrackedVessel[];
  vessel: TrackedVessel;
  report?: PositionReport;
  onVessel: (id: string) => void;
  onReport: (id: string) => void;
}

export default function FleetMap({ fleet, vessel, report, onVessel, onReport }: MapProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const node = container.current!;
    const map = L.map(node, {
      crs: L.CRS.EPSG4326, minZoom: 1, maxZoom: 9,
      maxBounds: [[-90, -180], [90, 180]], scrollWheelZoom: false,
      zoomControl: false, preferCanvas: true,
    });
    mapRef.current = map;
    L.control.zoom({ zoomInTitle: 'Zoom avant', zoomOutTitle: 'Zoom arrière' }).addTo(map);
    L.geoJSON(countries, {
      attribution: 'Natural Earth',
      style: { color: '#9cb8b9', weight: 0.8, fillColor: '#f6f6ee', fillOpacity: 1 },
      interactive: false,
    }).addTo(map);
    addLabels(map);
    const resize = new ResizeObserver(() => map.invalidateSize());
    resize.observe(node);
    return () => {
      resize.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current!;
    const markers = L.layerGroup().addTo(map);
    for (const ship of fleet) {
      const points = ship.id === vessel.id ? ship.positions : ship.positions.slice(0, 1);
      for (const point of points.slice().reverse()) {
        const latest = point === ship.positions[0];
        const selected = point === report;
        const label = document.createElement('span');
        label.textContent = `${ship.name} · ${isAis(point) ? 'AIS' : 'Noon'} · ${utc(point.reportDateUtc)}`;
        const marker = L.circleMarker(coordinates(point), {
          radius: selected ? 9 : latest ? 7 : 5, color: 'white', weight: 2,
          fillColor: latest ? '#176A79' : '#2F5F7B', fillOpacity: 1,
        }).addTo(markers);
        marker.bindTooltip(label, { permanent: selected, direction: 'top', offset: [0, -10] });
        marker.on('click', () => latest ? onVessel(ship.id) : onReport(point.id));
      }
    }
    if (report) map.setView(coordinates(report), 6, { animate: false });
    else showFleet(map, fleet);
    return () => { markers.remove(); };
  }, [fleet, vessel, report, onVessel, onReport]);

  return (
    <div className="relative isolate">
      <div ref={container} role="region" aria-label="Carte des positions déclarées" className="z-0 h-[320px] sm:h-[480px]" style={{ background: '#c6e3ec' }} />
      {fleet.some((v) => v.positions.length) ? (
        <Button className="absolute right-3 top-3 shadow-panel" variant="secondary" size="sm" onClick={() => showFleet(mapRef.current!, fleet)}>
          Vue flotte
        </Button>
      ) : (
        <p className="pointer-events-none absolute inset-x-4 bottom-8 mx-auto w-fit rounded-lg bg-white/95 px-4 py-2 text-center text-sm font-medium text-navy shadow-raised">
          Aucun relevé disponible pour cette sélection
        </p>
      )}
    </div>
  );
}
