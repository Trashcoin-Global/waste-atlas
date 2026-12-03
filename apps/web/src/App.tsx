import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Database,
  Filter,
  Layers3,
  LocateFixed,
  MapPin,
  Menu,
  PackageCheck,
  Recycle,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  UsersRound,
  X,
} from "lucide-react";
import { MapView, type MapLayers } from "./components/MapView";
import {
  DEMO_RECORDS,
  MATERIAL_LABELS,
  PROVIDERS,
  getRecordTitle,
  isFacilityRecord,
  type DemoRecord,
} from "./data/demo-data";
import type { MaterialCategory, TrustLevel, VerificationStatus } from "../../../packages/data-schema/src/index";
import type { ReactNode } from "react";

const layerInfo: { key: keyof MapLayers; label: string; detail: string; color: string }[] = [
  { key: "users", label: "Registered users", detail: "Aggregated neighborhood distribution", color: "mint" },
  { key: "requests", label: "Pickup requests", detail: "Open and recent collection requests", color: "amber" },
  { key: "collections", label: "Collection history", detail: "Completed pickup activity", color: "blue" },
  { key: "facilities", label: "Recycling facilities", detail: "Hubs and drop-off locations", color: "violet" },
];

const allMaterials = Object.entries(MATERIAL_LABELS) as [MaterialCategory, string][];
const trustOptions: { value: "all" | TrustLevel; label: string }[] = [
  { value: "all", label: "All trust levels" },
  { value: "community_submitted", label: "Community submitted" },
  { value: "provider_authenticated", label: "Provider authenticated" },
  { value: "independently_verified", label: "Independently verified" },
];
const verificationOptions: { value: "all" | VerificationStatus; label: string }[] = [
  { value: "all", label: "All verification statuses" },
  { value: "unverified", label: "Unverified" },
  { value: "under_review", label: "Under review" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
];

function compactNumber(value: number): string {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function formatQuantity(record: DemoRecord): string {
  if (!record.quantity) return "—";
  return `${record.quantity.value} ${record.quantity.unit}`;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(
    new Date(value),
  );
}

function recordTypeLabel(record: DemoRecord): string {
  const labels: Record<string, string> = {
    user_aggregate: "User cluster",
    pickup_request: "Pickup request",
    pickup_activity: "Collection activity",
    dropoff_activity: "Drop-off activity",
    waste_report: "Waste report",
    facility: isFacilityRecord(record) ? record.facilityType.replaceAll("_", " ") : "Facility",
    collection_summary: "Collection summary",
  };
  return labels[record.recordType];
}

export default function App() {
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialCategory | "all">(() => {
    const material = new URLSearchParams(window.location.search).get("material");
    return allMaterials.find(([value]) => value === material)?.[0] ?? "all";
  });
  const [selectedProvider, setSelectedProvider] = useState(() => {
    const provider = new URLSearchParams(window.location.search).get("provider");
    return PROVIDERS.find(({ id }) => id === provider)?.id ?? "all";
  });
  const [selectedTrust, setSelectedTrust] = useState<"all" | TrustLevel>(() => {
    const trust = new URLSearchParams(window.location.search).get("trust");
    return trustOptions.find(({ value }) => value === trust)?.value ?? "all";
  });
  const [selectedVerification, setSelectedVerification] = useState<"all" | VerificationStatus>(() => {
    const verification = new URLSearchParams(window.location.search).get("verification");
    return verificationOptions.find(({ value }) => value === verification)?.value ?? "all";
  });
  const [dateRange, setDateRange] = useState(() => {
    const days = new URLSearchParams(window.location.search).get("days");
    return days === "7" || days === "all" ? days : "30";
  });
  const [layers, setLayers] = useState<MapLayers>({
    users: true,
    requests: true,
    collections: true,
    facilities: true,
  });
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<DemoRecord | null>(null);
  const [focusedRecord, setFocusedRecord] = useState<DemoRecord | undefined>();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [shareMessage, setShareMessage] = useState("");

  const filteredRecords = useMemo(() => {
    const cutoff = dateRange === "all" ? 0 : Date.now() - Number(dateRange) * 24 * 60 * 60 * 1000;
    return DEMO_RECORDS.filter((record) => {
      const materialMatches =
        selectedMaterial === "all" ||
        !record.material ||
        record.material === selectedMaterial;
      return (
        materialMatches &&
        (selectedProvider === "all" || record.providerId === selectedProvider) &&
        (selectedTrust === "all" || record.trustLevel === selectedTrust) &&
        (selectedVerification === "all" || record.verificationStatus === selectedVerification) &&
        (dateRange === "all" || new Date(record.eventAt).getTime() >= cutoff)
      );
    });
  }, [dateRange, selectedMaterial, selectedProvider, selectedTrust, selectedVerification]);

  const visibleRecords = useMemo(
    () =>
      filteredRecords.filter((record) => {
        switch (record.recordType) {
          case "user_aggregate":
            return layers.users;
          case "pickup_request":
            return layers.requests;
          case "pickup_activity":
          case "dropoff_activity":
            return layers.collections;
          case "facility":
            return layers.facilities;
          default:
            return true;
        }
      }),
    [filteredRecords, layers],
  );

  useEffect(() => {
    if (selectedRecord && !filteredRecords.some((record) => record.id === selectedRecord.id)) {
      setSelectedRecord(null);
    }
  }, [filteredRecords, selectedRecord]);

  const stats = useMemo(() => {
    const requests = filteredRecords.filter((record) => record.recordType === "pickup_request");
    const collections = filteredRecords.filter(
      (record) => record.recordType === "pickup_activity" || record.recordType === "dropoff_activity",
    );
    const users = filteredRecords
      .filter((record) => record.recordType === "user_aggregate")
      .reduce((sum, record) => sum + (record.quantity?.value ?? 0), 0);
    const collectedKg = collections.reduce(
      (sum, record) =>
        sum +
        (record.quantity?.unit === "kg" && record.quantity.measureKind === "collected"
          ? record.quantity.value
          : 0),
      0,
    );
    const completedRequests = requests.filter((record) => record.status === "picked_up").length;
    const activeProviders = new Set(filteredRecords.map((record) => record.providerId)).size;
    const pending = requests.filter((record) => record.status === "pending").length;
    const rate = requests.length ? Math.round((completedRequests / requests.length) * 100) : 0;
    return { users, requests: requests.length, collections: collections.length, collectedKg, activeProviders, pending, rate };
  }, [filteredRecords]);

  const suggestions = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return [];
    return filteredRecords
      .filter((record) => {
        const searchable = `${record.location.areaLabel} ${getRecordTitle(record)} ${
          isFacilityRecord(record) ? record.name : ""
        }`.toLowerCase();
        return searchable.includes(value);
      })
      .slice(0, 5);
  }, [filteredRecords, query]);

  const selectRecord = (record: DemoRecord) => {
    setSelectedRecord(record);
    setFocusedRecord(record);
    setQuery(getRecordTitle(record));
    setSearchOpen(false);
  };

  const resetFilters = () => {
    setSelectedMaterial("all");
    setSelectedProvider("all");
    setSelectedTrust("all");
    setSelectedVerification("all");
    setDateRange("30");
  };

  const activeFilters =
    Number(selectedMaterial !== "all") +
    Number(selectedProvider !== "all") +
    Number(selectedTrust !== "all") +
    Number(selectedVerification !== "all") +
    Number(dateRange !== "30");

  const copyPublicView = async () => {
    const url = new URL(`${window.location.origin}${window.location.pathname}`);
    const params = url.searchParams;
    for (const key of ["material", "provider", "trust", "verification", "days"]) params.delete(key);
    if (selectedMaterial !== "all") params.set("material", selectedMaterial);
    if (selectedProvider !== "all") params.set("provider", selectedProvider);
    if (selectedTrust !== "all") params.set("trust", selectedTrust);
    if (selectedVerification !== "all") params.set("verification", selectedVerification);
    if (dateRange !== "30") params.set("days", dateRange);

    if (!navigator.clipboard?.writeText) {
      setShareMessage("Clipboard unavailable; copy the page URL to share this view.");
      return;
    }

    try {
      await navigator.clipboard.writeText(url.toString());
      setShareMessage("Public view link copied.");
    } catch {
      setShareMessage("Could not copy the link. Check browser clipboard permissions.");
    }
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon"><Recycle size={20} strokeWidth={2.2} /></div>
          <div>
            <div className="brand-name">waste<span>atlas</span></div>
            <div className="brand-caption">OPEN MATERIALS INTELLIGENCE</div>
          </div>
        </div>

        <div className="header-search">
          <Search size={16} />
          <input
            aria-label="Search locations and records"
            placeholder="Search places, facilities, activity…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && suggestions[0]) selectRecord(suggestions[0]);
              if (event.key === "Escape") setSearchOpen(false);
            }}
          />
          {query && (
            <button className="icon-button search-clear" aria-label="Clear search" onClick={() => setQuery("")}>
              <X size={14} />
            </button>
          )}
          {searchOpen && query && (
            <div className="search-results">
              {suggestions.length ? suggestions.map((record) => (
                <button key={record.id} onClick={() => selectRecord(record)}>
                  <MapPin size={15} />
                  <span><strong>{getRecordTitle(record)}</strong><small>{record.location.areaLabel} · {recordTypeLabel(record)}</small></span>
                </button>
              )) : <p>No matching places or records in the current dataset.</p>}
            </div>
          )}
        </div>

        <div className="topbar-actions">
          <label className="top-select" aria-label="Date range">
            <Clock3 size={15} />
            <select value={dateRange} onChange={(event) => setDateRange(event.target.value)}>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="all">All time</option>
            </select>
            <ChevronDown size={13} />
          </label>
          <div className="demo-pill"><span /> DEMO DATA</div>
          <button className="icon-button help-button" aria-label="About this demonstration" title="Synthetic demonstration dataset">
            <CircleHelp size={18} />
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className={`sidebar ${mobileSidebarOpen ? "sidebar-open" : ""}`}>
          <div className="sidebar-heading">
            <div><span className="eyebrow">MAP CONTROLS</span><h2>Explore data</h2></div>
            <button className="icon-button mobile-close" aria-label="Close filters" onClick={() => setMobileSidebarOpen(false)}><X size={17} /></button>
            <button className="reset-button" onClick={resetFilters}><SlidersHorizontal size={13} /> Reset</button>
          </div>

          <section className="filter-section">
            <div className="section-title"><Layers3 size={15} /><span>Map layers</span></div>
            <div className="layer-list">
              {layerInfo.map(({ key, label, detail, color }) => (
                <label key={key} className="layer-row">
                  <span className={`layer-swatch ${color}`} />
                  <span className="layer-copy"><strong>{label}</strong><small>{detail}</small></span>
                  <input
                    type="checkbox"
                    checked={layers[key]}
                    onChange={() => setLayers((current) => ({ ...current, [key]: !current[key] }))}
                    aria-label={`Toggle ${label} layer`}
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="filter-section">
            <div className="section-title"><Filter size={15} /><span>Filters</span>{activeFilters > 0 && <span className="filter-count">{activeFilters}</span>}</div>
            <label className="filter-label" htmlFor="material-filter">Waste material</label>
            <div className="select-wrap">
              <select id="material-filter" value={selectedMaterial} onChange={(event) => setSelectedMaterial(event.target.value as MaterialCategory | "all")}>
                <option value="all">All materials</option>
                {allMaterials.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select><ChevronDown size={14} />
            </div>

            <label className="filter-label" htmlFor="provider-filter">Data provider</label>
            <div className="select-wrap">
              <select id="provider-filter" value={selectedProvider} onChange={(event) => setSelectedProvider(event.target.value)}>
                <option value="all">All providers</option>
                {PROVIDERS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select><ChevronDown size={14} />
            </div>

            <label className="filter-label" htmlFor="trust-filter">Provider trust</label>
            <div className="select-wrap">
              <select id="trust-filter" value={selectedTrust} onChange={(event) => setSelectedTrust(event.target.value as "all" | TrustLevel)}>
                {trustOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select><ChevronDown size={14} />
            </div>

            <label className="filter-label" htmlFor="verification-filter">Record verification</label>
            <div className="select-wrap">
              <select id="verification-filter" value={selectedVerification} onChange={(event) => setSelectedVerification(event.target.value as "all" | VerificationStatus)}>
                {verificationOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select><ChevronDown size={14} />
            </div>
          </section>

          <section className="trust-note">
            <ShieldCheck size={16} />
            <div><strong>Trust ≠ verification</strong><p>Provider identity and record-level review are tracked independently.</p></div>
          </section>

          <div className="sidebar-foot">
            <span className="live-dot" /> DEMONSTRATION ENVIRONMENT
            <small>All data is synthetic and for UI preview only.</small>
          </div>
        </aside>

        <section className="map-workspace">
          <div className="map-toolbar">
            <button className="mobile-filter-button" onClick={() => setMobileSidebarOpen(true)}><Menu size={16} /> Filters</button>
            <div className="location-crumb"><LocateFixed size={15} /><span>Greater Accra</span><span className="crumb-divider">/</span><strong>Accra, Ghana</strong><ChevronDown size={13} /></div>
            <div className="toolbar-right">
              <span className="updated-label"><span className="live-dot" /> DEMO SNAPSHOT</span>
              <button className="share-button" onClick={copyPublicView}><Share2 size={13} /> Share view</button>
              {shareMessage && <span className="share-status" aria-live="polite">{shareMessage}</span>}
              <span className="map-tool-button map-mode-label"><Layers3 size={15} /> 2D MVP</span>
            </div>
          </div>

          <section className="metrics-strip" aria-label="Filtered dataset summary">
            <Metric icon={<UsersRound size={16} />} label="Registered users" value={compactNumber(stats.users)} detail="aggregated" color="mint" />
            <Metric icon={<MapPin size={16} />} label="Pickup requests" value={String(stats.requests)} detail={`${stats.pending} pending`} color="amber" />
            <Metric icon={<PackageCheck size={16} />} label="Completed pickups" value={String(stats.collections)} detail={`${stats.collectedKg} kg collected`} color="blue" />
            <Metric icon={<Activity size={16} />} label="Collection rate" value={`${stats.rate}%`} detail="of requests picked up" color="violet" />
          </section>

          <div className="map-area">
            <MapView
              records={visibleRecords}
              layers={layers}
              selectedRecordId={selectedRecord?.id}
              focusRecord={focusedRecord}
              onSelect={selectRecord}
            />
            <div className="map-legend">
              <div className="legend-title">MAP KEY <span>{visibleRecords.length} RECORDS</span></div>
              <div className="legend-items">
                {layers.users && <LegendItem color="mint" label="User density" heat />}
                {layers.requests && <><LegendItem color="amber" label="Pending" /><LegendItem color="stone" label="Other request" /></>}
                {layers.collections && <LegendItem color="blue" label="Collection" />}
                {layers.facilities && <LegendItem color="violet" label="Facility" />}
              </div>
            </div>
            {visibleRecords.length === 0 && (
              <div className="empty-map"><Database size={22} /><strong>No records match these filters</strong><span>Try another material, provider, or date range.</span><button onClick={resetFilters}>Reset filters</button></div>
            )}
          </div>

          <div className="map-footer">
            <span><span className="live-dot" /> {stats.activeProviders} demo providers</span>
            <span className="footer-divider" />
            <span>{stats.requests} requests · {stats.collections} collection events</span>
            <span className="footer-spacer" />
            <span className="privacy-chip"><ShieldCheck size={13} /> Generalized locations</span>
          </div>
        </section>

        <aside className="inspector">
          {selectedRecord ? (
            <RecordInspector record={selectedRecord} onClose={() => setSelectedRecord(null)} />
          ) : (
            <OverviewInspector
              records={filteredRecords}
              stats={stats}
              onSelect={selectRecord}
            />
          )}
        </aside>
      </div>
    </main>
  );
}

function Metric({ icon, label, value, detail, color }: { icon: ReactNode; label: string; value: string; detail: string; color: string }) {
  return (
    <div className="metric-card">
      <div className={`metric-icon ${color}`}>{icon}</div>
      <div className="metric-copy"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
    </div>
  );
}

function LegendItem({ color, label, heat = false }: { color: string; label: string; heat?: boolean }) {
  return <span className="legend-item"><i className={`legend-dot ${color} ${heat ? "heat" : ""}`} />{label}</span>;
}

function OverviewInspector({ records, stats, onSelect }: { records: DemoRecord[]; stats: { activeProviders: number; pending: number; collectedKg: number }; onSelect: (record: DemoRecord) => void }) {
  const recent = [...records]
    .filter((record) => record.recordType === "pickup_request" || record.recordType === "pickup_activity")
    .sort((a, b) => Date.parse(b.eventAt) - Date.parse(a.eventAt))
    .slice(0, 4);

  return (
    <div className="inspector-content">
      <div className="inspector-head"><div><span className="eyebrow">AREA OVERVIEW</span><h2>Accra, Ghana</h2><p className="inspector-subtitle"><MapPin size={13} /> Greater Accra Region</p></div><button className="icon-button" aria-label="Inspection panel help" title="Select a map marker to inspect its record"><CircleHelp size={17} /></button></div>
      <div className="area-preview"><div className="area-glow" /><div className="area-preview-copy"><span>DEMO COVERAGE</span><strong>Greater Accra</strong><small>Neighborhood-level sample locations</small></div><div className="area-pin"><LocateFixed size={17} /></div></div>
      <div className="inspector-section"><div className="section-heading"><span>Dataset snapshot</span><span className="mini-badge">SYNTHETIC</span></div>
        <div className="snapshot-grid">
          <Snapshot label="Pending requests" value={String(stats.pending)} />
          <Snapshot label="Collected weight" value={`${stats.collectedKg} kg`} />
          <Snapshot label="Active providers" value={String(stats.activeProviders)} />
          <Snapshot label="Visible records" value={String(records.length)} />
        </div>
      </div>
      <div className="inspector-section recent-section"><div className="section-heading"><span>Recent activity</span><span className="muted-tiny">DEMO FEED</span></div>
        <div className="activity-list">
          {recent.map((record) => (
            <button key={record.id} className="activity-row" onClick={() => onSelect(record)}>
              <span className={`activity-icon ${record.recordType === "pickup_request" ? "amber" : "blue"}`}><PackageCheck size={15} /></span>
              <span className="activity-copy"><strong>{getRecordTitle(record)}</strong><small>{record.location.areaLabel} · {formatDate(record.eventAt)}</small></span>
              <ArrowUpRight size={14} className="activity-arrow" />
            </button>
          ))}
          {recent.length === 0 && <div className="activity-empty">No activity for the current filters.</div>}
        </div>
      </div>
      <div className="inspector-bottom-note"><ShieldCheck size={15} /><span>Public-safe demo records only. No individual user locations are shown.</span></div>
    </div>
  );
}

function Snapshot({ label, value }: { label: string; value: string }) {
  return <div className="snapshot-item"><span>{label}</span><strong>{value}</strong></div>;
}

function RecordInspector({ record, onClose }: { record: DemoRecord; onClose: () => void }) {
  const material = record.material ? MATERIAL_LABELS[record.material] : "Not applicable";
  const status = record.status?.replaceAll("_", " ") ?? "Published";

  return (
    <div className="inspector-content record-inspector">
      <div className="inspector-head"><div><span className="eyebrow">RECORD INSPECTION</span><h2>{getRecordTitle(record)}</h2><p className="inspector-subtitle"><MapPin size={13} /> {record.location.areaLabel}, Accra</p></div><button className="icon-button" aria-label="Close record inspection" onClick={onClose}><X size={17} /></button></div>
      <div className="record-type-banner"><div className="record-type-icon"><PackageCheck size={18} /></div><div><span>RECORD TYPE</span><strong>{recordTypeLabel(record)}</strong></div><span className={`status-pill ${record.status === "pending" ? "pending" : record.status === "picked_up" ? "complete" : "neutral"}`}>{status}</span></div>
      <div className="inspector-section"><div className="section-heading"><span>Record details</span></div>
        <div className="detail-list">
          <Detail label="Material" value={material} />
          <Detail label="Quantity" value={formatQuantity(record)} />
          {record.quantity && <Detail label="Measure type" value={record.quantity.measureKind} />}
          <Detail label="Provider" value={PROVIDERS.find((provider) => provider.id === record.providerId)?.name ?? record.providerId} />
          <Detail label="Provider trust" value={record.trustLevel.replaceAll("_", " ")} />
          <Detail label="Record verification" value={record.verificationStatus.replaceAll("_", " ")} />
          <Detail label="Location precision" value="Neighborhood (generalized)" />
          <Detail label="Event time" value={formatDate(record.eventAt)} />
        </div>
      </div>
      {isFacilityRecord(record) && (
        <div className="facility-note"><Check size={14} /> Facility location is a synthetic demonstration point.</div>
      )}
      <div className="provenance-card"><div className="provenance-title"><Database size={14} /> Provenance</div><span>{record.provenance.source}</span><small>External record: {record.externalRecordId}</small></div>
      <div className="inspector-bottom-note"><ShieldCheck size={15} /><span>Displayed location is a demo neighborhood centroid, not a household address.</span></div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="detail-row"><span>{label}</span><strong>{value}</strong></div>;
}
