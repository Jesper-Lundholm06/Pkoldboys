import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import StateMessage from '../ui/StateMessage'
import { buttonClass } from '../ui/buttonStyles'
import { normalizeTime } from '../../lib/formatTime'
import { tagColorClass } from './tagColors'
import CalendarEventForm from './CalendarEventForm'
import CalendarEventModal from './CalendarEventModal'
import InfoEventForm from './InfoEventForm'
import type { InfoEvent } from '../../data/infoEvents'

export type CalendarEvent = {
  id: number
  title: string
  event_date: string
  start_time: string | null
  end_time: string | null
  location: string | null
  tag: string | null
}

// Which table the calendar reads/writes. "calendar_events" (Våra aktiviteter) has
// end time, location and category tags; "info_events" (Kalender) is free text:
// title + optional start time + optional description, no tags.
export type CalendarSource = 'calendar_events' | 'info_events'

type AnyEvent = CalendarEvent | InfoEvent

// Source-specific optional fields, so the shared agenda rendering below can show
// whichever exist and simply omit the rest.
function eventDetails(event: AnyEvent) {
  if ('tag' in event) {
    return { endTime: event.end_time, location: event.location, tag: event.tag, description: null }
  }
  return { endTime: null, location: null, tag: null, description: event.description }
}

type AgendaRow =
  | { kind: 'week'; weekNumber: number }
  | { kind: 'day'; day: number; weekday: number }

// start_time/end_time are free text ("12:00"/"12.00") — normalize to
// minutes-since-midnight for sorting; missing/unparseable times sort last.
function parseTimeToMinutes(time: string | null): number {
  if (!time) return Infinity
  const [hoursStr, minutesStr] = time.trim().replace('.', ':').split(':')
  const hours = Number(hoursStr)
  const minutes = Number(minutesStr)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return Infinity
  return hours * 60 + minutes
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

// Builds an 'YYYY-MM-DD' key from local date parts (avoids the UTC-shift
// bug that new Date(...).toISOString() has for Sweden's UTC+1/+2 offset).
function dateKey(year: number, month: number, day: number) {
  return `${year}-${pad(month + 1)}-${pad(day)}`
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function weekdayAbbr(year: number, month: number, day: number) {
  const raw = new Date(year, month, day).toLocaleDateString('sv-SE', {
    weekday: 'short',
  })
  return capitalize(raw.replace(/\.$/, ''))
}

// Standard ISO-8601 week number (Monday-start weeks, week 1 contains the
// year's first Thursday).
function getISOWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

// Directional border-*-color utilities only (never the all-sides `border-{color}`
// shorthand) so today's left accent border and the divider's top border never fight
// over the same CSS property when combined on the same row.
function dayRowClasses(isToday: boolean, weekday: number) {
  if (isToday) return 'border-l-4 border-l-accent bg-accent/15'
  if (weekday === 0) return 'bg-red-50'
  if (weekday === 6) return 'bg-gray-50'
  return ''
}

// Thin top-border divider between rows; the first row gets none so it sits flush
// under the month-nav header instead of double-lining the card edge.
function dividerClass(index: number) {
  return index > 0 ? 'border-t border-t-gray-200' : ''
}

function dayNumberClass(weekday: number) {
  return weekday === 0 ? 'text-red-600' : 'text-primary'
}

type CalendarProps = {
  source?: CalendarSource
}

export default function Calendar({ source = 'calendar_events' }: CalendarProps) {
  const { isAdmin } = useAuth()

  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [events, setEvents] = useState<AnyEvent[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  // undefined = modal closed, null = modal open in create mode, an event = modal open
  // in edit mode for that event.
  const [modalEvent, setModalEvent] = useState<AnyEvent | null | undefined>(
    undefined,
  )
  const [actionError, setActionError] = useState<string | null>(null)

  function refreshEvents() {
    setReloadKey((key) => key + 1)
  }

  useEffect(() => {
    let cancelled = false
    setEvents(null)
    setError(null)

    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate()
    const firstDay = dateKey(cursor.year, cursor.month, 1)
    const lastDay = dateKey(cursor.year, cursor.month, daysInMonth)

    supabase
      .from(source)
      .select('*')
      .gte('event_date', firstDay)
      .lte('event_date', lastDay)
      .order('event_date', { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          console.error(`Failed to fetch "${source}":`, error)
          setError(error.message)
          return
        }
        setEvents(data as AnyEvent[])
      })

    return () => {
      cancelled = true
    }
  }, [source, cursor.year, cursor.month, reloadKey])

  function handleSaved() {
    setModalEvent(undefined)
    refreshEvents()
  }

  async function handleDelete(id: number | string) {
    if (!window.confirm('Ta bort händelsen?')) {
      return
    }

    setActionError(null)
    const { error: deleteError } = await supabase
      .from(source)
      .delete()
      .eq('id', id)

    if (deleteError) {
      setActionError('Kunde inte ta bort händelsen just nu.')
      return
    }

    if (modalEvent && modalEvent.id === id) {
      setModalEvent(undefined)
    }

    refreshEvents()
  }

  function goToPrevMonth() {
    setCursor(({ year, month }) =>
      month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 },
    )
  }

  function goToNextMonth() {
    setCursor(({ year, month }) =>
      month === 11 ? { year: year + 1, month: 0 } : { year, month: month + 1 },
    )
  }

  function goToToday() {
    const now = new Date()
    setCursor({ year: now.getFullYear(), month: now.getMonth() })
  }

  const monthLabel = capitalize(
    new Date(cursor.year, cursor.month, 1).toLocaleDateString('sv-SE', {
      month: 'long',
      year: 'numeric',
    }),
  )

  const eventsByDay = new Map<number, AnyEvent[]>()
  if (events) {
    for (const event of events) {
      const day = Number(event.event_date.slice(8, 10))
      const list = eventsByDay.get(day) ?? []
      list.push(event)
      eventsByDay.set(day, list)
    }
    for (const list of eventsByDay.values()) {
      list.sort(
        (a, b) => parseTimeToMinutes(a.start_time) - parseTimeToMinutes(b.start_time),
      )
    }
  }

  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate()

  const rows: AgendaRow[] = []
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(cursor.year, cursor.month, day)
    const weekday = date.getDay()
    if (weekday === 1 && day !== 1) {
      rows.push({ kind: 'week', weekNumber: getISOWeek(date) })
    }
    rows.push({ kind: 'day', day, weekday })
  }

  const today = new Date()
  const isCurrentMonth =
    cursor.year === today.getFullYear() && cursor.month === today.getMonth()

  const navButtonClass =
    'flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-primary bg-white text-2xl font-bold text-primary shadow-sm hover:bg-gray-50 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent'

  return (
    <div className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={goToToday}
          className="text-base font-semibold text-primary hover:underline focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          Gå till idag
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setModalEvent(null)}
            className={buttonClass('primary')}
          >
            + Ny händelse
          </button>
        )}
      </div>

      {isAdmin && actionError && (
        <div className="mb-4">
          <StateMessage variant="error">{actionError}</StateMessage>
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={goToPrevMonth}
          aria-label="Föregående månad"
          className={navButtonClass}
        >
          ◀
        </button>
        <p className="text-2xl font-bold text-primary">{monthLabel}</p>
        <button
          type="button"
          onClick={goToNextMonth}
          aria-label="Nästa månad"
          className={navButtonClass}
        >
          ▶
        </button>
      </div>

      <div className="mt-6">
        {events === null && error === null && (
          <StateMessage>Laddar kalender…</StateMessage>
        )}

        {error !== null && (
          <StateMessage variant="error">
            Kunde inte hämta kalendern just nu.
          </StateMessage>
        )}

        {events !== null && error === null && (
          <ul className="flex flex-col overflow-hidden rounded-md">
            {rows.map((row, index) => {
              if (row.kind === 'week') {
                return (
                  <li
                    key={`week-${index}`}
                    className={`bg-gray-100 px-3 py-1 text-center text-xs font-semibold uppercase tracking-wide text-gray-500 ${dividerClass(index)}`}
                  >
                    v.{row.weekNumber}
                  </li>
                )
              }

              const { day, weekday } = row
              const dayEvents = eventsByDay.get(day) ?? []
              const isToday = isCurrentMonth && day === today.getDate()

              return (
                <li
                  key={`day-${day}`}
                  className={`flex items-start gap-4 px-3 py-2 ${dividerClass(index)} ${dayRowClasses(isToday, weekday)}`}
                >
                  <div className="w-14 shrink-0 text-center">
                    <p
                      className={`text-lg font-bold leading-none ${dayNumberClass(weekday)}`}
                    >
                      {day}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold uppercase text-gray-500">
                      {weekdayAbbr(cursor.year, cursor.month, day)}
                    </p>
                  </div>

                  {dayEvents.length > 0 && (
                    <ul className="flex min-w-0 flex-1 flex-col gap-3 py-0.5">
                      {dayEvents.map((event) => {
                        const details = eventDetails(event)
                        const startTime = event.start_time
                          ? normalizeTime(event.start_time)
                          : ''
                        const endTime = details.endTime
                          ? normalizeTime(details.endTime)
                          : ''

                        return (
                          <li
                            key={event.id}
                            className="flex flex-wrap items-start gap-3"
                          >
                            {(startTime || endTime) && (
                              <div className="w-16 shrink-0">
                                {startTime && (
                                  <p className="text-base font-semibold text-text">
                                    {startTime}
                                  </p>
                                )}
                                {endTime && (
                                  <p className="text-sm text-gray-400">
                                    {endTime}
                                  </p>
                                )}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-lg font-bold text-text">
                                  {event.title}
                                </p>
                                {details.tag && (
                                  <span
                                    className={`rounded-full px-3 py-0.5 text-sm font-semibold ${tagColorClass(details.tag)}`}
                                  >
                                    {details.tag}
                                  </span>
                                )}
                              </div>
                              {details.location && (
                                <p className="mt-1 text-base text-gray-500">
                                  {details.location}
                                </p>
                              )}
                              {details.description && (
                                <p className="mt-1 whitespace-pre-line text-base text-gray-500">
                                  {details.description}
                                </p>
                              )}
                              {isAdmin && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setModalEvent(event)}
                                    className="min-h-9 rounded-md border-2 border-primary bg-white px-3 py-1 text-sm font-semibold text-primary hover:bg-gray-50 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                                  >
                                    Ändra
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(event.id)}
                                    className="min-h-9 rounded-md border-2 border-danger bg-white px-3 py-1 text-sm font-semibold text-danger hover:bg-danger-light focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                                  >
                                    Ta bort
                                  </button>
                                </div>
                              )}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {isAdmin && modalEvent !== undefined && (
        <CalendarEventModal
          title={modalEvent ? 'Ändra händelse' : 'Ny händelse'}
          onClose={() => setModalEvent(undefined)}
        >
          {/* modalEvent always comes from this calendar's own source, so the casts hold. */}
          {source === 'info_events' ? (
            <InfoEventForm
              key={modalEvent?.id ?? 'new'}
              event={modalEvent as InfoEvent | null}
              onSaved={handleSaved}
              onCancel={() => setModalEvent(undefined)}
            />
          ) : (
            <CalendarEventForm
              key={modalEvent?.id ?? 'new'}
              event={modalEvent as CalendarEvent | null}
              onSaved={handleSaved}
              onCancel={() => setModalEvent(undefined)}
            />
          )}
        </CalendarEventModal>
      )}
    </div>
  )
}
