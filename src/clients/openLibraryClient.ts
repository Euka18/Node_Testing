// src/clients/openLibraryClient.ts
import { z } from "zod";
import { ExternalServiceError } from "../errors/ExternalServiceError";

const BASE_URL = "https://openlibrary.org";

// So sieht die Antwort der Open Library aus (nur die Felder, die wir brauchen)
const openLibrarySchema = z.object({
  title: z.string(),
  number_of_pages: z.number().optional(),
  publish_date: z.string().optional(),
});

export interface BookDetails {
  title: string;
  pages?: number;
  publishDate?: string;
}

export async function fetchBookDetails(
  isbn: string,
): Promise<BookDetails | null> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/isbn/${isbn}.json`, {
      signal: AbortSignal.timeout(3000), // nach 3 Sekunden abbrechen
    });
  } catch {
    throw new ExternalServiceError("Open Library is not reachable");
  }

  if (res.status === 404) return null;

  if (!res.ok) {
    throw new ExternalServiceError(`Open Library responded with ${res.status}`);
  }

  const parsed = openLibrarySchema.safeParse(await res.json());
  if (!parsed.success) {
    throw new ExternalServiceError(
      "Unexpected response format from Open Library",
    );
  }
  const data = parsed.data;
  return {
    title: data.title,
    pages: data.number_of_pages,
    publishDate: data.publish_date,
  };
}
