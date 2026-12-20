// Compact illustrations keep the three lab instruments recognisable at table size.
function Rover() {
  return <>
    <path d="m12 18 15-6 14 6-15 7z" fill="#83c8ad"/>
    <path d="m12 18 14 7v9l-14-7zm14 7 15-7v9l-15 7z" fill="#b6e8ce"/>
    <path d="M24 17V6m0 0 5 2-5 2M12 19l-4-4m4 4 2-6 5-1"/>
    <g fill="#33594f"><circle cx="14" cy="27" r="5"/><circle cx="25" cy="33" r="5"/><circle cx="37" cy="29" r="5"/></g>
    <path d="M14 26v2m11 4v2m12-6v2" stroke="white"/>
    <rect x="8" y="13" width="11" height="7" rx="2" fill="white"/>
    <path d="M11 16v1m5-1v1"/>
  </>;
}
function Scope() {
  return <>
    <rect x="5" y="9" width="38" height="28" rx="4" fill="#c1d5ec"/>
    <rect x="9" y="13" width="21" height="19" rx="2" fill="#315070"/>
    <path d="M11 23h4l3-6 4 11 3-6h3" stroke="#abf2da"/>
    <circle cx="36.5" cy="17.5" r="3" fill="white"/>
    <path d="M34 25h1m3 0h1m-5 5h1m3 0h1M10 39h4m20 0h4"/>
  </>;
}
function Sensor() {
  return <>
    <path d="M12 6v36m6-36v36m6-36v36m6-36v36m6-36v36M6 12h36M6 18h36M6 24h36M6 30h36M6 36h36"/>
    <rect x="10" y="10" width="28" height="28" rx="4" fill="#f9c9a0"/>
    <rect x="15" y="15" width="18" height="18" rx="3" fill="#fff4dd"/>
    <circle cx="24" cy="24" r="6" fill="#c57643"/>
    <path d="M21 24a3 3 0 0 1 3-3" stroke="white"/>
  </>;
}

export default function DeviceIcon({ code }) {
  const Icon = code === 'RK-01' ? Rover : code === 'OS-01' ? Scope : Sensor;
  return <span className="device-icon" data-code={code} aria-hidden="true">
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round"><Icon /></svg>
  </span>;
}
