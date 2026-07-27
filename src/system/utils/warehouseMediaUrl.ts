import { serverUtils } from '@cms/services/api';

/** Absolute URL for warehouse map images (planimetria, uploads). */
export function resolveWarehouseMediaUrl(fileUrl?: string | null): string {
  if (!fileUrl) return '';
  return serverUtils.getAttachmentUrl(fileUrl);
}
