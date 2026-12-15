/**
 * Owner details for Impressum (§ 5 DDG) and Datenschutz (Art. 13 DSGVO).
 * TODO(owner): fill in before these pages go live. `null` renders as a
 * visible gap ("fehlt"), never as made-up data.
 */
export const legal = {
  /** Full name, or company name with legal form (e.g. "Max Muster UG (haftungsbeschränkt)"). */
  name: null as string | null,
  /** Only for companies: who represents it (e.g. "Geschäftsführer: Max Muster"). */
  representative: null as string | null,
  street: null as string | null,
  zipCity: null as string | null,
  country: "Deutschland",
  /** Must be a mailbox that is actually read. */
  email: null as string | null,
  /** Optional; the e-mail address already counts as the fast contact. */
  phone: null as string | null,
  /** USt-IdNr., if there is one. */
  vatId: null as string | null,
  /** Commercial register (e.g. "Amtsgericht Musterstadt, HRB 12345"), only for companies. */
  register: null as string | null,
  updated: "Dezember 2026",
};

export const legalComplete = Boolean(legal.name && legal.street && legal.zipCity && legal.email);
