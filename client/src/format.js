export const CATEGORIES = [
  ['electronics', 'Electronics'], ['keys', 'Keys'], ['cards', 'ID cards'],
  ['bags', 'Bags'], ['bottles', 'Bottles'], ['clothing', 'Clothing'],
  ['books', 'Books'], ['accessories', 'Accessories'], ['other', 'Other'],
];
export const categoryName = Object.fromEntries(CATEGORIES);

export const PLACES = [
  'Library', 'Cafeteria', 'Auditorium', 'Gym', 'Sports ground', 'Science Block', 'Computer lab',
  'Exam Hall', 'Hostel', 'Parking', 'Main Gate', 'Admin office',
];

export function localDay(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dayName(day) {
  if (day === localDay()) return 'today';
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (day === localDay(yesterday)) return 'yesterday';
  const date = new Date(`${day}T00:00`);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(!sameYear && { year: 'numeric' }) });
}

export const time = (at) => new Date(at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const shortWhen = (at) => (localDay(new Date(at)) === localDay() ? time(at) : dayName(localDay(new Date(at))));

// Both kinds of post are closed with the same status. A lost item its owner has back is
// "recovered"; a found item given back to its owner is "returned".
export const stage = (item) => (item.status === 'open' ? 'open' : item.type === 'lost' ? 'recovered' : 'returned');
// What the person who posted it did.
export const didWhat = (item) => ({ open: 'Posted by', returned: 'Returned by', recovered: 'Recovered by' })[stage(item)];
