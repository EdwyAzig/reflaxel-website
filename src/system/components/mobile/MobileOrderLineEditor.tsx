import { applyLinePricingChanges } from '@cms/utils/orderUtils';
import React from 'react';
import { Product, MaterialCategory } from '@cms/types';
import { ClientPriceSuggestion, isSuggestablePriceType } from '@cms/utils/clientPriceHistory';
import { ClientPriceHistoryBadge } from '@cms/components/ClientPriceHistoryBadge';
import { OrderLineQuantityFields } from '@cms/components/OrderLineQuantityFields';
import { OrderQuantityInput } from '@cms/components/OrderQuantityInput';
import { categoryUsesSqm } from '@cms/utils/materialCategories';

export interface EditableOrderLine {
  productId?: string;

  productCode?: string;

  description?: string;

  quantityBoxes?: number;

  quantitySqm?: number;

  unitPrice?: number;

  totalPrice?: number;

  priceType?: string;

  hidePrice?: boolean;

}



interface MobileOrderLineEditorProps {

  line: EditableOrderLine;

  onChange: (line: EditableOrderLine) => void;

  products?: Product[];

  materialCategories?: MaterialCategory[];

  priceHistoryHint?: ClientPriceSuggestion;

  isNewLine?: boolean;

}



export const MobileOrderLineEditor: React.FC<MobileOrderLineEditorProps> = ({

  line,

  onChange,

  products = [],

  materialCategories = [],

  priceHistoryHint,

  isNewLine,

}) => {

  const showProductSearch = Boolean(

    line.productCode && line.productCode.length > 1 && !line.productId,

  );

  const selectedProduct = products.find((p) => p.id === line.productId);

  const usesSqm = selectedProduct

    ? categoryUsesSqm(selectedProduct.category, materialCategories)

    : true;



  return (

    <div className="space-y-4">

      <div>

        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">

          Codice prodotto

        </label>

        <input

          type="text"

          className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 text-base font-bold uppercase outline-none focus:border-emerald-400 min-h-[48px]"

          placeholder="Cerca prodotto..."

          value={line.productCode || ''}

          onChange={(e) => onChange({ ...line, productCode: e.target.value.toUpperCase() })}

        />

        {showProductSearch && (

          <div className="mt-2 bg-white border border-slate-200 shadow-lg rounded-xl max-h-48 overflow-y-auto">

            {(() => {

              const term = (line.productCode || '').toLowerCase();

              const results = products.filter(

                (p) => p.code?.toLowerCase().includes(term) || p.description?.toLowerCase().includes(term),

              );

              if (results.length === 0) {

                return (

                  <div className="p-3 text-sm text-slate-500 space-y-2">

                    Nessun prodotto in magazzino.

                    <button

                      type="button"

                      onClick={() => onChange({ ...line, productId: '' })}

                      className="w-full bg-slate-100 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700"

                    >

                      Crea riga non collegata al magazzino

                    </button>

                  </div>

                );

              }

              return results.map((p) => (

                <button

                  key={p.id}

                  type="button"

                  className="w-full p-3 border-b border-slate-50 hover:bg-emerald-50 text-left flex justify-between items-center gap-2 min-h-[52px]"

                  onClick={() =>

                    onChange(applyLinePricingChanges(line, {

                      productId: p.id,

                      productCode: p.code,

                      description: p.description,

                      unitPrice: p.priceGross,

                      quantityBoxes: line.quantityBoxes || 1,

                      quantitySqm: line.quantitySqm || (p.m2PerBox > 0 ? p.m2PerBox : 1),

                    }))

                  }

                >

                  <div className="min-w-0">

                    <p className="font-bold text-sm text-slate-800">{p.code}</p>

                    <p className="text-xs text-slate-500 truncate">{p.description}</p>

                    {p.m2PerBox > 0 && (

                      <p className="text-[10px] font-bold text-blue-600 mt-0.5">{p.m2PerBox} mq/collo</p>

                    )}

                  </div>

                  <span className="text-xs font-bold text-emerald-600 shrink-0">{p.boxesInStock} colli</span>

                </button>

              ));

            })()}

          </div>

        )}

      </div>



      <div>

        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">

          Descrizione

        </label>

        <input

          type="text"

          className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-emerald-400 min-h-[48px]"

          placeholder="Descrizione articolo"

          value={line.description || ''}

          onChange={(e) => onChange({ ...line, description: e.target.value })}

        />

      </div>



      <OrderLineQuantityFields

        line={line}

        product={selectedProduct}

        usesSqm={usesSqm}

        onChange={onChange}

        compact

      />



      <div>

        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">

          Tipo prezzo

        </label>

        <select

          className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-emerald-400 min-h-[48px] bg-white"

          value={line.priceType || 'MQ'}

          onChange={(e) => onChange(applyLinePricingChanges(line, { priceType: e.target.value }))}

        >

          <option value="MQ">€/mq</option>

          <option value="PZ">€/pz</option>

          <option value="COLLO">€/collo</option>

          <option value="MANUAL">Tot. fisso</option>

          <option value="OMAGGIO">Omaggio</option>

          <option value="TBD">Da definire</option>

        </select>

      </div>



      {['MQ', 'PZ', 'COLLO', 'MANUAL'].includes(line.priceType || 'MQ') && (

        <div>

          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">

            {line.priceType === 'MANUAL' ? 'Totale forfettario €' : 'Prezzo unitario €'}

          </label>

          <OrderQuantityInput

            value={line.unitPrice ?? 0}

            onChange={(v) => onChange(applyLinePricingChanges(line, { unitPrice: v }))}

            className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 text-sm font-extrabold text-right outline-none focus:border-emerald-400 min-h-[48px]"

            fractionDigits={2}

            placeholder="0.00"

          />

        </div>

      )}



      {priceHistoryHint && isSuggestablePriceType(line.priceType) && (

        <ClientPriceHistoryBadge

          hint={priceHistoryHint}

          currentUnitPrice={line.unitPrice || 0}

          priceType={line.priceType}

          onApply={() => onChange(applyLinePricingChanges(line, { unitPrice: priceHistoryHint.unitPrice }))}

          compact

        />

      )}



      <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">

        <input

          type="checkbox"

          className="rounded text-emerald-600 w-5 h-5"

          checked={line.hidePrice || false}

          onChange={(e) => onChange({ ...line, hidePrice: e.target.checked })}

        />

        <span className="text-sm font-bold text-slate-600">Nascondi prezzo al cliente</span>

      </label>



      {isNewLine && (

        <p className="text-xs text-slate-400 bg-slate-50 rounded-xl p-3">

          Compila codice e quantità, poi salva per aggiungere la riga all&apos;ordine.

        </p>

      )}

    </div>

  );

};


