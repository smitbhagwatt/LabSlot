import { useState } from 'react';
import { timeRange } from '../schedule';

export default function DayBookings({ day, onCancel, loading }) {
  const [history, setHistory] = useState(false);
  const visible = day.bookings.filter(b => b.status === (history ? 'cancelled' : 'confirmed'));
  return <section inert={loading} className="reservations" aria-label="Reservations">
    <div className="section-heading">
      <h2>Reservations <span className="count">{visible.length}</span></h2>
      <div className="filters">
        <button aria-pressed={!history} onClick={() => setHistory(false)}>Bookings</button>
        <button aria-pressed={history} onClick={() => setHistory(true)}>Cancelled</button>
      </div>
    </div>
    <div className="card">
      {!visible.length ? <p className="empty">
        {history ? 'No cancellations for this day.' : 'No reservations for this day. Choose an available hour above.'}
      </p> : <ul className="booking-list">
        {visible.map(booking => {
          const item = day.equipment.find(device => device._id === booking.equipmentId);
          const started = day.slots.find(slot => slot.startHour === booking.startHour)?.hasStarted;
          const state = history ? 'Cancelled' : started ? 'Elapsed' : 'Confirmed';
          const name = item?.name || 'Removed equipment';
          return <li key={booking._id}>
            <strong className="team"><span className="avatar" aria-hidden="true">
              {Array.from(booking.teamName)[0].toUpperCase()}
            </span>{booking.teamName}</strong>
            <span className="booked-device">{name}</span>
            <span className="time">{timeRange(booking.startHour)}</span>
            <span className={'state ' + state.toLowerCase()}>{state}</span>
            {!history && !started && <button className="cancel-link" onClick={() => onCancel(booking, name)}
              aria-label={'Cancel ' + booking.teamName + ' at ' + timeRange(booking.startHour)}>Cancel</button>}
          </li>;
        })}
      </ul>}
    </div>
  </section>;
}
