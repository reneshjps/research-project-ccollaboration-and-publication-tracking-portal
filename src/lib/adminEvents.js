export const ADMIN_DATA_CHANGED_EVENT = 'researchhub:admin-data-changed'

export function notifyAdminDataChanged() {
  window.dispatchEvent(new Event(ADMIN_DATA_CHANGED_EVENT))
}
