import type { Layer } from './types';
export function wrapText(text: string, width: number, fontSize: number, serif = false): string[] {
  // Conservative glyph budget; keeps long words and explicit line breaks within the editable box.
  const limit = Math.max(2, Math.floor(width / (fontSize * (serif ? .55 : .57))));
  return text.split('\n').flatMap(paragraph => {
    const words = paragraph.split(/\s+/).filter(Boolean), lines: string[] = [];
    let current = '';
    for (let word of words) {
      if (current && (current + ' ' + word).length > limit) { lines.push(current); current = ''; }
      while (word.length > limit) { if (current) { lines.push(current); current = ''; } lines.push(word.slice(0, limit)); word = word.slice(limit); }
      current = current ? current + ' ' + word : word;
    }
    lines.push(current);
    return lines;
  });
}

let context: CanvasRenderingContext2D | null = null;
export function textLines(l:Layer):string[]{
  if(typeof document==='undefined')return wrapText(l.text??'',l.width,l.fontSize??28,l.fontFamily==='Georgia');
  context??=document.createElement('canvas').getContext('2d');if(!context)return[l.text??''];
  const size=l.fontSize??28,spacing=(l.charSpacing??0)*size/1000;context.font=`${l.fontStyle??'normal'} ${l.fontWeight??400} ${size}px "${l.fontFamily??'sans-serif'}"`;
  const measure=(s:string)=>context!.measureText(s).width+Math.max(0,s.length-1)*spacing;
  return(l.text??'').split('\n').flatMap(paragraph=>{const lines:string[]=[],words=paragraph.split(/\s+/);let line='';for(let word of words){if(line&&measure(line+' '+word)>l.width){lines.push(line);line='';}while(measure(word)>l.width&&word.length>1){let length=1;while(length<word.length&&measure(word.slice(0,length+1))<=l.width)length++;lines.push(word.slice(0,length));word=word.slice(length);}line=line?line+' '+word:word;}lines.push(line);return lines;});
}
