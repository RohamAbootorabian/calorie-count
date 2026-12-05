/**
 * Permissioned wrappers over `expo-image-picker` (plan 0007, SF5).
 *
 * Two sources — camera and library — each request permission, launch the picker,
 * and normalize the result to a small discriminated union so the screen shows the
 * right copy without re-deriving intent:
 *   - `ok`        → a usable photo (uri + resolved mime/size).
 *   - `cancelled` → the user dismissed the picker; a silent no-op (not an error).
 *   - `denied`    → permission refused; the screen shows a per-source Settings hint.
 *
 * iOS `limited` library access counts as usable (the user picked specific photos);
 * only a true denial shows the hint. Web auto-grants and `launchCameraAsync` falls
 * back to a file/capture input — both still flow through these wrappers.
 *
 * SDK 56 API: `mediaTypes: ['images']` (string array — the old `MediaTypeOptions`
 * enum is gone). We never log the picked uri (PII discipline).
 */
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type PhotoSource = 'camera' | 'library';

/**
 * Longest-edge cap applied before upload (plan 0045).
 *
 * WHY THIS EXISTS: the picker's `quality: 0.7` re-encodes but does NOT cap dimensions, so
 * what landed in Storage was a full-resolution phone photo — commonly 1.5-3 MB, with only
 * the bucket's 10 MB ceiling as a guard. Every surface then downloaded that original: the
 * History list pulled multi-megabyte files to fill 56px boxes. Plan 0045 promotes the photo
 * to a primary surface and puts a filmstrip on the HOME tab, which would have moved that
 * whole transfer to every cold app open.
 *
 * WHY AT UPLOAD RATHER THAN ON THE URL: `createSignedUrls` (batched) takes only
 * `{ download, cacheNonce }` — transform is available on the SINGULAR `createSignedUrl`
 * only, so resizing on the URL would mean one request per photo instead of one per screen,
 * and would also need Supabase's paid image-transform add-on. Capping at the source fixes
 * the bytes once, for every surface, at no per-view cost.
 *
 * 1600px keeps the review hero and the lightbox sharp on a 3x phone screen while cutting a
 * typical original by roughly an order of magnitude. It is NOT a thumbnail: the same object
 * still serves the lightbox, so it must survive being viewed full-screen.
 *
 * TRADE-OFF, stated: this only helps photos uploaded from now on. Existing photos keep
 * their original size — acceptable because History already paid that cost, and the
 * filmstrip is capped at 6 cells.
 */
const MAX_UPLOAD_EDGE = 1600;

/** A normalized picked image. `mimeType`/`fileSize` may be absent on some platforms. */
export type PickedPhoto = {
  uri: string;
  mimeType?: string;
  fileSize?: number;
  width: number;
  height: number;
};

export type PickOutcome =
  | { status: 'ok'; photo: PickedPhoto }
  | { status: 'cancelled' }
  | { status: 'denied'; source: PhotoSource };

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  // Best-effort compression/re-encode; NOT the size guard (that's the bucket's
  // server-side 10 MB cap + the upload helper's fileSize check, plan SF6).
  quality: 0.7,
};

/**
 * Cap the longest edge before upload. Best-effort: if the manipulator fails for any
 * reason, we fall through to the original asset rather than blocking the capture — a
 * large photo is a cost problem, a failed capture is a broken feature. Never logs the uri.
 */
async function downscale(asset: ImagePicker.ImagePickerAsset): Promise<PickedPhoto> {
  const longest = Math.max(asset.width, asset.height);
  const original: PickedPhoto = {
    uri: asset.uri,
    mimeType: asset.mimeType,
    fileSize: asset.fileSize,
    width: asset.width,
    height: asset.height,
  };
  if (longest <= MAX_UPLOAD_EDGE) return original;

  // Resize on the LONGEST edge so portrait and landscape are both capped; passing only
  // one dimension lets the manipulator keep the aspect ratio.
  const resize =
    asset.width >= asset.height ? { width: MAX_UPLOAD_EDGE } : { height: MAX_UPLOAD_EDGE };

  try {
    const out = await manipulateAsync(asset.uri, [{ resize }], {
      compress: 0.8,
      format: SaveFormat.JPEG,
    });
    return {
      uri: out.uri,
      mimeType: 'image/jpeg',
      // fileSize is unknown after manipulation; the upload helper re-checks the real
      // byte length, so leaving it undefined is safe and honest.
      fileSize: undefined,
      width: out.width,
      height: out.height,
    };
  } catch {
    console.warn('[pickPhoto] downscale failed; uploading original'); // structural only.
    return original;
  }
}

async function toPicked(result: ImagePicker.ImagePickerResult): Promise<PickOutcome> {
  if (result.canceled) return { status: 'cancelled' };
  return { status: 'ok', photo: await downscale(result.assets[0]) };
}

/** Take a new photo with the camera (web falls back to a file/capture input). */
export async function takePhoto(): Promise<PickOutcome> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) return { status: 'denied', source: 'camera' };
  return await toPicked(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
}

/** Pick an existing photo from the library. iOS `limited` access counts as usable. */
export async function pickFromLibrary(): Promise<PickOutcome> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  // `granted` OR `accessPrivileges === 'limited'` (iOS/Android partial access) → the
  // user can pick; only a true denial shows the Settings hint (SF5).
  if (!permission.granted && permission.accessPrivileges !== 'limited') {
    return { status: 'denied', source: 'library' };
  }
  return await toPicked(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
}
