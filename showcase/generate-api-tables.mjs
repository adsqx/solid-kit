/**
 * Generate documented kit API rows from the pinned upstream, not from demo fixture props.
 * Run npm ci in upstream/ first (including its Angular prepare), then:
 *   node generate-api-tables.mjs
 */
import ts from './upstream/node_modules/typescript/lib/typescript.js';
import {writeFileSync,readFileSync} from 'node:fs';
import {dirname,relative,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here,'upstream');
const local = node => {
  const name = relative(root,node.getSourceFile().fileName);
  return !name.startsWith('..') && !name.startsWith('node_modules');
};
const clean = value => value.replace(/\s+/g,' ').trim();
const nameOf = node => node && (ts.isIdentifier(node)||ts.isStringLiteral(node)||ts.isNumericLiteral(node)) ? node.text : undefined;
const selectedNative = new Set([
  'children','class','classList','className','style','id','ref','role',
  'type','disabled','href','target','name','value','checked','width','height',
  'placeholder','required','autoFocus','autofocus','tabIndex','tabindex','aria-label','onClick',
]);
const nativeDescriptions = {
  class:'Native Solid JSX class attribute.', classList:'Solid class-list map.',
  className:'Native React class attribute.', style:'Inline styles for the host element.',
  id:'Native element identifier.', ref:'Host element ref.', 'aria-label':'Accessible name for the host element.',
};
const flags=ts.TypeFormatFlags.NoTruncation|ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
const startsLikeComponent = name => /^[A-Z][A-Za-z0-9]*$/.test(name);
const docs = (symbol,checker) => clean(ts.displayPartsToString(symbol.getDocumentationComment(checker)));
const typeText = (type,checker,node) => clean(checker.typeToString(type,node,flags));
const sourceTypeText = node => clean(node.getText(node.getSourceFile()));
const alias = (symbol,checker) => symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
const declarationWithType = symbol => symbol.declarations?.find(d=>d.type) ?? symbol.valueDeclaration ?? symbol.declarations?.[0];
function row(name,type,description) {
  return description ? {name,type,description} : {name,type};
}
function options(framework) {
  return {
    target:ts.ScriptTarget.ES2022,
    jsx:framework==='react'?ts.JsxEmit.ReactJSX:ts.JsxEmit.Preserve,
    jsxImportSource:framework==='react'?'react':'solid-js',
    lib:['lib.es2022.d.ts','lib.dom.d.ts','lib.dom.iterable.d.ts'],
    module:ts.ModuleKind.ESNext,
    moduleResolution:ts.ModuleResolutionKind.Bundler,
    skipLibCheck:true,strict:true,exactOptionalPropertyTypes:true,
    experimentalDecorators:true,noEmit:true,types:[],
  };
}
function entry(framework) {
  if(framework==='angular') return resolve(root,'dist/angular/adapters/angular/index.d.ts');
  return resolve(root,framework==='react'?'adapters/react/index.tsx':'src/index.tsx');
}
function exportsOf(framework) {
  const file=entry(framework);
  const program=ts.createProgram([file],options(framework));
  const checker=program.getTypeChecker();
  const source=program.getSourceFile(file);
  assert(source,'Upstream entry must be present: '+file);
  const symbol=checker.getSymbolAtLocation(source);
  assert(symbol,'Missing upstream module symbol: '+framework);
  const exports=checker.getExportsOfModule(symbol).map(e=>[e.name,alias(e,checker)]);
  return {checker,exports};
}
function solidAndReact(framework) {
  const {checker,exports}=exportsOf(framework);
  const components={};
  for(const [name,value] of exports) {
    if(!startsLikeComponent(name)||!(value.flags&ts.SymbolFlags.Value)) continue;
    const def=value.valueDeclaration??value.declarations?.[0];
    if(!def)continue;
    const signatures=checker.getSignaturesOfType(checker.getTypeOfSymbolAtLocation(value,def),ts.SignatureKind.Call);
    if(!signatures.length) continue;
    const own=new Map(),native=new Map();
    for(const sig of signatures) {
      const first=sig.parameters[0];
      if(!first) continue;
      const props=checker.getTypeOfSymbolAtLocation(first,sig.declaration??def);
      // Common properties of the signature are public across union variants. Don't infer
      // optional fields from only one branch of a discriminated union.
      for(const field of checker.getPropertiesOfType(props)) {
        const d=declarationWithType(field), key=field.name;
        if(!d||key.startsWith('__@'))continue;
        const authored=d&&local(d);
        if(!authored&&!selectedNative.has(key))continue;
        const withDocs=docs(field,checker);
        const note=withDocs || (!authored && nativeDescriptions[key]) || '';
        const description=clean((authored && !(field.flags & ts.SymbolFlags.Optional) ? 'Required prop. ' : '') + note) || undefined;
        // The declared field is more legible than aliased compiler-internal expansions.
        const type=d.type && authored ?sourceTypeText(d.type):typeText(checker.getTypeOfSymbolAtLocation(field,d),checker,d);
        if(type.length>650)continue; // use the source definition rather than showing a truncated type
        if(type==='any'&&!d.type)continue;
        (authored?own:native).set(key,row(key,type,description));
      }
    }
    components[name]=[...own.values(),...native.values()].filter((item,i,all)=>all.findIndex(v=>v.name===item.name)===i);
  }
  return components;
}

const tv = (node,key) => node && ts.isTypeLiteralNode(node) ? node.members.find(m=>nameOf(m.name)===key)?.type : undefined;
function literal(node) {
  if(!node||!ts.isLiteralTypeNode(node)) return undefined;
  const n=node.literal;
  if(ts.isStringLiteral(n)||ts.isNumericLiteral(n)) return n.text;
  if(n.kind===ts.SyntaxKind.TrueKeyword)return true;
  if(n.kind===ts.SyntaxKind.FalseKeyword)return false;
  return undefined;
}
function angularFields(node) {
  if(!node||!ts.isTypeLiteralNode(node))return [];
  return node.members.flatMap(member=>{
    const key=nameOf(member.name);
    if(!key)return [];
    const aliased=literal(tv(member.type,'alias')) ?? literal(member.type);
    if(typeof aliased!=='string')return [];
    return [{key, name:aliased, required:literal(tv(member.type,'required'))===true}];
  });
}
function memberChain(def,checker) {
  const seen=new Set(),defs=[];
  const visit=cls=>{
    if(!cls||seen.has(cls))return;
    seen.add(cls);
    for(const heritage of cls.heritageClauses??[]) {
      if(heritage.token!==ts.SyntaxKind.ExtendsKeyword)continue;
      for(const base of heritage.types){
        const s=checker.getSymbolAtLocation(base.expression);
        const parent=s&&alias(s,checker).declarations?.find(ts.isClassDeclaration);
        visit(parent);
      }
    }
    defs.push(cls);
  };
  visit(def);
  return defs;
}
function angular() {
  const {checker,exports}=exportsOf('angular');
  const components={};
  const fieldFor = (symbol,field,def)=>{
    const instance=checker.getDeclaredTypeOfSymbol(symbol), prop=checker.getPropertyOfType(instance,field);
    const decl=prop&&declarationWithType(prop);
    if(!prop||!decl)return;
    const declaredType=decl.type ?? (ts.isSetAccessorDeclaration(decl)?decl.parameters[0]?.type:undefined);
    const type=declaredType?sourceTypeText(declaredType):typeText(checker.getTypeOfSymbolAtLocation(prop,decl??def),checker,decl??def);
    if(type==='any'&&!declaredType)return;
    return {type,note:docs(prop,checker)};
  };
  const rendered = name => Object.hasOwn(components,name);
  for(const [name,symbol] of exports) {
    if(!startsLikeComponent(name)||!(symbol.flags&ts.SymbolFlags.Value))continue;
    const def=symbol.declarations?.find(ts.isClassDeclaration);
    if(!def)continue;
    const inputs=new Map(),outputs=new Map(),slots=new Map(),queries=new Map();
    let isComponent=false;
    for(const cls of memberChain(def,checker)) {
      const ctor=cls.members.find(el=>['ɵcmp','ɵdir'].includes(nameOf(el.name)));
      const meta=ctor?.type?.typeArguments;
      if(!meta?.length)continue;
      isComponent=true;
      for(const config of angularFields(meta[3])) {
        const info=fieldFor(symbol,config.key,def);
        if(!info)continue;
        const hasCoercion=cls.members.some(el=>nameOf(el.name)==='ngAcceptInputType_'+config.key);
        const direction=(config.required?'Required input.':'Optional input.')+(hasCoercion?' Angular applies an input transform; the resolved field type is shown.':'');
        inputs.set(config.name,row(config.name,info.type,clean(direction+' '+info.note)));
      }
      for(const config of angularFields(meta[4])) {
        const info=fieldFor(symbol,config.key,def);
        if(!info)continue;
        outputs.set(config.name,row(config.name,info.type,clean('Output event. '+info.note)));
      }
      // Ivy forwards selected inputs and outputs from host directives with template aliases.
      const host=meta[8];
      if(host && ts.isTupleTypeNode(host)){
        for(const h of host.elements){
          const directive=tv(h,'directive');
          const eventSource=directive&&ts.isTypeQueryNode(directive)&&checker.getSymbolAtLocation(directive.exprName);
          if(!eventSource)continue;
          const owner=alias(eventSource,checker);
          for(const [kind,bucket] of [['inputs',inputs],['outputs',outputs]]){
            for(const config of angularFields(tv(h,kind))){
              const info=fieldFor(owner,config.key,def);
              if(!info)continue;
              bucket.set(config.name,row(config.name,info.type,clean('Forwarded '+(kind==='inputs'?'input':'output')+' from '+owner.name+'. '+info.note)));
            }
          }
        }
      }
      if(meta[5]&&ts.isTupleTypeNode(meta[5])){
        for(const n of meta[5].elements){
          const member=literal(n);
          if(typeof member!=='string')continue;
          const info=fieldFor(symbol,member,def);
          if(!info||!/^TemplateRef(?:<|\b)/.test(info.type))continue;
          queries.set(member,row(member,info.type,'Projected Angular template; not an input binding.'));
        }
      }
      if(meta[6]&&ts.isTupleTypeNode(meta[6])){
        for(const n of meta[6].elements){
          const selector=literal(n);
          if(typeof selector!=='string'||selector==='*')continue;
          slots.set(selector,row(selector,'Projected content','Content projected into the matching Angular slot; not an input binding.'));
        }
      }
    }
    if(isComponent)components[name]=[...inputs.values(),...outputs.values(),...queries.values(),...slots.values()];
  }
  for(const [name,symbol] of exports){
    // Angular's individual icon exports are SVG path values, not separate components.
    if(!/^[A-Z]\w+Icon$/.test(name)||rendered(name))continue;
    const d=symbol.valueDeclaration??symbol.declarations?.[0];
    if(!d||!ts.isVariableDeclaration(d))continue;
    const value=checker.getTypeOfSymbolAtLocation(symbol,d);
    if(!(value.flags & ts.TypeFlags.StringLiteral))continue;
    const pathInput=components.Icon?.find(x=>x.name==='kitIcon');
    if(!pathInput)continue;
    components[name]=components.Icon.map(r=>r===pathInput
      ?row('kitIcon',r.type,'Bind the imported '+name+' SVG path to the Icon directive on an svg element; '+name+' is a path string, not a component.')
      :r);
  }
  return components;
}
const tables={solid:solidAndReact('solid'),react:solidAndReact('react'),angular:angular()};
for(const [framework, components] of Object.entries(tables)) {
  assert(Object.keys(components).length>75, framework+' catalog incomplete');
  assert(components.KitButton.some(row=>row.name==='look'),framework+' KitButton.look');
  assert(components.Card.some(row=>row.name==='title'),framework+' Card.title');
  assert(components.DataTable.some(row=>row.name==='rows'),framework+' DataTable.rows');
  for(const [component,props] of Object.entries(components)){
    assert.equal(new Set(props.map(r=>r.name)).size,props.length,framework+' '+component+' has duplicate aliases');
    for(const p of props)assert(p.name&&p.type,framework+' '+component+' has empty row');
  }
  console.log(framework+': '+Object.keys(components).length+' exports, '+Object.values(components).flat().length+' documented rows');
}
assert(tables.angular.Toggle.some(r=>r.name==='pressedChange'&&r.type==='EventEmitter<boolean>'));
assert(tables.angular.Toggle.some(r=>r.name==='look'&&r.description.startsWith('Forwarded input')));
assert(tables.angular.VirtualList.some(r=>r.name==='of'));
assert(tables.angular.ChevronIcon.some(r=>r.name==='kitIcon'));
assert(tables.react.Card.some(r=>r.name==='className')&&!tables.react.Card.some(r=>r.name==='class'));
assert(tables.solid.Card.some(r=>r.name==='class')&&!tables.solid.Card.some(r=>r.name==='className'));
const destination=resolve(here,'src/api-tables.json');
const content=JSON.stringify(tables,null,2)+'\n';
if(process.argv.includes('--check')) assert.equal(readFileSync(destination,'utf8'),content,'Stale API tables; regenerate with node generate-api-tables.mjs');
else writeFileSync(destination,content);
