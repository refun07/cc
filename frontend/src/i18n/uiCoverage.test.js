import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { PHRASES_BN } from './phrases.js';
import { translateBangla } from './translateBangla.js';

const require=createRequire(import.meta.url);
const {parse}=require('sucrase/dist/parser/index.js');
const {TokenType}=require('sucrase/dist/parser/tokenizer/types.js');
const root=fileURLToPath(new URL('../',import.meta.url));
const files=(dir)=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?files(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const attributes=new Set(['label','title','subtitle','placeholder','aria-label','alt','hint','saveLabel','confirmText']);
const unchanged=new Set(['ICCMS','DSCC','ICCMS DSCC','ekPay','Visa','Mastercard','Rocket','ICCMS · DSCC','01XXXXXXXXX','1XXXXXXXXX','DD/MM/YYYY','DD / MM / YYYY','XXXX XXXX XX','PDF, JPG, PNG, WebP, GIF, BMP, AVIF, HEIC/HEIF ·','e.g. office@example.com']);

test('all static JSX copy and literal form labels have reviewed Bangla translations',()=>{
  const missing=[];
  for(const file of files(root).filter(file=>file.endsWith('.jsx'))){
    const code=fs.readFileSync(file,'utf8');
    const tokens=parse(code,true,false,false).tokens;
    for(let i=0;i<tokens.length;i++){
      const token=tokens[i];
      const attribute=tokens[i-2]&&code.slice(tokens[i-2].start,tokens[i-2].end);
      if(token.type!==TokenType.jsxText&&!(token.type===TokenType.string&&attributes.has(attribute)))continue;
      let value=code.slice(token.start,token.end);
      if(token.type===TokenType.string)value=value.slice(1,-1);
      value=value.replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
      if(!/[A-Za-z]{2}/.test(value)||/[\u0985-\u09b9\u09dc-\u09df]/.test(value)||unchanged.has(value)||/^(?:https?:|\d|#|\/[a-z-]+\/?$)/.test(value))continue;
      if(translateBangla(value,PHRASES_BN)===value)missing.push(`${path.relative(root,file)}:${code.slice(0,token.start).split('\n').length}: ${value}`);
    }
  }
  assert.deepEqual(missing,[],`Missing interface translations:\n${missing.join('\n')}`);
});
