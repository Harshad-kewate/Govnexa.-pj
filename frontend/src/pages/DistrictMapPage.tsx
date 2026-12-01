import React, { useState, useEffect, useMemo } from 'react';
import { apiClient } from '../api/client';
import { DistrictPoint } from '../types';
import { Card } from '../components/common/Card';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { SectionHeader } from '../components/common/SectionHeader';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polygon,
  GeoJSON,
  Popup,
  Tooltip as LeafletTooltip,
  useMap,
} from 'react-leaflet';
import {
  MapPin,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  MP_STATE_OUTLINE_GEOJSON,
  MP_REFERENCE_DISTRICTS,
  buildDistrictZonePolygon,
} from '../data/mpGeoData';

const MP_DEFAULT_CENTER: [number, number] = [23.4733, 77.9479];
const MP_DEFAULT_ZOOM = 6;

const getTooltipDirection = (district: string): 'top' | 'bottom' | 'left' | 'right' => {
  switch (district.toLowerCase()) {
    case 'indore':
      return 'bottom';
    case 'ujjain':
      return 'left';
    case 'dewas':
      return 'right';
    case 'satna':
      return 'left';
    case 'rewa':
      return 'right';
    default:
      return 'top';
  }
};

const getRiskStyle = (riskLevel: string) => {
  switch (riskLevel) {
    case 'Critical':
    case 'High':
      return {
        color: '#E9542F',
        border: '#222222',
        badgeBg: 'bg-[#E9542F] text-white border border-[#222222]',
        label: riskLevel === 'Critical' ? 'Critical Risk' : 'High Risk',
      };
    case 'Medium':
      return {
        color: '#FFD92F',
        border: '#222222',
        badgeBg: 'bg-[#FFD92F] text-[#171717] border border-[#222222]',
        label: 'Medium Risk',
      };
    case 'Low':
      return {
        color: '#F5EBDD',
        border: '#222222',
        badgeBg: 'bg-[#F5EBDD] text-[#171717] border border-[#222222]',
        label: 'Low Risk',
      };
    default:
      return {
        color: '#FFFCF3',
        border: '#222222',
        badgeBg: 'bg-[#FFFCF3] text-[#525252] border border-[#222222]',
        label: 'No data available',
      };
  }
};

const MapViewportController: React.FC<{
  center: [number, number];
  zoom: number;
  resetCounter: number;
}> = ({ center, zoom, resetCounter }) => {
  const map = useMap();

  useEffect(() => {
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    const t2 = setTimeout(() => map.invalidateSize(), 400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [map]);

  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [center, zoom, resetCounter, map]);

  return null;
};

export const DistrictMapPage: React.FC = () => {
  const [districts, setDistricts] = useState<DistrictPoint[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictPoint | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [tileProvider, setTileProvider] = useState<'osm' | 'esri'>('osm');
  const [tileError, setTileError] = useState<boolean>(false);
  const [tileRetryKey, setTileRetryKey] = useState<number>(0);

  const [mapCenter, setMapCenter] = useState<[number, number]>(MP_DEFAULT_CENTER);
  const [zoomLevel, setZoomLevel] = useState<number>(MP_DEFAULT_ZOOM);
  const [resetCounter, setResetCounter] = useState<number>(0);

  const fetchDistrictStats = async () => {
    setIsLoading(true);
    setDataError(null);
    try {
      const res = await apiClient.get<DistrictPoint[]>('/dashboard/districts');
      setDistricts(res.data);
      if (res.data.length > 0 && !selectedDistrict) {
        setSelectedDistrict(res.data[0]);
      }
    } catch (err: any) {
      console.error('Failed to load district map data:', err);
      setDataError(
        err?.response?.data?.detail || 'Could not load district data from the backend API.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDistrictStats();
  }, []);

  const combinedDistricts = useMemo(() => {
    const dbMap = new Map<string, DistrictPoint>();
    for (const d of districts) {
      if (d.lat && d.lng) dbMap.set(d.district.toLowerCase(), d);
    }

    const list: DistrictPoint[] = [...districts.filter((d) => d.lat && d.lng)];
    for (const ref of MP_REFERENCE_DISTRICTS) {
      if (!dbMap.has(ref.district.toLowerCase())) {
        list.push({
          district: ref.district,
          total: 0,
          recurring: 0,
          pending: 0,
          in_progress: 0,
          resolved: 0,
          lat: ref.lat,
          lng: ref.lng,
          recurrence_rate: 0,
          risk_level: 'No Data',
          top_categories: [],
          departments: [],
          has_data: false,
        });
      }
    }

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter((d) => d.district.toLowerCase().includes(q));
  }, [districts, searchQuery]);

  const handleSelectDistrict = (d: DistrictPoint) => {
    setSelectedDistrict(d);
    setMapCenter([d.lat, d.lng]);
    setZoomLevel(7);
    setResetCounter((c) => c + 1);
  };

  const handleResetMap = () => {
    setSearchQuery('');
    setMapCenter(MP_DEFAULT_CENTER);
    setZoomLevel(MP_DEFAULT_ZOOM);
    setResetCounter((c) => c + 1);
  };

  if (isLoading && districts.length === 0) {
    return <LoadingSpinner message="Loading Madhya Pradesh district map..." />;
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="District Map"
        subtitle="Click any district on the Madhya Pradesh map to view grievance counts and risk level"
        icon={MapPin}
        badgeText={`${districts.length} Districts With Data`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[#525252]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search district..."
                aria-label="Search district"
                className="pl-8 pr-3 py-1.5 text-xs border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717] font-medium focus:outline-none focus:ring-2 focus:ring-[#FFD92F] w-44"
              />
            </div>

            <button
              type="button"
              onClick={handleResetMap}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Map
            </button>
          </div>
        }
      />

      {dataError && (
        <div
          role="alert"
          className="bg-[#E9542F]/15 border-2 border-[#E9542F] text-[#171717] px-4 py-3 rounded-xl flex items-center justify-between text-xs"
        >
          <span className="font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#E9542F]" /> {dataError}
          </span>
          <button
            type="button"
            onClick={fetchDistrictStats}
            className="px-3 py-1 rounded-lg bg-[#FFD92F] border-2 border-[#222222] font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Quick District Chips */}
      <div className="flex flex-wrap gap-1.5">
        {districts.map((d) => (
          <button
            key={d.district}
            type="button"
            onClick={() => handleSelectDistrict(d)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold border-2 cursor-pointer transition-all ${
              selectedDistrict?.district === d.district
                ? 'bg-[#FFD92F] text-[#171717] border-[#222222] shadow-[2px_2px_0px_#222222]'
                : 'bg-[#FFFCF3] text-[#171717] border-[#222222] hover:bg-[#F5EBDD]'
            }`}
          >
            {d.district} ({d.total})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Map Box */}
        <div className="lg:col-span-2 bg-[#FFFCF3] rounded-xl border-2 border-[#222222] p-2 shadow-[3px_3px_0px_#222222]">
          {tileError && (
            <div className="mb-2 px-3 py-2 bg-[#E9542F]/15 border-2 border-[#222222] rounded-lg flex items-center justify-between text-xs text-[#171717]">
              <span className="font-semibold">
                External map tiles unavailable. Displaying Madhya Pradesh boundary and live district data.
              </span>
              <button
                type="button"
                onClick={() => {
                  setTileError(false);
                  setTileProvider(tileProvider === 'osm' ? 'esri' : 'osm');
                  setTileRetryKey((k) => k + 1);
                }}
                className="px-2.5 py-1 rounded bg-[#FFD92F] border border-[#222222] font-bold flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Retry Tiles
              </button>
            </div>
          )}

          <div className="relative w-full h-[520px] rounded-xl overflow-hidden border-2 border-[#222222] bg-[#FFF3D6]">
            <MapContainer
              center={mapCenter}
              zoom={zoomLevel}
              scrollWheelZoom={true}
              zoomControl={false}
              style={{ height: '520px', width: '100%' }}
            >
              <MapViewportController
                center={mapCenter}
                zoom={zoomLevel}
                resetCounter={resetCounter}
              />

              <TileLayer
                key={`${tileProvider}-${tileRetryKey}`}
                attribution={
                  tileProvider === 'osm'
                    ? '&copy; OpenStreetMap contributors'
                    : '&copy; Esri, HERE, Garmin, OpenStreetMap contributors'
                }
                url={
                  tileProvider === 'osm'
                    ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
                    : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'
                }
                eventHandlers={{
                  tileerror: () => {
                    if (tileProvider === 'osm') {
                      setTileProvider('esri');
                    } else {
                      setTileError(true);
                    }
                  },
                  load: () => setTileError(false),
                }}
              />

              <GeoJSON
                data={MP_STATE_OUTLINE_GEOJSON}
                style={{
                  color: '#222222',
                  weight: 2,
                  fillColor: '#FFD92F',
                  fillOpacity: 0.14,
                  dashArray: '4, 4',
                }}
              />

              {combinedDistricts.map((d) => {
                const style = getRiskStyle(d.risk_level);
                const isSelected = selectedDistrict?.district === d.district;
                const radius = d.has_data ? Math.max(11, Math.min(24, Math.sqrt(d.total) * 2)) : 6;
                const zone = buildDistrictZonePolygon(d.lat, d.lng, d.has_data ? 0.36 : 0.22);
                const dir = getTooltipDirection(d.district);

                return (
                  <React.Fragment key={d.district}>
                    <Polygon
                      positions={zone}
                      pathOptions={{
                        color: '#222222',
                        weight: isSelected ? 2.5 : 1,
                        fillColor: style.color,
                        fillOpacity: d.has_data ? 0.45 : 0.25,
                      }}
                      eventHandlers={{ click: () => handleSelectDistrict(d) }}
                    />

                    <CircleMarker
                      center={[d.lat, d.lng]}
                      radius={radius}
                      fillColor={style.color}
                      color="#222222"
                      weight={isSelected ? 3 : 1.5}
                      fillOpacity={0.95}
                      eventHandlers={{ click: () => handleSelectDistrict(d) }}
                    >
                      <LeafletTooltip
                        permanent={d.has_data}
                        direction={dir}
                        offset={[0, dir === 'bottom' ? 8 : -6]}
                        opacity={0.96}
                      >
                        <span className="text-[10px] font-bold text-[#171717]">
                          {d.has_data ? `${d.district} (${d.total})` : `${d.district}: No data available`}
                        </span>
                      </LeafletTooltip>

                      <Popup>
                        <div className="text-xs p-0.5 min-w-[140px]">
                          <strong className="text-sm text-[#171717] block">{d.district}</strong>
                          {d.has_data ? (
                            <div className="mt-1 space-y-0.5 text-[11px] text-[#171717]">
                              <div>Total Grievances: <strong>{d.total}</strong></div>
                              <div>Recurring Grievances: <strong>{d.recurring}</strong></div>
                              <div>Pending Grievances: <strong>{d.pending}</strong></div>
                              <div>Risk Level: <strong>{style.label}</strong></div>
                            </div>
                          ) : (
                            <div className="mt-1 text-[11px] text-[#525252]">No data available</div>
                          )}
                        </div>
                      </Popup>
                    </CircleMarker>
                  </React.Fragment>
                );
              })}
            </MapContainer>

            {/* Zoom Controls */}
            <div className="absolute top-3 right-3 z-20 flex flex-col gap-1 bg-[#FFFCF3] p-1 rounded-xl border-2 border-[#222222] shadow-[2px_2px_0px_#222222]">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(11, z + 1))}
                aria-label="Zoom in"
                className="p-1.5 rounded-lg text-[#171717] hover:bg-[#FFD92F] cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(5, z - 1))}
                aria-label="Zoom out"
                className="p-1.5 rounded-lg text-[#171717] hover:bg-[#FFD92F] cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetMap}
                aria-label="Reset map"
                className="p-1.5 rounded-lg text-[#171717] hover:bg-[#FFD92F] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Simple Legend */}
            <div className="absolute bottom-3 left-3 z-20 bg-[#FFFCF3] px-3 py-2 rounded-xl border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-[11px] flex flex-wrap items-center gap-3 font-bold text-[#171717]">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#E9542F] border border-[#222222]" /> High / Critical
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#FFD92F] border border-[#222222]" /> Medium
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#F5EBDD] border border-[#222222]" /> Low
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#FFFCF3] border border-[#222222]" /> No data available
              </span>
            </div>
          </div>
        </div>

        {/* Simple District Information Panel */}
        <Card
          title={selectedDistrict ? selectedDistrict.district : 'Select a District'}
          subtitle="District details"
        >
          {!selectedDistrict ? (
            <div className="py-10 text-center text-xs text-[#525252]">
              Click any district marker on the map to see details.
            </div>
          ) : !selectedDistrict.has_data ? (
            <div className="py-10 text-center space-y-2">
              <div className="inline-block px-3 py-1 rounded-full bg-[#F5EBDD] border border-[#222222] text-xs font-bold text-[#171717]">
                No data available
              </div>
              <p className="text-xs text-[#525252]">
                No grievance records have been uploaded for {selectedDistrict.district} yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-lg bg-[#FFF3D6] border-2 border-[#222222]">
                  <span className="text-[11px] text-[#525252] font-semibold block">Total Grievances</span>
                  <span className="text-xl font-black text-[#171717]">
                    {selectedDistrict.total}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#E9542F]/15 border-2 border-[#222222]">
                  <span className="text-[11px] text-[#525252] font-semibold block">Recurring Grievances</span>
                  <span className="text-xl font-black text-[#E9542F]">
                    {selectedDistrict.recurring}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#FFFCF3] border-2 border-[#222222]">
                  <span className="text-[11px] text-[#525252] font-semibold block">Pending Grievances</span>
                  <span className="text-xl font-black text-[#171717]">
                    {selectedDistrict.pending}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#FFFCF3] border-2 border-[#222222]">
                  <span className="text-[11px] text-[#525252] font-semibold block">Risk Level</span>
                  <span
                    className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      getRiskStyle(selectedDistrict.risk_level).badgeBg
                    }`}
                  >
                    {getRiskStyle(selectedDistrict.risk_level).label}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t-2 border-[#222222] flex flex-col gap-2">
                <Link
                  to={`/grievances?district=${encodeURIComponent(selectedDistrict.district)}`}
                  className="w-full py-2 px-3 rounded-lg bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-[#171717] font-bold text-center"
                >
                  View District Grievances
                </Link>
                <Link
                  to={`/recommendations?district=${encodeURIComponent(selectedDistrict.district)}`}
                  className="w-full py-2 px-3 rounded-lg bg-[#F5EBDD] hover:bg-[#FFF3D6] border-2 border-[#222222] text-[#171717] font-bold text-center"
                >
                  View Recommendations
                </Link>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
