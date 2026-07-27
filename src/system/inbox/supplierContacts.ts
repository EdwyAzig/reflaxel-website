export interface SupplierEmailEntry {
  id: string;
  email: string;
  label?: string | null;
}

export interface SupplierContact {
  supplierId: string;
  name: string;
  email: string;
  emailType: 'order' | 'agent' | 'other';
  category?: string;
  label?: string;
}

type SupplierWithEmails = {
  id: string;
  name: string;
  orderEmail?: string | null;
  agentEmail?: string | null;
  category?: string | null;
  emails?: SupplierEmailEntry[];
};

function pushContact(
  contacts: SupplierContact[],
  seen: Set<string>,
  supplier: SupplierWithEmails,
  email: string,
  emailType: SupplierContact['emailType'],
  label?: string,
) {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return;
  const key = `${supplier.id}:${normalized}`;
  if (seen.has(key)) return;
  seen.add(key);
  contacts.push({
    supplierId: supplier.id,
    name: supplier.name,
    email: email.trim(),
    emailType,
    category: supplier.category || undefined,
    label,
  });
}

export function buildSupplierContacts(suppliers: SupplierWithEmails[]): SupplierContact[] {
  const contacts: SupplierContact[] = [];
  const seen = new Set<string>();

  for (const s of suppliers) {
    if (s.orderEmail?.trim()) {
      pushContact(contacts, seen, s, s.orderEmail, 'order', 'ordini');
    }
    if (s.agentEmail?.trim()) {
      pushContact(contacts, seen, s, s.agentEmail, 'agent', 'agente');
    }
    for (const row of s.emails || []) {
      if (row.email?.trim()) {
        pushContact(contacts, seen, s, row.email, 'other', row.label || undefined);
      }
    }
  }

  return contacts.sort((a, b) => a.name.localeCompare(b.name, 'it'));
}

export function filterSupplierContacts(contacts: SupplierContact[], query: string, limit = 20): SupplierContact[] {
  const q = query.trim().toLowerCase();
  if (!q) return contacts.slice(0, limit);
  return contacts
    .filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q) ||
        (c.label || '').toLowerCase().includes(q),
    )
    .slice(0, limit);
}

export function findSupplierByEmail(
  suppliers: SupplierWithEmails[],
  email: string,
): { supplierId: string; email: string } | null {
  const addr = email.trim().toLowerCase();
  if (!addr) return null;
  for (const s of suppliers) {
    if (s.orderEmail?.trim().toLowerCase() === addr) {
      return { supplierId: s.id, email: s.orderEmail.trim() };
    }
    if (s.agentEmail?.trim().toLowerCase() === addr) {
      return { supplierId: s.id, email: s.agentEmail.trim() };
    }
    for (const row of s.emails || []) {
      if (row.email?.trim().toLowerCase() === addr) {
        return { supplierId: s.id, email: row.email.trim() };
      }
    }
  }
  return null;
}

export function isEmailKnownForSupplier(supplier: SupplierWithEmails | null | undefined, email: string): boolean {
  if (!supplier) return false;
  const addr = email.trim().toLowerCase();
  if (!addr) return false;
  if (supplier.orderEmail?.trim().toLowerCase() === addr) return true;
  if (supplier.agentEmail?.trim().toLowerCase() === addr) return true;
  return (supplier.emails || []).some((row) => row.email?.trim().toLowerCase() === addr);
}

export function getPreferredSupplierEmail(supplier: {
  orderEmail?: string | null;
  agentEmail?: string | null;
  emails?: SupplierEmailEntry[];
}): string {
  return (
    supplier.orderEmail?.trim() ||
    supplier.agentEmail?.trim() ||
    supplier.emails?.[0]?.email?.trim() ||
    ''
  );
}

export function listSupplierEmailAddresses(supplier: SupplierWithEmails): Array<{ id?: string; email: string; label?: string }> {
  const rows: Array<{ id?: string; email: string; label?: string }> = [];
  const seen = new Set<string>();

  const add = (email?: string | null, label?: string, id?: string) => {
    const normalized = email?.trim().toLowerCase();
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    rows.push({ id, email: email!.trim(), label });
  };

  add(supplier.orderEmail, 'ordini');
  add(supplier.agentEmail, 'agente');
  for (const row of supplier.emails || []) {
    add(row.email, row.label || undefined, row.id);
  }

  return rows;
}
