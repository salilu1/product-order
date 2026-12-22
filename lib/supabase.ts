import { createClient } from "@supabase/supabase-js";

const bucketName = process.env.SUPABASE_STORAGE_BUCKET || "product-images";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

let supabaseInstance: ReturnType<typeof createClient> | null = null;

function getSupabaseClient() {
  if (supabaseInstance) return supabaseInstance;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error(
      "Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are missing!"
    );
  }

  supabaseInstance = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
    },
  });

  return supabaseInstance;
}

export function validateImageFile(file: File): void {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Invalid file type. Allowed: JPEG, PNG, WEBP, AVIF.");
  }
  if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error("Image file must be between 1 byte and 5 MB.");
  }
}

/**
 * Validates and uploads an image file to Supabase Storage and returns its public URL.
 */
export async function uploadImage(file: File, folder = "products"): Promise<string> {
  validateImageFile(file);

  const supabase = getSupabaseClient();

  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const safeFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, "");
  const filename = `${safeFolder}/${Date.now()}_${sanitizedName}`;
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const { error } = await supabase.storage
    .from(bucketName)
    .upload(filename, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    console.error("Supabase storage upload error:", error);
    throw new Error(`Failed to upload image: ${error.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from(bucketName)
    .getPublicUrl(filename);

  return publicUrlData.publicUrl;
}

export function getStoragePathFromUrl(url: string, bucket: string): string | null {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const index = url.indexOf(marker);
  if (index === -1) {
    try {
      const parsedUrl = new URL(url);
      const paths = parsedUrl.pathname.split("/");
      const bucketIndex = paths.indexOf(bucket);
      if (bucketIndex !== -1 && bucketIndex < paths.length - 1) {
        return decodeURIComponent(paths.slice(bucketIndex + 1).join("/"));
      }
    } catch {
      return null;
    }
    return null;
  }
  return decodeURIComponent(url.substring(index + marker.length));
}

export async function deleteImage(url: string): Promise<void> {
  if (!url) return;
  // Skip local legacy paths
  if (url.startsWith("/")) return;

  const supabase = getSupabaseClient();
  const path = getStoragePathFromUrl(url, bucketName);
  if (!path) return;

  const { error } = await supabase.storage.from(bucketName).remove([path]);
  if (error) {
    console.error(`Failed to delete image at path "${path}":`, error);
  }
}
