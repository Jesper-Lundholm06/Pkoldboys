import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { normalizeTime } from '../../lib/formatTime'
import { buttonClass } from '../ui/buttonStyles'
import StateMessage from '../ui/StateMessage'
import type { InfoEvent } from '../../data/infoEvents'

type FormFields = {
  event_date: string
  start_time: string
  title: string
  description: string
}

type InfoEventFormProps = {
  // undefined/null = create mode, an event = edit mode (pre-filled).
  event?: InfoEvent | null
  onSaved: (mode: 'created' | 'updated') => void
  onCancel: () => void
}

// Create/edit form for info_events (free-text events on the Kalender page, no tags).
// Same pattern as CalendarEventForm; pass a changing `key` from the caller when
// switching which event is being edited.
export default function InfoEventForm({ event, onSaved, onCancel }: InfoEventFormProps) {
  const [form, setForm] = useState<FormFields>({
    event_date: event?.event_date ?? '',
    start_time: event?.start_time ?? '',
    title: event?.title ?? '',
    description: event?.description ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const editingId = event?.id ?? null

  function updateField(field: keyof FormFields, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault()
    setSaveError(null)
    setSaving(true)

    const payload = {
      event_date: form.event_date,
      start_time: normalizeTime(form.start_time) || null,
      title: form.title.trim(),
      description: form.description.trim() || null,
    }

    if (editingId) {
      const { error } = await supabase
        .from('info_events')
        .update(payload)
        .eq('id', editingId)

      setSaving(false)

      if (error) {
        setSaveError('Kunde inte uppdatera händelsen just nu.')
        return
      }

      onSaved('updated')
      return
    }

    const { error } = await supabase.from('info_events').insert(payload)

    setSaving(false)

    if (error) {
      setSaveError('Kunde inte spara händelsen just nu.')
      return
    }

    onSaved('created')
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="info-event-date" className="label">
          Datum
        </label>
        <input
          id="info-event-date"
          type="date"
          required
          value={form.event_date}
          onChange={(e) => updateField('event_date', e.target.value)}
          className="input"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="info-event-start-time" className="label">
          Tid (valfritt)
        </label>
        <input
          id="info-event-start-time"
          type="text"
          placeholder="t.ex. 18:30"
          value={form.start_time}
          onChange={(e) => updateField('start_time', e.target.value)}
          className="input"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="info-event-title" className="label">
          Rubrik
        </label>
        <input
          id="info-event-title"
          type="text"
          required
          value={form.title}
          onChange={(e) => updateField('title', e.target.value)}
          className="input"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="info-event-description" className="label">
          Beskrivning (valfritt)
        </label>
        <textarea
          id="info-event-description"
          rows={4}
          value={form.description}
          onChange={(e) => updateField('description', e.target.value)}
          className="input"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={saving} className={buttonClass('primary')}>
          {saving
            ? editingId
              ? 'Uppdaterar…'
              : 'Sparar…'
            : editingId
              ? 'Uppdatera händelse'
              : 'Spara händelse'}
        </button>

        {editingId && (
          <button type="button" onClick={onCancel} className={buttonClass('secondary')}>
            Avbryt
          </button>
        )}
      </div>

      {saveError && <StateMessage variant="error">{saveError}</StateMessage>}
    </form>
  )
}
