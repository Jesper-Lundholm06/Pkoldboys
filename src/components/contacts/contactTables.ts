// Tables with the shared contact-card shape (see data/contacts.ts), and the Swedish
// UI texts for each, so Kontakt and Styrelse can share ContactCards + ContactForm.
export type ContactTable = 'contacts' | 'board_members'

export type ContactTableLabels = {
  newButton: string
  createTitle: string
  editTitle: string
  saveButton: string
  updateButton: string
  deleteConfirm: string
  deleteError: string
  saveError: string
  updateError: string
  loading: string
  fetchError: string
  empty: string
}

export const CONTACT_TABLE_LABELS: Record<ContactTable, ContactTableLabels> = {
  contacts: {
    newButton: '+ Ny kontakt',
    createTitle: 'Ny kontakt',
    editTitle: 'Ändra kontakt',
    saveButton: 'Spara kontakt',
    updateButton: 'Uppdatera kontakt',
    deleteConfirm: 'Ta bort kontakten?',
    deleteError: 'Kunde inte ta bort kontakten just nu.',
    saveError: 'Kunde inte spara kontakten just nu.',
    updateError: 'Kunde inte uppdatera kontakten just nu.',
    loading: 'Laddar kontakter…',
    fetchError: 'Kunde inte hämta kontakter just nu.',
    empty: 'Inga kontakter just nu.',
  },
  board_members: {
    newButton: '+ Ny styrelsemedlem',
    createTitle: 'Ny styrelsemedlem',
    editTitle: 'Ändra styrelsemedlem',
    saveButton: 'Spara styrelsemedlem',
    updateButton: 'Uppdatera styrelsemedlem',
    deleteConfirm: 'Ta bort styrelsemedlemmen?',
    deleteError: 'Kunde inte ta bort styrelsemedlemmen just nu.',
    saveError: 'Kunde inte spara styrelsemedlemmen just nu.',
    updateError: 'Kunde inte uppdatera styrelsemedlemmen just nu.',
    loading: 'Laddar styrelsen…',
    fetchError: 'Kunde inte hämta styrelsen just nu.',
    empty: 'Inga styrelsemedlemmar just nu.',
  },
}
