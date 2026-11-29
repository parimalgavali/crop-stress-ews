export const MAX_PHOTO_LENGTH = 700_000;
export interface VisitLocationRecord { latitude: number; longitude: number; accuracy_m: number; recorded_at: string }
export interface Attachments { photo_data?: string; location?: VisitLocationRecord }
export function validPhoto(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_PHOTO_LENGTH && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}
/** Re-encode into a small image; metadata from the original photo is not copied. */
export async function prepareVisitPhoto(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) throw Error('Unsupported photo');
  const bitmap = await createImageBitmap(file);
  try {
    if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 40_000_000) throw Error('Photo too large');
    const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d'); if (!context) throw Error('Canvas unavailable');
    context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/jpeg', 0.8);
    if (!validPhoto(data)) throw Error('Photo too large');
    return data;
  } finally { bitmap.close(); }
}
export const ATTACH_TEXT = {
  en: { photo: 'Photo (optional)', removePhoto: 'Remove photo', preview: 'Visit photo preview', storedPhoto: 'Photo saved with this visit', busy: 'Preparing photo…', error: 'Could not prepare this photo. Choose JPEG, PNG or WebP, up to 10 MB. Prepared photos must be under 700 KB.',
    location: 'Attach my location once', removeLocation: 'Remove location', waiting: 'Getting location…', failedLocation: 'Location unavailable or permission declined. You can save without it.', accuracy: 'Accuracy radius',
    info: 'One reduced photo per visit, up to 1024 pixels. Photos and optional coordinates stay on this device and are included in JSON export and backup (5 MB maximum backup). CSV does not contain attachments. Visit records have a 3 MB total limit. Browser storage can be cleared. Keep a backup. A photo does not identify a disease.',
    poor: 'Poor location accuracy; the position may be far from the finding.', reference: 'Photo reference only; no photo file was saved.',
  },
  de: { photo: 'Foto (optional)', removePhoto: 'Foto entfernen', preview: 'Vorschau des Besuchsfotos', storedPhoto: 'Bei diesem Besuch gespeichertes Foto', busy: 'Foto wird vorbereitet…', error: 'Foto konnte nicht vorbereitet werden. Wählen Sie JPEG, PNG oder WebP bis 10 MB. Aufbereitete Fotos müssen unter 700 KB bleiben.',
    location: 'Meinen Standort einmal anhängen', removeLocation: 'Standort entfernen', waiting: 'Standort wird ermittelt…', failedLocation: 'Standort nicht verfügbar oder Freigabe abgelehnt. Speichern ist ohne Standort möglich.', accuracy: 'Genauigkeitsradius',
    info: 'Ein verkleinertes Foto pro Besuch, bis 1024 Pixel. Fotos und optionale Koordinaten bleiben auf diesem Gerät und sind im JSON-Export und in der Sicherung enthalten (höchstens 5 MB pro Sicherung). CSV enthält keine Anhänge. Besuchseinträge haben eine Gesamtgrenze von 3 MB. Browserspeicher kann gelöscht werden. Bewahren Sie eine Sicherung auf. Ein Foto bestimmt keine Krankheit.',
    poor: 'Geringe Standortgenauigkeit; die Position kann weit von der Beobachtung entfernt liegen.', reference: 'Nur Fotoverweis; keine Fotodatei gespeichert.',
  },
};
