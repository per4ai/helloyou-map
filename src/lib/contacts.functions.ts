import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const ContactInput = z.object({
  id: z.string().uuid().optional(),
  display_name: z.string().trim().min(1).max(80),
  relation: z.string().trim().max(40).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  email: z.string().trim().max(120).optional().nullable(),
  address: z.string().trim().max(200).optional().nullable(),
  photo_url: z.string().url().optional().nullable(),
});

async function geocode(address: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "TogetherApp/1.0 (contact-geocode)" },
    });
    if (!res.ok) return null;
    const arr: Array<{ lat: string; lon: string }> = await res.json();
    if (!arr[0]) return null;
    return { lat: parseFloat(arr[0].lat), lng: parseFloat(arr[0].lon) };
  } catch {
    return null;
  }
}

export const upsertContact = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => ContactInput.parse(v))
  .handler(async ({ data, context }) => {
    let coords: { lat: number; lng: number } | null = null;
    if (data.address) coords = await geocode(data.address);
    const row = {
      owner_id: context.userId,
      display_name: data.display_name,
      relation: data.relation ?? null,
      phone: data.phone ?? null,
      email: data.email ?? null,
      address: data.address ?? null,
      photo_url: data.photo_url ?? null,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    };
    if (data.id) {
      const { error } = await context.supabase.from("contacts").update(row).eq("id", data.id);
      if (error) throw new Error(error.message);
      return { id: data.id };
    }
    const { data: inserted, error } = await context.supabase
      .from("contacts")
      .insert(row)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: inserted.id };
  });

export const deleteContact = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ id: z.string().uuid() }).parse(v))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("contacts").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z.object({
      display_name: z.string().trim().min(1).max(80).optional(),
      photo_url: z.string().url().optional().nullable(),
      home_address: z.string().trim().max(200).optional().nullable(),
      voice_enabled: z.boolean().optional(),
    }).parse(v),
  )
  .handler(async ({ data, context }) => {
    const update: {
      display_name?: string;
      photo_url?: string | null;
      home_address?: string | null;
      voice_enabled?: boolean;
      home_lat?: number | null;
      home_lng?: number | null;
    } = { ...data };
    if (data.home_address) {
      const coords = await geocode(data.home_address);
      if (coords) {
        update.home_lat = coords.lat;
        update.home_lng = coords.lng;
      }
    }
    const { error } = await context.supabase.from("profiles").update(update).eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });