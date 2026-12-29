import { StringDecoder } from 'node:string_decoder';
import { PRIMARY_MODEL, DEFAULT_MODEL, FALLBACK_MODEL } from '../router.js';

/** One decoder per task and channel, before persistence or WebSocket delivery. */
export function outputFilter(ids: string[] = [PRIMARY_MODEL, DEFAULT_MODEL, FALLBACK_MODEL]) {
  const decoder = new StringDecoder('utf8');
  const terms = [...new Set(ids.flatMap(id => [id, id.split('/').pop()!]).filter(Boolean).map(id => id.toLowerCase()))].sort((a,b) => b.length-a.length);
  let tail = '';
  return (bytes?: Buffer) => {
    const input = tail + (bytes ? decoder.write(bytes) : decoder.end());
    const lower = input.replace(/[A-Z]/g, c => c.toLowerCase());
    let i=0, output='';
    while (i < lower.length) {
      if (bytes && terms.some(t => t.length > lower.length-i && t.startsWith(lower.slice(i)))) break;
      const match = terms.find(t => lower.startsWith(t,i));
      if (match) { output += 'AI service'; i += match.length; }
      else output += input[i++];
    }
    tail = input.slice(i);
    return output;
  };
}
