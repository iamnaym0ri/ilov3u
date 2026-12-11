// A birthday as a month and a day (no year: phase 5d keeps only what the greeting needs). Used on the
// name step (onboarding) and the Me tab's card; the value is sealed in the person's profile item.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export default function BirthdayFields({ month, day, onMonth, onDay, labelledBy, className = "" }) {
  const days = month ? DAYS_IN[Number(month) - 1] : 31;
  return (
    <span className="birthday-fields" role="group" aria-labelledby={labelledBy}>
      <select
        className={className}
        aria-label="Month"
        value={month || ""}
        onChange={(event) => {
          const next = event.target.value ? Number(event.target.value) : "";
          onMonth(next);
          if (next && day && Number(day) > DAYS_IN[next - 1]) onDay(DAYS_IN[next - 1]);
        }}
      >
        <option value="">month</option>
        {MONTHS.map((name, i) => (
          <option key={name} value={i + 1}>
            {name}
          </option>
        ))}
      </select>
      <select className={className} aria-label="Day" value={day || ""} onChange={(event) => onDay(event.target.value ? Number(event.target.value) : "")}>
        <option value="">day</option>
        {Array.from({ length: days }, (_, i) => (
          <option key={i + 1} value={i + 1}>
            {i + 1}
          </option>
        ))}
      </select>
    </span>
  );
}

export { BirthdayFields };
