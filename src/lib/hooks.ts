import { useState, useEffect } from "react";
import { apiGet } from "./api";

export interface ApiVehicle {
  id: number;
  slug: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  category: string;
  mileage: number | null;
  engine: string | null;
  transmission: string | null;
  condition: string | null;
  location: string;
  description: string;
  status: string;
  views: number;
  images: { id: number; url: string; sort_order: number; is_primary: number }[];
  photos: string[];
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