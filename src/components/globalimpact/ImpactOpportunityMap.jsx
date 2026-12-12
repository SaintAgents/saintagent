import React from 'react';
import { CircleMarker, GeoJSON, MapContainer, Tooltip } from 'react-leaflet';
import worldLand from '@/components/globalimpact/worldLand.json';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import 'leaflet/dist/leaflet.css';

function coordinates(value) {
  if (typeof value !== 'string' || !/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(value)) return null;
  const [lat,lng] = value.split(',').map(Number);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat,lng] : null;
}

export default function ImpactOpportunityMap({ rows, select, selected, demo, recordLabel = 'opportunities' }) {
  const names = [...new Set(rows.map(row => row.region?.trim()).filter(Boolean))].sort();
  const locations = useQuery({ queryKey:['impact-map-regions',names], enabled:!demo && !!names.length, queryFn:() => base44.entities.Region.filter({ name:{ $in:names } }, 'name', names.length) });
  const regionMap = new Map((locations.data || []).map(region => [region.name, coordinates(region.coordinates)]));
  const markers = new Map();
  rows.forEach(row => { const point = demo ? row.demoPoint : regionMap.get(row.region?.trim()); if (point) { const key = point.join(','); const group = markers.get(key) || { point, rows:[] }; group.rows.push(row); markers.set(key,group); } });
  const center = markers.size === 1 ? markers.values().next().value.point : demo ? [38,-105] : [20,0];
  const zoom = markers.size === 1 ? 5 : demo ? 5 : 2;
  return <div className="space-y-2">
    <MapContainer key={center.join(',')} center={center} zoom={zoom} scrollWheelZoom={false} className="impact-map">
      <GeoJSON data={worldLand} interactive={false} attribution='<a href="https://www.naturalearthdata.com/">Natural Earth</a>' pathOptions={{ color: 'hsl(var(--impact-ink, var(--foreground)))', opacity: 0.55, weight: 1, fillColor: 'hsl(var(--impact-ink, var(--foreground)))', fillOpacity: 0.2 }} />
      {[...markers.entries()].map(([key,group]) => <CircleMarker key={key} center={group.point} radius={9} pathOptions={{color:'#0369a1',fillOpacity:0.9}} eventHandlers={{ click:() => select(group.rows[0].id) }}><Tooltip>{group.rows[0].region} · {group.rows.length} {group.rows.length === 1 ? recordLabel.slice(0, -1).replace(/ie$/, 'y') : recordLabel}</Tooltip></CircleMarker>)}
    </MapContainer>
    <p className="impact-muted text-xs">{locations.isFetching ? 'Looking up regions…' : locations.isError ? 'Map locations could not be loaded.' : markers.size ? 'Pins mark known regions, not exact sites.' : `No ${recordLabel} on this page have a mapped region.`}</p>
    <ul className="grid gap-1">{rows.map(row => <li key={row.id}><button type="button" aria-pressed={selected === row.id} className="impact-text-link text-left text-sm" onClick={() => select(row.id)}>{row.title} · {row.region || 'No region listed'}</button></li>)}</ul>
  </div>;
}