import { getAdminDb } from '@/lib/firebase-admin';
import { getCache, setCache } from '@/lib/cache-store';

/** Resolve either the Firestore note id or a legacy custom_slug value (cached 60s). */
export async function resolveNoteSlug(slug) {
  if (typeof slug !== 'string' || !slug.trim()) return null;

  const trimmed = slug.trim();
  const cacheKey = `note_slug:${trimmed}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    // Keep legacy slugs containing a literal '%' usable instead of throwing.
  }

  const notes = getAdminDb().collection('notes');
  const directMatch = await notes.doc(trimmed).get();
  if (directMatch.exists) {
    return setCache(cacheKey, { id: directMatch.id, data: directMatch.data() }, 60);
  }
  if (decoded !== trimmed) {
    const directDecoded = await notes.doc(decoded).get();
    if (directDecoded.exists) {
      return setCache(cacheKey, { id: directDecoded.id, data: directDecoded.data() }, 60);
    }
  }

  const slugMatch = await notes.where('custom_slug', '==', trimmed).limit(1).get();
  if (!slugMatch.empty) {
    const match = slugMatch.docs[0];
    return setCache(cacheKey, { id: match.id, data: match.data() }, 60);
  }

  if (decoded !== trimmed) {
    const decodedSlugMatch = await notes.where('custom_slug', '==', decoded).limit(1).get();
    if (!decodedSlugMatch.empty) {
      const match = decodedSlugMatch.docs[0];
      return setCache(cacheKey, { id: match.id, data: match.data() }, 60);
    }
  }

  return null;
}
