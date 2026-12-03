import { useEffect, useMemo, useRef, useState } from "react";
import { HeatmapLayer } from "@deck.gl/aggregation-layers";
import { Deck, MapView as DeckMapView } from "@deck.gl/core";
import { ScatterplotLayer } from "@deck.gl/layers";
import { Map as MapLibreMap, NavigationControl, setWorkerUrl } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { DemoRecord } from "../data/demo-data";

export interface MapLayers {
  users: boolean;
  requests: boolean;
  collections: boolean;
  facilities: boolean;
}

interface MapViewProps {
  records: DemoRecord[];
  layers: MapLayers;
  selectedRecordId?: string;
  focusRecord?: DemoRecord;
  onSelect: (record: DemoRecord) => void;
}

const mapStyle =
  import.meta.env.VITE_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/dark";

setWorkerUrl(maplibreWorkerUrl);

function getMapViewState(map: MapLibreMap) {
  const center = map.getCenter();
  return {
    longitude: center.lng,
    latitude: center.lat,
    zoom: map.getZoom(),
    bearing: map.getBearing(),
    pitch: map.getPitch(),
  };
}

function statusColor(status: DemoRecord["status"]): [number, number, number, number] {
  if (status === "pending") return [245, 184, 91, 230];
  if (status === "picked_up") return [118, 206, 164, 235];
  if (status === "in_progress") return [105, 177, 235, 230];
  return [202, 202, 179, 220];
}

export function MapView({ records, layers, selectedRecordId, focusRecord, onSelect }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const deckContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const deckRef = useRef<Deck<DeckMapView> | null>(null);
  const onSelectRef = useRef(onSelect);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    if (!containerRef.current) return;

    try {
      const map = new MapLibreMap({
        container: containerRef.current,
        style: mapStyle,
        center: [-0.19, 5.58],
        zoom: 11,
        minZoom: 9,
        maxZoom: 17,
      });
      map.addControl(new NavigationControl({ showCompass: false }), "top-right");
      const deck = new Deck({
        parent: deckContainerRef.current ?? undefined,
        views: new DeckMapView({ repeat: false }),
        initialViewState: getMapViewState(map),
        controller: false,
        layers: [],
        style: { position: "absolute", inset: "0", pointerEvents: "none" },
      });
      map.on("move", () => deck.setProps({ viewState: getMapViewState(map) }));
      map.on("click", (event) => {
        const picked = deck.pickObject({ x: event.point.x, y: event.point.y, radius: 12 });
        if (picked?.object) onSelectRef.current(picked.object as DemoRecord);
      });
      map.on("load", () => setIsReady(true));
      map.on("error", (event) => {
        if (!map.isStyleLoaded()) {
          setMapError(event.error.message || "The map style could not be loaded.");
        }
      });
      mapRef.current = map;
      deckRef.current = deck;
    } catch (error) {
      setMapError(error instanceof Error ? error.message : "The map could not be initialized.");
    }

    return () => {
      deckRef.current?.finalize();
      deckRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  const deckLayers = useMemo(() => {
    const visibleUsers = records.filter((item) => item.recordType === "user_aggregate");
    const visibleRequests = records.filter((item) => item.recordType === "pickup_request");
    const visibleCollections = records.filter(
      (item) => item.recordType === "pickup_activity" || item.recordType === "dropoff_activity",
    );
    const visibleFacilities = records.filter((item) => item.recordType === "facility");
    return [
      ...(layers.users
        ? [
            new HeatmapLayer<DemoRecord>({
              id: "user-density",
              data: visibleUsers,
              getPosition: (item) => [item.location.longitude, item.location.latitude],
              getWeight: (item) => item.quantity?.value ?? 1,
              radiusPixels: 56,
              intensity: 1.15,
              threshold: 0.04,
              colorRange: [
                [42, 75, 58, 0],
                [61, 122, 82, 105],
                [100, 177, 114, 165],
                [168, 225, 148, 220],
              ],
              pickable: false,
            }),
            new ScatterplotLayer<DemoRecord>({
              id: "user-cluster-pick",
              data: visibleUsers,
              getPosition: (item) => [item.location.longitude, item.location.latitude],
              getRadius: 160,
              radiusUnits: "meters",
              getFillColor: [0, 0, 0, 0],
              getLineColor: [0, 0, 0, 0],
              lineWidthMinPixels: 0,
              pickable: true,
            }),
          ]
        : []),
      ...(layers.requests
        ? [
            new ScatterplotLayer<DemoRecord>({
              id: "pickup-requests",
              data: visibleRequests,
              getPosition: (item) => [item.location.longitude, item.location.latitude],
              getRadius: (item) => (item.id === selectedRecordId ? 185 : 125),
              radiusUnits: "meters",
              getFillColor: (item) => statusColor(item.status),
              getLineColor: [20, 28, 23, 235],
              lineWidthMinPixels: 2,
              stroked: true,
              pickable: true,
            }),
          ]
        : []),
      ...(layers.collections
        ? [
            new ScatterplotLayer<DemoRecord>({
              id: "collection-history",
              data: visibleCollections,
              getPosition: (item) => [item.location.longitude, item.location.latitude],
              getRadius: (item) => (item.id === selectedRecordId ? 170 : 115),
              radiusUnits: "meters",
              getFillColor: [104, 173, 235, 225],
              getLineColor: [20, 28, 23, 235],
              lineWidthMinPixels: 2,
              stroked: true,
              pickable: true,
            }),
          ]
        : []),
      ...(layers.facilities
        ? [
            new ScatterplotLayer<DemoRecord>({
              id: "recycling-facilities",
              data: visibleFacilities,
              getPosition: (item) => [item.location.longitude, item.location.latitude],
              getRadius: (item) => (item.id === selectedRecordId ? 190 : 145),
              radiusUnits: "meters",
              getFillColor: [146, 133, 219, 240],
              getLineColor: [20, 28, 23, 235],
              lineWidthMinPixels: 2,
              stroked: true,
              pickable: true,
            }),
          ]
        : []),
    ];
  }, [layers, records, selectedRecordId]);

  useEffect(() => {
    deckRef.current?.setProps({ layers: deckLayers });
  }, [deckLayers, isReady]);

  useEffect(() => {
    if (!focusRecord) return;
    mapRef.current?.flyTo({
      center: [focusRecord.location.longitude, focusRecord.location.latitude],
      zoom: 13,
      duration: 850,
    });
  }, [focusRecord]);

  return (
    <div className="map-frame">
      <div className="map-canvas" ref={containerRef} aria-label="Interactive waste activity map" />
      <div className="deck-overlay" ref={deckContainerRef} aria-hidden="true" />
      {!isReady && !mapError && (
        <div className="map-loading">
          <span className="loading-dot" />
          Loading map style…
        </div>
      )}
      {mapError && (
        <div className="map-error" role="status">
          <strong>Map unavailable</strong>
          <span>{mapError}</span>
          <span>Check your connection or set VITE_MAP_STYLE_URL to a compatible style.</span>
        </div>
      )}
      <div className="map-attribution-note">
        Demonstration data · neighborhood-level locations
      </div>
    </div>
  );
}
