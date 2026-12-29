const day = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

export const formatDay = (date: Date) => day.format(date)
export const formatTimeRange = (start: Date, end: Date) => `${time.format(start)} to ${time.format(end)}`

/** yyyy-mm-dd in local time, the value of a date input. */
export const toDateValue = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
