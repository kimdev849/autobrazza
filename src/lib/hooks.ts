import { useState, useEffect } from "react";
import { apiGet } from "./api";

export interface ApiVehicleImage {
  id: number;
  url: string;
  category?: string;
  caption?: string | null;
  alt_text?: string | null;
  sort_order: number;
  is_primary: number;
}

export interface ApiVehicleFeature {
  id?: number;
  kind: "equipment" | "option" | string;
  label: string;
  sort_order?: number;
}

export interface ApiVehicle {
  id: number;
  reference?: string;
  slug: string;
  brand: string;
  model: string;
  version?: string | null;
  year: number;
  price: number;
  price_xaf?: number;
  negotiable?: boolean;
  category: string;
  color?: string | null;
  origin?: string | null;
  mileage: number | null;
  engine: string | null;
  transmission: string | null;
  transmission_code?: string | null;
  fuel?: string | null;
  displacement_cc?: number | null;
  power_hp?: number | null;
  doors?: number | null;
  seats?: number | null;
  drivetrain?: string | null;
  condition: string | null;
  engine_condition?: string | null;
  body_condition?: string | null;
  maintenance_history?: string | null;
  documents?: string | null;
  available_from?: string | null;
  location: string;
  description: string;
  status: string;
  views: number;
  images: ApiVehicleImage[];
  photos: string[];
  features?: ApiVehicleFeature[];
  available: boolean;
  added_at: string;
}

export function useVehicles(params?: Record<string, string>) {
  const [data, setData] = useState<ApiVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    apiGet<ApiVehicle[]>(`/api/vehicles${qs}`)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [JSON.stringify(params)]);

  return { data, loading, error, reload: () => {} };
}

export function useVehicle(slug: string) {
  const [data, setData] = useState<ApiVehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    apiGet<ApiVehicle>(`/api/vehicles/${slug}`)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);

  return { data, loading, error };
}

export function useSettings() {
  const [data, setData] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet<Record<string, string>>("/api/settings")
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return { data, loading };
}