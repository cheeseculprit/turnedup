import { Link } from 'react-router';
import { dayName, didWhat, stage } from '../format.js';
import { Art } from './Art.jsx';
import { PersonLink } from './Face.jsx';
import { Icon } from './Icon.jsx';

export const Picture = ({ item }) => (
  <div className="picture" data-type={item.type}>
    {item.image ? <img src={item.image} alt="" loading="lazy" /> : <Art category={item.category} />}
  </div>
);

export const TypeLabel = ({ item }) => (
  <span className="label" data-type={item.status === 'returned' ? 'returned' : item.type}>
    {{ recovered: 'Recovered', returned: 'Returned' }[stage(item)] ?? (item.type === 'lost' ? 'Lost' : 'Found')}
  </span>
);

// The title's link covers the whole card; the person's link sits on top of it.
export const ItemCard = ({ item }) => (
  <article className="card" data-returned={item.status === 'returned' ? '' : undefined}>
    <Picture item={item} />
    <div className="card-body">
      <TypeLabel item={item} />
      <h3><Link to={`/items/${item.id}`}>{item.title}</Link></h3>
      <p><Icon name="pin" />{item.location}</p>
      <p><Icon name="calendar" />{item.type === 'lost' ? 'Lost' : 'Found'} {dayName(item.date)}</p>
      <PersonLink id={item.ownerId} name={item.ownerName} before={didWhat(item)} you="you" />
    </div>
  </article>
);
