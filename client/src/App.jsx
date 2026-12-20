import { useCallback, useEffect, useRef, useState } from 'react';
import { CircleHelp, Clock3, Plus, RefreshCw, X, CircleCheck, TriangleAlert } from 'lucide-react';
import { cancel, getSchedule, reserve } from './api';
import { availableHours, fullDate, timeRange } from './schedule';
import Schedule from './components/Schedule';
import BookingForm from './components/BookingForm';
import Dialog from './components/Dialog';
import DayBookings from './components/DayBookings';

function Header({ showHelp }) {
  return <header>
    <div className="container nav">
      <div className="brand"><img src="/mark.svg" width="35" height="35" alt="" />LabSlot</div>
      <span className="lab-name">Electronics lab</span>
      <span className="hours"><Clock3 size={16} />09:00 – 17:00 IST</span>
      <button className="help" onClick={showHelp} aria-label="How it works">
        <CircleHelp size={18} /><span>How it works</span>
      </button>
    </div>
  </header>;
}

function App() {
  const [day, setDay] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState(null);
  const [formError, setFormError] = useState('');
  const [loadError, setLoadError] = useState(false);
  const active = useRef(null);
  const requested = useRef();

  // Ignore a slow first response if someone switches days twice in quick succession.
  const load = useCallback(async (date) => {
    active.current?.abort();
    active.current = new AbortController();
    const { signal } = active.current;
    requested.current = date;
    setLoading(true);
    setLoadError(false);
    try {
      const data = await getSchedule(date, signal);
      if (!signal.aborted) setDay(data);
    } catch (error) {
      if (!signal.aborted) {
        setLoadError(true);
        setModal(null);
        setFormError('');
        if (error.code === 'INVALID_DATE') requested.current = undefined;
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    return () => active.current?.abort();
  }, [load]);

  function close() {
    setModal(null);
    setFormError('');
  }

  function book(equipmentId, startHour) {
    setNotice(null);
    setModal({ type: 'book', equipmentId, startHour });
  }

  async function save(details) {
    if (saving) return;
    const creating = modal.type === 'book';
    setSaving(true);
    setFormError('');
    setNotice(null);
    try {
      const result = creating ? await reserve(details) : await cancel(modal.booking._id);
      close();
      const message = creating ? 'Booking confirmed for ' : 'Booking cancelled for ';
      setNotice({ text: message + result.teamName + ' · ' + timeRange(result.startHour) });
    } catch (error) {
      if (creating && ['SLOT_TAKEN', 'INVALID_HOUR', 'INVALID_TEAM'].includes(error.code)) {
        setFormError(error.message);
      } else {
        close();
        setNotice({ error: true, text: error.code ? error.message :
          'Could not confirm the change. Check the schedule before trying again.' });
      }
    } finally {
      await load(day.date);
      setSaving(false);
    }
  }

  const freeDevice = day?.equipment.find(item => availableHours(day, item._id).length);
  return <>
    <Header showHelp={() => setModal({ type: 'help' })} />
    <main className="container">
      <div className="heading">
        <div>
          <h1>Equipment schedule</h1>
          <p className="subtitle">Reserve a one-hour slot for your team.</p>
        </div>
        <div className="toolbar">
          <button className="secondary refresh" aria-label="Refresh schedule" title="Refresh schedule"
            disabled={loading || saving} onClick={() => { setNotice(null); load(requested.current); }}>
            <RefreshCw size={17} className={loading ? 'spin' : ''} />
          </button>
          <button className="primary" onClick={() => book(freeDevice._id, null)}
            disabled={loading || saving || loadError || !freeDevice}>
            <Plus size={19} />New booking
          </button>
        </div>
      </div>
      {notice && <div role="status" className={'notice' + (notice.error ? ' warning' : '')}>
        {notice.error ? <TriangleAlert size={18} /> : <CircleCheck size={18} />}{notice.text}
        <button aria-label="Dismiss message" className="icon-button" onClick={() => setNotice(null)}><X size={16} /></button>
      </div>}
      {loadError && <div role="alert" className="notice warning">
        Couldn’t load this schedule. Check the connection and refresh.
        <button className="retry" onClick={() => load(requested.current)}>Retry</button>
      </div>}
      {loading && !day && <p className="card empty" role="status">Loading equipment…</p>}
      {day && !loadError && <div className="day" aria-busy={loading}>
        <Schedule day={day} hasOpenSlots={Boolean(freeDevice)} loading={loading} onBook={book} onChange={date => {
          setNotice(null);
          load(date);
        }} />
        <DayBookings key={day.date} day={day} loading={loading} onCancel={(booking, name) =>
          setModal({ type: 'cancel', booking, name })} />
      </div>}
    </main>
    {modal?.type === 'book' && <BookingForm day={day} selection={modal} saving={saving}
      onSubmit={save} onClose={close} error={formError} />}
    {modal?.type === 'cancel' && <Dialog title="Cancel this booking?" onClose={close} busy={saving}>
      <p className="dialog-copy">Release the <b>{modal.name}</b> for <b>{modal.booking.teamName}</b> on {fullDate(day.date)}, {timeRange(modal.booking.startHour)} IST? Another team can book it immediately.</p>
      <div className="actions">
        <button disabled={saving} className="secondary" onClick={close}>Keep booking</button>
        <button disabled={saving} className="danger" onClick={() => save()}>{saving ? 'Cancelling…' : 'Yes, cancel'}</button>
      </div>
    </Dialog>}
    {modal?.type === 'help' && <Dialog title="How it works" onClose={close}>
      <ol className="instructions">
        <li>Pick a day in the next seven days. All times follow India Standard Time.</li>
        <li>Select a green plus for the equipment and hour you need. Enter your team name and confirm.</li>
        <li>To release a future hour, find the team under Reservations and choose Cancel.</li>
      </ol>
      <p className="dialog-copy">Use Refresh to see changes made in other tabs. This local demo has no sign-in. Use fictional team names.</p>
    </Dialog>}
  </>;
}

export default App;
