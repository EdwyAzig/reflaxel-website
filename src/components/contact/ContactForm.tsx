// i18n: explicit source copy
import { translate as tr, getLocale } from '@/i18n/core';
import { useLocalPromotion } from '@/management/useLocalPromotion';
import { websiteSelectionSummary, websiteQuote, type WebsiteSelection } from '@/data/websiteOffers';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { marketingSelectionSummary, marketingServiceMonths, marketingCommitment, type MarketingSelection } from '@/data/marketing';
import { partnerPrograms, programNames } from '@/data/partners';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';
import { submitContact, type ContactFormData } from '@/services/contact';

interface ContactFormProps {
  defaultPackage?: string;
  defaultService?: string;
  defaultProgram?: string;
  marketingSelection?: MarketingSelection;
  websiteSelection?: WebsiteSelection;
  leadContext?: Partial<
    Pick<
      ContactFormData,
      | 'source'
      | 'pathname'
      | 'referrer'
      | 'utm_source'
      | 'utm_medium'
      | 'utm_campaign'
      | 'utm_term'
      | 'utm_content'
    >
  >;
  dark?: boolean;
}

export function ContactForm({ defaultPackage = 'undecided', defaultService = 'undecided', defaultProgram = 'referral', marketingSelection, websiteSelection, leadContext }: ContactFormProps) {
  const t = useContent();
  const inputClass = 'form-input';
  const labelClass = 'text-slate-700';
  const privacyClass = 'text-slate-600';

  const baseContext = useMemo(() => leadContext ?? {}, [leadContext]);

  const [form, setForm] = useState<ContactFormData>({
    name: '',
    company: '',
    email: '',
    phone: '',
    operators: '',
    service: defaultService,
    program: defaultProgram,
    message: '',
    package: defaultPackage,
    privacy: false,
    website: '',
    ...baseContext,
  });
  useEffect(() => { setForm(previous => ({...previous, program: defaultProgram})); }, [defaultProgram]);
  useEffect(() => { setForm(previous => ({...previous, service: defaultService, package: defaultPackage})); }, [defaultService, defaultPackage]);
  const confirmedWebsiteClients=useLocalPromotion();
  const [deliveryMode,setDeliveryMode]=useState<'local'|'sent'>('local');
  const selectedWebsite = form.service === 'sites' ? websiteSelection : undefined;
  const selectedWebsiteQuote = selectedWebsite ? websiteQuote(selectedWebsite,confirmedWebsiteClients) : undefined;
  const selectedMarketing = form.service === 'marketing' ? marketingSelection : undefined;
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorKind, setErrorKind] = useState<'validation' | 'delivery' | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || !form.privacy) {
      setErrorKind('validation');
      setStatus('error');
      return;
    }
    if (form.website && form.website.trim().length > 0) {
      // Honeypot filled: act like success but do not send.
      setErrorKind(null);
      setStatus('success');
      return;
    }
    setLoading(true);
    try {
      const delivery=await submitContact({...form, ...baseContext, locale:getLocale(), websitePlan: selectedWebsiteQuote?.plan.id, websiteGoal: selectedWebsiteQuote?.goal, websiteStyle: selectedWebsite?.style, websiteSetup: selectedWebsiteQuote?.setup, websiteMonthly: selectedWebsiteQuote?.monthly, websiteMinimumMonths: selectedWebsiteQuote?.minimumMonths, websiteSummary: selectedWebsite ? websiteSelectionSummary(selectedWebsite,confirmedWebsiteClients) : undefined, program: form.service === 'growth' ? form.program : undefined, package: form.service === 'software' ? form.package : 'undecided', operators: form.service === 'software' ? form.operators : '', marketingBundle: selectedMarketing?.bundle, marketingGoal: selectedMarketing?.goal, marketingSector: selectedMarketing?.sector, marketingSpending: selectedMarketing?.spending, marketingPlan: selectedMarketing?.plan, marketingDuration: selectedMarketing ? marketingServiceMonths(selectedMarketing) : undefined, adDuration: selectedMarketing ? marketingCommitment(selectedMarketing)?.adMonths : undefined, adChannel: selectedMarketing?.channel, adBudget: selectedMarketing?.budget, marketingSummary: selectedMarketing ? marketingSelectionSummary(selectedMarketing) : undefined});
      setDeliveryMode(delivery.mode);
      setErrorKind(null);
      setStatus('success');
      setForm({
        name: '',
        company: '',
        email: '',
        phone: '',
        operators: '',
        service: defaultService,
    program: defaultProgram,
        message: '',
        package: defaultPackage,
        privacy: false,
        website: '',
        ...baseContext,
      });
    } catch {
      setErrorKind('delivery');
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const field = (label: string, id: string, required = false) => ({
    label,
    id,
    required,
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        value={form.website ?? ''}
        onChange={(e) => setForm({ ...form, website: e.target.value })}
        aria-hidden="true"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField {...field(t.contact.name, 'name', true)} labelClass={labelClass}>
          <input id="name" type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
        </FormField>
        <FormField {...field(t.contact.company, 'company')} labelClass={labelClass}>
          <input id="company" type="text" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className={inputClass} />
        </FormField>
        <FormField {...field(t.contact.email, 'email', true)} labelClass={labelClass}>
          <input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
        </FormField>
        <FormField {...field(t.contact.phone, 'phone')} labelClass={labelClass}>
          <input id="phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
        </FormField>
      </div>
      {defaultService !== 'growth' && <>
      <FormField {...field(tr("Di cosa hai bisogno?"), 'service')} labelClass={labelClass}>
        <select id="service" value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} className={inputClass}>
          <option value="undecided">{tr("Ho un’idea, parliamone")}</option>
          <option value="sites">{tr("Un sito web")}</option>
          <option value="marketing">{tr("Marketing e comunicazione")}</option>
          <option value="software">{tr("Software e gestionale")}</option>
          <option value="custom">{tr("Una piattaforma su misura")}</option>
          <option value="ecosystem">{tr("Un progetto completo")}</option>
          <option value="growth">{tr("Growth Hub: referral, affiliati e partner")}</option>
        </select>
      </FormField>
      </>}
      {form.service === 'growth' && <FormField {...field(tr("Il tuo percorso nel Growth Hub"), 'program')} labelClass={labelClass}><select id="program" value={form.program} onChange={event=>setForm({...form,program:event.target.value})} className={inputClass}>{partnerPrograms.map(item=><option key={item.id} value={item.id}>{programNames[item.id]} — {item.metric}</option>)}</select></FormField>}
      {form.service === 'software' && (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField {...field(t.contact.operators, 'operators')} labelClass={labelClass}>
          <input id="operators" type="text" value={form.operators} onChange={(e) => setForm({ ...form, operators: e.target.value })} className={inputClass} placeholder={tr("es. 5")} />
        </FormField>
        <FormField {...field(t.contact.package, 'package')} labelClass={labelClass}>
          <select id="package" value={form.package} onChange={(e) => setForm({ ...form, package: e.target.value })} className={inputClass}>
            {Object.entries(t.contact.packageOptions).map(([key, label]) => (
              <option key={key} value={key}>{String(label)}</option>
            ))}
          </select>
        </FormField>
      </div>
      )}
      {selectedWebsite && <div className="rf-marketing-selection sw-contact-selection" role="status"><strong>{tr("Le scelte per il tuo sito")}</strong><p>{websiteSelectionSummary(selectedWebsite,confirmedWebsiteClients)}</p><small>{tr("Confermiamo ambito, tempi, materiali e condizioni nella proposta. Nessun acquisto o pagamento da questo modulo.")}</small></div>}
      {selectedMarketing && <div className="rf-marketing-selection" role="status"><strong>{tr("La proposta che hai scelto")}</strong><p>{marketingSelectionSummary(selectedMarketing)}</p><small>{tr("È una richiesta di contatto: confermiamo insieme materiali, obiettivi, durata e condizioni prima dell’avvio. Nessun pagamento da questo modulo.")}</small></div>}
      <FormField {...field(t.contact.message, 'message')} labelClass={labelClass}>
        <textarea id="message" rows={4} placeholder={tr("Raccontaci cosa hai in mente, dove sei adesso e cosa vorresti migliorare.")} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={`${inputClass} resize-y`} />
      </FormField>
      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" id="privacy-consent" checked={form.privacy} onChange={(e) => setForm({ ...form, privacy: e.target.checked })} className="mt-1 rounded border-slate-500" required />
        <span className={`text-sm ${privacyClass}`}>
          {t.contact.privacy}{' '}
          <Link to="/privacy" className="underline underline-offset-2 hover:text-slate-900">
             {tr("Privacy Policy")} </Link>
          .
        </span>
      </label>
      {status === 'success' && <p className="text-sm text-emerald-700 font-medium" role="status">{deliveryMode==='local'?tr("Richiesta salvata nel gestionale di questo browser. Non è ancora stata inviata allo studio."):t.contact.success}</p>}
      {status === 'error' && (
        <p className="text-sm text-red-600 font-medium" role="alert">
          {errorKind === 'delivery'
            ? tr("Invio non riuscito. Riprova tra poco oppure scrivici via email.")
            : t.contact.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={loading} className="w-full sm:w-auto" data-lexy-watch="contact-submit">
        {loading ? tr("Invio...") : defaultService === 'growth' ? tr("Invia la candidatura") : t.contact.submit}
      </Button>
    </form>
  );
}

function FormField({
  label,
  id,
  required,
  labelClass,
  children,
}: {
  label: string;
  id: string;
  required?: boolean;
  labelClass?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className={`block text-sm font-medium mb-1 ${labelClass ?? 'text-slate-700'}`}>
        {label}{required && ' *'}
      </label>
      {children}
    </div>
  );
}
