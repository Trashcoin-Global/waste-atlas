export const SCHEMA_VERSION = "1.0.0" as const;

export type RecordType =
  | "user_aggregate"
  | "pickup_request"
  | "pickup_activity"
  | "dropoff_activity"
  | "waste_report"
  | "facility"
  | "collection_summary";

export type MaterialCategory =
  | "pet"
  | "plastics"
  | "metals"
  | "aluminium"
  | "paper"
  | "cardboard"
  | "glass"
  | "e_waste"
  | "other";

export type PickupStatus =
  | "pending"
  | "assigned"
  | "accepted"
  | "in_progress"
  | "picked_up"
  | "cancelled"
  | "expired";

export type TrustLevel =
  | "community_submitted"
  | "provider_authenticated"
  | "independently_verified";

export type VerificationStatus =
  | "unverified"
  | "under_review"
  | "verified"
  | "rejected";

export type LocationPrecision = "neighborhood" | "city" | "region";

export interface PublicLocation {
  longitude: number;
  latitude: number;
  precision: LocationPrecision;
  areaLabel: string;
}

export interface Quantity {
  value: number;
  unit: "kg" | "count";
  measureKind: "reported" | "estimated" | "collected" | "received" | "processed" | "recycled";
}

export interface WasteAtlasRecord {
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  providerId: string;
  externalRecordId: string;
  recordType: RecordType;
  location: PublicLocation;
  material?: MaterialCategory;
  quantity?: Quantity;
  status?: PickupStatus;
  eventAt: string;
  updatedAt: string;
  trustLevel: TrustLevel;
  verificationStatus: VerificationStatus;
  provenance: {
    source: string;
    transformation?: string;
  };
}

export interface FacilityRecord extends WasteAtlasRecord {
  recordType: "facility";
  facilityType: "organization" | "collection_hub" | "drop_off" | "recycling_facility";
  name: string;
}
