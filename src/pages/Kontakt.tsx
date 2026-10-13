import EditableText from '../components/content/EditableText'
import ContactCards from '../components/contacts/ContactCards'

// Shown until site_content "contact" has loaded (or if it can't be fetched).
const CONTACT_FALLBACK =
  'Har du frågor eller vill veta mer om PK Oldboys? Hör gärna av dig via telefon eller mejl – vi hjälper dig så gott vi kan.'

export default function Kontakt() {
  return (
    <div>
      <h1>Kontakt</h1>

      <EditableText contentKey="contact" fallback={CONTACT_FALLBACK} />

      <ContactCards table="contacts" />
    </div>
  )
}
