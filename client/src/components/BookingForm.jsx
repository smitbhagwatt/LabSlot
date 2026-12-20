import { useState } from 'react';
import { availableHours, fullDate, timeRange } from '../schedule';
import Dialog from './Dialog';

export default function BookingForm({ day, selection, saving, onClose, onSubmit, error }) {
  const [equipmentId, setDevice] = useState(selection.equipmentId);
  const [hour, setHour] = useState(selection.startHour);
  const [team, setTeam] = useState('');
  const hours = availableHours(day, equipmentId);
  const selected = hours.some(slot => slot.startHour === hour);
  const invalid = team.trim().length < 2 || team.trim().length > 40;

  function submit(event) {
    event.preventDefault();
    if (!invalid && selected) {
      onSubmit({ equipmentId, labDate: day.date, startHour: hour, teamName: team.trim() });
    }
  }

  return <Dialog title="New booking" onClose={onClose} busy={saving}>
    <p className="subtitle">{fullDate(day.date)} · One hour · IST</p>
    <form onSubmit={submit}>
      <label>Equipment
        <select value={equipmentId} disabled={saving} onChange={event => {
          setDevice(event.target.value);
          setHour(null);
        }}>
          {day.equipment.map(item =>
            <option key={item._id} value={item._id}>{item.name} · {item.code}</option>)}
        </select>
      </label>
      <label>Time
        <select required value={selected ? hour : ''} onChange={event => setHour(Number(event.target.value))}
          disabled={saving || !hours.length}>
          <option value="" disabled>{hours.length ? 'Choose an hour' : 'No hours left for this device'}</option>
          {hours.map(slot => <option key={slot.startHour} value={slot.startHour}>
            {timeRange(slot.startHour)}
          </option>)}
        </select>
      </label>
      <label>Team name
        <input type="text" autoComplete="off" value={team} onChange={event => setTeam(event.target.value)}
          placeholder="e.g. Team Atlas" disabled={saving} required minLength={2} maxLength={40} />
      </label>
      {team && invalid && <span className="field-error">Use at least two non-space characters.</span>}
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="actions">
        <button type="button" className="secondary" onClick={onClose} disabled={saving}>Go back</button>
        <button className="primary" disabled={!selected || invalid || saving}>
          {saving ? 'Saving…' : 'Confirm booking'}
        </button>
      </div>
    </form>
  </Dialog>;
}
