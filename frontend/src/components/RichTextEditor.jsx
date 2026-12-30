import React, { useId, useMemo, useRef, useState, useEffect } from 'react';
import ReactQuill from 'react-quill';
import Quill from 'quill';
import 'react-quill/dist/quill.snow.css';

const Parchment = Quill.import('parchment');
class LineHeightAttributor extends Parchment.Attributor.Style {
  value(domNode) { return domNode.style.lineHeight || ''; }
}
const LineHeightStyle = new LineHeightAttributor('lineHeight', 'line-height', {
  scope: Parchment.Scope.BLOCK,
  whitelist: ['1', '1.15', '1.5', '2'],
});
Quill.register(LineHeightStyle, true);

class ParagraphSpacingAttributor extends Parchment.Attributor.Style {
  value(domNode) { return domNode.style.marginBottom || ''; }
}
const ParagraphSpacingStyle = new ParagraphSpacingAttributor('paragraphSpacing', 'margin-bottom', {
  scope: Parchment.Scope.BLOCK,
  whitelist: ['0px', '8px', '16px', '24px', '32px'],
});
Quill.register(ParagraphSpacingStyle, true);

const BlockEmbed = Quill.import('blots/block/embed');
class HrBlot extends BlockEmbed {
  static value() { return true; }
}
HrBlot.blotName = 'hr';
HrBlot.tagName = 'hr';
Quill.register(HrBlot, true);
import api, { fileUrl, errMsg } from '../lib/api';
import { useApp } from '../context/AppContext';

const FONTS = ['Inter, Arial, sans-serif', 'Arial, Helvetica, sans-serif', 'Times New Roman, serif', 'Georgia, serif', 'Courier New, monospace', 'Verdana, sans-serif'];
const SIZES = ['8px', '10px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '36px', '48px'];

export default function RichTextEditor({ value = '', onChange, placeholder = 'Write content here...', minHeight = 260 }) {
  const quillRef = useRef(null);
  const toolbarId = `s3prz-quill-toolbar-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const fileInputRef = useRef(null);
  const { notify } = useApp();
  const [imgModal, setImgModal] = useState(false);
  const [tableModal, setTableModal] = useState(false);
  const [sourceModal, setSourceModal] = useState(false);
  const [sourceHtml, setSourceHtml] = useState('');
  const [imgData, setImgData] = useState({ url: '', width: 100, align: 'center', caption: '' });
  const [tableData, setTableData] = useState({ rows: 3, cols: 3 });
  const [uploading, setUploading] = useState(false);

  const modules = useMemo(() => ({
    toolbar: {
      container: `#${toolbarId}`,
      handlers: {
        insertImage: () => setImgModal(true),
        insertTable: () => setTableModal(true),
        htmlSource: () => {
          setSourceHtml(quillRef.current?.getEditor()?.root?.innerHTML || value || '');
          setSourceModal(true);
        },
        undo: () => quillRef.current?.getEditor()?.history?.undo(),
        redo: () => quillRef.current?.getEditor()?.history?.redo(),
        horizontalRule: () => {
          const quill = quillRef.current?.getEditor();
          if (!quill) return;
          const range = quill.getSelection(true) || { index: quill.getLength() - 1, length: 0 };
          quill.insertEmbed(range.index, 'hr', true);
          quill.insertText(range.index + 1, '\n');
          quill.setSelection(range.index + 2);
        },
      },
    },
    clipboard: { matchVisual: false },
  }), [toolbarId]);

  useEffect(() => {
    // Ensure custom handlers bind after mount
    const timer = setTimeout(() => {
      const toolbar = quillRef.current?.getEditor()?.getModule('toolbar');
      if (toolbar) {
        toolbar.addHandler('insertImage', () => setImgModal(true));
        toolbar.addHandler('insertTable', () => setTableModal(true));
        toolbar.addHandler('htmlSource', () => {
          setSourceHtml(quillRef.current?.getEditor()?.root?.innerHTML || '');
          setSourceModal(true);
        });
        toolbar.addHandler('undo', () => quillRef.current?.getEditor()?.history?.undo());
        toolbar.addHandler('redo', () => quillRef.current?.getEditor()?.history?.redo());
        toolbar.addHandler('horizontalRule', () => {
          const quill = quillRef.current?.getEditor();
          if (!quill) return;
          const range = quill.getSelection(true) || { index: quill.getLength() - 1, length: 0 };
          quill.insertEmbed(range.index, 'hr', true);
          quill.insertText(range.index + 1, '\n');
          quill.setSelection(range.index + 2);
        });
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const insertHtml = (html) => {
    const quill = quillRef.current?.getEditor();
    if (!quill) return;
    const range = quill.getSelection(true) || { index: quill.getLength() - 1, length: 0 };
    quill.clipboard.dangerouslyPasteHTML(range.index, html);
  };

  const uploadImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/upload?type=images', fd);
      setImgData((d) => ({ ...d, url: fileUrl(res.data.file_path) }));
      notify('Image uploaded');
    } catch (err) {
      notify(errMsg(err), 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const applyImage = () => {
    if (!imgData.url) return notify('Please select or upload an image', 'error');
    const style = `max-width:100%;width:${imgData.width}%;display:block;margin-left:${imgData.align === 'center' ? 'auto' : imgData.align === 'right' ? 'auto' : '0'};margin-right:${imgData.align === 'center' ? 'auto' : '0'};height:auto;`;
    const alignAttr = imgData.align === 'center' ? 'center' : imgData.align;
    const caption = imgData.caption ? `<figcaption style="text-align:${imgData.align};font-size:0.85em;color:#64748b;margin-top:6px;">${imgData.caption}</figcaption>` : '';
    insertHtml(`<figure style="text-align:${imgData.align};"><img src="${imgData.url}" style="${style}" align="${alignAttr}" />${caption}</figure><p><br></p>`);
    setImgModal(false);
    setImgData({ url: '', width: 100, align: 'center', caption: '' });
  };

  const applyTable = () => {
    const rows = Math.max(1, Math.min(20, Number(tableData.rows) || 3));
    const cols = Math.max(1, Math.min(10, Number(tableData.cols) || 3));
    let html = '<table><tbody>';
    for (let r = 0; r < rows; r++) {
      html += '<tr>';
      for (let c = 0; c < cols; c++) {
        html += r === 0 ? '<th>Header</th>' : '<td>&nbsp;</td>';
      }
      html += '</tr>';
    }
    html += '</tbody></table><p><br></p>';
    insertHtml(html);
    setTableModal(false);
  };

  return (
    <div className="rte-wrapper">
      <style>{`#${toolbarId} + .quill .ql-container{font-size:14px;} #${toolbarId} + .quill .ql-editor{min-height:${minHeight}px; max-height:${Math.max(minHeight, 260)}px; overflow-y:auto;}`}</style>
      <div id={toolbarId}>
        <select className="ql-header" defaultValue="">
          <option value=""></option>
          <option value="1">H1</option>
          <option value="2">H2</option>
          <option value="3">H3</option>
          <option value="4">H4</option>
        </select>
        <select className="ql-font" defaultValue="">
          <option value=""></option>
          {FONTS.map((f, i) => <option key={i} value={f}>{f.split(',')[0]}</option>)}
        </select>
        <select className="ql-size" defaultValue="">
          <option value=""></option>
          {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="ql-bold" title="Bold" />
        <button className="ql-italic" title="Italic" />
        <button className="ql-underline" title="Underline" />
        <button className="ql-strike" title="Strikethrough" />
        <select className="ql-color" />
        <select className="ql-background" />
        <button className="ql-list" value="ordered" title="Numbered list" />
        <button className="ql-list" value="bullet" title="Bullet list" />
        <button className="ql-indent" value="-1" title="Decrease indent" />
        <button className="ql-indent" value="+1" title="Increase indent" />
        <button className="ql-align" value="" title="Align left" />
        <button className="ql-align" value="center" title="Align center" />
        <button className="ql-align" value="right" title="Align right" />
        <button className="ql-align" value="justify" title="Justify" />
        <select className="ql-lineHeight" title="Line spacing">
          <option value="">Default</option>
          <option value="1">1.0</option>
          <option value="1.15">1.15</option>
          <option value="1.5">1.5</option>
          <option value="2">2.0</option>
        </select>
        <select className="ql-paragraphSpacing" title="Paragraph spacing">
          <option value="">Default</option>
          <option value="0px">0px</option>
          <option value="8px">8px</option>
          <option value="16px">16px</option>
          <option value="24px">24px</option>
          <option value="32px">32px</option>
        </select>
        <button className="ql-link" title="Insert hyperlink" />
        <button className="ql-blockquote" title="Blockquote" />
        <button className="ql-code-block" title="Code block" />
        <button className="ql-script" value="sub" />
        <button className="ql-script" value="super" />
        <button className="ql-direction" value="rtl" />
        <button className="ql-horizontalRule" title="Insert horizontal divider">―</button>
        <button className="ql-insertImage" title="Insert / resize / align image" style={{ fontWeight: 700 }}>🖼</button>
        <button className="ql-insertTable" title="Insert table" style={{ fontWeight: 700 }}>▦</button>
        <button className="ql-htmlSource" title="Edit HTML source" style={{ fontWeight: 700 }}>&lt;/&gt;</button>
        <button className="ql-clean" title="Clear formatting" />
        <button className="ql-undo" title="Undo" />
        <button className="ql-redo" title="Redo" />
      </div>
      <ReactQuill
        ref={quillRef}
        theme="snow"
        value={value || ''}
        onChange={(v) => onChange?.(v)}
        placeholder={placeholder}
        modules={modules}
        formats={[
          'header', 'font', 'size', 'bold', 'italic', 'underline', 'strike', 'color', 'background',
          'list', 'bullet', 'indent', 'align', 'lineHeight', 'paragraphSpacing', 'hr',
          'link', 'blockquote', 'code-block', 'script', 'direction',
          'image', 'table', 'width', 'height', 'style',
        ]}
      />

      {/* Image dialog */}
      {imgModal && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,.5)' }} role="dialog">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">Insert Image</h5><button className="btn-close" onClick={() => setImgModal(false)} /></div>
              <div className="modal-body">
                <label className="form-label">Upload Image</label>
                <input type="file" accept="image/*" className="form-control mb-3" onChange={uploadImageFile} disabled={uploading} />
                {uploading && <div className="small text-primary mb-2">Uploading...</div>}
                <label className="form-label">Or paste image URL</label>
                <input className="form-control mb-3" value={imgData.url} onChange={(e) => setImgData({ ...imgData, url: e.target.value })} placeholder="/uploads/images/..." />
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label">Width (%)</label>
                    <input type="number" min="10" max="100" className="form-control" value={imgData.width} onChange={(e) => setImgData({ ...imgData, width: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Alignment</label>
                    <select className="form-select" value={imgData.align} onChange={(e) => setImgData({ ...imgData, align: e.target.value })}>
                      <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
                    </select>
                  </div>
                </div>
                <label className="form-label">Caption (optional)</label>
                <input className="form-control" value={imgData.caption} onChange={(e) => setImgData({ ...imgData, caption: e.target.value })} />
                {imgData.url && <div className="mt-3 text-center border rounded p-2"><img src={fileUrl(imgData.url)} alt="Preview" style={{ maxWidth: '100%', maxHeight: 160 }} /></div>}
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setImgModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={applyImage}>Insert Image</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Table dialog */}
      {tableModal && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,.5)' }} role="dialog">
          <div className="modal-dialog modal-dialog-centered modal-sm">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">Insert Table</h5><button className="btn-close" onClick={() => setTableModal(false)} /></div>
              <div className="modal-body row g-2">
                <div className="col-6"><label className="form-label">Rows</label><input type="number" min="1" max="20" className="form-control" value={tableData.rows} onChange={(e) => setTableData({ ...tableData, rows: e.target.value })} /></div>
                <div className="col-6"><label className="form-label">Columns</label><input type="number" min="1" max="10" className="form-control" value={tableData.cols} onChange={(e) => setTableData({ ...tableData, cols: e.target.value })} /></div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setTableModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={applyTable}>Insert Table</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HTML source dialog */}
      {sourceModal && (
        <div className="modal d-block" style={{ background: 'rgba(0,0,0,.5)' }} role="dialog">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">HTML Source</h5><button className="btn-close" onClick={() => setSourceModal(false)} /></div>
              <div className="modal-body">
                <textarea className="form-control font-monospace" rows={14} value={sourceHtml} onChange={(e) => setSourceHtml(e.target.value)} />
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setSourceModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={() => {
                  const quill = quillRef.current?.getEditor();
                  if (quill) {
                    quill.setText('');
                    insertHtml(sourceHtml);
                    onChange?.(quill.root.innerHTML);
                  }
                  setSourceModal(false);
                }}>Apply HTML</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
