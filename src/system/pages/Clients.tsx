
import React, { useState } from 'react';
import { Client } from '@cms/types';
import { UserPlus, Search, Building2, User, MapPin, Mail, Phone, CreditCard, Pencil, ArrowUpDown, Trash2, MessageCircle } from 'lucide-react';
import { api } from '@cms/services/api';
import { DataTable } from '@cms/components/DataTable';
import { MobileCardList } from '@cms/components/MobileCardList';
import { FormField, FieldInput } from '@cms/components/FormField';
import { useBodyScrollLock } from '@cms/hooks/useBodyScrollLock';

import { formatItalianPhoneNumber } from '@cms/utils/phoneUtils';
import { matchesClientSearch } from '@cms/utils/entitySearch';
import { WhatsAppComposerModal } from '@cms/components/WhatsAppComposerModal';

interface ClientsProps {
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
}

export const Clients: React.FC<ClientsProps> = ({ clients, setClients }) => {
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmClient, setDeleteConfirmClient] = useState<Client | null>(null);
  const [whatsAppClient, setWhatsAppClient] = useState<Client | null>(null);
  const [showroomPassword, setShowroomPassword] = useState('');
  const [showroomAccess, setShowroomAccess] = useState<{ hasAccess: boolean; email?: string } | null>(null);
  const [showroomBusy, setShowroomBusy] = useState(false);

  const [formData, setFormData] = useState<Partial<Client>>({
    type: 'PRIVATE',
    name: '',
    surname: '',
    email: '',
    phone: '',
    taxId: '',
    vatNumber: '',
    address: '',
    city: '',
    zip: '',
    province: ''
  });

  const handleOpenModal = (clientToEdit?: Client) => {
    if (clientToEdit) {
      setEditingId(clientToEdit.id);
      setShowroomPassword('');
      setShowroomAccess(null);
      api.getClientShowroomAccess(clientToEdit.id).then(setShowroomAccess).catch(() => setShowroomAccess(null));
      // Ensure all values are strings (not null/undefined) to prevent React warnings
      setFormData({
        ...clientToEdit,
        name: clientToEdit.name || '',
        surname: clientToEdit.surname || '',
        email: clientToEdit.email || '',
        phone: clientToEdit.phone || '',
        taxId: clientToEdit.taxId || '',
        vatNumber: clientToEdit.vatNumber || '',
        address: clientToEdit.address || '',
        city: clientToEdit.city || '',
        zip: clientToEdit.zip || '',
        province: clientToEdit.province || ''
      });
    } else {
      setEditingId(null);
      setShowroomAccess(null);
      setShowroomPassword('');
      setFormData({
        type: 'PRIVATE', name: '', surname: '', email: '', phone: '',
        taxId: '', vatNumber: '', address: '', city: '', zip: '', province: ''
      });
    }
    setShowModal(true);
  };

  const handleEnableShowroom = async () => {
    if (!editingId) return;
    if (!formData.email?.trim()) {
      alert('Inserisci un\'email nel profilo cliente prima di abilitare l\'accesso showroom.');
      return;
    }
    if (showroomPassword.length < 8) {
      alert('Password minimo 8 caratteri.');
      return;
    }
    setShowroomBusy(true);
    try {
      const res = await api.enableClientShowroomAccess(editingId, {
        email: formData.email.trim(),
        password: showroomPassword,
      });
      setShowroomAccess({ hasAccess: true, email: res.user.email });
      setShowroomPassword('');
      alert('Accesso showroom abilitato. Il cliente può accedere con email e password.');
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Errore abilitazione accesso');
    } finally {
      setShowroomBusy(false);
    }
  };

  const checkDuplicate = (data: Partial<Client>, currentId: string | null): boolean => {
    const duplicate = clients.find(c => {
      // Skip self if editing
      if (currentId && c.id === currentId) return false;

      // Normalize strings for comparison
      const normalize = (s?: string | null) => (s || '').toLowerCase().trim();

      const cName = normalize(c.name);
      const cSurname = normalize(c.surname);
      const cPhone = normalize(c.phone);
      const cCity = normalize(c.city);

      const dName = normalize(data.name);
      const dSurname = normalize(data.surname);
      const dPhone = normalize(data.phone);
      const dCity = normalize(data.city);

      // COMPANY type: match by name + (phone OR city)
      if (c.type === 'COMPANY' && data.type === 'COMPANY') {
        const nameMatch = cName === dName && cName.length > 0;
        const phoneMatch = cPhone === dPhone && cPhone.length > 0;
        const cityMatch = cCity === dCity && cCity.length > 0;

        return nameMatch && (phoneMatch || cityMatch);
      }

      // PRIVATE type: match by (name + surname) + (phone OR city)
      if (c.type === 'PRIVATE' && data.type === 'PRIVATE') {
        const nameMatch = cName === dName && cName.length > 0;
        const surnameMatch = cSurname === dSurname && cSurname.length > 0;
        const phoneMatch = cPhone === dPhone && cPhone.length > 0;
        const cityMatch = cCity === dCity && cCity.length > 0;

        // Name+Surname match PLUS at least phone or city
        return nameMatch && surnameMatch && (phoneMatch || cityMatch);
      }

      return false;
    });

    return !!duplicate;
  };

  const handleSave = async () => {
    if (!formData.name) {
      alert("Il nome è obbligatorio.");
      return;
    }

    // DUPLICATE CHECK
    const isDuplicate = checkDuplicate(formData, editingId);
    if (isDuplicate) {
      const confirmMsg = formData.type === 'COMPANY'
        ? `Attenzione: L'azienda "${formData.name}" esiste già nel sistema.\nVuoi crearla comunque come duplicato?`
        : `Attenzione: Il cliente "${formData.name} ${formData.surname}" esiste già nel sistema.\nVuoi crearlo comunque come duplicato?`;

      if (!window.confirm(confirmMsg)) {
        return;
      }
    }

    try {
      if (editingId) {
        // Prepare clean payload - remove server-generated fields and convert empty strings to null
        const payload: Partial<Client> = {
          type: formData.type,
          name: formData.name || '',
          surname: formData.surname || undefined,
          taxId: formData.taxId ? formData.taxId : undefined,
          vatNumber: formData.vatNumber ? formData.vatNumber : undefined,
          email: formData.email && formData.email.trim() ? formData.email : undefined,
          phone: formData.phone ? formData.phone : undefined,
          address: formData.address ? formData.address : undefined,
          city: formData.city ? formData.city : undefined,
          zip: formData.zip ? formData.zip : undefined,
          province: formData.province ? formData.province : undefined,
        };
        const saved = await api.updateClient(editingId, payload);
        setClients(prev => prev.map(c => c.id === editingId ? saved : c));
      } else {
        // Prepare clean payload - remove server-generated fields and convert empty strings to null
        const payload: Partial<Client> = {
          type: formData.type,
          name: formData.name || '',
          surname: formData.surname || undefined,
          taxId: formData.taxId ? formData.taxId : undefined,
          vatNumber: formData.vatNumber ? formData.vatNumber : undefined,
          email: formData.email && formData.email.trim() ? formData.email : undefined,
          phone: formData.phone ? formData.phone : undefined,
          address: formData.address ? formData.address : undefined,
          city: formData.city ? formData.city : undefined,
          zip: formData.zip ? formData.zip : undefined,
          province: formData.province ? formData.province : undefined,
        };
        const created = await api.createClient(payload);
        setClients(prev => [created, ...prev]);
      }
      setShowModal(false);
    } catch (err: any) {
      alert(err?.message || 'Errore salvataggio cliente');
    }
  };

  const handleDeleteClient = async (client: Client) => {
    try {
      await api.deleteClient(client.id);
      setClients(prev => prev.filter(c => c.id !== client.id));
      setDeleteConfirmClient(null);
    } catch (err: any) {
      alert(err?.message || 'Errore eliminazione cliente');
    }
  };

  const filteredClients = clients.filter((c) =>
    !searchTerm.trim() || matchesClientSearch(c, searchTerm)
  );

  useBodyScrollLock(showModal || !!deleteConfirmClient);

  return (
    <div className="page-container space-y-4 page-enter min-h-full">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3 md:gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">Clienti</h2>
          <p className="text-slate-400 text-sm mt-0.5">Gestione anagrafica &mdash; {clients.length} registrati</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="btn-primary"
        >
          <UserPlus size={16} />
          <span className="hidden sm:inline">Nuovo Cliente</span><span className="sm:hidden">Nuovo</span>
        </button>
      </div>

      <FormField icon={Search} className="search-field">
        <FieldInput
          hasIconLeft
          placeholder="Cerca per nome, città, telefono, CF/P.IVA, email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </FormField>

      {/* MOBILE CARD VIEW */}
      <div className="md:hidden">
        <MobileCardList
          items={filteredClients.map((client) => ({
            id: client.id,
            primary: `${client.name}${client.surname ? ` ${client.surname}` : ''}`,
            secondary: client.type === 'COMPANY' ? 'Azienda' : 'Privato',
            tertiary: client.city ? `${client.city} (${client.province || ''})` : undefined,
            badgeColor: client.type === 'COMPANY' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700',
            meta: {
              Telefono: client.phone || '—',
              Email: client.email || '—',
              'CF/P.IVA': client.taxId || client.vatNumber || '—',
            },
            actions: (
              <div className="flex gap-2">
                {client.phone && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setWhatsAppClient(client); }}
                    className="flex-1 bg-emerald-50 text-emerald-700 px-3 py-2.5 rounded-xl text-xs font-bold min-h-[44px] flex items-center justify-center gap-1"
                  >
                    <MessageCircle size={14} /> WhatsApp
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); handleOpenModal(client); }}
                  className="flex-1 bg-indigo-50 text-indigo-600 px-3 py-2.5 rounded-xl text-xs font-bold min-h-[44px] flex items-center justify-center gap-1"
                >
                  <Pencil size={14} /> Modifica
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setDeleteConfirmClient(client); }}
                  className="flex-1 bg-red-50 text-red-600 px-3 py-2.5 rounded-xl text-xs font-bold min-h-[44px] flex items-center justify-center gap-1"
                >
                  <Trash2 size={14} /> Elimina
                </button>
              </div>
            ),
          }))}
          emptyMessage="Nessun cliente trovato"
        />
      </div>

      {/* TABLE VIEW */}
      <div className="hidden md:block card card-table overflow-hidden">
        <DataTable flat>
            <thead>
              <tr style={{ background: '#f8fafc' }}>
                <th className="px-5 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider w-12">Tipo</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <div className="flex items-center gap-1 cursor-pointer hover:text-slate-700">
                    Nome / Ragione Sociale <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Contatti</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Indirizzo</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Fisc./P.IVA</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Azioni</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {filteredClients.map((client) => (
                <tr key={client.id} className="table-row-hover border-b border-slate-50 last:border-0 group">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${client.type === 'COMPANY' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>
                      {client.type === 'COMPANY' ? <Building2 size={16} /> : <User size={16} />}
                    </div>
                  </td>
                  <td className="px-6 py-4 col-wrap">
                    <div className="text-sm font-bold text-slate-900">{client.name} {client.surname}</div>
                    <div className="text-xs text-slate-500">{client.type === 'COMPANY' ? 'Azienda' : 'Privato'}</div>
                  </td>
                  <td className="px-6 py-4 col-wrap">
                    <div className="flex flex-col gap-1">
                      {client.phone && (
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Phone size={12} className="text-slate-400" /> {client.phone}
                        </div>
                      )}
                      {client.email && (
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Mail size={12} className="text-slate-400" /> {client.email}
                        </div>
                      )}
                      {!client.phone && !client.email && <span className="text-xs text-slate-400 italic">-</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 col-wrap">
                    <div className="flex items-start gap-2 text-sm text-slate-600">
                      <MapPin size={14} className="text-slate-400 mt-0.5 shrink-0" />
                      <span className="truncate max-w-[180px]" title={`${client.address} ${client.city}`}>
                        {client.city ? `${client.city} (${client.province})` : '-'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-mono text-xs text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                      {client.taxId || client.vatNumber || '-'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {client.phone && (
                      <button
                        onClick={() => setWhatsAppClient(client)}
                        className="text-emerald-600 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 p-2 rounded-lg transition-colors"
                        title="WhatsApp"
                      >
                        <MessageCircle size={16} />
                      </button>
                    )}
                    <button
                      onClick={() => handleOpenModal(client)}
                      className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 p-2 rounded-lg transition-colors"
                      title="Modifica"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => setDeleteConfirmClient(client)}
                      className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors ml-2"
                      title="Elimina"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    Nessun cliente trovato
                  </td>
                </tr>
              )}
            </tbody>
        </DataTable>
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 text-xs text-slate-500 flex justify-between items-center">
          <span>Mostrando {filteredClients.length} di {clients.length} clienti</span>
          <span>Ordina per Nome (A-Z)</span>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 modal-overlay flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="modal-panel bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh]">
            <div className="bg-white px-4 py-3 border-b border-slate-100">
              <h3 className="text-2xl font-bold text-slate-800">{editingId ? 'Modifica Cliente' : 'Nuovo Cliente'}</h3>
              <p className="text-slate-500 text-sm">Compila i dati anagrafici.</p>
            </div>

            <div className="p-4 overflow-y-auto custom-scrollbar">

              {/* TYPE SELECTOR */}
              <div className="flex gap-3 mb-4 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                <button
                  onClick={() => setFormData({ ...formData, type: 'PRIVATE' })}
                  className={`flex-1 py-3 text-center rounded-lg font-bold text-sm transition-all shadow-sm ${formData.type === 'PRIVATE' ? 'bg-white text-indigo-600 ring-1 ring-indigo-100' : 'bg-transparent text-slate-500 hover:text-slate-700 shadow-none'}`}
                >Privato</button>
                <button
                  onClick={() => setFormData({ ...formData, type: 'COMPANY' })}
                  className={`flex-1 py-3 text-center rounded-lg font-bold text-sm transition-all shadow-sm ${formData.type === 'COMPANY' ? 'bg-white text-indigo-600 ring-1 ring-indigo-100' : 'bg-transparent text-slate-500 hover:text-slate-700 shadow-none'}`}
                >Azienda</button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Personal Info */}
                {formData.type === 'PRIVATE' ? (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Nome *</label>
                      <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800" placeholder="Mario" value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Cognome</label>
                      <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800" placeholder="Rossi" value={formData.surname || ''} onChange={e => setFormData({ ...formData, surname: e.target.value })} />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="col-span-2 space-y-1">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Ragione Sociale *</label>
                      <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800" placeholder="Azienda SRL" value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                    </div>
                  </>
                )}

                {/* Contacts */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Email</label>
                  <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800" placeholder="cliente@email.com" value={formData.email || ''} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Telefono</label>
                  <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800" placeholder="+39 333..." value={formData.phone || ''} onChange={e => setFormData({ ...formData, phone: formatItalianPhoneNumber(e.target.value) })} />
                </div>

                {/* Tax IDs */}
                {formData.type === 'PRIVATE' ? (
                  <div className="col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Codice Fiscale</label>
                    <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono font-medium text-slate-800 uppercase" placeholder="RSSMRA..." value={formData.taxId || ''} onChange={e => setFormData({ ...formData, taxId: e.target.value.toUpperCase() })} />
                  </div>
                ) : (
                  <div className="col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Partita IVA</label>
                    <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono font-medium text-slate-800" placeholder="IT00000000000" value={formData.vatNumber || ''} onChange={e => setFormData({ ...formData, vatNumber: e.target.value })} />
                  </div>
                )}

                {/* Address Full Width */}
                <div className="col-span-2 space-y-1 mt-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Indirizzo Completo</label>
                  <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800" placeholder="Via Roma 10, Scala B" value={formData.address || ''} onChange={e => setFormData({ ...formData, address: e.target.value })} />
                </div>

                {/* City Details */}
                <div className="col-span-2 grid grid-cols-6 gap-4">
                  <div className="col-span-3 space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Città</label>
                    <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800" placeholder="Milano" value={formData.city || ''} onChange={e => setFormData({ ...formData, city: e.target.value })} />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">CAP</label>
                    <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800" placeholder="20100" value={formData.zip || ''} onChange={e => setFormData({ ...formData, zip: e.target.value })} />
                  </div>
                  <div className="col-span-1 space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Prov</label>
                    <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800 uppercase text-center" placeholder="MI" value={formData.province || ''} onChange={e => setFormData({ ...formData, province: e.target.value })} />
                  </div>
                </div>
              </div>

              {editingId && (
                <div className="mt-6 p-4 border border-indigo-100 bg-indigo-50/50 rounded-xl space-y-3">
                  <h4 className="font-bold text-indigo-900 text-sm">Accesso showroom (cliente)</h4>
                  {showroomAccess?.hasAccess ? (
                    <p className="text-sm text-indigo-800">
                      Accesso attivo: <strong>{showroomAccess.email}</strong>
                    </p>
                  ) : (
                    <p className="text-sm text-slate-600">Nessun account cliente collegato.</p>
                  )}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Nuova password (min 8 caratteri)</label>
                    <input
                      type="password"
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm"
                      value={showroomPassword}
                      onChange={(e) => setShowroomPassword(e.target.value)}
                      placeholder="Password per login showroom"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={showroomBusy}
                    onClick={handleEnableShowroom}
                    className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold disabled:opacity-50"
                  >
                    {showroomBusy ? 'Salvataggio...' : showroomAccess?.hasAccess ? 'Aggiorna accesso showroom' : 'Abilita accesso showroom'}
                  </button>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-slate-100 flex gap-4 bg-slate-50">
              <button onClick={() => setShowModal(false)} className="flex-1 py-3.5 border border-slate-300 text-slate-600 font-bold rounded-xl hover:bg-white hover:border-slate-400 transition-all">Annulla</button>
              <button onClick={handleSave} className="flex-1 bg-indigo-600 text-white py-3.5 font-bold rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all transform active:scale-95">Salva</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmClient && (
        <div className="fixed inset-0 modal-overlay flex items-end sm:items-center justify-center z-50 p-4">
          <div className="modal-panel bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden mb-[env(safe-area-inset-bottom,0px)]">
            <div className="p-4">
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Elimina Cliente?</h3>
              <p className="text-slate-600 mb-6">
                Stai per eliminare il cliente <strong>{deleteConfirmClient.name} {deleteConfirmClient.surname}</strong>. Questa azione non può essere annullata.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirmClient(null)}
                  className="btn-secondary flex-1 justify-center"
                >
                  Annulla
                </button>
                <button
                  onClick={() => handleDeleteClient(deleteConfirmClient)}
                  className="btn-danger flex-1 justify-center"
                >
                  Elimina
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <WhatsAppComposerModal
        isOpen={Boolean(whatsAppClient)}
        onClose={() => setWhatsAppClient(null)}
        clientName={`${whatsAppClient?.name || ''} ${whatsAppClient?.surname || ''}`.trim()}
        clientPhone={whatsAppClient?.phone}
        defaultTemplate="greeting"
      />
    </div>
  );
};
