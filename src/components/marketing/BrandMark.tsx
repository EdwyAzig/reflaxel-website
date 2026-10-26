import { company } from '@/data/company';
/** Use the supplied artwork, including the custom X and the EDO Industries signature. */
export function BrandMark({light=false}:{light?:boolean}){
 return <span className="brand-lockup"><img className="brand-logo-image" src={light?'/brand/reflaxel-full-dark-web.webp':'/brand/reflaxel-full-light-web.webp'} alt={company.legalName} width={900} height={246} decoding="async"/></span>;
}
