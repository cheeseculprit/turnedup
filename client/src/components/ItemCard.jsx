import { Link } from 'react-router';
import { dayName } from '../format.js';
import { Art } from './Art.jsx';
import { Icon } from './Icon.jsx';

export const Picture = ({ item }) => (
  <div className="picture" data-type={item.type}>
    {item.image ? <img src={item.image} alt="" loading="lazy" /> : <Art category={item.category} />}
  </div>
);

export const TypeLabel = ({ item }) => (
  <span className="label" data-type={item.status === 'returned' ? 'returned' : item.type}>
    {item.status === 'returned' ? 'Returned' : item.type === 'lost' ? 'Lost' : 'Found'}
  </span>
);

export const ItemCard = ({ item }) => (
  <Link className="card" to={`/items/${item.id}`} data-returned={item.status === 'returned' ? '' : undefined}>
    <Picture item={item} />
    <div className="card-body">
      <TypeLabel item={item} />
      <h3>{item.title}</h3>
      <p><Icon name="pin" />{item.location}</p>
      <p><Icon name="calendar" />{item.type === 'lost' ? 'Lost' : 'Found'} {dayName(item.date)}</p>
    </div>
  </Link>
);
