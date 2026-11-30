/**
 * El color de cada estado de una solicitud de factura. El texto lo manda el
 * servidor (`status_label`).
 */

import type { InvoiceStatus } from '../api/types';
import { colors } from '../theme';

export const COLOR_FACTURA: Record<InvoiceStatus, string> = {
  received: colors.warning,
  in_process: colors.ink,
  issued: colors.success,
  rejected: colors.danger,
};
