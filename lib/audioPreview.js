// One preview session at a time. A generation token cancels pending storage reads too.
// المؤذنون المدمجون بيتشغّلوا من رابط الموقع، والملفات المحلية من رابط مؤقت بيتلغى بعد التشغيل.
import { getMuezzinObjectUrl } from './audioStore.js';
import { findBuiltin, builtinSrc } from './builtinAdhan.js';

let active = null;
let generation = 0;

function release(session) {
  if (session.ownsUrl) URL.revokeObjectURL(session.url);
}

export function stopPreview() {
  generation++;
  if (!active) return;
  const old = active;
  active = null;
  old.audio.onended = null;
  old.audio.onerror = null;
  try { old.audio.pause(); } catch {}
  release(old);
}

export function previewingId() { return active ? active.id : null; }

/** @param {string} id @param {(state: string, text?: string) => void} onState */
export async function previewMuezzin(id, onState = () => {}) {
  stopPreview();
  const token = generation;
  const builtin = findBuiltin(id);
  if (builtin && builtin.available === false) {
    onState('error', 'غير متاح حالياً، وسيُضاف قريباً.');
    return;
  }
  let url;
  let ownsUrl = false;
  if (builtin) {
    url = builtinSrc(builtin, document.baseURI);
  } else {
    try { url = await getMuezzinObjectUrl(id); ownsUrl = true; }
    catch {
      if (token === generation) onState('error', 'تعذر قراءة الملف المحفوظ على الجهاز');
      return;
    }
  }
  if (token !== generation) { if (ownsUrl) URL.revokeObjectURL(url); return; }
  const audio = new Audio(url);
  const session = { id, audio, url, ownsUrl };
  active = session;
  const finish = () => {
    if (active !== session) return false;
    active = null;
    audio.onended = null;
    audio.onerror = null;
    release(session);
    return true;
  };
  audio.onended = () => { if (finish()) onState('stopped'); };
  audio.onerror = () => {
    if (finish()) {
      onState('error', builtin
        ? 'ملف هذا المؤذن غير متاح حالياً على الموقع. اختر مؤذنًا آخر أو نغمة التنبيه.'
        : 'المتصفح ما قدرش يشغّل الملف. ممكن الصيغة مش مدعومة أو الملف تالف.');
    }
  };
  try {
    await audio.play();
    if (active === session && token === generation) onState('playing');
  } catch {
    if (finish()) onState('error', 'تعذر تشغيل الملف. جرّب المعاينة مرة أخرى، أو اختر مؤذنًا آخر.');
  }
}
