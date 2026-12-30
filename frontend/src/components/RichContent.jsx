import React from 'react';
import DOMPurify from 'dompurify';

export default function RichContent({ html, className = '' }) {
  return (
    <div
      className={`richtext-content ${className}`}
      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html || '', { ADD_ATTR: ['target', 'style', 'align'] }) }}
    />
  );
}
