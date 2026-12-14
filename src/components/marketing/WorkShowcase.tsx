// i18n: explicit source copy
import { useState } from 'react';
import { ArrowUpRight, Globe } from 'lucide-react';
import { translate as tr } from '@/i18n/core';
import { projects } from '@/data/projects';

const featured = [projects[0], projects[1], projects[5]];

export function WorkShowcase() {
  const [active, setActive] = useState(0);
  const project = featured[active];
  const nextProject = featured[(active + 1) % featured.length];
  const domain = new URL(project.url).hostname.replace(/^www\./, '');

  return (
    <figure className="rf-featured-work">
      <div className="rf-featured-work-stage">
        <div className="rf-featured-work-back" aria-hidden="true">
          <img src={nextProject.image} alt="" width={1256} height={710} decoding="async" loading="lazy" />
        </div>
        <a className="rf-featured-work-image" href={project.url} target="_blank" rel="noopener noreferrer" aria-label={`${domain} · ${tr('Visita il progetto ')}${project.name}`}>
          <div className="rf-featured-work-chrome" aria-hidden="true">
            <Globe size={14} />
            <span>{domain}</span>
            <ArrowUpRight size={16} />
          </div>
          <img key={project.name} src={project.image} alt="" width={1256} height={710} decoding="async" fetchPriority={active === 0 ? 'high' : undefined} />
        </a>
      </div>
      <figcaption className="rf-featured-work-caption">
        <div className="rf-featured-work-summary" aria-live="polite" aria-atomic="true">
          <span>{project.name}</span>
          <small>{project.sector}</small>
        </div>
        <div className="rf-featured-work-picker" role="group" aria-label={tr('Scegli un progetto')}>
          {featured.map((item, index) => (
            <button type="button" key={item.name} aria-pressed={index === active} onClick={() => setActive(index)}>{item.name}</button>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}
