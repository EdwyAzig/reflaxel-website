// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { ArrowUpRight } from 'lucide-react';
import { projects } from '@/data/projects';

export function PortfolioSection() {
  return (
    <section className="rf-editorial-portfolio" id="progetti" aria-labelledby="rf-portfolio-title">
      <div className="rf-wrap">
        <div className="rf-editorial-section-heading">
          <h2 id="rf-portfolio-title">{tr('Progetti realizzati')}</h2>
          <p>{tr('Siti aziendali, cataloghi e piattaforme su misura per attività con esigenze diverse.')}</p>
        </div>
        <div className="rf-editorial-project-grid">
          {projects.map(project => (
            <article key={project.name} className="rf-editorial-project">
              <a href={project.url} target="_blank" rel="noopener noreferrer">
                <img src={project.image} alt="" width={1256} height={710} loading="lazy" decoding="async" />
                <div><h3>{project.name}</h3><span>{project.sector}</span><ArrowUpRight size={22} aria-hidden="true" /></div>
              </a>
              <p>{project.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
