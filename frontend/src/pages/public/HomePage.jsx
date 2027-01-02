import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import api, { fileUrl, errMsg } from '../../lib/api';
import RichContent from '../../components/RichContent';

export default function HomePage() {
  const { settings, sections, notify } = useApp();
  const [journals, setJournals] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.get('/journals').then((r) => setJournals(r.data)).catch(() => {});
  }, []);

  if (!settings) return <div className="text-center py-5">Loading...</div>;

  const visibleSections = sections.filter((s) => s.page_key === 'home' && s.is_visible).sort((a, b) => a.sort_order - b.sort_order);
  const hero = settings.hero || {};
  const about = settings.about || {};
  const publish = settings.publishWithUs || {};
  const join = settings.joinEditor || {};
  const contact = settings.contact || {};

  const sectionStyle = (sec) => ({
    background: sec.background_color || undefined,
    color: sec.text_color || undefined,
    fontSize: sec.font_size ? `${sec.font_size}px` : undefined,
    paddingTop: sec.padding_top !== undefined ? `${sec.padding_top}px` : undefined,
    paddingBottom: sec.padding_bottom !== undefined ? `${sec.padding_bottom}px` : undefined,
    marginTop: sec.margin_top ? `${sec.margin_top}px` : undefined,
    marginBottom: sec.margin_bottom ? `${sec.margin_bottom}px` : undefined,
    textAlign: sec.text_align || undefined,
    backgroundColor: sec.section_key === 'hero' ? (hero.backgroundColor || sec.background_color || 'var(--brand-primary)') : sec.background_color || undefined,
    backgroundImage: sec.section_key === 'hero' && hero.backgroundImage ? `linear-gradient(rgba(0,0,0,${hero.overlayOpacity ?? .5}), rgba(0,0,0,${hero.overlayOpacity ?? .5})), url(${fileUrl(hero.backgroundImage)})` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  });

  const submitContact = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api.post('/contact', form);
      notify(res.data.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) { notify(errMsg(err), 'error'); }
    finally { setSending(false); }
  };

  const renderSection = (sec) => {
    const k = sec.section_key;
    const heading = sec.heading || '';
    const sub = sec.subheading || '';

    if (k === 'hero') {
      return (
        <section key={sec.id} className="hero-section" style={sectionStyle(sec)}>
          <div className={sec.width === 'full' ? 'px-4' : 'container'}>
            <span className="badge bg-light text-dark mb-3 px-3 py-2 rounded-pill" style={{ color: 'var(--brand-primary)' }}>
              <i className="bi bi-journal-check me-1" /> Peer-Reviewed Open Access Publishing
            </span>
            <h1 style={{ color: sec.text_color || '#ffffff' }}>{heading || hero.title}</h1>
            <p style={{ color: sec.text_color || '#eaf0f7' }}>{sub || hero.subtitle}</p>
            <div className="d-flex flex-wrap gap-3 mt-4">
              {hero.primaryButtonText !== undefined && hero.primaryButtonText !== '' && (
                <Link to={hero.primaryButtonLink || '/journals'} className="btn btn-light btn-lg">{hero.primaryButtonText}</Link>
              )}
              {hero.secondaryButtonText !== undefined && hero.secondaryButtonText !== '' && (
                <Link to={hero.secondaryButtonLink || '/submission'} className="btn btn-outline-light btn-lg">{hero.secondaryButtonText}</Link>
              )}
            </div>
          </div>
        </section>
      );
    }

    const inner = () => {
      switch (k) {
        case 'journals':
          return (
            <>
              <div className="text-center mb-5">
                <span className="kicker">Publications</span>
                <h2 className="section-heading">{heading || 'Our Journals'}</h2>
                <p className="section-sub">{sub}</p>
              </div>
              <div className="row g-4">
                {journals.length === 0 && <div className="col-12 text-center text-muted">No active journals yet.</div>}
                {journals.map((j) => (
                  <div className="col-lg-4 col-md-6" key={j.id}>
                    <div className="journal-card d-flex flex-column">
                      {j.cover_image ? (
                        <img loading="lazy" src={fileUrl(j.cover_image)} alt={j.full_name} className="journal-cover" />
                      ) : (
                        <div className="journal-cover-fallback">
                          <span className="abbr">{j.short_name || j.full_name.split(' ').map((w) => w[0]).join('').slice(0, 6)}</span>
                          <small className="mt-1 opacity-75">{j.issn_online || j.issn_print || 'Open Access Journal'}</small>
                        </div>
                      )}
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <h5 className="fw-bold mb-0">{j.full_name}</h5>
                      </div>
                      <div className="mb-2">
                        {j.open_access_status ? <span className="badge-oa me-2"><i className="bi bi-unlock me-1" />Open Access</span> : null}
                        {j.issn_print && <span className="meta-chip">Print ISSN: {j.issn_print}</span>}
                        {j.issn_online && <span className="meta-chip">Online ISSN: {j.issn_online}</span>}
                      </div>
                      <p className="text-muted small flex-grow-1">{j.short_description}</p>
                      <Link to={`/journals/${j.slug}`} className="btn btn-outline-primary btn-sm align-self-start mt-2">View Journal <i className="bi bi-arrow-right ms-1" /></Link>
                    </div>
                  </div>
                ))}
              </div>
            </>
          );
        case 'about':
          return (
            <>
              <div className="text-center mb-5">
                <span className="kicker">Who We Are</span>
                <h2 className="section-heading">{heading || about.heading}</h2>
                <p className="section-sub">{sub || about.intro}</p>
              </div>
              <div className="row g-4">
                {(about.cards || []).map((card, i) => (
                  <div className="col-lg-3 col-md-6" key={i}>
                    <div className="info-card">
                      <div className="icon-box"><i className="bi bi-patch-check" /></div>
                      <h5 className="fw-bold">{card.title}</h5>
                      <p className="text-muted small mb-0">{card.text}</p>
                    </div>
                  </div>
                ))}
                {sec.html_content && <div className="col-12"><RichContent html={sec.html_content} /></div>}
              </div>
            </>
          );
        case 'publish':
          return (
            <div className="row align-items-center g-4">
              <div className="col-lg-6">
                <span className="kicker">For Authors</span>
                <h2 className="section-heading">{heading || publish.heading}</h2>
                <p className="lead">{sub || publish.subheading}</p>
                <Link to={publish.ctaLink || '/submission'} className="btn btn-primary btn-lg mt-2">
                  {publish.ctaText || 'Submit Manuscript'} <i className="bi bi-arrow-right ms-1" />
                </Link>
              </div>
              <div className="col-lg-6">
                <div className="row g-3">
                  {(publish.features || []).map((f, i) => (
                    <div className="col-12" key={i}>
                      <div className="info-card d-flex gap-3 align-items-start py-3">
                        <div className="icon-box mb-0 flex-shrink-0"><i className="bi bi-check-circle" /></div>
                        <div><h6 className="fw-bold mb-1">{f.title}</h6><p className="text-muted small mb-0">{f.text}</p></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        case 'join':
          return (
            <div className="row align-items-center g-4">
              <div className="col-lg-7">
                <span className="kicker">Editorial Opportunities</span>
                <h2 className="section-heading">{heading || join.heading}</h2>
                <p className="lead">{sub || join.text}</p>
                <div className="d-flex flex-wrap gap-2 my-3">
                  <span className="meta-chip"><i className="bi bi-check2 me-1" /> Peer Review Leadership</span>
                  <span className="meta-chip"><i className="bi bi-check2 me-1" /> Subject Specialization</span>
                  <span className="meta-chip"><i className="bi bi-check2 me-1" /> Editorial Board Membership</span>
                </div>
                <Link to={join.buttonLink || '/join-editor'} className="btn btn-primary btn-lg mt-2">{join.buttonText || 'Apply Now'} <i className="bi bi-arrow-right ms-1" /></Link>
              </div>
              <div className="col-lg-5 text-center">
                {join.image || sec.image ? (
                  <img loading="lazy" src={fileUrl(sec.image || join.image)} alt="Join as Editor" className="img-fluid rounded shadow-sm" style={{ maxHeight: 320, objectFit: 'cover', width: '100%' }} />
                ) : (
                  <div className="p-5 rounded" style={{ background: 'rgba(0,25,61,.06)', color: 'var(--brand-primary)' }}>
                    <i className="bi bi-people fs-1 d-block mb-3" />
                    <h5 className="fw-bold">Join Our Editorial Community</h5>
                    <p className="text-muted mb-0">Contribute your academic expertise to shape quality research publishing.</p>
                  </div>
                )}
              </div>
            </div>
          );
        case 'contact':
          return (
            <>
              <div className="text-center mb-5">
                <span className="kicker">Get in Touch</span>
                <h2 className="section-heading">{heading || contact.heading}</h2>
                <p className="section-sub">{sub || contact.intro}</p>
              </div>
              <div className="row g-4">
                <div className="col-lg-5 contact-info-col d-flex flex-column gap-3">
                  <div className="info-card">
                    <div className="d-flex gap-3"><i className="bi bi-envelope fs-4" style={{ color: 'var(--brand-primary)' }} /><div><h6 className="fw-bold mb-0">Email</h6><a href={`mailto:${contact.email}`}>{contact.email}</a></div></div>
                  </div>
                  <div className="info-card">
                    <div className="d-flex gap-3"><i className="bi bi-phone fs-4" style={{ color: 'var(--brand-primary)' }} /><div><h6 className="fw-bold mb-0">Phone</h6><span>{contact.phone}</span></div></div>
                  </div>
                  <div className="info-card">
                    <div className="d-flex gap-3"><i className="bi bi-geo-alt fs-4" style={{ color: 'var(--brand-primary)' }} /><div><h6 className="fw-bold mb-0">Address</h6><span>{contact.address}</span></div></div>
                  </div>
                </div>
                <div className="col-lg-7">
                  <div className="info-card">
                    <h5 className="fw-bold mb-3">Send Us a Message</h5>
                    <form onSubmit={submitContact} className="row g-3">
                      <div className="col-md-6"><label className="form-label required">Name</label><input required className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                      <div className="col-md-6"><label className="form-label required">Email</label><input required type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                      <div className="col-12"><label className="form-label">Subject</label><input className="form-control" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
                      <div className="col-12"><label className="form-label required">Message</label><textarea required rows={4} className="form-control" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
                      <div className="col-12"><button disabled={sending} className="btn btn-primary">{sending ? 'Sending...' : 'Send Message'}</button></div>
                    </form>
                  </div>
                </div>
              </div>
            </>
          );
        default:
          return (
            <>
              {heading && <h2 className="section-heading text-center mb-3">{heading}</h2>}
              {sub && <p className="section-sub">{sub}</p>}
              {sec.html_content && <RichContent html={sec.html_content} />}
            </>
          );
      }
    };

    const img = sec.image && sec.image_position !== 'background' && sec.image_position !== 'none'
      ? <img loading="lazy" src={fileUrl(sec.image)} alt={sec.label} className="img-fluid rounded" style={{ width: `${sec.image_width || 100}%`, maxHeight: 420, objectFit: 'cover' }} />
      : null;

    return (
      <section key={sec.id} className="site-section" style={sectionStyle(sec)}>
        <div className={sec.width === 'full' ? 'px-4' : 'container'}>
          {img && sec.image_position === 'left' ? <div className="row align-items-center g-4"><div className="col-md-5">{img}</div><div className="col-md-7">{inner()}</div></div>
            : img && sec.image_position === 'right' ? <div className="row align-items-center g-4"><div className="col-md-7">{inner()}</div><div className="col-md-5">{img}</div></div>
              : <>{img && <div className="text-center mb-4">{img}</div>}{inner()}</>}
        </div>
      </section>
    );
  };

  return <>{visibleSections.map(renderSection)}</>;
}
