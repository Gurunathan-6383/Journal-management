import React, { useEffect, useState } from 'react';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import FileUpload from '../../components/FileUpload';

export default function AdminWebsiteSettings() {
  const { notify, refreshSite } = useApp();
  const [settings, setSettings] = useState(null);
  const [tab, setTab] = useState('general');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/settings').then((r) => {
      const s = r.data || {};
      s.contact = s.contact || {};
      if (!Array.isArray(s.contact.emails)) s.contact.emails = s.contact.email ? [s.contact.email] : [];
      if (!Array.isArray(s.contact.phones)) s.contact.phones = s.contact.phone ? [s.contact.phone] : [];
      s.contact.emails = s.contact.emails.map((v) => String(v || '')).filter((v) => v.trim() !== '');
      s.contact.phones = s.contact.phones.map((v) => String(v || '')).filter((v) => v.trim() !== '');
      setSettings(s);
    }).catch(() => {});
  }, []);

  const setPath = (path, value) => {
    setSettings((s) => {
      const copy = JSON.parse(JSON.stringify(s));
      let obj = copy;
      for (let i = 0; i < path.length - 1; i++) obj = obj[path[i]] || (obj[path[i]] = {});
      obj[path[path.length - 1]] = value;
      return copy;
    });
  };

  const val = (path, fallback = '') => {
    let obj = settings;
    for (const p of path) obj = obj?.[p];
    return obj !== undefined ? obj : fallback;
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = JSON.parse(JSON.stringify(settings || {}));
      payload.contact = payload.contact || {};
      const emails = (Array.isArray(payload.contact.emails) ? payload.contact.emails : []).map((v) => String(v || '').trim()).filter(Boolean);
      const phones = (Array.isArray(payload.contact.phones) ? payload.contact.phones : []).map((v) => String(v || '').trim()).filter(Boolean);
      payload.contact.emails = emails;
      payload.contact.phones = phones;
      payload.contact.email = emails[0] || '';
      payload.contact.phone = phones[0] || '';
      const res = await api.put('/settings', payload);
      const s = res.data.settings || payload;
      s.contact = s.contact || {};
      if (!Array.isArray(s.contact.emails)) s.contact.emails = s.contact.email ? [s.contact.email] : [];
      if (!Array.isArray(s.contact.phones)) s.contact.phones = s.contact.phone ? [s.contact.phone] : [];
      setSettings(s);
      await refreshSite();
      notify('Website settings saved');
    } catch (e) { notify(errMsg(e), 'error'); }
    finally { setSaving(false); }
  };

  if (!settings) return <div className="text-center py-5">Loading settings...</div>;

  const TextField = ({ label, path, type = 'text', rows = 0, placeholder = '' }) => (
    <div className="mb-3">
      <label className="form-label">{label}</label>
      {rows ? <textarea rows={rows} className="form-control" placeholder={placeholder} value={val(path)} onChange={(e) => setPath(path, e.target.value)} />
        : <input type={type} className="form-control" placeholder={placeholder} value={val(path)} onChange={(e) => setPath(path, e.target.value)} />}
    </div>
  );
  const ColorField = ({ label, path }) => (
    <div className="mb-3">
      <label className="form-label">{label}</label>
      <div className="input-group"><input type="color" className="form-control form-control-color" value={val(path, '#000000') || '#000000'} onChange={(e) => setPath(path, e.target.value)} /><input className="form-control" value={val(path)} onChange={(e) => setPath(path, e.target.value)} /></div>
    </div>
  );
  const NumField = ({ label, path, min = 0, max = 9999 }) => (
    <div className="mb-3"><label className="form-label">{label}</label><input type="number" min={min} max={max} className="form-control" value={val(path)} onChange={(e) => setPath(path, Number(e.target.value))} /></div>
  );

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div><h4 className="fw-bold mb-0">Website Settings</h4><p className="text-muted small mb-0">Full control over branding, appearance, colors, typography and content</p></div>
        <button disabled={saving} className="btn btn-primary btn-sm" onClick={save}><i className="bi bi-save me-1" />{saving ? 'Saving...' : 'Save All Settings'}</button>
      </div>
      <ul className="nav nav-tabs mb-3 flex-wrap">
        {[['general', 'Branding & Header'], ['appearance', 'Theme & Typography'], ['home', 'Home Content'], ['footer', 'Footer & Contact'], ['seo', 'SEO']].map(([k, l]) => (
          <li className="nav-item" key={k}><button className={`nav-link ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{l}</button></li>
        ))}
      </ul>
      <div className="admin-card">
        {tab === 'general' && (
          <div className="row g-3">
            <div className="col-md-6"><TextField label="Website Name" path={['siteName']} /></div>
            <div className="col-md-6"><TextField label="Tagline" path={['tagline']} /></div>
            <div className="col-md-6"><label className="form-label">Website Logo</label><FileUpload value={val(['logo'])} onChange={(v) => setPath(['logo'], v)} type="images" /></div>
            <div className="col-md-6"><label className="form-label">Favicon</label><FileUpload value={val(['favicon'])} onChange={(v) => setPath(['favicon'], v)} type="images" /></div>
            <div className="col-12"><hr /><h6 className="fw-bold">Top Information Bar</h6></div>
            <div className="col-md-6"><TextField label="Contact Email" path={['topBar', 'email']} /></div>
            <div className="col-md-6"><TextField label="Phone Number" path={['topBar', 'phone']} /></div>
            <div className="col-12"><hr /><h6 className="fw-bold">Header & Navigation</h6></div>
            <div className="col-md-3"><NumField label="Header Logo Size (px)" path={['nav', 'logoSize']} /></div>
            <div className="col-md-3"><NumField label="Header Height (px)" path={['nav', 'height']} /></div>
            <div className="col-md-3"><NumField label="Navbar Spacing (px)" path={['nav', 'spacing']} /></div>
            <div className="col-md-3"><ColorField label="Header Background" path={['nav', 'backgroundColor']} /></div>
            <div className="col-12"><ColorField label="Navbar Text Color" path={['nav', 'textColor']} /></div>
          </div>
        )}
        {tab === 'appearance' && (
          <div className="row g-3">
            <div className="col-md-4"><ColorField label="Primary Color" path={['theme', 'primaryColor']} /></div>
            <div className="col-md-4"><ColorField label="Secondary Color" path={['theme', 'secondaryColor']} /></div>
            <div className="col-md-4"><ColorField label="Background Color" path={['theme', 'backgroundColor']} /></div>
            <div className="col-md-4"><ColorField label="Text Color" path={['theme', 'textColor']} /></div>
            <div className="col-md-6">
              <label className="form-label">Font Family</label>
              <select className="form-select" value={val(['theme', 'fontFamily'])} onChange={(e) => setPath(['theme', 'fontFamily'], e.target.value)}>
                <option value="Inter, Arial, sans-serif">Inter / Arial</option>
                <option value="Georgia, serif">Georgia / Serif</option>
                <option value="'Times New Roman', serif">Times New Roman</option>
                <option value="'Playfair Display', Georgia, serif">Playfair Display</option>
                <option value="Verdana, sans-serif">Verdana</option>
              </select>
            </div>
            <div className="col-md-3"><NumField label="Default Font Size (px)" path={['theme', 'baseFontSize']} min={12} max={24} /></div>
            <div className="col-md-3"><NumField label="Container Width (px)" path={['theme', 'containerWidth']} min={900} max={1600} /></div>
            <div className="col-md-3"><NumField label="Section Spacing (px)" path={['theme', 'sectionSpacing']} min={16} max={180} /></div>
            <div className="col-md-3"><NumField label="Border Radius (px)" path={['theme', 'borderRadius']} min={0} max={40} /></div>
            <div className="col-12"><hr /><h6 className="fw-bold">Button Styles</h6></div>
            <div className="col-md-6"><ColorField label="Button Background Color" path={['theme', 'buttonBg']} /></div>
            <div className="col-md-6"><ColorField label="Button Text Color" path={['theme', 'buttonText']} /></div>
          </div>
        )}
        {tab === 'home' && (
          <div className="row g-3">
            <div className="col-12"><h6 className="fw-bold">Hero Section</h6></div>
            <div className="col-12"><TextField label="Main Heading" path={['hero', 'title']} /></div>
            <div className="col-12"><TextField label="Description" path={['hero', 'subtitle']} rows={3} /></div>
            <div className="col-md-6"><TextField label="Primary Button Text" path={['hero', 'primaryButtonText']} /></div>
            <div className="col-md-6"><TextField label="Primary Button Link" path={['hero', 'primaryButtonLink']} /></div>
            <div className="col-md-6"><TextField label="Secondary Button Text" path={['hero', 'secondaryButtonText']} /></div>
            <div className="col-md-6"><TextField label="Secondary Button Link" path={['hero', 'secondaryButtonLink']} /></div>
            <div className="col-md-6"><ColorField label="Hero Background Color" path={['hero', 'backgroundColor']} /></div>
            <div className="col-md-6"><ColorField label="Hero Text Color" path={['hero', 'textColor']} /></div>
            <div className="col-md-6"><NumField label="Overlay Opacity (0-1)" path={['hero', 'overlayOpacity']} min={0} max={1} /></div>
            <div className="col-md-6"><label className="form-label">Hero Background Image</label><FileUpload value={val(['hero', 'backgroundImage'])} onChange={(v) => setPath(['hero', 'backgroundImage'], v)} type="images" /></div>
            <div className="col-12"><hr /><h6 className="fw-bold">About Publisher</h6></div>
            <div className="col-12"><TextField label="Heading" path={['about', 'heading']} /></div>
            <div className="col-12"><TextField label="Introduction" path={['about', 'intro']} rows={2} /></div>
            {(val(['about', 'cards'], []) || []).map((c, i) => (
              <React.Fragment key={i}>
                <div className="col-md-4"><label className="form-label">Card {i + 1} Title</label><input className="form-control" value={c.title} onChange={(e) => { const arr = [...settings.about.cards]; arr[i] = { ...arr[i], title: e.target.value }; setPath(['about', 'cards'], arr); }} /></div>
                <div className="col-md-8"><label className="form-label">Card {i + 1} Text</label><input className="form-control" value={c.text} onChange={(e) => { const arr = [...settings.about.cards]; arr[i] = { ...arr[i], text: e.target.value }; setPath(['about', 'cards'], arr); }} /></div>
              </React.Fragment>
            ))}
            <div className="col-12"><hr /><h6 className="fw-bold">Publish With Us</h6></div>
            <div className="col-md-6"><TextField label="Heading" path={['publishWithUs', 'heading']} /></div>
            <div className="col-md-6"><TextField label="Subheading" path={['publishWithUs', 'subheading']} /></div>
            <div className="col-md-6"><TextField label="Button Text" path={['publishWithUs', 'ctaText']} /></div>
            <div className="col-md-6"><TextField label="Button Link" path={['publishWithUs', 'ctaLink']} /></div>
            <div className="col-12"><hr /><h6 className="fw-bold">Join as an Editor</h6></div>
            <div className="col-md-6"><TextField label="Heading" path={['joinEditor', 'heading']} /></div>
            <div className="col-md-6"><TextField label="Button Text" path={['joinEditor', 'buttonText']} /></div>
            <div className="col-12"><TextField label="Description" path={['joinEditor', 'text']} rows={2} /></div>
            <div className="col-12"><label className="form-label">Image</label><FileUpload value={val(['joinEditor', 'image'])} onChange={(v) => setPath(['joinEditor', 'image'], v)} type="images" /></div>
          </div>
        )}
        {tab === 'footer' && (
          <div className="row g-3">
            <div className="col-md-6"><ColorField label="Footer Background Color" path={['footer', 'backgroundColor']} /></div>
            <div className="col-md-6"><ColorField label="Footer Text Color" path={['footer', 'textColor']} /></div>
            <div className="col-12"><TextField label="Footer About Text" path={['footer', 'aboutText']} rows={3} /></div>
            <div className="col-12"><TextField label="Copyright" path={['footer', 'copyright']} /></div>
            <div className="col-12"><hr /><h6 className="fw-bold">Contact Details</h6></div>
            <div className="col-md-6"><TextField label="Contact Heading" path={['contact', 'heading']} /></div>
            <div className="col-md-6"><TextField label="Introduction" path={['contact', 'intro']} /></div>

            <div className="col-12"><hr /><h6 className="fw-bold">Address (Main Public Footer)</h6></div>
            <div className="col-12">
              <label className="form-label">Address</label>
              <textarea className="form-control" rows="4" placeholder="Enter full address" value={val(['contact','address'], '')}
                onChange={(e) => setPath(['contact','address'], e.target.value)} />
              <div className="d-flex gap-2 mt-2">
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setPath(['contact','address'], '')}>
                  <i className="bi bi-trash me-1" />Delete Address
                </button>
                <span className="form-text my-auto">Add or edit the address above, then click "Save All Settings".</span>
              </div>
            </div>

            <div className="col-12"><hr /><h6 className="fw-bold">Email Addresses (Main Public Footer)</h6></div>
            <div className="col-12">
              {(val(['contact','emails'], []) || []).map((email, i) => (
                <div className="d-flex gap-2 align-items-start mb-2" key={`email-${i}`}>
                  <input className="form-control" type="email" placeholder="director@example.com" value={email}
                    onChange={(e) => { const arr = [...(settings.contact?.emails || [])]; arr[i] = e.target.value; setPath(['contact','emails'], arr); }} />
                  <button type="button" className="btn btn-outline-danger" onClick={() => { const arr = [...(settings.contact?.emails || [])]; arr.splice(i,1); setPath(['contact','emails'], arr); }} title="Delete email">
                    <i className="bi bi-trash" />
                  </button>
                </div>
              ))}
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setPath(['contact','emails'], [...(settings.contact?.emails || []), ''])}>
                <i className="bi bi-plus-lg me-1" />Add Email Address
              </button>
            </div>

            <div className="col-12"><hr /><h6 className="fw-bold">Mobile Numbers (Main Public Footer)</h6></div>
            <div className="col-12">
              {(val(['contact','phones'], []) || []).map((phone, i) => (
                <div className="d-flex gap-2 align-items-start mb-2" key={`phone-${i}`}>
                  <input className="form-control" type="text" placeholder="+91 90000 00000" value={phone}
                    onChange={(e) => { const arr = [...(settings.contact?.phones || [])]; arr[i] = e.target.value; setPath(['contact','phones'], arr); }} />
                  <button type="button" className="btn btn-outline-danger" onClick={() => { const arr = [...(settings.contact?.phones || [])]; arr.splice(i,1); setPath(['contact','phones'], arr); }} title="Delete mobile number">
                    <i className="bi bi-trash" />
                  </button>
                </div>
              ))}
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setPath(['contact','phones'], [...(settings.contact?.phones || []), ''])}>
                <i className="bi bi-plus-lg me-1" />Add Mobile Number
              </button>
              <div className="form-text mt-2">Changes appear on the main public website footer after clicking "Save All Settings".</div>
            </div>
            <div className="col-12"><hr /><h6 className="fw-bold">Social Media Links</h6></div>
            {['facebook', 'twitter', 'linkedin', 'instagram'].map((s) => (
              <div className="col-md-6" key={s}><TextField label={s.charAt(0).toUpperCase() + s.slice(1) + ' URL'} path={['footer', 'social', s]} /></div>
            ))}
          </div>
        )}
        {tab === 'seo' && (
          <div className="row g-3">
            <div className="col-12"><TextField label="Default Meta Title" path={['seo', 'defaultMetaTitle']} /></div>
            <div className="col-12"><TextField label="Default Meta Description" path={['seo', 'defaultMetaDescription']} rows={3} /></div>
          </div>
        )}
      </div>
    </div>
  );
}
