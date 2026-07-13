import { createClient } from "@supabase/supabase-js";

const bucketName = process.env.SUPABASE_STORAGE_BUCKET || "product-images";

let supabaseInstance: ReturnType<typeof createClient> | null = null;

/**
 * Lazily retrieves or initializes the Supabase client.
 * This prevents build-time evaluation failures when environment variables are not present.
 */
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

/**
 * Uploads a file to Supabase Storage and returns the public URL.
 */
export async function uploadImage(file: File): Promise<string> {
  const supabase = getSupabaseClient();

  // Generate a clean, unique filename
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const filename = `${Date.now()}_${sanitizedName}`;
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const { data, error } = await supabase.storage
    .from(bucketName)
    .upload(filename, buffer, {
      contentType: file.type,
      upsert: true,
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

/**
 * Extracts the storage path from a Supabase public URL.
 */
export function getStoragePathFromUrl(url: string, bucket: string): string | null {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const index = url.indexOf(marker);
  if (index === -1) {
    // Fallback: try parsing using URL object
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

/**
 * Deletes an image from Supabase Storage based on its public URL.
 */
export async function deleteImage(url: string): Promise<void> {
  if (!url) return;
  const supabase = getSupabaseClient();

  const path = getStoragePathFromUrl(url, bucketName);
  if (!path) {
    console.warn(`Could not extract storage path from URL: ${url}`);
    return;
  }

  const { error } = await supabase.storage.from(bucketName).remove([path]);
  if (error) {
    console.error(`Failed to delete image at path "${path}" from Supabase Storage:`, error);
  } else {
    console.log(`Successfully deleted image from storage: ${path}`);
  }
}
