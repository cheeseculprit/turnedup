import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { api, shrinkPhoto } from '../api.js';
import { Art } from '../components/Art.jsx';
import { Field } from '../components/Field.jsx';
import { Icon } from '../components/Icon.jsx';
import { CATEGORIES, PLACES, localDay } from '../format.js';
import { useSession } from '../session.jsx';

export default function PostForm() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, notify } = useSession();
  const [form, setForm] = useState(id ? null : {
    type: params.get('type') === 'found' ? 'found' : 'lost', title: '', description: '', category: '', location: '', date: localDay(),
  });
  const [photo, setPhoto] = useState({}); // { url, blob } for a new one, { url } for a saved one
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const fileInput = useRef();

  useEffect(() => {
    if (!id) return;
    api(`/items/${id}`).then(({ item }) => {
      if (item.ownerId !== user.id) return navigate(`/items/${id}`, { replace: true });
      const { type, title, description, category, location, date } = item;
      setForm({ type, title, description, category, location, date });
      setPhoto({ url: item.image, saved: item.image });
    }, (e) => setErrors({ load: e.message }));
  }, [id, user.id, navigate]);
  useEffect(() => () => { if (photo.blob) URL.revokeObjectURL(photo.url); }, [photo]);

  if (errors.load) return <div className="empty page"><h1>{errors.load}</h1><Link className="btn" to="/">Browse items</Link></div>;
  if (!form) return <p className="wait">Loading</p>;

  const lost = form.type === 'lost';
  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
  };
  const bind = (key) => ({ id: key, name: key, value: form[key], onChange: (e) => set(key, e.target.value) });

  async function pick(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const blob = await shrinkPhoto(file);
      setPhoto((p) => ({ saved: p.saved, blob, url: URL.createObjectURL(blob) }));
      setErrors((old) => ({ ...old, image: undefined }));
    } catch (err) {
      setErrors((old) => ({ ...old, image: err.message }));
    }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const body = new FormData();
    for (const [k, v] of Object.entries(form)) if (v) body.set(k, v);
    if (photo.blob) body.set('image', photo.blob, 'photo.jpg');
    else if (photo.saved && !photo.url) body.set('removeImage', 'true');
    try {
      const { item } = await api(id ? `/items/${id}` : '/items', { method: id ? 'PUT' : 'POST', body });
      notify(id ? 'Changes saved' : 'Your post is live');
      navigate(`/items/${item.id}`, { replace: true });
    } catch (err) {
      const known = Object.keys(err.fields ?? {});
      setErrors(known.length ? err.fields : { form: err.message });
      setBusy(false);
      document.getElementById(known[0])?.focus();
    }
  }

  return (
    <div className="page narrow">
      <h1>{id ? 'Edit your post' : 'Post an item'}</h1>
      <form className="form" onSubmit={submit} noValidate>
        <div className="switch" role="group" aria-label="What happened">
          <button type="button" data-type="lost" aria-pressed={lost} onClick={() => set('type', 'lost')}>I lost it</button>
          <button type="button" data-type="found" aria-pressed={!lost} onClick={() => set('type', 'found')}>I found it</button>
        </div>

        <Field id="title" label="What is it?" error={errors.title}>
          <input {...bind('title')} maxLength={80} placeholder={lost ? 'Blue steel water bottle' : 'Set of keys'} />
        </Field>

        <fieldset id="category" tabIndex={-1} aria-describedby={errors.category && 'category-error'}>
          <legend>Category</legend>
          <div className="kinds">
            {CATEGORIES.map(([kind, name]) => (
              <button key={kind} type="button" aria-pressed={form.category === kind} onClick={() => set('category', kind)}><Art category={kind} />{name}</button>
            ))}
          </div>
          {errors.category && <p className="error" id="category-error">{errors.category}</p>}
        </fieldset>

        <div className="pair">
          <Field id="location" label={lost ? 'Where did you last have it?' : 'Where did you find it?'} error={errors.location}>
            <input {...bind('location')} maxLength={80} list="places" placeholder="Library, 2nd floor" autoComplete="off" />
          </Field>
          <datalist id="places">{PLACES.map((p) => <option key={p} value={p} />)}</datalist>
          <Field id="date" label="When?" error={errors.date}>
            <input {...bind('date')} type="date" max={localDay()} />
          </Field>
        </div>

        <Field id="description" label="Details (optional)" error={errors.description}
          hint={lost ? 'Colour, brand, marks, anything that helps someone spot it.' : 'Leave out one detail, so you can check who the real owner is.'}>
          <textarea {...bind('description')} rows={4} maxLength={1000} />
        </Field>

        <div>
          <span className="field-label">Photo (optional)</span>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={pick} aria-label="Photo file" />
          {photo.url ? (
            <div className="photo">
              <img src={photo.url} alt="Your photo" />
              <div className="row">
                <button type="button" className="btn plain" onClick={() => fileInput.current.click()}>Change</button>
                <button type="button" className="btn text" onClick={() => setPhoto((p) => ({ saved: p.saved }))}>Remove</button>
              </div>
            </div>
          ) : (
            <button type="button" className="photo-add" id="image" onClick={() => fileInput.current.click()}><Icon name="camera" />Add a photo</button>
          )}
          {errors.image && <p className="error" role="alert">{errors.image}</p>}
        </div>

        {errors.form && <p className="error" role="alert">{errors.form}</p>}
        <button className="btn wide" disabled={busy}>{busy ? 'Saving' : id ? 'Save changes' : lost ? 'Post lost item' : 'Post found item'}</button>
      </form>
    </div>
  );
}
