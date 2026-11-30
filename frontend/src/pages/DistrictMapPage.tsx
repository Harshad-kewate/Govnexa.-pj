import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { MapPin, Repeat, Layers, ArrowRight, Shield, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';

interface DistrictPoint {
  district: string;
  total: number;
  recurring: number;
  lat: number;
  lng: number;
  recurrence_rate: number;
}

// Map recentering component
const MapController: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
};

export const DistrictMapPage: React.FC = () => {
  const [districts, setDistricts] = useState<DistrictPoint[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictPoint | null>(null);
  const [districtClusters, setDistrictClusters] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [mapCenter, setMapCenter] = useState<[number, number]>([23.2599, 77.4126]); // Bhopal
  const [zoomLevel, setZoomLevel] = useState<number>(7);

  useEffect(() => {
    const fetchMapData = async () => {
      try {
        const res = await apiClient.get('/dashboard/districts');
        setDistricts(res.data);
        if (res.data.length > 0) {
          setSelectedDistrict(res.data[0]);
        }
      } catch (err) {
        console.error('Failed to load district data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMapData();
  }, []);

  // Fetch clusters for selected district
  useEffect(() => {
    if (!selectedDistrict) return;
    apiClient.get(`/analysis/clusters?district=${selectedDistrict.district}`).then((res) => {
      setDistrictClusters(res.data);
    });
  }, [selectedDistrict]);

  const handleSelectDistrict = (d: DistrictPoint) => {
    setSelectedDistrict(d);
    setMapCenter([d.lat, d.lng]);
    setZoomLevel(9);
  };

  if (isLoading) {
    return <LoadingSpinner message="Rendering Madhya Pradesh spatial grievance coordinates..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E5E7F0]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#17243A] tracking-tight">
              Madhya Pradesh District Intelligence Map
            </h1>
            <span className="bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#4568F5]" /> OpenStreetMap & Leaflet
            </span>
          </div>
          <p className="text-xs text-[#7B8798] mt-0.5">
            Spatial distribution, recurrence hotspots, and ward concentrations across 12 major MP districts
          </p>
        </div>

        <div className="text-xs text-[#7B8798]">
          <span className="font-bold text-[#17243A]">{districts.length}</span> Districts mapped
        </div>
      </div>

      {/* Main Map + Side Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map Container */}
        <Card className="p-2! lg:col-span-2 overflow-hidden h-[540px] flex flex-col">
          <div className="h-full w-full rounded-xl overflow-hidden relative">
            <MapContainer
              center={mapCenter}
              zoom={zoomLevel}
              scrollWheelZoom={true}
              className="h-full w-full"
            >
              <MapController center={mapCenter} zoom={zoomLevel} />
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {districts.map((d) => {
                // Circle radius based on total complaints
                const radius = Math.max(12, Math.min(32, Math.sqrt(d.total) * 2.2));
                // Circle color based on recurrence rate
                const color = d.recurrence_rate > 85 ? '#F06449' : d.recurrence_rate > 70 ? '#F59E0B' : '#13B8A6';

                return (
                  <CircleMarker
                    key={d.district}
                    center={[d.lat, d.lng]}
                    radius={radius}
                    fillColor={color}
                    color="#FFFFFF"
                    weight={2}
                    opacity={1}
                    fillOpacity={0.75}
                    eventHandlers={{
                      click: () => handleSelectDistrict(d),
                    }}
                  >
                    <Popup>
                      <div className="text-xs p-1">
                        <div className="font-extrabold text-[#17243A] text-sm mb-1">{d.district}</div>
                        <div className="space-y-0.5 text-[11px]">
                          <div>Total Filings: <strong>{d.total}</strong></div>
                          <div>Recurring: <strong className="text-[#F06449]">{d.recurring}</strong> ({d.recurrence_rate}%)</div>
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>

            {/* Map Legend Floating Box */}
            <div className="absolute bottom-4 right-4 z-20 bg-white/95 backdrop-blur-xs p-3 rounded-xl border border-[#E5E7F0] shadow-md text-xs space-y-1.5">
              <span className="font-bold text-[10px] text-[#7B8798] uppercase tracking-wider block">
                Recurrence Severity
              </span>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="w-3 h-3 rounded-full bg-[#F06449]" />
                <span>High (&gt;85% Recurrence)</span>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="w-3 h-3 rounded-full bg-[#F59E0B]" />
                <span>Medium (70% - 85%)</span>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="w-3 h-3 rounded-full bg-[#13B8A6]" />
                <span>Standard (&lt;70%)</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Selected District Inspection Panel */}
        <div className="space-y-4">
          {selectedDistrict ? (
            <Card
              title={`${selectedDistrict.district} Intelligence Dossier`}
              subtitle="Aggregated spatial and recurrence indicators"
            >
              <div className="space-y-4">
                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-[#E5E7F0] text-xs">
                  <div>
                    <span className="text-[10px] text-[#7B8798] uppercase font-bold">Total Filings</span>
                    <div className="text-xl font-black text-[#17243A]">{selectedDistrict.total}</div>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#7B8798] uppercase font-bold">Recurring Filings</span>
                    <div className="text-xl font-black text-[#F06449]">{selectedDistrict.recurring}</div>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-[#E5E7F0]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-[#7B8798] uppercase font-bold">Recurrence Rate</span>
                      <span className="font-extrabold text-[#F06449] text-sm">
                        {selectedDistrict.recurrence_rate}%
                      </span>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full bg-[#E5E7F0] h-2 rounded-full overflow-hidden mt-1">
                      <div
                        className="bg-[#F06449] h-full rounded-full"
                        style={{ width: `${selectedDistrict.recurrence_rate}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Detected Recurring Clusters in District */}
                <div>
                  <div className="flex items-center justify-between mb-2 text-xs">
                    <span className="font-bold text-[#17243A] flex items-center gap-1">
                      <Repeat className="w-3.5 h-3.5 text-[#F06449]" /> Recurring Clusters ({districtClusters.length})
                    </span>
                    <Link
                      to={`/grievances?district=${selectedDistrict.district}`}
                      className="text-[#4568F5] font-bold hover:underline"
                    >
                      View Filings →
                    </Link>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {districtClusters.map((c) => (
                      <div
                        key={c.id}
                        className="p-2.5 bg-[#F8FAFC] border border-[#E5E7F0] rounded-lg text-xs"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-[#3730A3] truncate pr-2">{c.cluster_name}</span>
                          <span className="text-[10px] font-bold text-[#F06449] bg-[#FEF2F2] px-1.5 py-0.2 rounded">
                            {c.complaint_count}x
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748B] line-clamp-2">{c.possible_root_cause}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action button */}
                <Link
                  to={`/recommendations?district=${selectedDistrict.district}`}
                  className="w-full bg-[#3730A3] hover:bg-[#2E2888] text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                >
                  View District Recommendations <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </Card>
          ) : (
            <Card className="text-center py-12 text-xs text-[#7B8798]">
              Click a district pin on the map to load intelligence dossier.
            </Card>
          )}

          {/* Quick Select District list */}
          <Card title="Quick District Selector" className="p-3!">
            <div className="flex flex-wrap gap-1.5">
              {districts.map((d) => (
                <button
                  key={d.district}
                  onClick={() => handleSelectDistrict(d)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                    selectedDistrict?.district === d.district
                      ? 'bg-[#3730A3] text-white border-[#3730A3]'
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E5E7F0] hover:bg-white'
                  }`}
                >
                  {d.district} ({d.total})
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
