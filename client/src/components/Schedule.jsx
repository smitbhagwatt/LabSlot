import { useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';
import { formatDate, fullDate, hour, occupation, timeRange } from '../schedule';
import DeviceIcon from './DeviceIcon';

function DayStrip({ day, onChange }) {
  return <nav aria-label="Choose a date" className="dates">
    {day.dates.map((date, index) => (
      <button key={date} aria-pressed={date === day.date} onClick={event => {
        event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        onChange(date);
      }}>
        <span>{index === 0 ? 'Today' : formatDate(date, { weekday: 'short' })}</span>
        {formatDate(date, { day: 'numeric', month: 'short' })}
      </button>
    ))}
  </nav>;
}

function DeviceRow({ item, day, onBook, current }) {
  return <div className={'device-row' + (current ? ' current' : '')}>
    <div className="device">
      <DeviceIcon code={item.code} />
      <div><strong>{item.name}</strong><small>{item.code}</small></div>
    </div>
    {day.slots.map(({ startHour, hasStarted }) => {
      const booking = occupation(day, item._id, startHour);
      const type = hasStarted ? 'elapsed' : booking ? 'booked' : 'free';
      const label = hasStarted ? 'Elapsed' : booking ? 'Booked by ' + booking.teamName : 'Available';
      const description = [item.name, timeRange(startHour), label].join(', ');
      return <button key={startHour} className={'slot ' + type} disabled={type !== 'free'}
        title={description} aria-label={description} onClick={() => onBook(item._id, startHour)}>
        <span className="mobile-time">{hour(startHour)}</span>
        {type === 'free' ? <Plus size={16} /> :
          <span className="slot-label">{hasStarted ? '—' : booking.teamName}</span>}
      </button>;
    })}
  </div>;
}

export default function Schedule({ day, onChange, onBook, hasOpenSlots, loading }) {
  const [device, setDevice] = useState('');
  const currentId = day.equipment.find(item => item._id === device)?._id || day.equipment[0]?._id;
  return <>
    <DayStrip day={day} onChange={onChange} />
    <section inert={loading} className="card schedule" aria-labelledby="schedule-title">
      <div className="board-heading">
        <h2 id="schedule-title"><CalendarDays size={19} />{fullDate(day.date)}</h2>
        <div className="legend">
          <span className="free">Available</span>
          <span className="booked">Booked</span>
          <span className="elapsed">Elapsed</span>
        </div>
      </div>
      {day.equipment.length === 0 ? <p className="empty">No devices yet. Run the equipment seed to get started.</p> : <>
        <div className="head-row">
          <span>Equipment</span>
          {day.slots.map(slot => <span key={slot.startHour}>{hour(slot.startHour)}</span>)}
        </div>
        <label className="device-select">Equipment
          <select value={currentId} onChange={e => setDevice(e.target.value)}>
            {day.equipment.map(item => <option key={item._id} value={item._id}>{item.name} · {item.code}</option>)}
          </select>
        </label>
        {day.equipment.map(item => <DeviceRow key={item._id} item={item} day={day}
          current={currentId === item._id} onBook={onBook} />)}
        {!hasOpenSlots && <p className="empty">No open slots left on this day. Choose another date.</p>}
      </>}
    </section>
  </>;
}
