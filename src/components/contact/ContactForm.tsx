import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';
import { submitContact, type ContactFormData } from '@/services/contact';

interface ContactFormProps {
  defaultPackage?: string;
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

export function ContactForm({ defaultPackage = 'undecided', leadContext }: ContactFormProps) {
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
    message: '',
    package: defaultPackage,
    privacy: false,
    website: '',
    ...baseContext,
  });
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorKind, setErrorKind] = useState<'validation' | 'delivery' | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.privacy) {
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
      await submitContact(form);
      setErrorKind(null);
      setStatus('success');
      setForm({
        name: '',
        company: '',
        email: '',
        phone: '',
        operators: '',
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
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField {...field(t.contact.operators, 'operators')} labelClass={labelClass}>
          <input id="operators" type="text" value={form.operators} onChange={(e) => setForm({ ...form, operators: e.target.value })} className={inputClass} placeholder="es. 5" />
        </FormField>
        <FormField {...field(t.contact.package, 'package')} labelClass={labelClass}>
          <select id="package" value={form.package} onChange={(e) => setForm({ ...form, package: e.target.value })} className={inputClass}>
            {Object.entries(t.contact.packageOptions).map(([key, label]) => (
              <option key={key} value={key}>{String(label)}</option>
            ))}
          </select>
        </FormField>
      </div>
      <FormField {...field(t.contact.message, 'message')} labelClass={labelClass}>
        <textarea id="message" rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={`${inputClass} resize-y`} />
      </FormField>
      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" checked={form.privacy} onChange={(e) => setForm({ ...form, privacy: e.target.checked })} className="mt-1 rounded border-slate-500" required />
        <span className={`text-sm ${privacyClass}`}>
          {t.contact.privacy}{' '}
          <Link to="/privacy" className="underline underline-offset-2 hover:text-slate-900">
            Privacy Policy
          </Link>
          .
        </span>
      </label>
      {status === 'success' && <p className="text-sm text-emerald-700 font-medium" role="status">{t.contact.success}</p>}
      {status === 'error' && (
        <p className="text-sm text-red-600 font-medium" role="alert">
          {errorKind === 'delivery'
            ? 'Invio non riuscito. Riprova tra poco oppure scrivici via email.'
            : t.contact.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={loading} className="w-full sm:w-auto" data-lexy-watch="contact-submit">
        {loading ? 'Invio...' : t.contact.submit}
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
