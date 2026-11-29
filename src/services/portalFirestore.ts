import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { portalAuth, portalDb } from '../lib/firebase';
import {
  AuditLogEntry,
  ManualArticle,
  PortalAnnouncement,
  PortalApp,
} from '../types/portal';

const COLLECTIONS = {
  announcements: 'portal_announcements',
  manual: 'portal_manual',
  appsMeta: 'portal_apps_meta',
  auditLogs: 'portal_audit_logs',
  userPrefs: 'portal_user_prefs',
} as const;

export interface PortalCloudSnapshot {
  announcements: PortalAnnouncement[] | null;
  manualArticles: ManualArticle[] | null;
  appsMeta: PortalApp[] | null;
  auditLogs: AuditLogEntry[] | null;
  pinnedIds: string[] | null;
  recentVisits: Record<string, string> | null;
}

function canUsePortalFirestore(): boolean {
  return Boolean(portalDb && portalAuth?.currentUser);
}

/**
 * 從獨立 ltps-portal Firebase 專案的 Firestore 載入入口資料（公告、手冊、系統顯示設定、個人偏好與稽核日誌）。
 */
export async function loadPortalCloudData(
  uid: string,
  isAdmin: boolean,
): Promise<{ ok: boolean; data?: PortalCloudSnapshot; error?: string }> {
  if (!portalDb || !portalAuth?.currentUser) {
    return { ok: false, error: 'ltps-portal Firestore 尚未連線或尚未取得跨專案憑證。' };
  }

  try {
    const [announcementsSnap, manualSnap, appsMetaSnap, prefsSnap, logsSnap] =
      await Promise.all([
        getDocs(collection(portalDb, COLLECTIONS.announcements)),
        getDocs(collection(portalDb, COLLECTIONS.manual)),
        getDocs(collection(portalDb, COLLECTIONS.appsMeta)),
        getDoc(doc(portalDb, COLLECTIONS.userPrefs, uid)),
        isAdmin
          ? getDocs(
              query(
                collection(portalDb, COLLECTIONS.auditLogs),
                orderBy('timestamp', 'desc'),
                limit(200),
              ),
            ).catch(() => null)
          : Promise.resolve(null),
      ]);

    const announcements = announcementsSnap.empty
      ? null
      : announcementsSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<PortalAnnouncement, 'id'>) }))
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    const manualArticles = manualSnap.empty
      ? null
      : manualSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ManualArticle, 'id'>),
        }));

    const appsMeta = appsMetaSnap.empty
      ? null
      : appsMetaSnap.docs.map((d) => ({
          ...(d.data() as PortalApp),
          appId: d.id,
        }));

    const auditLogs =
      logsSnap && !logsSnap.empty
        ? logsSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AuditLogEntry, 'id'>),
          }))
        : null;

    const prefsData = prefsSnap.exists()
      ? (prefsSnap.data() as {
          pinnedIds?: string[];
          recentVisits?: Record<string, string>;
        })
      : null;

    return {
      ok: true,
      data: {
        announcements,
        manualArticles,
        appsMeta,
        auditLogs,
        pinnedIds: Array.isArray(prefsData?.pinnedIds) ? prefsData.pinnedIds : null,
        recentVisits:
          prefsData?.recentVisits && typeof prefsData.recentVisits === 'object'
            ? prefsData.recentVisits
            : null,
      },
    };
  } catch (err: unknown) {
    const e = err as { message?: string };
    return {
      ok: false,
      error: e?.message || '讀取 ltps-portal Firestore 失敗，請確認已部署 firestore.rules。',
    };
  }
}

export async function savePortalAnnouncementToCloud(
  announcement: PortalAnnouncement,
): Promise<void> {
  if (!canUsePortalFirestore() || !portalDb) return;
  await setDoc(
    doc(portalDb, COLLECTIONS.announcements, announcement.id),
    announcement,
    { merge: true },
  );
}

export async function deletePortalAnnouncementFromCloud(id: string): Promise<void> {
  if (!canUsePortalFirestore() || !portalDb) return;
  await deleteDoc(doc(portalDb, COLLECTIONS.announcements, id));
}

export async function savePortalManualToCloud(article: ManualArticle): Promise<void> {
  if (!canUsePortalFirestore() || !portalDb) return;
  await setDoc(doc(portalDb, COLLECTIONS.manual, article.id), article, {
    merge: true,
  });
}

export async function deletePortalManualFromCloud(id: string): Promise<void> {
  if (!canUsePortalFirestore() || !portalDb) return;
  await deleteDoc(doc(portalDb, COLLECTIONS.manual, id));
}

export async function savePortalAppMetaToCloud(
  app: PortalApp,
  previousAppId?: string,
): Promise<void> {
  if (!canUsePortalFirestore() || !portalDb) return;
  if (previousAppId && previousAppId !== app.appId) {
    await deleteDoc(doc(portalDb, COLLECTIONS.appsMeta, previousAppId));
  }
  await setDoc(doc(portalDb, COLLECTIONS.appsMeta, app.appId), app, { merge: true });
}

export async function deletePortalAppMetaFromCloud(appId: string): Promise<void> {
  if (!canUsePortalFirestore() || !portalDb) return;
  await deleteDoc(doc(portalDb, COLLECTIONS.appsMeta, appId));
}

export async function replacePortalAppsMetaInCloud(apps: PortalApp[]): Promise<void> {
  if (!canUsePortalFirestore() || !portalDb) return;
  const batch = writeBatch(portalDb);
  for (const app of apps) {
    batch.set(doc(portalDb, COLLECTIONS.appsMeta, app.appId), app, { merge: true });
  }
  await batch.commit();
}

export async function appendPortalAuditLogToCloud(
  entry: AuditLogEntry,
): Promise<void> {
  if (!canUsePortalFirestore() || !portalDb) return;
  await setDoc(doc(portalDb, COLLECTIONS.auditLogs, entry.id), entry);
}

export async function savePortalUserPrefsToCloud(
  uid: string,
  prefs: { pinnedIds: string[]; recentVisits: Record<string, string> },
): Promise<void> {
  if (!canUsePortalFirestore() || !portalDb) return;
  await setDoc(
    doc(portalDb, COLLECTIONS.userPrefs, uid),
    {
      ...prefs,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  );
}
