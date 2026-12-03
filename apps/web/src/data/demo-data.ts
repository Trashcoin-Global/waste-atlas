import {
  SCHEMA_VERSION,
  type FacilityRecord,
  type MaterialCategory,
  type PickupStatus,
  type TrustLevel,
  type VerificationStatus,
  type WasteAtlasRecord,
} from "../../../../packages/data-schema/src/index";

type DemoRecord = WasteAtlasRecord | FacilityRecord;

const areas = [
  { areaLabel: "Osu", longitude: -0.1812, latitude: 5.5568 },
  { areaLabel: "Labone", longitude: -0.1655, latitude: 5.5681 },
  { areaLabel: "Adabraka", longitude: -0.2076, latitude: 5.5656 },
  { areaLabel: "Jamestown", longitude: -0.2094, latitude: 5.5367 },
  { areaLabel: "North Kaneshie", longitude: -0.2372, latitude: 5.5701 },
  { areaLabel: "Dansoman", longitude: -0.2679, latitude: 5.5358 },
  { areaLabel: "East Legon", longitude: -0.1512, latitude: 5.6357 },
  { areaLabel: "Airport Residential", longitude: -0.1758, latitude: 5.6064 },
  { areaLabel: "Madina", longitude: -0.1669, latitude: 5.6821 },
  { areaLabel: "Teshie", longitude: -0.1077, latitude: 5.5839 },
  { areaLabel: "Achimota", longitude: -0.2217, latitude: 5.6216 },
  { areaLabel: "Nima", longitude: -0.2025, latitude: 5.5844 },
] as const;

const providers = [
  { id: "circular-accra", name: "Circular Accra", trust: "provider_authenticated" },
  { id: "green-route", name: "Green Route Co-op", trust: "independently_verified" },
  { id: "community-network", name: "Community Network", trust: "community_submitted" },
] as const satisfies readonly { id: string; name: string; trust: TrustLevel }[];

const materials: MaterialCategory[] = [
  "pet",
  "plastics",
  "metals",
  "aluminium",
  "paper",
  "cardboard",
  "glass",
  "e_waste",
];
const statuses: PickupStatus[] = ["pending", "assigned", "accepted", "in_progress", "picked_up"];
const verificationStatuses: VerificationStatus[] = ["unverified", "under_review", "verified"];
const day = 24 * 60 * 60 * 1000;

function dateDaysAgo(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * day).toISOString();
}

function record(
  id: string,
  recordType: WasteAtlasRecord["recordType"],
  areaIndex: number,
  daysAgo: number,
  options: {
    material?: MaterialCategory;
    quantity?: WasteAtlasRecord["quantity"];
    status?: PickupStatus;
    providerIndex?: number;
    verificationIndex?: number;
  } = {},
): WasteAtlasRecord {
  const area = areas[areaIndex % areas.length];
  const provider = providers[(options.providerIndex ?? areaIndex) % providers.length];
  const eventAt = dateDaysAgo(daysAgo);
  return {
    schemaVersion: SCHEMA_VERSION,
    id,
    providerId: provider.id,
    externalRecordId: `demo-${id}`,
    recordType,
    location: { ...area, precision: "neighborhood" },
    material: options.material,
    quantity: options.quantity,
    status: options.status,
    eventAt,
    updatedAt: eventAt,
    trustLevel: provider.trust,
    verificationStatus: verificationStatuses[
      (options.verificationIndex ?? areaIndex) % verificationStatuses.length
    ],
    provenance: {
      source: "Waste Atlas synthetic demonstration dataset",
      transformation: "Neighborhood-centroid demo coordinate",
    },
  };
}

const records: DemoRecord[] = [
  ...areas.slice(0, 10).map((_, index) =>
    record(`users-${index + 1}`, "user_aggregate", index, 30 - index, {
      quantity: { value: 42 + index * 13, unit: "count", measureKind: "reported" },
    }),
  ),
  ...Array.from({ length: 14 }, (_, index) =>
    record(`request-${String(index + 1).padStart(2, "0")}`, "pickup_request", index, index * 2, {
      material: materials[index % materials.length],
      quantity: {
        value: 4 + ((index * 7) % 23),
        unit: "kg",
        measureKind: index % 4 === 0 ? "estimated" : "reported",
      },
      status: statuses[index % statuses.length],
      providerIndex: index % providers.length,
      verificationIndex: (index + 1) % verificationStatuses.length,
    }),
  ),
  ...Array.from({ length: 9 }, (_, index) =>
    record(`collection-${String(index + 1).padStart(2, "0")}`, "pickup_activity", index + 2, index * 3 + 1, {
      material: materials[(index + 2) % materials.length],
      quantity: { value: 18 + ((index * 11) % 47), unit: "kg", measureKind: "collected" },
      status: "picked_up",
      providerIndex: (index + 1) % providers.length,
      verificationIndex: 2,
    }),
  ),
  ...([
    ["facility-osu", 0, "Osu Materials Hub", "collection_hub"],
    ["facility-dansoman", 5, "Dansoman Drop-off Point", "drop_off"],
    ["facility-achimota", 10, "Achimota Recovery Centre", "recycling_facility"],
    ["facility-east-legon", 6, "East Legon Recycling Network", "organization"],
  ] as const).map(([id, areaIndex, name, facilityType], index) => {
    const base = record(id, "facility", areaIndex, index + 1, {
      providerIndex: index,
      verificationIndex: 2,
    });
    return { ...base, recordType: "facility" as const, facilityType, name };
  }),
];

export const DEMO_RECORDS = records;

export const PROVIDERS = providers.map(({ id, name }) => ({ id, name }));

export const MATERIAL_LABELS: Record<MaterialCategory, string> = {
  pet: "PET bottles",
  plastics: "Plastics",
  metals: "Metals",
  aluminium: "Aluminium",
  paper: "Paper",
  cardboard: "Cardboard",
  glass: "Glass",
  e_waste: "E-waste",
  other: "Other",
};

export function getRecordTitle(item: DemoRecord): string {
  if (isFacilityRecord(item)) return item.name;
  if (item.recordType === "user_aggregate") return `${item.location.areaLabel} user cluster`;
  if (item.recordType === "pickup_request") return `Pickup request ${item.id.slice(-2)}`;
  if (item.recordType === "pickup_activity") return `Collection ${item.id.slice(-2)}`;
  return `${item.recordType.replaceAll("_", " ")} ${item.id}`;
}

export function isFacilityRecord(item: DemoRecord): item is FacilityRecord {
  return item.recordType === "facility" && "facilityType" in item;
}

export type { DemoRecord };
