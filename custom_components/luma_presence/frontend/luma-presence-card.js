var e,t,i,a,n,s;const o=globalThis,r=o.ShadowRoot&&(void 0===o.ShadyCSS||o.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,l=Symbol(),d=new WeakMap;let c=class{constructor(e,t,i){if(this._$cssResult$=!0,i!==l)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o;const t=this.t;if(r&&void 0===e){const i=void 0!==t&&1===t.length;i&&(e=d.get(t)),void 0===e&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),i&&d.set(t,e))}return e}toString(){return this.cssText}};const p=(e,...t)=>{const i=1===e.length?e[0]:t.reduce((t,i,a)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if("number"==typeof e)return e;throw Error("Value passed to 'css' function must be a 'css' function result: "+e+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+e[a+1],e[0]);return new c(i,e,l)},h=r?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t="";for(const i of e.cssRules)t+=i.cssText;return(e=>new c("string"==typeof e?e:e+"",void 0,l))(t)})(e):e,{is:u,defineProperty:m,getOwnPropertyDescriptor:g,getOwnPropertyNames:_,getOwnPropertySymbols:v,getPrototypeOf:f}=Object,b=globalThis,w=b.trustedTypes,y=w?w.emptyScript:"",x=b.reactiveElementPolyfillSupport,$=(e,t)=>e,k={toAttribute(e,t){switch(t){case Boolean:e=e?y:null;break;case Object:case Array:e=null==e?e:JSON.stringify(e)}return e},fromAttribute(e,t){let i=e;switch(t){case Boolean:i=null!==e;break;case Number:i=null===e?null:Number(e);break;case Object:case Array:try{i=JSON.parse(e)}catch(e){i=null}}return i}},A=(e,t)=>!u(e,t),E={attribute:!0,type:String,converter:k,reflect:!1,useDefault:!1,hasChanged:A};null!==(e=Symbol.metadata)&&void 0!==e||(Symbol.metadata=Symbol("metadata")),null!==(t=b.litPropertyMetadata)&&void 0!==t||(b.litPropertyMetadata=new WeakMap);let S=class extends HTMLElement{static addInitializer(e){var t;this._$Ei(),(null!==(t=this.l)&&void 0!==t?t:this.l=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=E){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){const i=Symbol(),a=this.getPropertyDescriptor(e,i,t);void 0!==a&&m(this.prototype,e,a)}}static getPropertyDescriptor(e,t,i){var a;const{get:n,set:s}=null!==(a=g(this.prototype,e))&&void 0!==a?a:{get(){return this[t]},set(e){this[t]=e}};return{get:n,set(t){const a=null==n?void 0:n.call(this);null==s||s.call(this,t),this.requestUpdate(e,a,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){var t;return null!==(t=this.elementProperties.get(e))&&void 0!==t?t:E}static _$Ei(){if(this.hasOwnProperty($("elementProperties")))return;const e=f(this);e.finalize(),void 0!==e.l&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty($("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty($("properties"))){const e=this.properties,t=[..._(e),...v(e)];for(const i of t)this.createProperty(i,e[i])}const e=this[Symbol.metadata];if(null!==e){const t=litPropertyMetadata.get(e);if(void 0!==t)for(const[e,i]of t)this.elementProperties.set(e,i)}this._$Eh=new Map;for(const[e,t]of this.elementProperties){const i=this._$Eu(e,t);void 0!==i&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){const t=[];if(Array.isArray(e)){const i=new Set(e.flat(1/0).reverse());for(const e of i)t.unshift(h(e))}else void 0!==e&&t.push(h(e));return t}static _$Eu(e,t){const i=t.attribute;return!1===i?void 0:"string"==typeof i?i:"string"==typeof e?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){var e;this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),null===(e=this.constructor.l)||void 0===e||e.forEach(e=>e(this))}addController(e){var t,i;(null!==(t=this._$EO)&&void 0!==t?t:this._$EO=new Set).add(e),void 0!==this.renderRoot&&this.isConnected&&(null===(i=e.hostConnected)||void 0===i||i.call(e))}removeController(e){var t;null===(t=this._$EO)||void 0===t||t.delete(e)}_$E_(){const e=new Map,t=this.constructor.elementProperties;for(const i of t.keys())this.hasOwnProperty(i)&&(e.set(i,this[i]),delete this[i]);e.size>0&&(this._$Ep=e)}createRenderRoot(){var e;const t=null!==(e=this.shadowRoot)&&void 0!==e?e:this.attachShadow(this.constructor.shadowRootOptions);return((e,t)=>{if(r)e.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(const i of t){const t=document.createElement("style"),a=o.litNonce;void 0!==a&&t.setAttribute("nonce",a),t.textContent=i.cssText,e.appendChild(t)}})(t,this.constructor.elementStyles),t}connectedCallback(){var e,t;null!==(e=this.renderRoot)&&void 0!==e||(this.renderRoot=this.createRenderRoot()),this.enableUpdating(!0),null===(t=this._$EO)||void 0===t||t.forEach(e=>{var t;return null===(t=e.hostConnected)||void 0===t?void 0:t.call(e)})}enableUpdating(e){}disconnectedCallback(){var e;null===(e=this._$EO)||void 0===e||e.forEach(e=>{var t;return null===(t=e.hostDisconnected)||void 0===t?void 0:t.call(e)})}attributeChangedCallback(e,t,i){this._$AK(e,i)}_$ET(e,t){var i;const a=this.constructor.elementProperties.get(e),n=this.constructor._$Eu(e,a);if(void 0!==n&&!0===a.reflect){const s=(void 0!==(null===(i=a.converter)||void 0===i?void 0:i.toAttribute)?a.converter:k).toAttribute(t,a.type);this._$Em=e,null==s?this.removeAttribute(n):this.setAttribute(n,s),this._$Em=null}}_$AK(e,t){var i,a,n;const s=this.constructor,o=s._$Eh.get(e);if(void 0!==o&&this._$Em!==o){const e=s.getPropertyOptions(o),r="function"==typeof e.converter?{fromAttribute:e.converter}:void 0!==(null===(i=e.converter)||void 0===i?void 0:i.fromAttribute)?e.converter:k;this._$Em=o;const l=r.fromAttribute(t,e.type);this[o]=null!==(n=null!=l?l:null===(a=this._$Ej)||void 0===a?void 0:a.get(o))&&void 0!==n?n:l,this._$Em=null}}requestUpdate(e,t,i,a=!1,n){var s,o;if(void 0!==e){const r=this.constructor;if(!1===a&&(n=this[e]),null!=i||(i=r.getPropertyOptions(e)),!((null!==(s=i.hasChanged)&&void 0!==s?s:A)(n,t)||i.useDefault&&i.reflect&&n===(null===(o=this._$Ej)||void 0===o?void 0:o.get(e))&&!this.hasAttribute(r._$Eu(e,i))))return;this.C(e,t,i)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:i,reflect:a,wrapped:n},s){var o,r,l;i&&!(null!==(o=this._$Ej)&&void 0!==o?o:this._$Ej=new Map).has(e)&&(this._$Ej.set(e,null!==(r=null!=s?s:t)&&void 0!==r?r:this[e]),!0!==n||void 0!==s)||(this._$AL.has(e)||(this.hasUpdated||i||(t=void 0),this._$AL.set(e,t)),!0===a&&this._$Em!==e&&(null!==(l=this._$Eq)&&void 0!==l?l:this._$Eq=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}const e=this.scheduleUpdate();return null!=e&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){var e,t;if(!this.isUpdatePending)return;if(!this.hasUpdated){if(null!==(e=this.renderRoot)&&void 0!==e||(this.renderRoot=this.createRenderRoot()),this._$Ep){for(const[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}const t=this.constructor.elementProperties;if(t.size>0)for(const[e,i]of t){const{wrapped:t}=i,a=this[e];!0!==t||this._$AL.has(e)||void 0===a||this.C(e,void 0,i,a)}}let i=!1;const a=this._$AL;try{i=this.shouldUpdate(a),i?(this.willUpdate(a),null===(t=this._$EO)||void 0===t||t.forEach(e=>{var t;return null===(t=e.hostUpdate)||void 0===t?void 0:t.call(e)}),this.update(a)):this._$EM()}catch(a){throw i=!1,this._$EM(),a}i&&this._$AE(a)}willUpdate(e){}_$AE(e){var t;null===(t=this._$EO)||void 0===t||t.forEach(e=>{var t;return null===(t=e.hostUpdated)||void 0===t?void 0:t.call(e)}),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&(this._$Eq=this._$Eq.forEach(e=>this._$ET(e,this[e]))),this._$EM()}updated(e){}firstUpdated(e){}};S.elementStyles=[],S.shadowRootOptions={mode:"open"},S[$("elementProperties")]=new Map,S[$("finalized")]=new Map,null==x||x({ReactiveElement:S}),(null!==(i=b.reactiveElementVersions)&&void 0!==i?i:b.reactiveElementVersions=[]).push("2.1.2");const M=globalThis,C=e=>e,z=M.trustedTypes,L=z?z.createPolicy("lit-html",{createHTML:e=>e}):void 0,T="$lit$",P=`lit$${Math.random().toFixed(9).slice(2)}$`,O="?"+P,F=`<${O}>`,j=document,D=()=>j.createComment(""),N=e=>null===e||"object"!=typeof e&&"function"!=typeof e,R=Array.isArray,q="[ \t\n\f\r]",H=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,U=/-->/g,I=/>/g,B=RegExp(`>|${q}(?:([^\\s"'>=/]+)(${q}*=${q}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,"g"),W=/'/g,V=/"/g,G=/^(?:script|style|textarea|title)$/i,K=e=>(t,...i)=>({_$litType$:e,strings:t,values:i}),Y=K(1),J=K(2),Q=Symbol.for("lit-noChange"),X=Symbol.for("lit-nothing"),Z=new WeakMap,ee=j.createTreeWalker(j,129);function te(e,t){if(!R(e)||!e.hasOwnProperty("raw"))throw Error("invalid template strings array");return void 0!==L?L.createHTML(t):t}const ie=(e,t)=>{const i=e.length-1,a=[];let n,s=2===t?"<svg>":3===t?"<math>":"",o=H;for(let t=0;t<i;t++){const i=e[t];let r,l,d=-1,c=0;for(;c<i.length&&(o.lastIndex=c,l=o.exec(i),null!==l);)c=o.lastIndex,o===H?"!--"===l[1]?o=U:void 0!==l[1]?o=I:void 0!==l[2]?(G.test(l[2])&&(n=RegExp("</"+l[2],"g")),o=B):void 0!==l[3]&&(o=B):o===B?">"===l[0]?(o=null!=n?n:H,d=-1):void 0===l[1]?d=-2:(d=o.lastIndex-l[2].length,r=l[1],o=void 0===l[3]?B:'"'===l[3]?V:W):o===V||o===W?o=B:o===U||o===I?o=H:(o=B,n=void 0);const p=o===B&&e[t+1].startsWith("/>")?" ":"";s+=o===H?i+F:d>=0?(a.push(r),i.slice(0,d)+T+i.slice(d)+P+p):i+P+(-2===d?t:p)}return[te(e,s+(e[i]||"<?>")+(2===t?"</svg>":3===t?"</math>":"")),a]};class ae{constructor({strings:e,_$litType$:t},i){let a;this.parts=[];let n=0,s=0;const o=e.length-1,r=this.parts,[l,d]=ie(e,t);if(this.el=ae.createElement(l,i),ee.currentNode=this.el.content,2===t||3===t){const e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;null!==(a=ee.nextNode())&&r.length<o;){if(1===a.nodeType){if(a.hasAttributes())for(const e of a.getAttributeNames())if(e.endsWith(T)){const t=d[s++],i=a.getAttribute(e).split(P),o=/([.?@])?(.*)/.exec(t);r.push({type:1,index:n,name:o[2],strings:i,ctor:"."===o[1]?le:"?"===o[1]?de:"@"===o[1]?ce:re}),a.removeAttribute(e)}else e.startsWith(P)&&(r.push({type:6,index:n}),a.removeAttribute(e));if(G.test(a.tagName)){const e=a.textContent.split(P),t=e.length-1;if(t>0){a.textContent=z?z.emptyScript:"";for(let i=0;i<t;i++)a.append(e[i],D()),ee.nextNode(),r.push({type:2,index:++n});a.append(e[t],D())}}}else if(8===a.nodeType)if(a.data===O)r.push({type:2,index:n});else{let e=-1;for(;-1!==(e=a.data.indexOf(P,e+1));)r.push({type:7,index:n}),e+=P.length-1}n++}}static createElement(e,t){const i=j.createElement("template");return i.innerHTML=e,i}}function ne(e,t,i=e,a){var n,s,o;if(t===Q)return t;let r=void 0!==a?null===(n=i._$Co)||void 0===n?void 0:n[a]:i._$Cl;const l=N(t)?void 0:t._$litDirective$;return(null==r?void 0:r.constructor)!==l&&(null===(s=null==r?void 0:r._$AO)||void 0===s||s.call(r,!1),void 0===l?r=void 0:(r=new l(e),r._$AT(e,i,a)),void 0!==a?(null!==(o=i._$Co)&&void 0!==o?o:i._$Co=[])[a]=r:i._$Cl=r),void 0!==r&&(t=ne(e,r._$AS(e,t.values),r,a)),t}class se{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){var t;const{el:{content:i},parts:a}=this._$AD,n=(null!==(t=null==e?void 0:e.creationScope)&&void 0!==t?t:j).importNode(i,!0);ee.currentNode=n;let s=ee.nextNode(),o=0,r=0,l=a[0];for(;void 0!==l;){if(o===l.index){let t;2===l.type?t=new oe(s,s.nextSibling,this,e):1===l.type?t=new l.ctor(s,l.name,l.strings,this,e):6===l.type&&(t=new pe(s,this,e)),this._$AV.push(t),l=a[++r]}o!==(null==l?void 0:l.index)&&(s=ee.nextNode(),o++)}return ee.currentNode=j,n}p(e){let t=0;for(const i of this._$AV)void 0!==i&&(void 0!==i.strings?(i._$AI(e,i,t),t+=i.strings.length-2):i._$AI(e[t])),t++}}class oe{get _$AU(){var e,t;return null!==(t=null===(e=this._$AM)||void 0===e?void 0:e._$AU)&&void 0!==t?t:this._$Cv}constructor(e,t,i,a){var n;this.type=2,this._$AH=X,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=i,this.options=a,this._$Cv=null===(n=null==a?void 0:a.isConnected)||void 0===n||n}get parentNode(){let e=this._$AA.parentNode;const t=this._$AM;return void 0!==t&&11===(null==e?void 0:e.nodeType)&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=ne(this,e,t),N(e)?e===X||null==e||""===e?(this._$AH!==X&&this._$AR(),this._$AH=X):e!==this._$AH&&e!==Q&&this._(e):void 0!==e._$litType$?this.$(e):void 0!==e.nodeType?this.T(e):(e=>R(e)||"function"==typeof(null==e?void 0:e[Symbol.iterator]))(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==X&&N(this._$AH)?this._$AA.nextSibling.data=e:this.T(j.createTextNode(e)),this._$AH=e}$(e){var t;const{values:i,_$litType$:a}=e,n="number"==typeof a?this._$AC(e):(void 0===a.el&&(a.el=ae.createElement(te(a.h,a.h[0]),this.options)),a);if((null===(t=this._$AH)||void 0===t?void 0:t._$AD)===n)this._$AH.p(i);else{const e=new se(n,this),t=e.u(this.options);e.p(i),this.T(t),this._$AH=e}}_$AC(e){let t=Z.get(e.strings);return void 0===t&&Z.set(e.strings,t=new ae(e)),t}k(e){R(this._$AH)||(this._$AH=[],this._$AR());const t=this._$AH;let i,a=0;for(const n of e)a===t.length?t.push(i=new oe(this.O(D()),this.O(D()),this,this.options)):i=t[a],i._$AI(n),a++;a<t.length&&(this._$AR(i&&i._$AB.nextSibling,a),t.length=a)}_$AR(e=this._$AA.nextSibling,t){var i;for(null===(i=this._$AP)||void 0===i||i.call(this,!1,!0,t);e!==this._$AB;){const t=C(e).nextSibling;C(e).remove(),e=t}}setConnected(e){var t;void 0===this._$AM&&(this._$Cv=e,null===(t=this._$AP)||void 0===t||t.call(this,e))}}class re{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,i,a,n){this.type=1,this._$AH=X,this._$AN=void 0,this.element=e,this.name=t,this._$AM=a,this.options=n,i.length>2||""!==i[0]||""!==i[1]?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=X}_$AI(e,t=this,i,a){const n=this.strings;let s=!1;if(void 0===n)e=ne(this,e,t,0),s=!N(e)||e!==this._$AH&&e!==Q,s&&(this._$AH=e);else{const a=e;let o,r;for(e=n[0],o=0;o<n.length-1;o++)r=ne(this,a[i+o],t,o),r===Q&&(r=this._$AH[o]),s||(s=!N(r)||r!==this._$AH[o]),r===X?e=X:e!==X&&(e+=(null!=r?r:"")+n[o+1]),this._$AH[o]=r}s&&!a&&this.j(e)}j(e){e===X?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,null!=e?e:"")}}class le extends re{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===X?void 0:e}}class de extends re{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==X)}}class ce extends re{constructor(e,t,i,a,n){super(e,t,i,a,n),this.type=5}_$AI(e,t=this){var i;if((e=null!==(i=ne(this,e,t,0))&&void 0!==i?i:X)===Q)return;const a=this._$AH,n=e===X&&a!==X||e.capture!==a.capture||e.once!==a.once||e.passive!==a.passive,s=e!==X&&(a===X||n);n&&this.element.removeEventListener(this.name,this,a),s&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){var t,i;"function"==typeof this._$AH?this._$AH.call(null!==(i=null===(t=this.options)||void 0===t?void 0:t.host)&&void 0!==i?i:this.element,e):this._$AH.handleEvent(e)}}class pe{constructor(e,t,i){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(e){ne(this,e)}}const he=M.litHtmlPolyfillSupport;null==he||he(ae,oe),(null!==(a=M.litHtmlVersions)&&void 0!==a?a:M.litHtmlVersions=[]).push("3.3.3");const ue=globalThis;class me extends S{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){var e,t;const i=super.createRenderRoot();return null!==(e=(t=this.renderOptions).renderBefore)&&void 0!==e||(t.renderBefore=i.firstChild),i}update(e){const t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=((e,t,i)=>{var a,n;const s=null!==(a=null==i?void 0:i.renderBefore)&&void 0!==a?a:t;let o=s._$litPart$;if(void 0===o){const e=null!==(n=null==i?void 0:i.renderBefore)&&void 0!==n?n:null;s._$litPart$=o=new oe(t.insertBefore(D(),e),e,void 0,null!=i?i:{})}return o._$AI(e),o})(t,this.renderRoot,this.renderOptions)}connectedCallback(){var e;super.connectedCallback(),null===(e=this._$Do)||void 0===e||e.setConnected(!0)}disconnectedCallback(){var e;super.disconnectedCallback(),null===(e=this._$Do)||void 0===e||e.setConnected(!1)}render(){return Q}}me._$litElement$=!0,me.finalized=!0,null===(n=ue.litElementHydrateSupport)||void 0===n||n.call(ue,{LitElement:me});const ge=ue.litElementPolyfillSupport;null==ge||ge({LitElement:me}),(null!==(s=ue.litElementVersions)&&void 0!==s?s:ue.litElementVersions=[]).push("4.2.2");const _e={header:["compact","mode_pills"],now:["facade","clock","status_strip"],figures:["gauges","tiles","ring"],tonight:["timeline","facades","clock"],model:["weekday_weekend","rhythm"],learning:["tiles","breakdown"],chips:["chips"],controls:["quick","full"],message:["message"]},ve=Object.keys(_e),fe=["tonight","model","learning"],be=["all",...fe],we={header:"all",now:"tonight",tonight:"tonight",chips:"tonight",controls:"tonight",message:"tonight",figures:"model",model:"model",learning:"learning"},ye={facade:{layout:"stack",sections:[["header","compact"],["now","facade"],["figures","gauges"],["tonight","timeline"],["learning","tiles"],["chips","chips"],["message","message"]]},clock:{layout:"stack",sections:[["header","mode_pills"],["now","clock"],["figures","tiles"],["tonight","facades"],["controls","quick"],["message","message"]]},insight:{layout:"tabs",sections:[["header","compact"],["now","status_strip"],["figures","ring"],["model","weekday_weekend"],["model","rhythm"],["learning","breakdown"],["message","message"]]}},xe=["facade","clock","insight","custom"],$e=["simulation","mode","late_arrival","night_walks","pause_learning","window","late_end","sequence_start","max_lights","min_lights","stop_behavior","random_start_end","keep_minimum","dream_a_night","test_walk","test_deterrence"],ke=["simulation","mode","late_arrival","night_walks","pause_learning","window","max_lights","dream_a_night","test_walk","test_deterrence"];function Ae(e){return"string"==typeof e&&Object.prototype.hasOwnProperty.call(_e,e)}function Ee(e){const t=null==e?void 0:e.preset;return"clock"===t||"insight"===t||"custom"===t?t:"facade"}function Se(e){const t=Ee(e);return ye["custom"===t?"facade":t]}function Me(e){const t=null==e?void 0:e.sections;if(!Array.isArray(t))return Se(e).sections.map(([e,t])=>({name:e,variant:t,hidden:!1}));const i=[];for(const e of t){if(Ae(e)){i.push({name:e,variant:_e[e][0],hidden:!1});continue}if(!e||"object"!=typeof e)continue;const t=e,a=Object.keys(t).find(Ae);if(!a)continue;const n=t[a],s="string"==typeof n&&_e[a].indexOf(n)>=0?n:_e[a][0];i.push({name:a,variant:s,hidden:!0===t.hidden})}return i}function Ce(e){return e.map(e=>e.hidden?{[e.name]:e.variant,hidden:!0}:{[e.name]:e.variant})}function ze(e){const t=null==e?void 0:e.layout;return"stack"===t||"tabs"===t?t:Se(e).layout}function Le(e,t){var i;const a=null===(i=null==e?void 0:e.tabs)||void 0===i?void 0:i[t];return be.indexOf(a)>=0?a:we[t]}function Te(e){if(!Me(e).some(e=>"header"===e.name&&!e.hidden&&"mode_pills"===e.variant))return!1;if("tabs"!==ze(e))return!0;const t=Le(e,"header");return"all"===t||t===Le(e,"controls")}function Pe(e,t){const i=null==e?void 0:e.controls;return Array.isArray(i)?$e.filter(e=>i.indexOf(e)>=0):"full"===t?$e:ke}const Oe=new Set(["unknown","unavailable","","none"]);function Fe(e,t){if(!e||!t)return;const i=e.states[t];return i&&!Oe.has(i.state)?i:void 0}function je(e){if(null==e||""===e)return null;const t=Number(e);return Number.isFinite(t)?t:null}function De(e){if("string"!=typeof e||!e)return null;const t=Date.parse(e);return Number.isFinite(t)?t:null}function Ne(e){if("string"!=typeof e)return null;const t=/^(\d{1,2}):(\d{2})/.exec(e);if(!t)return null;const i=60*Number(t[1])+Number(t[2]);return i>=0&&i<1440?i:null}function Re(e){const t=new Date(e);return 60*t.getHours()+t.getMinutes()+t.getSeconds()/60}function qe(e,t,i){return Math.min(Math.max(e,t),i)}const He={loading:"Loading LumaPresence…",error:"LumaPresence is not available",error_hint:"Check that the integration is set up and loaded.",render_error:"LumaPresence could not draw this card",no_data:"No data yet",title:"LumaPresence",status_idle:"Standing by",status_waiting:"Waiting",status_simulating:"Simulating",status_stopping:"Stopping",status_unknown:"Unknown",mode:"Mode",mode_sun:"Sun",mode_time:"Time",mode_replay:"Replay",mode_dream:"Dream",lights:"lights",lights_one:"light",lights_on:"{on} / {total} lights",lights_total:"{total} lights",facade_front:"Front",facade_rear:"Rear",facade_interior:"Interior",next_change:"Next change {time}",starts_at:"Starts at {time}",ends_at:"Ends at {time}",night_weekday:"Weekday night",night_weekend:"Weekend night",stop:"Stop",arms_away:"Arms with the alarm in away mode",arms_vacation:"Arms with the alarm in vacation mode",arms_away_vacation:"Arms with the alarm in away or vacation mode",arms_alarm:"Arms with the alarm",arms_manual:"Turn the simulation on to start",scene_label:"House at night: {on} of {total} simulation lights on",clock_label:"24-hour clock of the night: window {start} to {end}, now {time}",clock_label_plain:"24-hour clock of the night, now {time}",strip_wait_alarm:"Waiting for the alarm in away mode",strip_wait_alarm_vacation:"Waiting for the alarm in vacation mode",strip_wait_alarm_any:"Waiting for the alarm to be armed",strip_off:"Simulation off",strip_waiting:"Armed · starts at {time}",strip_waiting_plain:"Armed · waiting for the window",strip_simulating:"Simulating · {on} of {total} lights on",strip_stopping:"Stopping · the lights are going off",strip_window:"Next window {start} → {end} · {mode}",strip_window_now:"Window {start} → {end} · {mode}",realism:"Realism",best_of:"best of {count}",minimum:"min {value}",dream_model:"Dream model",model:"Model",nights:"nights",nights_one:"night",weekday:"weekday",weekend:"weekend",split:"{weekday} weekday · {weekend} weekend",min_nights:"min {value} nights",rebuilt:"rebuilt {time}",learning:"Learning",valid_days:"valid days",valid_days_one:"valid day",events:"events",events_count:"{count} events",reason_best_candidate:"The most realistic new night of {count} candidates",reason_best_candidate_plain:"The most realistic new night",reason_low_score:"The best night is below the minimum realism",reason_not_enough_nights:"Not enough learned nights yet",reason_no_window:"No window tonight",realism_label:"Realism {score} out of 100, minimum {minimum}",realism_label_plain:"Realism {score} out of 100",tonight:"Tonight",legend_window:"Window",legend_late:"Late arrival",legend_lights:"Lights on",legend_planned:"Planned",legend_walks:"Night walks",legend_morning:"Morning",window_line:"{start} → {end}",window_late:"late {time}",timeline_label:"Timeline of the night from 16:00 to 08:00",preview:"Preview",of:"{on} of {total}",max_min:"max {max} · min {min}",max_only:"max {max}",weekday_nights:"Weekday nights",weekend_nights:"Weekend nights",first_light:"First light {time}",from_mornings:"from {count} mornings",rhythm:"Evening rhythm",rhythm_label:"Lights on per hour from 17:00 to 02:00, weekday and weekend nights",row_weekday:"Weekday",row_weekend:"Weekend",simulation_lights:"Simulation lights",learned_lights:"Learned lights",deterrence:"Deterrence",reactions_tonight:"reactions tonight",last_reaction:"last {time}",days_valid:"valid",days_partial:"partial",days_other:"other excluded",since:"since {date}",lights_count:"{count} lights",atypical:"Atypical nights left out",breakdown_label:"{valid} valid days, {partial} partial",breakdown_label_other:"{valid} valid days, {partial} partial, {other} other excluded",chip_alarm:"Alarm · {state}",alarm_disarmed:"Disarmed",alarm_armed_away:"Armed away",alarm_armed_home:"Armed home",alarm_armed_night:"Armed night",alarm_armed_vacation:"Armed vacation",alarm_armed_custom_bypass:"Armed custom",alarm_arming:"Arming",alarm_pending:"Pending",alarm_disarming:"Disarming",alarm_triggered:"Triggered",chip_learning_on:"Learning",chip_learning_paused:"Learning paused",chip_learning_simulating:"Learning paused while simulating",chip_random_on:"Random start and end",chip_random_start:"Random start",chip_random_end:"Random end",chip_random_off:"Exact start and end",chip_late_on:"Late arrival on",chip_late_off:"Late arrival off",controls:"Controls",ctl_simulation:"Simulation",ctl_late_arrival:"Late arrival",ctl_night_walks:"Night walks",ctl_pause_learning:"Pause learning",ctl_window:"Window",ctl_late_end:"Late end",ctl_sequence_start:"Walks start",ctl_max_lights:"Max lights",ctl_min_lights:"Min lights",ctl_stop_behavior:"Lights when stopping",ctl_random_start:"Random start",ctl_random_end:"Random end",ctl_dream_a_night:"Dream a night",ctl_test_walk:"Test walk",ctl_test_deterrence:"Test deterrence",ctl_start_time:"Start time",ctl_end_time:"End time",on:"On",off:"Off",sim_by_alarm:"On · alarm {state}",alarm_short_armed_away:"away",alarm_short_armed_vacation:"vacation",alarm_short_armed_home:"home",alarm_short_armed_night:"night",late_line:"Ends {late} instead of {end}",walks_line:"From {time} · every {min}–{max} min",walks_line_plain:"From {time}",learning_line_on:"Learning from the real lights",learning_line_paused:"Nothing is learned",random_start_line:"Up to 30 min after the start",random_end_line:"Up to 30 min after the end",ctl_keep_minimum:"Keep minimum lights in Replay and Dream",keep_minimum_line:"Never fewer lights on than the minimums",stop_keep_on:"Keep them on",stop_off_now:"Off at once",stop_off_gradual:"Off gradually",stop_keep_if_night:"Keep them on at night",decrease:"One less: {name}",increase:"One more: {name}",confirm_stop:"Stop the simulation?",confirm_stop_hint:"The lights follow the “Lights when stopping” setting.",confirm_deterrence:"Run the deterrence test?",confirm_deterrence_hint:"It switches real lights on now, as if a trigger had fired.",run_test:"Run the test",cancel:"Cancel",failed:"Could not change “{name}”",failed_press:"“{name}” did not work",dismiss:"Dismiss",read_only:"Settings can only be changed by an administrator.",tab_tonight:"Tonight",tab_model:"Model",tab_learning:"Learning",tab_all:"Always",msg_idle_alarm:"Standing by: the simulation arms when the alarm goes into {modes} mode.",msg_idle:"Standing by: the simulation is off.",msg_modes_away:"away",msg_modes_vacation:"vacation",msg_modes_both:"away or vacation",msg_modes_any:"an armed",msg_waiting:"Armed and waiting: the lights start at {time}.",msg_waiting_plain:"Armed and waiting for tonight's window.",msg_simulating:"Simulating in {mode} mode with {on} of {total} lights on.",msg_stopping:"The simulation is stopping and the lights are going off.",msg_window:"Tonight is a {night}; the window runs from {start} to {end}.",msg_window_late:"Tonight is a {night}; the window runs from {start} to {end}, extended for a late arrival.",msg_night_weekday:"weekday night",msg_night_weekend:"weekend night",msg_realism:"Dream picked a night with {score} % realism, the best of {count} candidates.",msg_realism_plain:"Tonight's plan scores {score} % realism.",msg_realism_low:"The best dreamed night scores {score} %, below the minimum of {minimum} %.",msg_model:"The model knows {nights} nights ({weekday} weekday and {weekend} weekend).",msg_weather:"Bad weather: the evening is busier than usual.",msg_walk_next:"The next night walk is at {time}.",msg_walk_from:"Night walks start at {time}.",msg_walk_running:"A night walk is running now.",msg_morning:"The morning lights come on at {time}.",ed_visual:"Visual",ed_code:"Code",ed_code_hint:"The same options, as YAML.",ed_code_invalid:"This is not valid: fix it to apply the change.",ed_entry:"LumaPresence entry",ed_only_entry:"(the only one)",ed_start_from:"Start from",ed_preset_facade:"Facade",ed_preset_facade_hint:"The house at night, gauges and the timeline",ed_preset_clock:"Clock",ed_preset_clock_hint:"A 24-hour clock with quick controls",ed_preset_insight:"Insight",ed_preset_insight_hint:"Tabs with the model and the learning",ed_preset_custom:"Custom",ed_preset_custom_hint:"Your own sections",ed_layout:"Layout",ed_layout_stack:"Stack",ed_layout_stack_hint:"Every section, one under another",ed_layout_tabs:"Tabs",ed_layout_tabs_hint:"Tonight, Model and Learning tabs",ed_hide_empty:"Hide empty sections",ed_hide_empty_hint:"A section with nothing to show disappears instead of showing dashes.",ed_sections:"Sections",ed_sections_hint:"Drag to reorder, pick how each one looks and switch it on or off.",ed_drag:"Drag {name} to move it",ed_move_up:"Move {name} up",ed_move_down:"Move {name} down",ed_remove:"Remove {name}",ed_show:"Show {name}",ed_tab:"Tab of {name}",ed_add:"Add section",ed_add_none:"Every section is already there",ed_controls:"Controls shown",ed_controls_hint:"Only the ticked controls appear in the Controls section.",ed_in_header:"Shown in the header",ed_confirm_stop:"Ask before stopping the simulation",ed_appearance:"Appearance",ed_theme:"Style",ed_theme_glass:"Night (dark)",ed_theme_auto:"Home Assistant theme",ed_language:"Language",ed_language_auto:"Automatic",ed_language_es:"Spanish",ed_language_en:"English",ed_animations:"Animations",ed_animations_hint:"Twinkling stars and windows. Off when the device asks for less motion.",ed_entities:"Entities (advanced)",ed_entities_hint:"Empty: the entities of the entry, found by themselves. Fill one in only to replace it.",sec_header:"Header",sec_now:"Now",sec_figures:"Figures",sec_tonight:"Tonight",sec_model:"Model",sec_learning:"Learning",sec_chips:"Chips",sec_controls:"Controls",sec_message:"Message",var_compact:"Compact",var_mode_pills:"Mode buttons",var_facade:"Facade",var_clock:"Clock",var_status_strip:"Status strip",var_gauges:"Gauges",var_tiles:"Tiles",var_ring:"Ring",var_timeline:"Timeline",var_facades:"Facades",var_weekday_weekend:"Weekday / weekend",var_rhythm:"Rhythm",var_breakdown:"Breakdown",var_chips:"Chips",var_quick:"Quick",var_full:"Full",var_message:"Message",ctl_mode:"Mode",ctl_random_start_end:"Random start and end",picker:"A dashboard for the presence simulation: the house at night, tonight's timeline, realism, the model, and the controls you choose."},Ue={loading:"Cargando LumaPresence…",error:"LumaPresence no está disponible",error_hint:"Comprueba que la integración está configurada y cargada.",render_error:"LumaPresence no ha podido dibujar esta tarjeta",no_data:"Aún sin datos",title:"LumaPresence",status_idle:"En reposo",status_waiting:"Esperando",status_simulating:"Simulando",status_stopping:"Deteniendo",status_unknown:"Desconocido",mode:"Modo",mode_sun:"Sol",mode_time:"Horario",mode_replay:"Replay",mode_dream:"Dream",lights:"luces",lights_one:"luz",lights_on:"{on} / {total} luces",lights_total:"{total} luces",facade_front:"Delantera",facade_rear:"Trasera",facade_interior:"Interior",next_change:"Próximo cambio {time}",starts_at:"Empieza a las {time}",ends_at:"Termina a las {time}",night_weekday:"Noche de diario",night_weekend:"Noche de fin de semana",stop:"Detener",arms_away:"Se activa con la alarma en modo ausente",arms_vacation:"Se activa con la alarma en modo vacaciones",arms_away_vacation:"Se activa con la alarma en modo ausente o vacaciones",arms_alarm:"Se activa con la alarma",arms_manual:"Enciende la simulación para empezar",scene_label:"Casa de noche: {on} de {total} luces de simulación encendidas",clock_label:"Reloj de 24 horas de la noche: ventana de {start} a {end}, ahora {time}",clock_label_plain:"Reloj de 24 horas de la noche, ahora {time}",strip_wait_alarm:"Esperando la alarma en modo ausente",strip_wait_alarm_vacation:"Esperando la alarma en modo vacaciones",strip_wait_alarm_any:"Esperando a que se arme la alarma",strip_off:"Simulación apagada",strip_waiting:"Activada · empieza a las {time}",strip_waiting_plain:"Activada · esperando la ventana",strip_simulating:"Simulando · {on} de {total} luces encendidas",strip_stopping:"Deteniendo · las luces se están apagando",strip_window:"Próxima ventana {start} → {end} · {mode}",strip_window_now:"Ventana {start} → {end} · {mode}",realism:"Realismo",best_of:"la mejor de {count}",minimum:"mín. {value}",dream_model:"Modelo de Dream",model:"Modelo",nights:"noches",nights_one:"noche",weekday:"de diario",weekend:"de fin de semana",split:"{weekday} de diario · {weekend} de fin de semana",min_nights:"mín. {value} noches",rebuilt:"reconstruido {time}",learning:"Aprendizaje",valid_days:"días válidos",valid_days_one:"día válido",events:"eventos",events_count:"{count} eventos",reason_best_candidate:"La noche nueva más realista de {count} candidatas",reason_best_candidate_plain:"La noche nueva más realista",reason_low_score:"La mejor noche no llega al realismo mínimo",reason_not_enough_nights:"Aún no hay suficientes noches aprendidas",reason_no_window:"Esta noche no hay ventana",realism_label:"Realismo {score} de 100, mínimo {minimum}",realism_label_plain:"Realismo {score} de 100",tonight:"Esta noche",legend_window:"Ventana",legend_late:"Llegada tardía",legend_lights:"Luces encendidas",legend_planned:"Previsto",legend_walks:"Paseos nocturnos",legend_morning:"Mañana",window_line:"{start} → {end}",window_late:"tardía {time}",timeline_label:"Línea de tiempo de la noche, de 16:00 a 08:00",preview:"Vista previa",of:"{on} de {total}",max_min:"máx. {max} · mín. {min}",max_only:"máx. {max}",weekday_nights:"Noches de diario",weekend_nights:"Noches de fin de semana",first_light:"Primera luz {time}",from_mornings:"de {count} mañanas",rhythm:"Ritmo de la tarde",rhythm_label:"Luces encendidas por hora de 17:00 a 02:00, noches de diario y de fin de semana",row_weekday:"Diario",row_weekend:"Fin de semana",simulation_lights:"Luces de simulación",learned_lights:"Luces aprendidas",deterrence:"Disuasión",reactions_tonight:"reacciones esta noche",last_reaction:"última {time}",days_valid:"válidos",days_partial:"parciales",days_other:"otros excluidos",since:"desde el {date}",lights_count:"{count} luces",atypical:"Noches atípicas descartadas",breakdown_label:"{valid} días válidos, {partial} parciales",breakdown_label_other:"{valid} días válidos, {partial} parciales, {other} otros excluidos",chip_alarm:"Alarma · {state}",alarm_disarmed:"Desarmada",alarm_armed_away:"Armada ausente",alarm_armed_home:"Armada en casa",alarm_armed_night:"Armada noche",alarm_armed_vacation:"Armada vacaciones",alarm_armed_custom_bypass:"Armada personalizada",alarm_arming:"Armando",alarm_pending:"Pendiente",alarm_disarming:"Desarmando",alarm_triggered:"Disparada",chip_learning_on:"Aprendiendo",chip_learning_paused:"Aprendizaje en pausa",chip_learning_simulating:"Aprendizaje en pausa mientras simula",chip_random_on:"Inicio y fin aleatorios",chip_random_start:"Inicio aleatorio",chip_random_end:"Fin aleatorio",chip_random_off:"Inicio y fin exactos",chip_late_on:"Llegada tardía activada",chip_late_off:"Llegada tardía desactivada",controls:"Controles",ctl_simulation:"Simulación",ctl_late_arrival:"Llegada tardía",ctl_night_walks:"Paseos nocturnos",ctl_pause_learning:"Pausar aprendizaje",ctl_window:"Ventana",ctl_late_end:"Fin tardío",ctl_sequence_start:"Inicio de paseos",ctl_max_lights:"Máx. luces",ctl_min_lights:"Mín. luces",ctl_stop_behavior:"Luces al detener",ctl_random_start:"Inicio aleatorio",ctl_random_end:"Fin aleatorio",ctl_dream_a_night:"Soñar una noche",ctl_test_walk:"Probar paseo",ctl_test_deterrence:"Probar disuasión",ctl_start_time:"Hora de inicio",ctl_end_time:"Hora de fin",on:"Encendido",off:"Apagado",sim_by_alarm:"Encendida · alarma {state}",alarm_short_armed_away:"ausente",alarm_short_armed_vacation:"vacaciones",alarm_short_armed_home:"en casa",alarm_short_armed_night:"noche",late_line:"Termina a las {late} en vez de a las {end}",walks_line:"Desde las {time} · cada {min}–{max} min",walks_line_plain:"Desde las {time}",learning_line_on:"Aprende de las luces reales",learning_line_paused:"No se aprende nada",random_start_line:"Hasta 30 min después del inicio",random_end_line:"Hasta 30 min después del fin",ctl_keep_minimum:"Mantener mínimos en Replay y Dream",keep_minimum_line:"Nunca menos luces encendidas que los mínimos",stop_keep_on:"Dejarlas encendidas",stop_off_now:"Apagarlas ya",stop_off_gradual:"Apagarlas poco a poco",stop_keep_if_night:"Dejarlas si es de noche",decrease:"Una menos: {name}",increase:"Una más: {name}",confirm_stop:"¿Detener la simulación?",confirm_stop_hint:"Las luces siguen el ajuste «Luces al detener».",confirm_deterrence:"¿Lanzar la prueba de disuasión?",confirm_deterrence_hint:"Enciende luces de verdad ahora, como si saltara un disparador.",run_test:"Lanzar la prueba",cancel:"Cancelar",failed:"No se ha podido cambiar «{name}»",failed_press:"«{name}» no ha funcionado",dismiss:"Cerrar",read_only:"Solo un administrador puede cambiar los ajustes.",tab_tonight:"Esta noche",tab_model:"Modelo",tab_learning:"Aprendizaje",tab_all:"Siempre",msg_idle_alarm:"En reposo: la simulación se activa cuando la alarma pasa a modo {modes}.",msg_idle:"En reposo: la simulación está apagada.",msg_modes_away:"ausente",msg_modes_vacation:"vacaciones",msg_modes_both:"ausente o vacaciones",msg_modes_any:"armado",msg_waiting:"Activada y esperando: las luces empiezan a las {time}.",msg_waiting_plain:"Activada y esperando la ventana de esta noche.",msg_simulating:"Simulando en modo {mode} con {on} de {total} luces encendidas.",msg_stopping:"La simulación se está deteniendo y las luces se apagan.",msg_window:"Esta noche es una {night}; la ventana va de {start} a {end}.",msg_window_late:"Esta noche es una {night}; la ventana va de {start} a {end}, alargada por llegada tardía.",msg_night_weekday:"noche de diario",msg_night_weekend:"noche de fin de semana",msg_realism:"Dream ha elegido una noche con un {score} % de realismo, la mejor de {count} candidatas.",msg_realism_plain:"El plan de esta noche tiene un {score} % de realismo.",msg_realism_low:"La mejor noche soñada tiene un {score} %, por debajo del mínimo del {minimum} %.",msg_model:"El modelo conoce {nights} noches ({weekday} de diario y {weekend} de fin de semana).",msg_weather:"Mal tiempo: la tarde tiene más actividad de lo habitual.",msg_walk_next:"El próximo paseo nocturno es a las {time}.",msg_walk_from:"Los paseos nocturnos empiezan a las {time}.",msg_walk_running:"Hay un paseo nocturno en marcha.",msg_morning:"Las luces de la mañana se encienden a las {time}.",ed_visual:"Visual",ed_code:"Código",ed_code_hint:"Las mismas opciones, en YAML.",ed_code_invalid:"No es válido: corrígelo para aplicar el cambio.",ed_entry:"Entrada de LumaPresence",ed_only_entry:"(la única)",ed_start_from:"Empezar con",ed_preset_facade:"Fachada",ed_preset_facade_hint:"La casa de noche, los medidores y la línea de tiempo",ed_preset_clock:"Reloj",ed_preset_clock_hint:"Un reloj de 24 horas con controles rápidos",ed_preset_insight:"Análisis",ed_preset_insight_hint:"Pestañas con el modelo y el aprendizaje",ed_preset_custom:"A medida",ed_preset_custom_hint:"Tus propias secciones",ed_layout:"Disposición",ed_layout_stack:"Apilada",ed_layout_stack_hint:"Todas las secciones, una debajo de otra",ed_layout_tabs:"Pestañas",ed_layout_tabs_hint:"Pestañas Esta noche, Modelo y Aprendizaje",ed_hide_empty:"Ocultar secciones vacías",ed_hide_empty_hint:"Una sección sin nada que enseñar desaparece en vez de mostrar guiones.",ed_sections:"Secciones",ed_sections_hint:"Arrastra para ordenar, elige el aspecto de cada una y enciéndela o apágala.",ed_drag:"Arrastra {name} para moverla",ed_move_up:"Subir {name}",ed_move_down:"Bajar {name}",ed_remove:"Quitar {name}",ed_show:"Mostrar {name}",ed_tab:"Pestaña de {name}",ed_add:"Añadir sección",ed_add_none:"Ya están todas las secciones",ed_controls:"Controles visibles",ed_controls_hint:"En la sección Controles solo aparecen los marcados.",ed_in_header:"Ya está en la cabecera",ed_confirm_stop:"Preguntar antes de detener la simulación",ed_appearance:"Apariencia",ed_theme:"Estilo",ed_theme_glass:"Noche (oscuro)",ed_theme_auto:"Tema de Home Assistant",ed_language:"Idioma",ed_language_auto:"Automático",ed_language_es:"Español",ed_language_en:"Inglés",ed_animations:"Animaciones",ed_animations_hint:"Destellos de estrellas y ventanas. Se apagan si el dispositivo pide menos movimiento.",ed_entities:"Entidades (avanzado)",ed_entities_hint:"Vacío: las entidades de la entrada, que se encuentran solas. Rellena una solo para sustituirla.",sec_header:"Cabecera",sec_now:"Ahora",sec_figures:"Cifras",sec_tonight:"Esta noche",sec_model:"Modelo",sec_learning:"Aprendizaje",sec_chips:"Etiquetas",sec_controls:"Controles",sec_message:"Mensaje",var_compact:"Compacta",var_mode_pills:"Botones de modo",var_facade:"Fachada",var_clock:"Reloj",var_status_strip:"Franja de estado",var_gauges:"Medidores",var_tiles:"Recuadros",var_ring:"Anillo",var_timeline:"Línea de tiempo",var_facades:"Fachadas",var_weekday_weekend:"Diario / fin de semana",var_rhythm:"Ritmo",var_breakdown:"Desglose",var_chips:"Etiquetas",var_quick:"Rápidos",var_full:"Completos",var_message:"Mensaje",ctl_mode:"Modo",ctl_random_start_end:"Inicio y fin aleatorios",picker:"Un cuadro de mandos de la simulación de presencia: la casa de noche, la línea de tiempo, el realismo, el modelo y los controles que elijas."},Ie=e=>!!e&&/^(es|en)\b/i.test(e);function Be(e){return e.toLowerCase().startsWith("es")}function We(e){var t;return(null===(t=null==e?void 0:e.locale)||void 0===t?void 0:t.language)||(null==e?void 0:e.language)||void 0}function Ve(e,t){var i;if("es"===t||"en"===t)return t;const a=We(e);if(Ie(a))return a;const n=null===(i=null==e?void 0:e.config)||void 0===i?void 0:i.language;return Ie(n)?n:"en"}function Ge(e,t,i={}){var a,n;let s=null!==(n=null!==(a=(Be(e)?Ue:He)[t])&&void 0!==a?a:He[t])&&void 0!==n?n:t;for(const e of Object.keys(i))s=s.split(`{${e}}`).join(String(i[e]));return s}function Ke(e){return Object.prototype.hasOwnProperty.call(He,e)}function Ye(e,t,i){return Ke(t)?Ge(e,t):i}function Je(e,t,i=0){if(null==t||!Number.isFinite(t))return"—";const[a,n]=Math.abs(t).toFixed(i).split("."),s=Be(e);return`${t<0?"−":""}${a.replace(/\B(?=(\d{3})+(?!\d))/g,s?".":",")}${n?(s?",":".")+n:""}`}const Qe=e=>String(e).padStart(2,"0");function Xe(e){if(null==e||!Number.isFinite(e))return"—";const t=(Math.floor(e)%1440+1440)%1440;return`${Qe(Math.floor(t/60))}:${Qe(t%60)}`}function Ze(e){if(null==e||!Number.isFinite(e))return"—";const t=new Date(e);return`${Qe(t.getHours())}:${Qe(t.getMinutes())}`}const et=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],tt=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];function it(e,t){const i=/^(\d{4})-(\d{2})-(\d{2})/.exec(t||"");if(!i)return"—";const a=(Be(e)?tt:et)[Number(i[2])-1];return a?`${Number(i[3])} ${a}`:"—"}const at={"clear-night":["Clear","Despejado"],cloudy:["Cloudy","Nublado"],exceptional:["Exceptional","Excepcional"],fog:["Fog","Niebla"],hail:["Hail","Granizo"],lightning:["Lightning","Tormenta"],"lightning-rainy":["Thunderstorm","Tormenta con lluvia"],partlycloudy:["Partly cloudy","Parcialmente nublado"],pouring:["Pouring","Lluvia intensa"],rainy:["Rainy","Lluvia"],snowy:["Snowy","Nieve"],"snowy-rainy":["Sleet","Aguanieve"],sunny:["Sunny","Soleado"],windy:["Windy","Viento"],"windy-variant":["Windy","Viento"]};function nt(e){if(!e.alarm.control||!e.alarm.id)return null;const t=e.alarm.states.indexOf("armed_away")>=0,i=e.alarm.states.indexOf("armed_vacation")>=0;return t&&i?"both":t?"away":i?"vacation":"any"}function st(e,t){return null===t?"—":Ye(e,`mode_${t}`,t)}const ot=960,rt=960,lt=6e4,dt=["front","rear","interior"];function ct(e){const t=new Date(e),i=new Date(t.getFullYear(),t.getMonth(),t.getDate(),16,0,0,0);return t.getHours()<8&&i.setDate(i.getDate()-1),i.getTime()}function pt(e){return((e-ot)%1440+1440)%1440}function ht(e){return e?"on"===e.state||"off"!==e.state&&null:null}function ut(e){return"weekday"===e||"weekend"===e?e:null}function mt(e,t){var i;const a=null===(i=e.states[t])||void 0===i?void 0:i.attributes.friendly_name;return"string"==typeof a&&a?a:t.split(".").pop().replace(/_/g," ")}function gt(e,t,i,a,n){var s,o,r,l,d,c,p,h,u,m,g,_,v,f,b,w,y,x,$,k,A,E,S,M,C;const z=t=>Fe(e,i(t)),L=e=>{const t=z(e);return t?je(t.state):null},T=Re(n),P=ct(n),O=null===(s=z("status"))||void 0===s?void 0:s.state,F="idle"===O||"waiting"===O||"simulating"===O||"stopping"===O?O:null,j=z("mode"),D=j?j.state:null,N=(null===(o=z("simulation_lights"))||void 0===o?void 0:o.attributes)||{},R={},q=[];for(const i of dt){const a=null===(r=t.lights)||void 0===r?void 0:r[i],n=Array.isArray(a)&&a.length?a:Array.isArray(N[i])?N[i]:[];R[i]=n.map(t=>{var a;return{id:t,name:mt(e,t),facade:i,on:"on"===(null===(a=e.states[t])||void 0===a?void 0:a.state)}}),q.push(...R[i])}const H=(null===(l=z("context"))||void 0===l?void 0:l.attributes)||{},U=De(null===(d=H.morning_window)||void 0===d?void 0:d.start),I=De(null===(c=H.morning_window)||void 0===c?void 0:c.end),B=z("tonight_plan"),W=function(e,t){var i;const a=null==t?void 0:t.attributes.timeline;if(!Array.isArray(a))return[];const n=Ne(null===(i=null==t?void 0:t.attributes.window)||void 0===i?void 0:i[1]),s={},o=[];for(const t of a){if(!Array.isArray(t)||t.length<3)continue;const i=Ne(t[0]),a=String(t[1]);if(null===i)continue;const n=pt(i);"on"===t[2]?void 0===s[a]&&(s[a]=n):void 0!==s[a]&&(n>s[a]&&o.push({target:a,name:mt(e,a),start:s[a],end:n}),delete s[a])}const r=null===n?rt:pt(n);for(const t of Object.keys(s))r>s[t]&&o.push({target:t,name:mt(e,t),start:s[t],end:r});return o}(e,B),V=(null==B?void 0:B.attributes.timeline)?{bars:W,preview:!0===B.attributes.preview,source:"string"==typeof B.attributes.source?B.attributes.source:null,score:je(B.attributes.score)}:null,G=z("next_event"),K=G?De(G.state):null,Y=null===K?null:{time:K,kind:G.attributes.kind||null},J=Ne(null===(p=z("start_time"))||void 0===p?void 0:p.state),Q=Ne(null===(h=z("end_time"))||void 0===h?void 0:h.state),X=Ne(null===(u=z("late_end_time"))||void 0===u?void 0:u.state),Z=!0===ht(z("late_arrival"));let ee=J;if(null!==D&&"time"!==D){const t=V&&!V.preview?Ne(null===(m=B.attributes.window)||void 0===m?void 0:m[0]):null,i=De(null===(g=e.states["sun.sun"])||void 0===g?void 0:g.attributes.next_setting);null!==t?ee=t:Y&&"start"===Y.kind?ee=Re(Y.time):null!==i&&(ee=Re(i))}let te=null;if("simulating"===F&&V&&!V.preview){const e=(n-P)/lt,t=W.reduce((e,t)=>e.concat(t.start,t.end),[]).filter(t=>t>e).sort((e,t)=>e-t);t.length&&(te=P+t[0]*lt)}null===te&&Y&&"idle"!==F&&(te=Y.time);const ie=z("next_sequence"),ae=z("sequence_running"),ne=(a[i("sequence_running")||""]||[]).map(e=>(e[0]-P)/lt),se=[];for(const e of q)for(const t of a[e.id]||[]){const i=(t[0]-P)/lt,a=(t[1]-P)/lt;a>0&&i<rt&&a>i&&se.push({target:e.id,name:e.name,start:Math.max(i,0),end:Math.min(a,rt)})}const oe=z("realism"),re=z("model"),le=(null==re?void 0:re.attributes)||{},de=le.hourly_profile,ce=e=>{const t=null==de?void 0:de[e];return Array.isArray(t)&&24===t.length?t.map(e=>{var t;return null!==(t=je(e))&&void 0!==t?t:0}):null},pe=ce("weekday"),he=ce("weekend"),ue=e=>{var t,i;const a=Ne(null===(i=null===(t=le.mornings)||void 0===t?void 0:t[e])||void 0===i?void 0:i.first_on);if(null===a)return null;const n=e=>String(e).padStart(2,"0");return`${n(Math.floor(a/60))}:${n(a%60)}`},me=e=>{var t;const i=null===(t=le[e])||void 0===t?void 0:t.atypical_nights;return Array.isArray(i)?i.map(String):[]},ge=z("learning_days"),_e=(null==ge?void 0:ge.attributes)||{},ve=z("last_deterrence"),fe=(null===(_=e.states[i("last_deterrence")||""])||void 0===_?void 0:_.attributes)||{},be=(null===(v=t.alarm)||void 0===v?void 0:v.entity_id)||null;return{now:n,clock:T,status:F,enabled:ht(z("simulation")),mode:D,modes:Array.isArray(null==j?void 0:j.attributes.options)?j.attributes.options:[],lights:q,byFacade:R,lightsOn:q.filter(e=>e.on).length,nightType:ut(H.night_type),weather:"string"==typeof H.weather_condition?H.weather_condition:null,badWeather:!0===H.bad_weather,window:{start:ee,end:Q,lateEnd:X,late:Z},morning:null!==U&&null!==I?{start:Re(U),end:Re(I)}:null,nextEvent:Y,nextChange:te,sequences:{enabled:ht(z("sequences")),start:Ne(null===(f=z("sequence_start_time"))||void 0===f?void 0:f.state),min:L("sequence_min_interval"),max:L("sequence_max_interval"),next:ie?De(ie.state):null,running:"on"===(null==ae?void 0:ae.state),past:ne.filter(e=>e>=0&&e<=rt)},plan:V,lit:se,realism:{score:oe?je(oe.state):null,min:L("dream_min_score"),candidates:je(null==oe?void 0:oe.attributes.candidates)||null,reason:"string"==typeof(null==oe?void 0:oe.attributes.reason)?oe.attributes.reason:null,source:"string"==typeof(null==oe?void 0:oe.attributes.source)?oe.attributes.source:null},model:{nights:re?je(re.state):null,weekday:je(null===(b=le.weekday)||void 0===b?void 0:b.nights),weekend:je(null===(w=le.weekend)||void 0===w?void 0:w.nights),minDays:L("dream_min_days"),builtAt:De(le.built_at),firstOn:{weekday:ue("weekday"),weekend:ue("weekend")},mornings:{weekday:je(null===(x=null===(y=le.mornings)||void 0===y?void 0:y.weekday)||void 0===x?void 0:x.nights),weekend:je(null===(k=null===($=le.mornings)||void 0===$?void 0:$.weekend)||void 0===k?void 0:k.nights)},atypical:{weekday:me("weekday"),weekend:me("weekend")},hourly:pe&&he?{weekday:pe,weekend:he}:null},learning:{valid:ge?je(ge.state):null,partial:je(_e.partial_days),excluded:je(_e.excluded_days),events:je(_e.events),firstDay:"string"==typeof _e.first_day?_e.first_day:null,lights:L("learning_lights"),simulationLights:null!==(A=L("simulation_lights"))&&void 0!==A?A:q.length||null,active:ht(z("learning_active")),paused:ht(z("learning_paused"))},deterrence:{last:ve?De(ve.state):null,facade:"string"==typeof fe.facade?fe.facade:null,reactions:je(fe.reactions_tonight),active:!0===fe.active},alarm:{id:be,state:null!==(S=null===(E=Fe(e,be))||void 0===E?void 0:E.state)&&void 0!==S?S:null,control:!0===(null===(M=t.alarm)||void 0===M?void 0:M.control),states:Array.isArray(null===(C=t.alarm)||void 0===C?void 0:C.activate_states)?t.alarm.activate_states:[]},delayedStart:ht(z("delayed_start")),delayedEnd:ht(z("delayed_end")),maxLights:L("max_lights"),minLights:L("min_lights")}}const _t=84;function vt(e,t){const i=Math.PI*(1-qe(e,0,1));return[100+t*Math.cos(i),100-t*Math.sin(i)]}function ft(e){const[t,i]=vt(0,_t),[a,n]=vt(e,_t);return`M${t.toFixed(2)} ${i.toFixed(2)}A84 84 0 0 1 ${a.toFixed(2)} ${n.toFixed(2)}`}const bt=e=>8+qe(e,0,rt)/rt*624;function wt(e,t){const i=pt(e);let a=pt(t);return i>=rt?null:(a<=i&&(a=rt),[i,Math.min(a,rt)])}const yt=[17,18,19,20,21,22,23,0,1];const xt=120,$t=88;function kt(e,t){const i=t/1440*2*Math.PI;return[xt+e*Math.sin(i),xt-e*Math.cos(i)]}function At(e,t,i){const a=((i-t)%1440+1440)%1440;if(a<=0)return"";const[n,s]=kt(e,t),[o,r]=kt(e,t+Math.min(a,1439.5));return`M${n.toFixed(2)} ${s.toFixed(2)}A${e} ${e} 0 ${a>720?1:0} 1 ${o.toFixed(2)} ${r.toFixed(2)}`}const Et=100,St=140,Mt=[[158,Et],[218,Et],[126,St],[250,St],[126,Et],[250,Et],[158,St],[218,St]],Ct=[[176,70],[212,70],[150,78],[238,78]],zt=[72,328,40,360,96,304],Lt=[[22,20,1.1],[58,46,.8],[84,14,1.3],[118,34,.9],[146,12,1],[38,78,.8],[96,66,1],[232,18,.9],[262,40,1.2],[290,14,.8],[372,20,1],[386,62,.9],[352,84,.8],[16,112,.9],[66,104,.7],[310,70,.7],[278,62,.8],[196,22,.7]];function Tt(e){const{front:t,rear:i,interior:a,open:n}=e,s=i.filter(e=>e.on).length,o=a.filter(e=>e.on).length,r=i.length?s/i.length:0,l=a.length?o/a.length:0;return Y`<svg class="scene" viewBox="0 0 ${400} ${196}" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="lp-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffcc6b" stop-opacity="0.75"></stop>
        <stop offset="60%" stop-color="#f5b84a" stop-opacity="0.18"></stop>
        <stop offset="100%" stop-color="#f5b84a" stop-opacity="0"></stop>
      </radialGradient>
      <linearGradient id="lp-pane" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffe2a3"></stop>
        <stop offset="100%" stop-color="#ffcc6b"></stop>
      </linearGradient>
      <filter id="lp-blur" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="5"></feGaussianBlur>
      </filter>
    </defs>
    <g class="stars">
      ${Lt.map(([e,t,i],a)=>J`<circle class="star s${a%3}" cx=${e} cy=${t} r=${i}></circle>`)}
    </g>
    <g class="moon">
      <circle class="moon-halo" cx="338" cy="42" r="26"></circle>
      <path d="M346 24a19 19 0 1 0 12 30a15 15 0 0 1-12-30z"></path>
    </g>
    <!-- Rear lights: a glow behind the house and pools of light in the garden. -->
    <ellipse class="rear-glow" cx="200" cy="112" rx="170" ry="74" fill="url(#lp-glow)" opacity=${(.9*r).toFixed(2)}></ellipse>
    ${i.slice(0,zt.length).map((e,t)=>J`<g class="pool ${e.on?"lit":""}" @click=${()=>n(e.id)}>
        <title>${e.name}</title>
        <ellipse class="spill" cx=${zt[t]} cy="172" rx="22" ry="7"></ellipse>
        <path class="post" d="M${zt[t]} 172v-16"></path>
        <circle class="lamp" cx=${zt[t]} cy="154" r="4.2"></circle>
      </g>`)}
    <path class="hill" d="M0 168q60-16 120-4t120 2 160-6v36H0z"></path>
    <rect class="ground" x="0" y="172" width=${400} height="24"></rect>
    <!-- The house. -->
    <rect class="chimney" x="246" y="50" width="16" height="30"></rect>
    <path class="roof" d="M96 96 200 40l104 56z"></path>
    <rect class="wall" x="112" y="92" width="176" height="82"></rect>
    <path class="eaves" d="M96 96h208"></path>
    <!-- Interior lights: skylights and the glass of the door. -->
    ${a.slice(0,Ct.length).map((e,t)=>J`<g class="skylight ${e.on?"lit":""}" @click=${()=>n(e.id)}>
        <title>${e.name}</title>
        ${e.on?J`<rect class="halo" x=${Ct[t][0]-6} y=${Ct[t][1]-6} width="26" height="20" rx="6"></rect>`:null}
        <rect class="glass" x=${Ct[t][0]} y=${Ct[t][1]} width="14" height="9" rx="2"></rect>
      </g>`)}
    <ellipse class="door-glow" cx="200" cy="176" rx="34" ry="8" fill="url(#lp-glow)" opacity=${(.9*l).toFixed(2)}></ellipse>
    <rect class="door" x="189" y="142" width="22" height="32" rx="2"></rect>
    <rect class="door-glass ${o?"lit":""}" x="193" y="146" width="14" height="9" rx="1.5"></rect>
    <circle class="knob" cx="206.500" cy="160" r="1.2"></circle>
    ${t.slice(0,Mt.length).map((e,t)=>function(e,t,i,a){return J`<g class="window ${e.on?"lit":""}" @click=${()=>a(e.id)}>
    <title>${e.name}</title>
    ${e.on?J`<rect class="halo" x=${t-7} y=${i-7} width=${38} height=${40} rx="8"></rect>`:null}
    <rect class="glass" x=${t} y=${i} width=${24} height=${26} rx="3"></rect>
    <path class="bars" d="M${t+12} ${i}v${26}M${t} ${i+13}h${24}"></path>
  </g>`}(e,Mt[t][0],Mt[t][1],n))}
    <path class="step" d="M182 174h36"></path>
  </svg>`}function Pt(e){"Enter"!==e.key&&" "!==e.key||(e.preventDefault(),e.currentTarget.click())}const Ot=Y`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M14.500 3a9 9 0 1 0 6.400 13.600A7.500 7.500 0 0 1 14.500 3z"></path>
  </svg>`,Ft=Y`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 3l7 3v5.500c0 4.300-2.900 7.700-7 9.500-4.100-1.800-7-5.200-7-9.500V6z"></path>
    <path d="M9 12l2.200 2.200L15.200 10" stroke-linecap="round"></path>
  </svg>`,jt=Y`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6.500" y="6.500" width="11" height="11" rx="2.500"></rect>
  </svg>`,Dt=["front","rear","interior"];function Nt(e,t){return Ge(e,`status_${t.status||"unknown"}`)}function Rt(e,t,i,a=X){return Y`<section class="block ${e}">
    ${null===t?X:Y`<div class="label"><span>${t}</span>${a}</div>`}
    ${i}
  </section>`}function qt(e,t,i){return e.hideEmpty?null:Rt(`${t} empty`,i,Y`<div class="none">— ${Ge(e.lang,"no_data")}</div>`)}function Ht(e){const{lang:t,snap:i}=e;return Y`<div class="pills">
    ${i.nightType?Y`<button type="button" class="pill ${i.nightType}" @click=${e.open("context")}>
          ${Ge(t,`night_${i.nightType}`)}
        </button>`:X}
    ${i.weather?Y`<button
          type="button"
          class="pill ${i.badWeather?"amber":""}"
          @click=${e.open("context")}
        >
          ${function(e,t){const i=at[t];if(i)return i[Be(e)?1:0];const a=t.replace(/[-_]/g," ");return a.charAt(0).toUpperCase()+a.slice(1)}(t,i.weather)}
        </button>`:X}
  </div>`}function Ut(e){const{lang:t,snap:i}=e;return"idle"===i.status||null===i.status?function(e,t){const i=nt(t);return Ge(e,"both"===i?"arms_away_vacation":"away"===i?"arms_away":"vacation"===i?"arms_vacation":"any"===i?"arms_alarm":"arms_manual")}(t,i):"waiting"===i.status?i.nextEvent&&"start"===i.nextEvent.kind?Ge(t,"starts_at",{time:Ze(i.nextEvent.time)}):"":Y`<span class="line">${function(e){const{lang:t,snap:i}=e;return Dt.filter(e=>i.byFacade[e].length).map(e=>`${Ge(t,`facade_${e}`)} ${i.byFacade[e].filter(e=>e.on).length}/${i.byFacade[e].length}`).join(" · ")}(e)}</span>
    ${null!==i.nextChange?Y`<span class="line next">${Ge(t,"next_change",{time:Ze(i.nextChange)})}</span>`:X}`}function It(e){const{snap:t}=e;return!e.canStop||"simulating"!==t.status&&"waiting"!==t.status?X:Y`<button type="button" class="stop" @click=${e.requestStop}>
    ${jt}<span>${Ge(e.lang,"stop")}</span>
  </button>`}function Bt(e){const{lang:t,snap:i}=e,a="idle"===i.status||null===i.status,n=i.lights.length,s=Xe(i.clock);return function(e,t){const{window:i,morning:a,sequences:n}=e,s=null!==i.start&&null!==i.end,o=n.past.map(e=>e+ot);if(n.enabled&&null!==n.next){const e=new Date(n.next);o.push(60*e.getHours()+e.getMinutes())}const[r,l]=kt(97,e.clock),[d,c]=kt(58,e.clock);return Y`<svg class="clock" viewBox="0 0 ${240} ${240}" role="img" aria-label=${t.label}>
    <circle class="track" cx=${xt} cy=${xt} r=${$t}></circle>
    <circle class="track inner" cx=${xt} cy=${xt} r=${72}></circle>
    ${[0,3,6,9,12,15,18,21].map(e=>{const[t,i]=kt(95,60*e),[a,n]=kt($t+(e%6?10:12),60*e);return J`<path class="tick" d="M${t.toFixed(1)} ${i.toFixed(1)}L${a.toFixed(1)} ${n.toFixed(1)}"></path>`})}
    ${[0,6,12,18].map(e=>{const[t,i]=kt(109,60*e);return J`<text class="hour" x=${t.toFixed(1)} y=${(i+3.5).toFixed(1)}>${String(e).padStart(2,"0")}</text>`})}
    ${s&&null!==i.lateEnd?J`<path class="late ${i.late?"active":""}" d=${At($t,i.end,i.lateEnd)}></path>`:null}
    ${s?J`<path class="window-arc" d=${At($t,i.start,i.end)}></path>`:null}
    ${a?J`<path class="morning-arc" d=${At($t,a.start,a.end)}></path>`:null}
    ${e.lit.map(e=>J`<path class="lit-arc" d=${At(72,e.start+ot,e.end+ot)}></path>`)}
    ${o.map(e=>{const[t,i]=kt($t,e);return J`<circle class="walk" cx=${t.toFixed(1)} cy=${i.toFixed(1)} r="4"></circle>`})}
    <path class="hand" d="M${d.toFixed(1)} ${c.toFixed(1)}L${r.toFixed(1)} ${l.toFixed(1)}"></path>
    <circle class="hand-tip" cx=${r.toFixed(1)} cy=${l.toFixed(1)} r="3.5"></circle>
    <text class="centre-status" x=${xt} y=${98}>${t.status}</text>
    <text class="centre-time" x=${xt} y=${129}>${t.time}</text>
    <text class="centre-lights" x=${xt} y=${150}>${t.lights}</text>
  </svg>`}(i,{label:null!==i.window.start&&null!==i.window.end?Ge(t,"clock_label",{start:Xe(i.window.start),end:Xe(i.window.end),time:s}):Ge(t,"clock_label_plain",{time:s}),status:Nt(t,i),time:s,lights:a?Ge(t,"lights_total",{total:n}):Ge(t,"lights_on",{on:i.lightsOn,total:n})})}function Wt(e){const{lang:t,snap:i}=e,{window:a}=i;if(null===a.start||null===a.end)return"";const n=Ge(t,"window_line",{start:Xe(a.start),end:Xe(a.end)});return null===a.lateEnd?n:`${n} · ${Ge(t,"window_late",{time:Xe(a.lateEnd)})}`}function Vt(e,t){return"clock"===t?function(e){const{snap:t}=e;return Y`<section class="block now clockface ${t.status||"unknown"}">
    <div class="clock-wrap" role="button" tabindex="0" @keydown=${Pt} @click=${e.open("status")}>
      ${Bt(e)}
    </div>
    <div class="clock-side">
      ${Ht(e)}
      <div class="now-sub">${Ut(e)}</div>
      ${It(e)}
    </div>
  </section>`}(e):"status_strip"===t?function(e){const{lang:t,snap:i}=e;let a;if("simulating"===i.status)a=Ge(t,"strip_simulating",{on:i.lightsOn,total:i.lights.length});else if("stopping"===i.status)a=Ge(t,"strip_stopping");else if("waiting"===i.status)a=i.nextEvent&&"start"===i.nextEvent.kind?Ge(t,"strip_waiting",{time:Ze(i.nextEvent.time)}):Ge(t,"strip_waiting_plain");else{const e=nt(i);a=Ge(t,"away"===e||"both"===e?"strip_wait_alarm":"vacation"===e?"strip_wait_alarm_vacation":"any"===e?"strip_wait_alarm_any":"strip_off")}const{window:n}=i,s=n.late&&null!==n.lateEnd?n.lateEnd:n.end,o=null!==n.start&&null!==s?Ge(t,"simulating"===i.status?"strip_window_now":"strip_window",{start:Xe(n.start),end:Xe(s),mode:st(t,i.mode)}):"";return Y`<section
    class="block now strip ${i.status||"unknown"}"
    role="button"
    tabindex="0"
    @keydown=${Pt}
    @click=${e.open("status")}
  >
    <span class="strip-icon">${Ft}</span>
    <span class="strip-text">
      <span class="first">${a}</span>
      ${o?Y`<span class="second">${o}</span>`:X}
    </span>
  </section>`}(e):function(e){const{lang:t,snap:i}=e,a="idle"===i.status||null===i.status,n=e=>a?e.map(e=>({...e,on:!1})):e,s=i.lights.length;return Y`<section class="block now facade ${i.status||"unknown"}">
    <div class="now-head">
      <div
        class="now-main"
        role="button"
        tabindex="0"
        @keydown=${Pt}
        @click=${e.open(a?"status":"simulation_lights")}
      >
        ${a?Y`<span class="big word">${Nt(t,i)}</span>`:Y`<span class="big">${i.lightsOn}<small> / ${s}</small></span>
              <span class="unit">${Ge(t,1===s?"lights_one":"lights")}</span>`}
      </div>
      ${Ht(e)}
    </div>
    <div class="now-foot">
      <div class="now-sub">${Ut(e)}</div>
      ${It(e)}
    </div>
    <div class="scene-wrap">
      ${Tt({front:n(i.byFacade.front),rear:n(i.byFacade.rear),interior:n(i.byFacade.interior),open:e.openId})}
      <span class="sr"
        >${Ge(t,"scene_label",{on:a?0:i.lightsOn,total:s})}</span
      >
    </div>
  </section>`}(e)}function Gt(e){const{lang:t,snap:i}=e,a=Je(t,i.realism.score,1);return null===i.realism.min?Ge(t,"realism_label_plain",{score:a}):Ge(t,"realism_label",{score:a,minimum:Je(t,i.realism.min)})}function Kt(e){const{lang:t,snap:i}=e,a=[];return i.realism.candidates&&a.push(Ge(t,"best_of",{count:i.realism.candidates})),null!==i.realism.min&&a.push(Ge(t,"minimum",{value:Je(t,i.realism.min)})),a.join(" · ")}function Yt(e){const{weekday:t,weekend:i}=e.snap.model;if(null===t||null===i||t+i<=0)return X;const a=t/(t+i)*100;return Y`<div class="split" aria-hidden="true">
    <i class="weekday" style="width:${a.toFixed(1)}%"></i
    ><i class="weekend" style="width:${(100-a).toFixed(1)}%"></i>
  </div>`}function Jt(e){const{lang:t,snap:i}=e,{weekday:a,weekend:n}=i.model;return null===a||null===n?"":Ge(t,"split",{weekday:Je(t,a),weekend:Je(t,n)})}function Qt(e,t){const{lang:i,snap:a}=e,{realism:n,model:s,learning:o}=a;if(null===n.score&&null===s.nights&&null===o.valid)return qt(e,"figures",Ge(i,"realism"));const r=Je(i,n.score,1);if("ring"===t){const t="best_candidate"===n.reason?n.candidates?Ge(i,"reason_best_candidate",{count:n.candidates}):Ge(i,"reason_best_candidate_plain"):n.reason?Ye(i,`reason_${n.reason}`,""):"";return Y`<section
      class="block figures ringed"
      role="button"
      tabindex="0"
      @keydown=${Pt}
      @click=${e.open("realism")}
    >
      <div class="ring-wrap">
        ${function(e,t,i){const a=80,n=2*Math.PI*66,s=null===e?0:qe(e/100,0,1),o=null===t?0:qe(t,0,100)/100*2*Math.PI,r=e=>`${(a+e*Math.sin(o)).toFixed(1)} ${(a-e*Math.cos(o)).toFixed(1)}`;return Y`<svg class="ring" viewBox="0 0 ${160} ${160}" role="img" aria-label=${i}>
    <circle class="track" cx=${a} cy=${a} r=${66}></circle>
    ${s>0?J`<circle
          class="value ${null!==t&&null!==e&&e<t?"low":""}"
          cx=${a}
          cy=${a}
          r=${66}
          stroke-dasharray="${(n*s).toFixed(1)} ${n.toFixed(1)}"
          transform="rotate(-90 ${a} ${a})"
        ></circle>`:null}
    ${null===t?null:J`<path class="mark" d="M${r(55)}L${r(77)}"></path>`}
  </svg>`}(n.score,n.min,Gt(e))}
        <div class="ring-value"><b>${r}</b><span>%</span></div>
      </div>
      <div class="ring-side">
        <div class="label"><span>${Ge(i,"realism")}</span></div>
        ${t?Y`<p class="reason">${t}</p>`:X}
        <p class="notes">${Kt(e)}</p>
      </div>
    </section>`}if("tiles"===t){const t=null===n.score?0:Math.min(Math.max(n.score,0),100);return Y`<div class="grid three figures tiles">
      <div class="tile" role="button" tabindex="0" @keydown=${Pt} @click=${e.open("realism")}>
        <div class="label"><span>${Ge(i,"realism")}</span></div>
        <div class="figure"><b>${r}</b><span>%</span></div>
        <div class="thin" aria-hidden="true">
          <i style="width:${t}%"></i>
          ${null===n.min?X:Y`<u style="left:${Math.min(Math.max(n.min,0),100)}%"></u>`}
        </div>
        <div class="sub">${Kt(e)}</div>
      </div>
      <div class="tile" role="button" tabindex="0" @keydown=${Pt} @click=${e.open("model")}>
        <div class="label"><span>${Ge(i,"model")}</span></div>
        <div class="figure">
          <b>${Je(i,s.nights)}</b
          ><span>${Ge(i,1===s.nights?"nights_one":"nights")}</span>
        </div>
        ${Yt(e)}
        <div class="sub">${Jt(e)}</div>
      </div>
      <div
        class="tile"
        role="button"
        tabindex="0"
        @keydown=${Pt}
        @click=${e.open("learning_days")}
      >
        <div class="label"><span>${Ge(i,"learning")}</span></div>
        <div class="figure">
          <b>${Je(i,o.valid)}</b
          ><span>${Ge(i,1===o.valid?"valid_days_one":"valid_days")}</span>
        </div>
        <div class="sub">
          ${null===o.events?"":Ge(i,"events_count",{count:Je(i,o.events)})}
        </div>
      </div>
    </div>`}const l=[];return null!==s.minDays&&l.push(Ge(i,"min_nights",{value:Je(i,s.minDays)})),null!==s.builtAt&&l.push(Ge(i,"rebuilt",{time:Ze(s.builtAt)})),Y`<div class="grid two figures gauges">
    <div class="tile" role="button" tabindex="0" @keydown=${Pt} @click=${e.open("realism")}>
      <div class="label"><span>${Ge(i,"realism")}</span></div>
      <div class="gauge-wrap">
        ${function(e,t,i){const a=null===t?null:[vt(t/100,73),vt(t/100,95)];return Y`<svg class="gauge" viewBox="0 0 ${200} 112" role="img" aria-label=${i}>
    <path class="track" d=${ft(1)}></path>
    ${null!==e&&e>0?J`<path class="value ${null!==t&&e<t?"low":""}" d=${ft(e/100)}></path>`:null}
    ${a?J`<path class="mark" d="M${a[0][0].toFixed(1)} ${a[0][1].toFixed(1)}L${a[1][0].toFixed(1)} ${a[1][1].toFixed(1)}"></path>`:null}
  </svg>`}(n.score,n.min,Gt(e))}
        <div class="gauge-value"><b>${r}</b><span>%</span></div>
      </div>
      <div class="sub centre">${Kt(e)}</div>
    </div>
    <div class="tile" role="button" tabindex="0" @keydown=${Pt} @click=${e.open("model")}>
      <div class="label"><span>${Ge(i,"dream_model")}</span></div>
      <div class="figure">
        <b>${Je(i,s.nights)}</b
        ><span>${Ge(i,1===s.nights?"nights_one":"nights")}</span>
      </div>
      ${Yt(e)}
      <div class="sub">${Jt(e)}</div>
      <div class="sub dim">${l.join(" · ")}</div>
    </div>
  </div>`}function Xt(e){const{lang:t,snap:i}=e,a=[["window",Ge(t,"legend_window")]];return null!==i.window.lateEnd&&a.push(["late",Ge(t,"legend_late")]),i.lit.length&&a.push(["lights",Ge(t,"legend_lights")]),i.plan&&i.plan.bars.length&&a.push(["planned",Ge(t,"legend_planned")]),i.sequences.enabled&&a.push(["walks",Ge(t,"legend_walks")]),i.morning&&a.push(["morning",Ge(t,"legend_morning")]),Y`<div class="legend">
    ${a.map(([e,t])=>Y`<span><i class=${e}></i>${t}</span>`)}
  </div>`}function Zt(e,t){const{lang:i,snap:a}=e,n=Ge(i,"tonight");if("facades"===t){if(!a.lights.length)return qt(e,"tonight",n);const t=null===a.maxLights?"":null===a.minLights?Ge(i,"max_only",{max:Je(i,a.maxLights)}):Ge(i,"max_min",{max:Je(i,a.maxLights),min:Je(i,a.minLights)});return Rt("tonight facades",n,Y`${Dt.filter(e=>a.byFacade[e].length).map(t=>{const n=a.byFacade[t],s=n.filter(e=>e.on).length;return Y`<div class="facade-row">
          <span class="facade-name">${Ge(i,`facade_${t}`)}</span>
          <span class="squares">
            ${n.map(t=>Y`<button
                  type="button"
                  class="square ${t.on?"on":""}"
                  aria-label="${t.name}: ${Ge(i,t.on?"on":"off")}"
                  title=${t.name}
                  @click=${()=>e.openId(t.id)}
                ></button>`)}
          </span>
          <span class="facade-count">${Ge(i,"of",{on:s,total:n.length})}</span>
        </div>`})}
      ${t?Y`<button type="button" class="sub link" @click=${e.open("max_lights")}>${t}</button>`:X}`)}if("clock"===t)return Rt("tonight clockface",n,Y`<div class="clock-wrap">${Bt(e)}</div>
        ${Xt(e)}
        <div class="sub centre">${Wt(e)}</div>`);return!("idle"!==a.status&&null!==a.status||a.plan||a.lit.length)&&e.hideEmpty?null:Rt("tonight timeline-block",n,Y`<div
        class="timeline-wrap"
        role="button"
        tabindex="0"
        @keydown=${Pt}
        @click=${e.open("tonight_plan")}
      >
        ${function(e,t){const i=[],a=e=>{let t=i.indexOf(e.target);return t<0&&(i.push(e.target),t=i.length-1),t};for(const t of e.lights)e.lit.some(e=>e.target===t.id)&&i.push(t.id);const n=e.plan?e.plan.bars:[],s=null===e.status?null:pt(e.clock),o=null!==s&&s<=rt,r=[];for(const t of e.lit)r.push({bar:t,row:a(t),plan:!1});for(const t of n){const i=o&&!e.plan.preview&&e.lit.length?Math.max(t.start,s):t.start;t.end>i&&r.push({bar:{...t,start:i},row:a(t),plan:!0})}const l=qe(i.length,3,8),d=11*l+5*(l-1),c=6+d+12,p=c+10,h=p+16,{window:u,morning:m,sequences:g}=e,_=null!==u.start&&null!==u.end?wt(u.start,u.end):null,v=null!==u.end&&null!==u.lateEnd?wt(u.end,u.lateEnd):null,f=m?wt(m.start,m.end):null,b=g.past.slice();if(g.enabled&&null!==g.next){const e=new Date(g.next);b.push(pt(60*e.getHours()+e.getMinutes()))}const w=(e,t)=>J`<rect class=${t} x=${bt(e[0]).toFixed(1)} y=${2} width=${Math.max(bt(e[1])-bt(e[0]),1).toFixed(1)} height=${d+8} rx="6"></rect>`;return Y`<svg class="timeline" viewBox="0 0 ${640} ${h}" role="img" aria-label=${t}>
    ${_?w(_,"band window"):null}
    ${v?w(v,"band late "+(u.late?"active":"")):null}
    ${f?w(f,"band morning"):null}
    ${[...Array(l).keys()].map(e=>J`<rect class="lane" x=${8} y=${6+16*e} width=${624} height=${11} rx="5.5"></rect>`)}
    ${r.filter(e=>e.row<8).map(({bar:e,row:t,plan:i})=>J`<rect
          class="bar ${i?"plan":""}"
          x=${bt(e.start).toFixed(1)}
          y=${6+16*t}
          width=${Math.max(bt(e.end)-bt(e.start),3).toFixed(1)}
          height=${11}
          rx="5.5"
        ><title>${e.name}</title></rect>`)}
    ${b.filter(e=>e>=0&&e<=rt).map(e=>J`<circle class="walk" cx=${bt(e).toFixed(1)} cy=${c} r="4"></circle>`)}
    ${[0,2,4,6,8,10,12,14,16].map(e=>{const t=((16+e)%24).toString().padStart(2,"0"),i=0===e?"start":16===e?"end":"middle";return J`<text class="hour" x=${bt(60*e).toFixed(1)} y=${p+12} text-anchor=${i}>${t}</text>`})}
    ${o?J`<g class="needle">
          <path d="M${bt(s).toFixed(1)} ${0}V${c+6}"></path>
          <circle cx=${bt(s).toFixed(1)} cy=${0} r="3.5"></circle>
        </g>`:null}
  </svg>`}(a,Ge(i,"timeline_label"))}
      </div>
      ${Xt(e)}
      <div class="sub">${Wt(e)}</div>`,a.plan&&a.plan.preview?Y`<em class="tag">${Ge(i,"preview")}</em>`:X)}function ei(e,t){const{lang:i,snap:a}=e,{model:n}=a;if("rhythm"===t){if(!n.hourly)return qt(e,"model",Ge(i,"rhythm"));const t=e=>Y`<span class="rhythm-name">${Ge(i,`row_${e}`)}</span>
        ${yt.map(t=>{return Y`<i class="cell ${e}" style="opacity:${i=n.hourly[e][t],(.08+.92*qe(i,0,1)).toFixed(2)}"></i>`;var i})}`;return Rt("model rhythm",Ge(i,"rhythm"),Y`<div
        class="rhythm-grid"
        role="img"
        aria-label=${Ge(i,"rhythm_label")}
        @click=${e.open("model")}
      >
        ${t("weekday")} ${t("weekend")}
        <span></span>
        ${yt.map(e=>Y`<span class="rhythm-hour">${String(e).padStart(2,"0")}</span>`)}
      </div>`)}if(null===n.nights||null===n.weekday&&null===n.weekend)return qt(e,"model",Ge(i,"model"));const s=t=>{const a=n[t];return Y`<div
      class="tile ${t}"
      role="button"
      tabindex="0"
      @keydown=${Pt}
      @click=${e.open("model")}
    >
      <div class="label"><span>${Ge(i,`${t}_nights`)}</span></div>
      <div class="figure">
        <b>${Je(i,a)}</b><span>${Ge(i,1===a?"nights_one":"nights")}</span>
      </div>
      ${n.firstOn[t]?Y`<div class="sub">${Ge(i,"first_light",{time:n.firstOn[t]})}</div>
            ${null===n.mornings[t]?X:Y`<div class="sub dim">
                  ${Ge(i,"from_mornings",{count:Je(i,n.mornings[t])})}
                </div>`}`:X}
    </div>`};return Y`<div class="grid two model split-tiles">${s("weekday")}${s("weekend")}</div>`}function ti(e){const t=function(e,t){const i=[],{status:a,window:n,realism:s,model:o,sequences:r}=t;if("idle"===a){const a=nt(t);i.push(a&&!0!==t.enabled?Ge(e,"msg_idle_alarm",{modes:Ge(e,`msg_modes_${a}`)}):Ge(e,"msg_idle"))}else"waiting"===a?i.push(t.nextEvent&&"start"===t.nextEvent.kind?Ge(e,"msg_waiting",{time:Ze(t.nextEvent.time)}):Ge(e,"msg_waiting_plain")):"simulating"===a?i.push(Ge(e,"msg_simulating",{mode:st(e,t.mode),on:t.lightsOn,total:t.lights.length})):"stopping"===a&&i.push(Ge(e,"msg_stopping"));const l=n.late&&null!==n.lateEnd?n.lateEnd:n.end;if(t.nightType&&null!==n.start&&null!==l&&i.push(Ge(e,n.late?"msg_window_late":"msg_window",{night:Ge(e,`msg_night_${t.nightType}`),start:Xe(n.start),end:Xe(l)})),"dream"===t.mode&&null!==s.score){const t=Je(e,s.score,1);"low_score"===s.reason&&null!==s.min?i.push(Ge(e,"msg_realism_low",{score:t,minimum:Je(e,s.min)})):"best_candidate"===s.reason&&s.candidates?i.push(Ge(e,"msg_realism",{score:t,count:s.candidates})):i.push(Ge(e,"msg_realism_plain",{score:t}))}return"dream"!==t.mode&&"idle"!==a||null===o.nights||null===o.weekday||null===o.weekend||i.push(Ge(e,"msg_model",{nights:Je(e,o.nights),weekday:Je(e,o.weekday),weekend:Je(e,o.weekend)})),t.badWeather&&"idle"!==a&&i.push(Ge(e,"msg_weather")),r.running?i.push(Ge(e,"msg_walk_running")):r.enabled&&null!==r.next?i.push(Ge(e,"msg_walk_next",{time:Ze(r.next)})):r.enabled&&null!==r.start&&i.push(Ge(e,"msg_walk_from",{time:Xe(r.start)})),t.morning&&"idle"!==a&&i.push(Ge(e,"msg_morning",{time:Xe(t.morning.start)})),i}(e.lang,e.snap);return t.length?Y`<p class="night-message">${t.join(" ")}</p>`:null}const ii=p`
  :host {
    display: block;
    --lp-bg: linear-gradient(170deg, #0f1b30 0%, #0a1322 100%);
    --lp-border: #1d2d45;
    --lp-radius: 28px;
    --lp-shadow: 0 14px 36px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.04);
    --lp-block: #0d1729;
    --lp-block-border: #1d2d45;
    --lp-block-radius: 20px;
    --lp-text: #eef2f8;
    --lp-muted: #93a0b6;
    --lp-track: #243249;
    --lp-button: #16233a;
    --lp-button-border: #2a3c5a;
    --lp-amber: #f5b84a;
    --lp-amber-light: #ffd27a;
    --lp-amber-text: #f5b84a;
    --lp-amber-soft: rgba(245, 184, 74, 0.14);
    --lp-on-amber: #1c1404;
    --lp-window: #ffcc6b;
    --lp-indigo: #8b9cff;
    --lp-indigo-text: #a3b1ff;
    --lp-indigo-soft: rgba(139, 156, 255, 0.14);
    --lp-lilac: #c084fc;
    --lp-lilac-text: #cf9dfd;
    --lp-lilac-soft: rgba(192, 132, 252, 0.14);
    --lp-green: #34d399;
    --lp-green-text: #4ade9f;
    --lp-green-soft: rgba(52, 211, 153, 0.14);
    --lp-red: #f87171;
    --lp-red-text: #fca5a5;
    --lp-idle: #5b6b85;
    --lp-font: var(
      --paper-font-body1_-_font-family,
      var(--ha-font-family-body, Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)
    );
  }
  :host([theme="auto"]) {
    --lp-bg: var(--ha-card-background, var(--card-background-color, #fff));
    --lp-border: var(--ha-card-border-color, var(--divider-color, #e0e0e0));
    --lp-radius: var(--ha-card-border-radius, 12px);
    --lp-shadow: var(--ha-card-box-shadow, none);
    --lp-block: rgba(127, 127, 127, 0.08);
    --lp-block-border: rgba(127, 127, 127, 0.16);
    --lp-block-radius: 16px;
    --lp-text: var(--primary-text-color, #e8edf5);
    --lp-muted: var(--secondary-text-color, #9aa4b5);
    --lp-track: rgba(127, 127, 127, 0.24);
    --lp-button: rgba(127, 127, 127, 0.12);
    --lp-button-border: rgba(127, 127, 127, 0.3);
    --lp-idle: rgba(127, 127, 127, 0.7);
  }
  /* A light theme needs darker accents to stay readable (4.5:1 on white). */
  :host([theme="auto"][scheme="light"]) {
    --lp-text: var(--primary-text-color, #1c2733);
    --lp-muted: var(--secondary-text-color, #55616f);
    --lp-amber: #e09a17;
    --lp-window: #eda825;
    --lp-amber-text: #8a5200;
    --lp-amber-soft: rgba(224, 154, 23, 0.16);
    --lp-indigo: #5b6ee8;
    --lp-indigo-text: #3d4fc4;
    --lp-indigo-soft: rgba(91, 110, 232, 0.13);
    --lp-lilac: #a855f7;
    --lp-lilac-text: #7e30cf;
    --lp-lilac-soft: rgba(168, 85, 247, 0.13);
    --lp-green: #10a877;
    --lp-green-text: #0a7250;
    --lp-green-soft: rgba(16, 168, 119, 0.14);
    --lp-red: #dc2626;
    --lp-red-text: #b91c1c;
  }
  ha-card {
    display: block;
    position: relative;
    overflow: hidden;
    box-sizing: border-box;
    height: 100%;
    padding: 18px;
    color: var(--lp-text);
    background: var(--lp-bg);
    border: 1px solid var(--lp-border);
    border-radius: var(--lp-radius);
    box-shadow: var(--lp-shadow);
    font-family: var(--lp-font);
    font-size: 14px;
    line-height: 1.35;
    -webkit-font-smoothing: antialiased;
  }
  :host(.lp-narrow) ha-card {
    padding: 14px;
  }
  * {
    box-sizing: border-box;
  }
  button,
  select,
  input {
    font: inherit;
    color: inherit;
  }
  button {
    background: none;
    border: 0;
    padding: 0;
    margin: 0;
    cursor: pointer;
    text-align: inherit;
    -webkit-tap-highlight-color: transparent;
  }
  button:disabled,
  input:disabled,
  select:disabled {
    cursor: default;
    opacity: 0.55;
  }
  [role="button"] {
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  button:focus-visible,
  input:focus-visible,
  select:focus-visible,
  [role="button"]:focus-visible {
    outline: 2px solid var(--lp-amber);
    outline-offset: 2px;
  }
  p {
    margin: 0;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .stack {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .notice {
    padding: 28px 12px;
    text-align: center;
    color: var(--lp-muted);
  }
  .notice b {
    display: block;
    color: var(--lp-text);
    margin-bottom: 4px;
  }
  .notice code {
    display: block;
    margin-top: 8px;
    font-size: 12px;
    white-space: pre-wrap;
    word-break: break-word;
    color: var(--lp-red-text);
  }

  /* Header */
  .header {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    min-height: 34px;
  }
  .logo {
    width: 32px;
    height: 32px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    color: var(--lp-amber);
    background: var(--lp-amber-soft);
  }
  .logo svg {
    width: 18px;
    height: 18px;
  }
  .logo.idle,
  .logo.unknown {
    color: var(--lp-muted);
    background: var(--lp-block);
  }
  .name {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }
  .dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--lp-idle);
    flex: none;
  }
  .dot.waiting {
    background: var(--lp-indigo);
  }
  .dot.simulating {
    background: var(--lp-amber);
    box-shadow: 0 0 0 4px var(--lp-amber-soft);
  }
  .dot.stopping {
    background: var(--lp-lilac);
  }
  .pill {
    display: inline-block;
    padding: 5px 11px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.3;
    white-space: nowrap;
    color: var(--lp-muted);
    background: var(--lp-block);
    border: 1px solid var(--lp-block-border);
  }
  .pill.small {
    padding: 3px 9px;
    font-size: 11px;
  }
  .pill.status {
    color: var(--lp-text);
  }
  .pill.status .dot {
    margin-right: 7px;
    vertical-align: 1px;
  }
  .pill.status.simulating,
  .pill.amber {
    color: var(--lp-amber-text);
    background: var(--lp-amber-soft);
    border-color: transparent;
  }
  .pill.weekday {
    color: var(--lp-indigo-text);
    background: var(--lp-indigo-soft);
    border-color: transparent;
  }
  .pill.weekend {
    color: var(--lp-lilac-text);
    background: var(--lp-lilac-soft);
    border-color: transparent;
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    margin: -3px;
  }
  .pills > * {
    margin: 3px;
  }
  .modes {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 3px;
    padding: 3px;
    border-radius: 999px;
    background: var(--lp-block);
    border: 1px solid var(--lp-block-border);
  }
  .mode {
    padding: 5px 11px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    text-align: center;
    white-space: nowrap;
    color: var(--lp-muted);
  }
  .mode.active {
    color: var(--lp-on-amber);
    background: var(--lp-amber);
  }
  /* The mode buttons take a row of their own unless the card is wide. */
  .header.with-modes .modes {
    grid-column: 1 / -1;
  }
  .header.with-modes .mode {
    padding: 7px 6px;
  }
  :host(.lp-wide) .header.with-modes .modes {
    grid-column: auto;
  }
  :host(.lp-wide) .header.with-modes .mode {
    padding: 5px 14px;
  }

  /* Blocks */
  .block,
  .tile {
    position: relative;
    display: block;
    padding: 14px 16px;
    border-radius: var(--lp-block-radius);
    background: var(--lp-block);
    border: 1px solid var(--lp-block-border);
    min-width: 0;
  }
  .label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--lp-muted);
  }
  .tag {
    font-style: normal;
    letter-spacing: 0.04em;
    padding: 2px 8px;
    border-radius: 999px;
    color: var(--lp-indigo-text);
    background: var(--lp-indigo-soft);
  }
  .none {
    color: var(--lp-muted);
  }
  .grid {
    display: grid;
    gap: 12px;
  }
  .grid.two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .grid.three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  :host(.lp-narrow) .grid.three {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  :host(.lp-narrow) .grid.three > :last-child {
    grid-column: 1 / -1;
  }
  .figure {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    line-height: 1.05;
  }
  .figure b {
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.02em;
    margin-right: 6px;
  }
  .figure span {
    font-size: 13px;
    color: var(--lp-muted);
  }
  .sub {
    display: block;
    margin-top: 6px;
    font-size: 12.5px;
    color: var(--lp-muted);
  }
  .sub:empty {
    display: none;
  }
  .sub.dim {
    margin-top: 2px;
    font-size: 12px;
  }
  .sub.centre {
    text-align: center;
  }
  .sub.link {
    text-decoration: underline;
    text-decoration-color: var(--lp-track);
    text-underline-offset: 3px;
  }
  .split,
  .days,
  .thin {
    position: relative;
    display: flex;
    height: 8px;
    margin-top: 10px;
    border-radius: 999px;
    overflow: hidden;
    background: var(--lp-track);
  }
  .split i,
  .days i,
  .thin i {
    display: block;
    height: 100%;
  }
  .split .weekday {
    background: var(--lp-indigo);
  }
  .split .weekend {
    background: var(--lp-lilac);
  }
  .thin {
    height: 5px;
    overflow: visible;
  }
  .thin i {
    border-radius: 999px;
    background: var(--lp-amber);
  }
  .thin u {
    position: absolute;
    top: -4px;
    width: 2px;
    height: 13px;
    margin-left: -1px;
    border-radius: 1px;
    background: var(--lp-text);
  }

  /* Now: the house at night. Always a night, whatever the theme. */
  .now.facade {
    --lp-text: #eef2f8;
    --lp-muted: #a4b0c4;
    --lp-amber-text: #f5b84a;
    --lp-indigo-text: #a3b1ff;
    --lp-lilac-text: #cf9dfd;
    --lp-block: rgba(13, 23, 41, 0.6);
    --lp-block-border: rgba(147, 160, 182, 0.2);
    padding: 16px 16px 0;
    overflow: hidden;
    color: var(--lp-text);
    background: linear-gradient(180deg, #0c1a35 0%, #10233f 62%, #132845 100%);
    border-color: #1d2d45;
  }
  .now-head {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    gap: 10px;
  }
  .now-head .pills {
    justify-content: flex-end;
    max-width: 210px;
  }
  .now-main {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    line-height: 1;
    border-radius: 8px;
  }
  .big {
    font-size: 44px;
    font-weight: 800;
    letter-spacing: -0.03em;
    margin-right: 8px;
  }
  .big small {
    font-size: 24px;
    font-weight: 700;
    color: var(--lp-muted);
  }
  .big.word {
    font-size: 30px;
    letter-spacing: -0.02em;
  }
  .unit {
    font-size: 15px;
    color: var(--lp-muted);
  }
  .now-sub .line {
    display: block;
  }
  .now-sub .next {
    white-space: nowrap;
  }
  .now-sub {
    margin-top: 6px;
    font-size: 13px;
    color: var(--lp-muted);
    min-height: 18px;
  }
  .scene-wrap {
    position: relative;
    margin: 4px -16px 0;
  }
  .scene {
    display: block;
    width: 100%;
    height: auto;
  }
  .now-foot {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
  }
  .stop {
    display: inline-block;
    padding: 7px 14px 7px 10px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
    white-space: nowrap;
    color: var(--lp-text);
    background: var(--lp-button);
    border: 1px solid var(--lp-button-border);
  }
  .now.facade .stop {
    color: #eef2f8;
    background: rgba(13, 23, 41, 0.7);
    border-color: rgba(147, 160, 182, 0.35);
  }
  .stop svg {
    width: 16px;
    height: 16px;
    margin-right: 5px;
    vertical-align: -3px;
    color: var(--lp-red);
  }
  .scene .star {
    fill: #dfe7f5;
    opacity: 0.75;
  }
  .scene .moon path {
    fill: #f4ecd2;
  }
  .scene .moon-halo {
    fill: #f4ecd2;
    opacity: 0.06;
  }
  .scene .hill {
    fill: #0b1629;
  }
  .scene .ground {
    fill: #091322;
  }
  .scene .wall {
    fill: #17263f;
  }
  .scene .roof {
    fill: #1f3050;
  }
  .scene .chimney {
    fill: #1a2a46;
  }
  .scene .eaves,
  .scene .step {
    fill: none;
    stroke: #2c4063;
    stroke-width: 3;
    stroke-linecap: round;
  }
  .scene .door {
    fill: #0f1b30;
    stroke: #2c4063;
    stroke-width: 1.5;
  }
  .scene .door-glass {
    fill: #0b1526;
  }
  .scene .door-glass.lit {
    fill: #ffcc6b;
  }
  .scene .knob {
    fill: #93a0b6;
  }
  .scene .window,
  .scene .skylight,
  .scene .pool {
    cursor: pointer;
  }
  .scene .glass {
    fill: #0b1526;
    stroke: #2c4063;
    stroke-width: 1.5;
  }
  .scene .bars {
    fill: none;
    stroke: #2c4063;
    stroke-width: 1.5;
  }
  .scene .lit .glass {
    fill: url(#lp-pane);
    stroke: #ffe2a3;
  }
  .scene .lit .bars {
    stroke: rgba(122, 78, 8, 0.55);
  }
  .scene .halo {
    fill: #ffcc6b;
    opacity: 0.5;
    filter: url(#lp-blur);
  }
  .scene .pool .spill {
    fill: #ffcc6b;
    opacity: 0;
  }
  .scene .pool .post {
    stroke: #2c4063;
    stroke-width: 2;
    stroke-linecap: round;
  }
  .scene .pool .lamp {
    fill: #3a4f75;
  }
  .scene .pool.lit .spill {
    opacity: 0.45;
    filter: url(#lp-blur);
  }
  .scene .pool.lit .lamp {
    fill: #ffd27a;
  }
  @keyframes lp-twinkle {
    0%,
    100% {
      opacity: 0.75;
    }
    50% {
      opacity: 0.25;
    }
  }
  @keyframes lp-flicker {
    0%,
    100% {
      opacity: 0.5;
    }
    45% {
      opacity: 0.62;
    }
    70% {
      opacity: 0.42;
    }
  }
  .scene .star.s0 {
    animation: lp-twinkle 5s ease-in-out infinite;
  }
  .scene .star.s1 {
    animation: lp-twinkle 7s ease-in-out 1.5s infinite;
  }
  .scene .lit .halo {
    animation: lp-flicker 6s ease-in-out infinite;
  }
  :host(.lp-still) .scene .star,
  :host(.lp-still) .scene .halo {
    animation: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .scene .star,
    .scene .halo {
      animation: none;
    }
    * {
      transition: none !important;
    }
  }

  /* Clock */
  .clockface.now {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
    justify-items: center;
    text-align: center;
  }
  :host(.lp-wide) .clockface.now {
    grid-template-columns: minmax(0, 300px) minmax(0, 1fr);
    align-items: center;
    justify-items: start;
    text-align: left;
    gap: 20px;
  }
  .clock-wrap {
    width: 100%;
    max-width: 300px;
    margin: 0 auto;
    border-radius: 50%;
  }
  :host(.lp-narrow) .clock-wrap {
    max-width: 230px;
  }
  .clock-side {
    display: grid;
    gap: 8px;
    justify-items: center;
  }
  :host(.lp-wide) .clock-side {
    justify-items: start;
  }
  .clock-side .pills {
    justify-content: center;
  }
  .clock {
    display: block;
    width: 100%;
    height: auto;
  }
  .clock .track {
    fill: none;
    stroke: var(--lp-track);
    stroke-width: 10;
  }
  .clock .track.inner {
    stroke-width: 5;
    opacity: 0.55;
  }
  .clock .tick {
    stroke: var(--lp-muted);
    stroke-width: 1.5;
    stroke-linecap: round;
    opacity: 0.7;
  }
  .clock .hour {
    fill: var(--lp-muted);
    font-size: 10px;
    font-weight: 600;
    text-anchor: middle;
  }
  .clock .window-arc,
  .clock .late,
  .clock .morning-arc,
  .clock .lit-arc {
    fill: none;
    stroke-linecap: round;
  }
  .clock .window-arc {
    stroke: var(--lp-amber);
    stroke-width: 10;
  }
  .clock .late {
    stroke: var(--lp-amber);
    stroke-width: 6;
    stroke-dasharray: 2 9;
    opacity: 0.45;
  }
  .clock .late.active {
    opacity: 1;
  }
  .clock .morning-arc {
    stroke: var(--lp-green);
    stroke-width: 10;
  }
  .clock .lit-arc {
    stroke: var(--lp-window);
    stroke-width: 5;
    opacity: 0.5;
  }
  .clock .walk,
  .timeline .walk {
    fill: var(--lp-indigo);
    stroke: var(--lp-block);
    stroke-width: 1.5;
  }
  .clock .hand {
    stroke: var(--lp-text);
    stroke-width: 2;
    stroke-linecap: round;
  }
  .clock .hand-tip {
    fill: var(--lp-text);
  }
  .clock text {
    text-anchor: middle;
    fill: var(--lp-text);
    font-family: var(--lp-font);
  }
  .clock .centre-status {
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    fill: var(--lp-muted);
  }
  .clock .centre-time {
    font-size: 34px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .clock .centre-lights {
    font-size: 12px;
    fill: var(--lp-muted);
  }
  .status-simulating .clock .centre-status {
    fill: var(--lp-amber-text);
  }

  /* Status strip */
  .strip {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
  }
  .strip-icon {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    color: var(--lp-muted);
    background: var(--lp-track);
  }
  .strip-icon svg {
    width: 20px;
    height: 20px;
  }
  .strip.waiting .strip-icon {
    color: var(--lp-indigo-text);
    background: var(--lp-indigo-soft);
  }
  .strip.simulating .strip-icon {
    color: var(--lp-amber-text);
    background: var(--lp-amber-soft);
  }
  .strip-text .first,
  .switch-row .first {
    display: block;
    font-weight: 600;
  }
  .strip-text .second,
  .switch-row .second {
    display: block;
    margin-top: 1px;
    font-size: 12.5px;
    color: var(--lp-muted);
  }

  /* Gauges and ring */
  .gauge-wrap,
  .ring-wrap {
    position: relative;
  }
  .gauge-wrap {
    max-width: 210px;
    margin: 0 auto;
  }
  .gauge,
  .ring {
    display: block;
    width: 100%;
    height: auto;
  }
  .gauge .track,
  .ring .track {
    fill: none;
    stroke: var(--lp-track);
    stroke-width: 12;
    stroke-linecap: round;
  }
  .gauge .value,
  .ring .value {
    fill: none;
    stroke: var(--lp-amber);
    stroke-width: 12;
    stroke-linecap: round;
  }
  .gauge .value.low,
  .ring .value.low {
    stroke: var(--lp-muted);
  }
  .gauge .mark,
  .ring .mark {
    stroke: var(--lp-text);
    stroke-width: 2.5;
    stroke-linecap: round;
  }
  .gauge-value,
  .ring-value {
    position: absolute;
    left: 0;
    right: 0;
    text-align: center;
    line-height: 1;
  }
  .gauge-value {
    bottom: 8%;
  }
  .ring-value {
    top: 50%;
    transform: translateY(-50%);
  }
  .gauge-value b,
  .ring-value b {
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .ring-value b {
    font-size: 34px;
  }
  .gauge-value span,
  .ring-value span {
    margin-left: 2px;
    font-size: 14px;
    color: var(--lp-muted);
  }
  .ringed {
    display: grid;
    grid-template-columns: minmax(0, 150px) minmax(0, 1fr);
    align-items: center;
    gap: 16px;
  }
  :host(.lp-narrow) .ringed {
    grid-template-columns: minmax(0, 116px) minmax(0, 1fr);
    gap: 12px;
  }
  .reason {
    font-size: 15px;
    font-weight: 600;
  }
  .notes {
    margin-top: 6px;
    font-size: 12.5px;
    color: var(--lp-muted);
  }

  /* Timeline */
  .timeline-wrap {
    border-radius: 10px;
  }
  .timeline {
    display: block;
    width: 100%;
    height: auto;
  }
  .timeline .lane {
    fill: var(--lp-track);
    opacity: 0.45;
  }
  .timeline .band.window {
    fill: var(--lp-amber);
    opacity: 0.1;
  }
  .timeline .band.late {
    fill: none;
    stroke: var(--lp-amber);
    stroke-width: 1.5;
    stroke-dasharray: 4 5;
    opacity: 0.5;
  }
  .timeline .band.late.active {
    fill: var(--lp-amber);
    fill-opacity: 0.12;
    opacity: 1;
  }
  .timeline .band.morning {
    fill: var(--lp-green);
    opacity: 0.22;
  }
  .timeline .bar {
    fill: var(--lp-window);
  }
  .timeline .bar.plan {
    fill: none;
    stroke: var(--lp-amber);
    stroke-width: 1.5;
    opacity: 0.8;
  }
  .timeline .hour {
    fill: var(--lp-muted);
    font-size: 15px;
    font-family: var(--lp-font);
  }
  .timeline .needle path {
    stroke: var(--lp-text);
    stroke-width: 2;
    stroke-linecap: round;
  }
  .timeline .needle circle {
    fill: var(--lp-text);
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    margin: 6px -7px -2px;
    font-size: 12px;
    color: var(--lp-muted);
  }
  .legend span {
    margin: 2px 7px;
    white-space: nowrap;
  }
  .legend b {
    color: var(--lp-text);
  }
  .legend i {
    display: inline-block;
    width: 10px;
    height: 10px;
    margin-right: 5px;
    border-radius: 3px;
    vertical-align: -1px;
  }
  .legend .window {
    background: var(--lp-amber);
    opacity: 0.3;
  }
  .legend .late {
    border: 1.5px dashed var(--lp-amber);
  }
  .legend .lights {
    background: var(--lp-window);
  }
  .legend .planned {
    border: 1.5px solid var(--lp-amber);
  }
  .legend .walks {
    border-radius: 50%;
    background: var(--lp-indigo);
  }
  .legend .morning,
  .legend .valid,
  .days .valid {
    background: var(--lp-green);
  }
  .legend .partial,
  .days .partial {
    background: var(--lp-amber);
  }
  .legend .excluded,
  .days .excluded {
    background: var(--lp-idle);
  }
  .days {
    height: 10px;
    margin-top: 2px;
    cursor: pointer;
  }
  .days i + i {
    border-left: 2px solid var(--lp-block);
  }
  .atypical {
    margin-top: 10px;
  }
  .atypical .pills {
    margin-top: 3px;
  }

  /* Facades */
  .facade-row {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    min-height: 34px;
  }
  .facade-name {
    font-weight: 600;
  }
  .squares {
    display: flex;
    flex-wrap: wrap;
    margin: -3px;
  }
  .square {
    width: 22px;
    height: 22px;
    margin: 3px;
    border-radius: 7px;
    background: var(--lp-track);
    border: 1px solid var(--lp-block-border);
  }
  .square.on {
    background: var(--lp-window);
    border-color: var(--lp-amber-light);
    box-shadow: 0 0 12px rgba(255, 204, 107, 0.65);
  }
  .facade-count {
    font-size: 12.5px;
    color: var(--lp-muted);
    white-space: nowrap;
  }

  /* Model */
  .tile.weekday {
    background: var(--lp-indigo-soft);
    border-color: transparent;
  }
  .tile.weekend {
    background: var(--lp-lilac-soft);
    border-color: transparent;
  }
  .tile.weekday .label {
    color: var(--lp-indigo-text);
  }
  .tile.weekend .label {
    color: var(--lp-lilac-text);
  }
  .tile.alert {
    border-color: var(--lp-amber);
  }
  .rhythm-grid {
    display: grid;
    grid-template-columns: auto repeat(9, minmax(0, 1fr));
    align-items: center;
    gap: 4px;
    cursor: pointer;
  }
  .rhythm-name {
    padding-right: 8px;
    font-size: 12.5px;
    color: var(--lp-muted);
    white-space: nowrap;
  }
  .cell {
    display: block;
    height: 24px;
    border-radius: 6px;
  }
  .cell.weekday {
    background: var(--lp-indigo);
  }
  .cell.weekend {
    background: var(--lp-lilac);
  }
  .rhythm-hour {
    font-size: 11px;
    text-align: center;
    color: var(--lp-muted);
  }

  /* Chips and message */
  .chips {
    display: flex;
    flex-wrap: wrap;
    margin: -4px;
  }
  .chip {
    margin: 4px;
    padding: 6px 12px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--lp-muted);
    background: var(--lp-block);
    border: 1px solid var(--lp-block-border);
  }
  .chip.amber {
    color: var(--lp-amber-text);
    background: var(--lp-amber-soft);
    border-color: transparent;
  }
  .chip.green {
    color: var(--lp-green-text);
    background: var(--lp-green-soft);
    border-color: transparent;
  }
  .chip.indigo {
    color: var(--lp-indigo-text);
    background: var(--lp-indigo-soft);
    border-color: transparent;
  }
  .night-message {
    padding: 2px 4px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--lp-muted);
  }

  /* Tabs */
  .tabs {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 4px;
    padding: 4px;
    border-radius: 14px;
    background: var(--lp-block);
    border: 1px solid var(--lp-block-border);
  }
  .tab {
    padding: 8px 6px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    text-align: center;
    color: var(--lp-muted);
  }
  .tab.active {
    color: var(--lp-on-amber);
    background: var(--lp-amber);
  }

  /* Controls */
  .modes.wide {
    margin-bottom: 12px;
  }
  .modes.wide .mode {
    padding: 8px 6px;
    font-size: 13px;
  }
  .switches {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  :host(.lp-narrow) .switches {
    grid-template-columns: minmax(0, 1fr);
  }
  .switch-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 14px;
    background: var(--lp-button);
    border: 1px solid var(--lp-button-border);
  }
  .switch-row .text {
    border-radius: 6px;
  }
  .toggle {
    position: relative;
    width: 46px;
    height: 28px;
    border-radius: 999px;
    background: var(--lp-track);
    border: 1px solid var(--lp-button-border);
    transition: background 0.15s;
  }
  .toggle i {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--lp-muted);
    transition: transform 0.15s, background 0.15s;
  }
  .toggle.on {
    background: var(--lp-amber);
    border-color: var(--lp-amber);
  }
  .toggle.on i {
    transform: translateX(18px);
    background: #fff;
  }
  .settings {
    display: grid;
    gap: 2px;
    margin-top: 12px;
  }
  .setting {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    min-height: 44px;
  }
  .setting-name {
    font-weight: 600;
    border-radius: 6px;
  }
  .times {
    display: flex;
    align-items: center;
  }
  .arrow {
    margin: 0 8px;
    color: var(--lp-muted);
  }
  .time,
  .setting select {
    min-height: 36px;
    padding: 5px 10px;
    border-radius: 10px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--lp-text);
    background: var(--lp-button);
    border: 1px solid var(--lp-button-border);
    color-scheme: dark;
  }
  :host([theme="auto"][scheme="light"]) .time,
  :host([theme="auto"][scheme="light"]) .setting select {
    color-scheme: light;
  }
  .setting select {
    max-width: 190px;
    font-weight: 600;
  }
  .stepper {
    display: grid;
    grid-template-columns: 36px minmax(34px, auto) 36px;
    align-items: center;
    text-align: center;
    border-radius: 10px;
    background: var(--lp-button);
    border: 1px solid var(--lp-button-border);
  }
  .stepper button {
    height: 36px;
    font-size: 18px;
    font-weight: 700;
    text-align: center;
    border-radius: 9px;
  }
  .stepper b {
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }
  .actions {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin-top: 12px;
  }
  :host(.lp-narrow) .actions {
    grid-template-columns: minmax(0, 1fr);
  }
  .action {
    min-height: 40px;
    padding: 8px 10px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 600;
    text-align: center;
    color: var(--lp-text);
    background: var(--lp-button);
    border: 1px solid var(--lp-button-border);
  }
  .locked {
    margin-top: 10px;
  }
  @keyframes lp-pending {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.55;
    }
  }
  .pending {
    animation: lp-pending 1s ease-in-out infinite;
  }
  @media (prefers-reduced-motion: reduce) {
    .pending {
      animation: none;
      opacity: 0.7;
    }
  }

  /* Question and notice, inside the card */
  .scrim {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background: rgba(5, 10, 20, 0.6);
  }
  .confirm,
  .toast {
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: 12px;
    padding: 14px 16px;
    border-radius: 18px;
    color: #eef2f8;
    background: #16233a;
    border: 1px solid #2a3c5a;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
  }
  .confirm b {
    display: block;
    font-size: 16px;
  }
  .confirm span {
    display: block;
    margin-top: 2px;
    font-size: 13px;
    color: #a4b0c4;
  }
  .confirm-buttons {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin-top: 12px;
  }
  .confirm-buttons button {
    min-height: 42px;
    border-radius: 12px;
    font-weight: 700;
    text-align: center;
    background: #22324f;
    border: 1px solid #34486b;
  }
  .confirm-buttons .go {
    color: #1c1404;
    background: #f5b84a;
    border-color: #f5b84a;
  }
  .toast {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    padding: 10px 10px 10px 16px;
    border-color: #f87171;
  }
  .toast button {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    font-size: 20px;
    line-height: 1;
    text-align: center;
  }
`,ai={header:1,now:4,figures:3,tonight:3,model:2,learning:2,chips:1,controls:5,message:2},ni=["late_arrival","night_walks","window","late_end","sequence_start","max_lights","min_lights","stop_behavior","random_start_end","keep_minimum"];class si extends me{constructor(){super(...arguments),this._failed=!1,this._tab=null,this._pending={},this._toast=null,this._confirm=null,this._history={},this._now=Date.now(),this._loading=!1,this._retryAt=0,this._historyAt=0,this._historyBase=0,this._historyLoading=!1,this._sent=0,this._tokens={},this._moreInfo=e=>{e&&this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:e},bubbles:!0,composed:!0}))},this._open=e=>()=>this._moreInfo(this._eid(e)),this._setMode=e=>{var t;e!==this._shown("mode",null===(t=this._entity("mode"))||void 0===t?void 0:t.state)&&this._send("mode",e,"select","select_option",{option:e},Ge(this._lang,"mode"))},this._requestStop=()=>{var e;!1===(null===(e=this._config)||void 0===e?void 0:e.confirm_stop)?this._stop():this._ask("stop")},this._confirmKey=e=>{"Escape"===e.key&&(this._confirm=null)},this._tabKey=e=>{if("ArrowRight"!==e.key&&"ArrowLeft"!==e.key)return;const t=Array.prototype.slice.call(this.renderRoot.querySelectorAll(".tabs .tab")),i=t.indexOf(e.target);if(i<0)return;e.preventDefault();const a=t[(i+("ArrowRight"===e.key?1:t.length-1))%t.length];a.click(),this.updateComplete.then(()=>a.focus())}}static getConfigElement(){return document.createElement("luma-presence-card-editor")}static getStubConfig(){return{preset:"facade"}}setConfig(e){if(!e||"object"!=typeof e)throw new Error("Invalid configuration");this._config={...e}}getCardSize(){const e=Me(this._config).filter(e=>!e.hidden),t="tabs"===ze(this._config),i=e.reduce((e,t)=>e+ai[t.name],0);return Math.max(3,t?Math.ceil(i/2)+1:i)}getGridOptions(){return{columns:12,min_columns:6,rows:"auto",min_rows:3}}get _lang(){var e;return Ve(this.hass,null===(e=this._config)||void 0===e?void 0:e.language)}connectedCallback(){super.connectedCallback(),"ResizeObserver"in window&&!this._sizer&&(this._sizer=new ResizeObserver(e=>{const t=e[0].contentRect.width;t&&window.requestAnimationFrame(()=>{this.classList.toggle("lp-narrow",t<=420),this.classList.toggle("lp-wide",t>=640)})}),this._sizer.observe(this)),void 0===this._ticker&&(this._ticker=window.setInterval(()=>{this._now=Date.now(),this._now-this._historyAt>3e5&&this._loadHistory()},3e4))}disconnectedCallback(){super.disconnectedCallback(),this._sizer&&(this._sizer.disconnect(),this._sizer=void 0),window.clearInterval(this._ticker),this._ticker=void 0,window.clearTimeout(this._toastTimer),window.clearTimeout(this._historyTimer),this._historyTimer=void 0,this._confirm=null}willUpdate(e){var t,i;if(e.has("_config")){const e=this._config,t="auto"===(null==e?void 0:e.theme)?"auto":"glass";this.getAttribute("theme")!==t&&this.setAttribute("theme",t),this.classList.toggle("lp-still",!1===(null==e?void 0:e.animations))}if(e.has("hass")||e.has("_config")){const e=!1===(null===(i=null===(t=this.hass)||void 0===t?void 0:t.themes)||void 0===i?void 0:i.darkMode)?"light":"dark";this.getAttribute("scheme")!==e&&this.setAttribute("scheme",e)}if(this._maybeLoad(),e.has("hass")&&this.hass){let t=this._pending;for(const e of Object.keys(t)){const i=this.hass.states[this._eid(e)||""];i&&this._same(i.state,t[e])&&(t={...t},delete t[e])}this._pending=t;const i=e.get("hass");if(i&&this._luma&&void 0===this._historyTimer){this._historyIds().some(e=>i.states[e]!==this.hass.states[e])&&(this._historyTimer=window.setTimeout(()=>{this._historyTimer=void 0,this._loadHistory()},3e3))}}e.has("_luma")&&this._luma&&this._loadHistory()}shouldUpdate(e){var t,i,a,n,s;if(e.size>1||!e.has("hass"))return!0;const o=e.get("hass");if(!o||!this.hass||!this._luma)return!0;const r=null===(t=this._config)||void 0===t?void 0:t.language;if(Ve(o,r)!==Ve(this.hass,r)||We(o)!==We(this.hass)||(null===(i=o.themes)||void 0===i?void 0:i.darkMode)!==(null===(a=this.hass.themes)||void 0===a?void 0:a.darkMode)||(null===(n=o.user)||void 0===n?void 0:n.is_admin)!==(null===(s=this.hass.user)||void 0===s?void 0:s.is_admin))return!0;for(const e of this._watched())if(o.states[e]!==this.hass.states[e])return!0;return!1}_watched(){var e,t,i,a;const n=this._luma,s=n.lights||{front:[],rear:[],interior:[]},o=[...Object.keys(n.entities).map(e=>n.entities[e]),...Object.keys((null===(e=this._config)||void 0===e?void 0:e.entities)||{}).map(e=>this._config.entities[e]),...s.front||[],...s.rear||[],...s.interior||[],null===(t=n.alarm)||void 0===t?void 0:t.entity_id,"sun.sun"],r=null===(a=null===(i=this.hass)||void 0===i?void 0:i.states[this._eid("simulation_lights")||""])||void 0===a?void 0:a.attributes;for(const e of["front","rear","interior"])r&&Array.isArray(r[e])&&o.push(...r[e]);return o.filter(e=>!!e)}_maybeLoad(){if(!this.hass||!this._config||this._loading)return;const e=this._config.entry_id||null;this._luma&&this._loadedEntry===e||this._failed&&this._loadedEntry===e&&Date.now()<this._retryAt||(this._loading=!0,this._loadedEntry=e,function(e,t){const i={type:"luma_presence/config"};return t&&(i.entry_id=t),e.callWS(i)}(this.hass,e||void 0).then(e=>{this._luma=e,this._failed=!1}).catch(()=>{this._luma=void 0,this._failed=!0,this._retryAt=Date.now()+3e4,window.setTimeout(()=>this.requestUpdate(),30100)}).finally(()=>{this._loading=!1}))}_historyIds(){const e=this._luma;if(!e)return[];const t=e.lights||{front:[],rear:[],interior:[]},i=this._eid("sequence_running");return[...t.front||[],...t.rear||[],...t.interior||[]].concat(i?[i]:[])}_loadHistory(){const e=this.hass;if(!e||!this._luma||this._historyLoading)return;const t=Date.now(),i=ct(t);if(this._historyAt=t,i>=t)return Object.keys(this._history).length&&(this._history={}),void(this._historyBase=i);this._historyLoading=!0,function(e,t,i,a){return t.length?e.callWS({type:"history/history_during_period",start_time:new Date(i).toISOString(),end_time:new Date(a).toISOString(),entity_ids:t,minimal_response:!0,no_attributes:!0,significant_changes_only:!1}).then(e=>{var n,s,o,r;const l={};for(const d of t){const t=e&&e[d]||[],c=[];let p=null;for(const e of t){const t=null!==(n=e.s)&&void 0!==n?n:e.state,a=null!==(r=null!==(o=null!==(s=e.lu)&&void 0!==s?s:e.lc)&&void 0!==o?o:e.last_changed)&&void 0!==r?r:e.last_updated,l="number"==typeof a?1e3*a:"string"==typeof a?Date.parse(a):NaN;if(!Number.isFinite(l))continue;const d=Math.max(l,i);"on"===t?null===p&&(p=d):null!==p&&(d>p&&c.push([p,d]),p=null)}null!==p&&a>p&&c.push([p,a]),l[d]=c}return l}):Promise.resolve({})}(e,this._historyIds(),i,t).then(e=>{this._history=e,this._historyBase=i}).catch(()=>{this._historyBase!==i&&(this._history={}),this._historyBase=i}).finally(()=>{this._historyLoading=!1})}_eid(e){var t,i,a;return(null===(i=null===(t=this._config)||void 0===t?void 0:t.entities)||void 0===i?void 0:i[e])||(null===(a=this._luma)||void 0===a?void 0:a.entities[e])}_entity(e){return Fe(this.hass,this._eid(e))}get _admin(){var e,t;return!1!==(null===(t=null===(e=this.hass)||void 0===e?void 0:e.user)||void 0===t?void 0:t.is_admin)}_same(e,t){return"boolean"==typeof t?e===(t?"on":"off"):"number"==typeof t?Number(e)===t:String(t)===e||`${t}:00`===e}_shown(e,t){return Object.prototype.hasOwnProperty.call(this._pending,e)?this._pending[e]:t}_busy(e){return Object.prototype.hasOwnProperty.call(this._pending,e)}_settle(e,t){if(this._tokens[e]!==t||!this._busy(e))return;const i={...this._pending};delete i[e],this._pending=i}_send(e,t,i,a,n,s){const o=this.hass,r=this._eid(e);if(!o||!r)return;const l=++this._sent;this._tokens[e]=l,this._pending={...this._pending,[e]:t};const d="button"===i;Promise.resolve().then(()=>o.callService(i,a,{entity_id:r,...n})).then(()=>{d?this._settle(e,l):window.setTimeout(()=>this._settle(e,l),4e3)}).catch(t=>{console.error(`LumaPresence: ${i}.${a} failed for ${r}`,t),this._settle(e,l),this._say(Ge(this._lang,d?"failed_press":"failed",{name:s}))})}_say(e){this._toast=e,window.clearTimeout(this._toastTimer),this._toastTimer=window.setTimeout(()=>this._toast=null,6e3)}_toggle(e,t,i){this._send(e,t,"switch",t?"turn_on":"turn_off",{},i)}_stop(){this._confirm=null,this._toggle("simulation",!1,Ge(this._lang,"ctl_simulation"))}_ask(e){this._confirm=e,this.updateComplete.then(()=>{const e=this.renderRoot.querySelector(".confirm .cancel");e&&e.focus()})}render(){try{const e=this._renderCard();return this._lastError=void 0,e}catch(e){const t=e instanceof Error?e.message:String(e);return this._lastError!==t&&(this._lastError=t,console.error("LumaPresence: the card could not be drawn",e)),Y`<ha-card>
        <div class="notice" role="alert">
          <b>${Ge(this._lang,"render_error")}</b>
          <code>${t}</code>
        </div>
      </ha-card>`}}_renderCard(){const e=this.hass,t=this._config;if(!e||!t)return Y``;const i=this._lang,a=this._luma;if(!a)return Y`<ha-card>
        <div class="notice">
          ${this._failed?Y`<b>${Ge(i,"error")}</b>${Ge(i,"error_hint")}`:Ge(i,"loading")}
        </div>
      </ha-card>`;const n=gt(e,a,e=>this._eid(e),this._history,this._now),s={lang:i,snap:n,hideEmpty:!1!==t.hide_empty,open:this._open,openId:this._moreInfo,mode:this._shown("mode",n.mode),setMode:this._setMode,canStop:!!this._eid("simulation")&&!0===this._shown("simulation",n.enabled),requestStop:this._requestStop},o="tabs"===ze(t),r=[];for(const e of Me(t)){if(e.hidden)continue;const i=this._renderSection(e,s);i&&r.push({place:o?Le(t,e.name):"all",body:i})}const l=fe.filter(e=>r.some(t=>t.place===e)),d=this._tab&&l.indexOf(this._tab)>=0?this._tab:l[0];return Y`<ha-card class="status-${n.status||"unknown"}">
      <div class="stack">
        ${r.filter(e=>"all"===e.place).map(e=>e.body)}
        ${l.length?Y`<div class="tabs" role="tablist" @keydown=${this._tabKey}>
                ${l.map(e=>Y`<button
                      type="button"
                      role="tab"
                      id="tab-${e}"
                      class="tab ${e===d?"active":""}"
                      aria-selected=${e===d?"true":"false"}
                      aria-controls="panel"
                      tabindex=${e===d?"0":"-1"}
                      @click=${()=>this._tab=e}
                    >
                      ${Ge(i,`tab_${e}`)}
                    </button>`)}
              </div>
              <div class="stack panel" id="panel" role="tabpanel" aria-labelledby="tab-${d}">
                ${r.filter(e=>e.place===d).map(e=>e.body)}
              </div>`:X}
      </div>
      ${this._renderConfirm(i)}
      ${this._toast?Y`<div class="toast" role="alert">
            <span>${this._toast}</span>
            <button type="button" aria-label=${Ge(i,"dismiss")} @click=${()=>this._toast=null}>
              ×
            </button>
          </div>`:X}
    </ha-card>`}_renderSection(e,t){switch(e.name){case"header":return function(e,t){const{lang:i,snap:a}=e,n=a.status||"unknown",s=Nt(i,a)+("simulating"===a.status&&a.mode?` · ${st(i,a.mode)}`:"");return Y`<div class="header ${"mode_pills"===t&&a.modes.length?"with-modes":""}">
    <span class="logo ${n}">${Ot}</span>
    <span class="name">${Ge(i,"title")}</span>
    ${"mode_pills"===t&&a.modes.length?Y`<span
            class="dot ${n}"
            role="img"
            aria-label=${s}
            title=${s}
          ></span>
          <div class="modes" role="group" aria-label=${Ge(i,"mode")}>
            ${a.modes.map(t=>Y`<button
                  type="button"
                  class="mode ${e.mode===t?"active":""}"
                  aria-pressed=${e.mode===t?"true":"false"}
                  @click=${()=>e.setMode(t)}
                >
                  ${st(i,t)}
                </button>`)}
          </div>`:Y`<span></span>
          <button type="button" class="pill status ${n}" @click=${e.open("status")}>
            <i class="dot ${n}"></i>${s}
          </button>`}
  </div>`}(t,e.variant);case"now":return Vt(t,e.variant);case"figures":return Qt(t,e.variant);case"tonight":return Zt(t,e.variant);case"model":return ei(t,e.variant);case"learning":return function(e,t){var i,a,n;const{lang:s,snap:o}=e,{learning:r,deterrence:l}=o;if(null===r.valid)return qt(e,"learning",Ge(s,"learning"));if("breakdown"===t){const t=r.valid,n=null!==(i=r.partial)&&void 0!==i?i:0,l=Math.max((null!==(a=r.excluded)&&void 0!==a?a:0)-n,0),d=Math.max(t+n+l,1),c=[...o.model.atypical.weekday,...o.model.atypical.weekend].sort(),p=[];return r.firstDay&&p.push(Ge(s,"since",{date:it(s,r.firstDay)})),null!==r.events&&p.push(Ge(s,"events_count",{count:Je(s,r.events)})),null!==r.lights&&p.push(Ge(s,"lights_count",{count:Je(s,r.lights)})),Rt("learning breakdown",Ge(s,"learning"),Y`<div
          class="days"
          role="img"
          aria-label=${Ge(s,l>0?"breakdown_label_other":"breakdown_label",{valid:t,partial:n,other:l})}
          @click=${e.open("learning_days")}
        >
          <i class="valid" style="width:${(t/d*100).toFixed(1)}%"></i
          ><i class="partial" style="width:${(n/d*100).toFixed(1)}%"></i
          >${l>0?Y`<i class="excluded" style="width:${(l/d*100).toFixed(1)}%"></i>`:X}
        </div>
        <div class="legend">
          <span><i class="valid"></i><b>${Je(s,t)}</b> ${Ge(s,"days_valid")}</span>
          <span><i class="partial"></i><b>${Je(s,n)}</b> ${Ge(s,"days_partial")}</span>
          ${l>0?Y`<span><i class="excluded"></i><b>${Je(s,l)}</b> ${Ge(s,"days_other")}</span>`:X}
        </div>
        <div class="sub">${p.join(" · ")}</div>
        ${c.length?Y`<div class="atypical">
              <span class="sub dim">${Ge(s,"atypical")}</span>
              <span class="pills"
                >${c.map(e=>Y`<span class="pill small">${it(s,e)}</span>`)}</span
              >
            </div>`:X}`)}const d=null!==(n=l.reactions)&&void 0!==n?n:0;let c=Ge(s,"reactions_tonight");if(d>0&&null!==l.last){const e=l.facade;if(c=Ge(s,"last_reaction",{time:Ze(l.last)}),e){const t=`facade_${e}`;c+=` · ${Ke(t)?Ge(s,t):e}`}}return Y`<div class="grid three learning tiles">
    <div
      class="tile"
      role="button"
      tabindex="0"
      @keydown=${Pt}
      @click=${e.open("learning_days")}
    >
      <div class="label"><span>${Ge(s,"learning")}</span></div>
      <div class="figure">
        <b>${Je(s,r.valid)}</b
        ><span>${Ge(s,1===r.valid?"valid_days_one":"valid_days")}</span>
      </div>
      <div class="sub">
        ${null===r.events?"":Ge(s,"events_count",{count:Je(s,r.events)})}
      </div>
    </div>
    <div
      class="tile"
      role="button"
      tabindex="0"
      @keydown=${Pt}
      @click=${e.open("simulation_lights")}
    >
      <div class="label"><span>${Ge(s,"simulation_lights")}</span></div>
      <div class="figure">
        <b>${Je(s,r.simulationLights)}</b
        ><span>${Ge(s,1===r.simulationLights?"lights_one":"lights")}</span>
      </div>
      <div class="sub">
        ${null===r.lights?"":`${Ge(s,"learned_lights")}: ${Je(s,r.lights)}`}
      </div>
    </div>
    <div
      class="tile ${l.active?"alert":""}"
      role="button"
      tabindex="0"
      @keydown=${Pt}
      @click=${e.open("last_deterrence")}
    >
      <div class="label"><span>${Ge(s,"deterrence")}</span></div>
      <div class="figure"><b>${Je(s,d)}</b></div>
      <div class="sub">
        ${c}
      </div>
    </div>
  </div>`}(t,e.variant);case"chips":return function(e){const{lang:t,snap:i}=e,a=[];if(i.alarm.id&&i.alarm.state){const n=i.alarm.states.indexOf(i.alarm.state)>=0;a.push(Y`<button
        type="button"
        class="chip ${n?"amber":""}"
        @click=${()=>e.openId(i.alarm.id)}
      >
        ${Ge(t,"chip_alarm",{state:Ye(t,`alarm_${i.alarm.state}`,i.alarm.state.replace(/_/g," "))})}
      </button>`)}if(null!==i.learning.active||null!==i.learning.paused){const n=!0===i.learning.active;a.push(Y`<button
        type="button"
        class="chip ${n?"green":""}"
        @click=${e.open("learning_active")}
      >
        ${Ge(t,n?"chip_learning_on":"simulating"===i.status&&!0!==i.learning.paused?"chip_learning_simulating":"chip_learning_paused")}
      </button>`)}if(null!==i.delayedStart||null!==i.delayedEnd){const n=!0===i.delayedStart,s=!0===i.delayedEnd;a.push(Y`<button
        type="button"
        class="chip ${n||s?"indigo":""}"
        @click=${e.open(n||!s?"delayed_start":"delayed_end")}
      >
        ${Ge(t,n&&s?"chip_random_on":n?"chip_random_start":s?"chip_random_end":"chip_random_off")}
      </button>`)}return null!==i.window.lateEnd&&a.push(Y`<button
        type="button"
        class="chip ${i.window.late?"amber":""}"
        @click=${e.open("late_arrival")}
      >
        ${Ge(t,i.window.late?"chip_late_on":"chip_late_off")}
      </button>`),a.length?Y`<div class="chips">${a}</div>`:null}(t);case"controls":return this._renderControls(t,e.variant);case"message":return ti(t);default:return null}}_renderConfirm(e){if(!this._confirm)return X;const t="stop"===this._confirm;return Y`<div class="scrim" @click=${()=>this._confirm=null}></div>
      <div
        class="confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-hint"
        @keydown=${this._confirmKey}
      >
        <b id="confirm-title">${Ge(e,t?"confirm_stop":"confirm_deterrence")}</b>
        <span id="confirm-hint">${Ge(e,t?"confirm_stop_hint":"confirm_deterrence_hint")}</span>
        <div class="confirm-buttons">
          <button type="button" class="cancel" @click=${()=>this._confirm=null}>
            ${Ge(e,"cancel")}
          </button>
          <button
            type="button"
            class="go"
            @click=${()=>{t?this._stop():(this._confirm=null,this._send("test_deterrence",!0,"button","press",{},Ge(e,"ctl_test_deterrence")))}}
          >
            ${Ge(e,t?"stop":"run_test")}
          </button>
        </div>
      </div>`}_switch(e,t,i,a,n){const s=this._entity(e);if(!s)return X;const o=this._shown(e,"on"===s.state),r=this._busy(e);return Y`<div class="switch-row ${r?"pending":""}">
      <div class="text" role="button" tabindex="0" @keydown=${Pt} @click=${this._open(e)}>
        <span class="first">${t}</span>
        ${i?Y`<span class="second">${i}</span>`:X}
      </div>
      <button
        type="button"
        role="switch"
        class="toggle ${o?"on":""}"
        data-key=${e}
        aria-checked=${o?"true":"false"}
        aria-label=${t}
        aria-busy=${r?"true":"false"}
        ?disabled=${a}
        @click=${()=>n?n(!o):this._toggle(e,!o,t)}
      >
        <i></i>
      </button>
    </div>`}_time(e,t,i){const a=this._entity(e);if(!a)return X;const n=String(this._shown(e,a.state)).slice(0,5);return Y`<input
      type="time"
      class="time ${this._busy(e)?"pending":""}"
      data-key=${e}
      aria-label=${t}
      .value=${n}
      ?disabled=${i}
      @change=${i=>{const a=i.target.value;/^\d{2}:\d{2}/.test(a)&&a.slice(0,5)!==n&&this._send(e,a.slice(0,5),"time","set_value",{time:`${a.slice(0,5)}:00`},t)}}
    />`}_stepper(e,t,i){var a,n;const s=this._entity(e);if(!s)return X;const o=this._lang,r=Number(this._shown(e,Number(s.state))),l=Number(null!==(a=s.attributes.min)&&void 0!==a?a:0),d=Number(null!==(n=s.attributes.max)&&void 0!==n?n:20),c=Number(s.attributes.step)||1,p=i=>{const a=Math.min(Math.max(i,l),d);a!==r&&this._send(e,a,"number","set_value",{value:a},t)};return Y`<div class="setting ${this._busy(e)?"pending":""}">
      <span class="setting-name" role="button" tabindex="0" @keydown=${Pt} @click=${this._open(e)}
        >${t}</span
      >
      <span class="stepper" data-key=${e}>
        <button
          type="button"
          aria-label=${Ge(o,"decrease",{name:t})}
          ?disabled=${i||r<=l}
          @click=${()=>p(r-c)}
        >
          −
        </button>
        <b aria-live="polite">${Je(o,r)}</b>
        <button
          type="button"
          aria-label=${Ge(o,"increase",{name:t})}
          ?disabled=${i||r>=d}
          @click=${()=>p(r+c)}
        >
          +
        </button>
      </span>
    </div>`}_action(e,t,i){var a;if(!this._eid(e)||!(null===(a=this.hass)||void 0===a?void 0:a.states[this._eid(e)]))return X;const n=this._busy(e);return Y`<button
      type="button"
      class="action ${n?"pending":""}"
      data-key=${e}
      aria-busy=${n?"true":"false"}
      ?disabled=${n}
      @click=${i||(()=>this._send(e,!0,"button","press",{},t))}
    >
      ${t}
    </button>`}_simulationLine(e,t,i){var a;if(!i)return Ge(e,"off");const n=null===(a=this._entity("simulation"))||void 0===a?void 0:a.attributes.activated_by,s=`alarm_short_${t.alarm.state}`;return"alarm"===n&&t.alarm.state?Ge(e,"sim_by_alarm",{state:Ye(e,s,t.alarm.state.replace(/_/g," "))}):Ge(e,"on")}_renderControls(e,t){const{lang:i,snap:a}=e,n=Pe(this._config,t),s=e=>n.indexOf(e)>=0,o=this._admin,r=e=>!o&&ni.indexOf(e)>=0,l=e=>e!==X,d=[];if(s("simulation")){const e=this._shown("simulation",!0===a.enabled);d.push(this._switch("simulation",Ge(i,"ctl_simulation"),this._simulationLine(i,a,e),!1,e=>e?this._toggle("simulation",!0,Ge(i,"ctl_simulation")):this._requestStop()))}if(s("late_arrival")){const{window:e}=a;d.push(this._switch("late_arrival",Ge(i,"ctl_late_arrival"),null!==e.lateEnd&&null!==e.end?Ge(i,"late_line",{late:Xe(e.lateEnd),end:Xe(e.end)}):"",r("late_arrival")))}if(s("night_walks")){const{sequences:e}=a;d.push(this._switch("sequences",Ge(i,"ctl_night_walks"),null===e.start?"":null!==e.min&&null!==e.max?Ge(i,"walks_line",{time:Xe(e.start),min:Je(i,e.min),max:Je(i,e.max)}):Ge(i,"walks_line_plain",{time:Xe(e.start)}),r("night_walks")))}if(s("pause_learning")){const e=this._shown("learning_paused",!0===a.learning.paused);d.push(this._switch("learning_paused",Ge(i,"ctl_pause_learning"),Ge(i,e?"learning_line_paused":"learning_line_on"),!1))}s("random_start_end")&&d.push(this._switch("delayed_start",Ge(i,"ctl_random_start"),Ge(i,"random_start_line"),r("random_start_end")),this._switch("delayed_end",Ge(i,"ctl_random_end"),Ge(i,"random_end_line"),r("random_start_end"))),s("keep_minimum")&&d.push(this._switch("keep_minimum",Ge(i,"ctl_keep_minimum"),Ge(i,"keep_minimum_line"),r("keep_minimum")));const c=[];if(s("window")){const e=this._time("start_time",Ge(i,"ctl_start_time"),r("window")),t=this._time("end_time",Ge(i,"ctl_end_time"),r("window"));(l(e)||l(t))&&c.push(Y`<div class="setting">
            <span class="setting-name">${Ge(i,"ctl_window")}</span>
            <span class="times">${e}<span class="arrow" aria-hidden="true">→</span>${t}</span>
          </div>`)}const p=(e,t,i)=>{if(!s(e))return;const a=this._time(t,i,r(e));l(a)&&c.push(Y`<div class="setting">
            <span class="setting-name">${i}</span><span class="times">${a}</span>
          </div>`)};p("late_end","late_end_time",Ge(i,"ctl_late_end")),p("sequence_start","sequence_start_time",Ge(i,"ctl_sequence_start")),s("max_lights")&&c.push(this._stepper("max_lights",Ge(i,"ctl_max_lights"),r("max_lights"))),s("min_lights")&&c.push(this._stepper("min_lights",Ge(i,"ctl_min_lights"),r("min_lights")));const h=s("stop_behavior")?this._entity("stop_behavior"):void 0;if(h){const e=Ge(i,"ctl_stop_behavior"),t=this._shown("stop_behavior",h.state),a=Array.isArray(h.attributes.options)?h.attributes.options:[t];c.push(Y`<div class="setting ${this._busy("stop_behavior")?"pending":""}">
          <span class="setting-name">${e}</span>
          <select
            data-key="stop_behavior"
            aria-label=${e}
            ?disabled=${r("stop_behavior")}
            @change=${t=>{const i=t.target.value;this._send("stop_behavior",i,"select","select_option",{option:i},e)}}
          >
            ${a.map(e=>Y`<option value=${e} ?selected=${e===t}>
                  ${Ye(i,`stop_${e}`,e)}
                </option>`)}
          </select>
        </div>`)}const u=[];s("dream_a_night")&&u.push(this._action("dream_night",Ge(i,"ctl_dream_a_night"))),s("test_walk")&&u.push(this._action("test_sequence",Ge(i,"ctl_test_walk"))),s("test_deterrence")&&u.push(this._action("test_deterrence",Ge(i,"ctl_test_deterrence"),()=>this._ask("deterrence")));const m=s("mode")&&a.modes.length&&!Te(this._config)?a.modes:[],g=d.filter(l),_=c.filter(l),v=u.filter(l);if(!(m.length||g.length||_.length||v.length))return null;const f=!o&&n.some(e=>ni.indexOf(e)>=0);return Y`<section class="block controls">
      <div class="label"><span>${Ge(i,"controls")}</span></div>
      ${m.length?Y`<div
            class="modes wide ${this._busy("mode")?"pending":""}"
            role="group"
            aria-label=${Ge(i,"mode")}
          >
            ${m.map(t=>Y`<button
                  type="button"
                  class="mode ${e.mode===t?"active":""}"
                  aria-pressed=${e.mode===t?"true":"false"}
                  @click=${()=>this._setMode(t)}
                >
                  ${st(i,t)}
                </button>`)}
          </div>`:X}
      ${g.length?Y`<div class="switches">${g}</div>`:X}
      ${_.length?Y`<div class="settings">${_}</div>`:X}
      ${v.length?Y`<div class="actions">${v}</div>`:X}
      ${f?Y`<p class="sub dim locked">${Ge(i,"read_only")}</p>`:X}
    </section>`}}si.properties={hass:{attribute:!1},_config:{state:!0},_luma:{state:!0},_failed:{state:!0},_tab:{state:!0},_pending:{state:!0},_toast:{state:!0},_confirm:{state:!0},_history:{state:!0},_now:{state:!0}},si.styles=ii;const oi=["auto","es","en"],ri={theme:"glass",language:"auto",hide_empty:!0,confirm_stop:!0,animations:!0},li=[["status","sensor"],["simulation","switch"],["mode","select"],["context","sensor"],["realism","sensor"],["model","sensor"],["learning_days","sensor"],["learning_active","binary_sensor"],["learning_lights","sensor"],["simulation_lights","sensor"],["tonight_plan","sensor"],["next_event","sensor"],["next_sequence","sensor"],["sequence_running","binary_sensor"],["last_deterrence","sensor"],["late_arrival","switch"],["sequences","switch"],["learning_paused","switch"],["delayed_start","switch"],["delayed_end","switch"],["keep_minimum","switch"],["start_time","time"],["end_time","time"],["late_end_time","time"],["sequence_start_time","time"],["max_lights","number"],["min_lights","number"],["dream_min_score","number"],["dream_min_days","number"],["stop_behavior","select"],["dream_night","button"],["test_sequence","button"],["test_deterrence","button"]],di={facade:J`<rect x="6" y="6" width="84" height="30" rx="6" class="sky"></rect>
    <path d="M34 34V22l14-9 14 9v12z" class="house"></path>
    <rect x="40" y="24" width="5" height="6" rx="1" class="lit"></rect>
    <rect x="51" y="24" width="5" height="6" rx="1" class="lit"></rect>
    <circle cx="78" cy="14" r="4" class="moon"></circle>
    <rect x="6" y="40" width="40" height="12" rx="4" class="box"></rect>
    <rect x="50" y="40" width="40" height="12" rx="4" class="box"></rect>
    <rect x="6" y="56" width="84" height="6" rx="3" class="bar"></rect>`,clock:J`<circle cx="48" cy="26" r="19" class="ringtrack"></circle>
    <path d="M32.500 15A19 19 0 0 1 60 11.300" class="arc"></path>
    <path d="M48 26V12" class="hand"></path>
    <rect x="6" y="50" width="26" height="12" rx="4" class="box"></rect>
    <rect x="35" y="50" width="26" height="12" rx="4" class="box"></rect>
    <rect x="64" y="50" width="26" height="12" rx="4" class="box"></rect>`,insight:J`<rect x="6" y="6" width="84" height="10" rx="5" class="box"></rect>
    <rect x="8" y="8" width="26" height="6" rx="3" class="lit"></rect>
    <circle cx="26" cy="40" r="13" class="ringtrack"></circle>
    <path d="M26 27a13 13 0 1 1-12.400 9" class="arc"></path>
    <rect x="48" y="26" width="42" height="12" rx="4" class="indigo"></rect>
    <rect x="48" y="42" width="42" height="12" rx="4" class="lilac"></rect>`,custom:J`<rect x="6" y="6" width="84" height="16" rx="5" class="dashed"></rect>
    <rect x="6" y="26" width="40" height="16" rx="5" class="dashed"></rect>
    <rect x="50" y="26" width="40" height="16" rx="5" class="dashed"></rect>
    <rect x="6" y="46" width="84" height="16" rx="5" class="dashed"></rect>
    <path d="M48 49v10M43 54h10" class="plus"></path>`};class ci extends me{constructor(){super(...arguments),this._config={},this._view="visual",this._adding=!1,this._drag=null,this._over=null,this._codeError=!1,this._asked=!1}setConfig(e){this._config={...e}}willUpdate(){var e;this.hass&&!this._asked&&(this._asked=!0,(e=this.hass,e.callWS({type:"luma_presence/entries"})).then(e=>this._entries=e).catch(()=>this._entries=[]))}get _lang(){return Ve(this.hass,this._config.language)}_emit(e){this._config=e,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:e},bubbles:!0,composed:!0}))}_set(e,t){const i={...this._config};""===t||null==t||t===ri[e]?delete i[e]:i[e]=t,this._emit(i)}_setEntity(e,t){const i={...this._config},a={...i.entities||{}};"string"==typeof t&&t.trim()?a[e]=t.trim():delete a[e],Object.keys(a).length?i.entities=a:delete i.entities,this._emit(i)}_sections(){return Me(this._config)}_pickPreset(e){const t={...this._config};"custom"===e?(t.sections=Ce(this._sections()),"stack"!==ze(this._config)?t.layout="tabs":delete t.layout,t.preset="custom"):(delete t.sections,delete t.layout,delete t.tabs,"facade"===e?delete t.preset:t.preset=e),this._emit(t)}_writeSections(e){const t={...this._config},i=ze(this._config);t.sections=Ce(e),t.preset="custom","tabs"===i?t.layout="tabs":delete t.layout,this._emit(t)}_setLayout(e){const t={...this._config},i=Ee(t);e===("custom"===i?"stack":ye[i].layout)?delete t.layout:t.layout=e,this._emit(t)}_setTab(e,t){const i={...this._config},a={...i.tabs||{}};t===we[e]?delete a[e]:a[e]=t,Object.keys(a).length?i.tabs=a:delete i.tabs,this._emit(i)}_change(e,t){const i=this._sections();i[e]={...i[e],...t},this._writeSections(i)}_move(e,t){const i=this._sections();if(t<0||t>=i.length||e===t)return;const[a]=i.splice(e,1);i.splice(t,0,a),this._writeSections(i),this.updateComplete.then(()=>{var i,a;const n=this.renderRoot.querySelectorAll(".row"),s=null===(i=n[t])||void 0===i?void 0:i.querySelector(t<e?".up":".down"),o=null===(a=n[t])||void 0===a?void 0:a.querySelector(t<e?".down":".up");s&&!s.disabled?s.focus():o&&o.focus()})}_remove(e){const t=this._sections();t.splice(e,1),this._writeSections(t)}_addable(){const e=this._sections(),t=[];for(const i of ve){const a=_e[i].find(t=>!e.some(e=>e.name===i&&e.variant===t));a&&t.push([i,a])}return t}_add(e,t){this._adding=!1,this._writeSections([...this._sections(),{name:e,variant:t,hidden:!1}])}_dragStart(e,t){if("mouse"!==e.pointerType||0===e.button){e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}this._drag=t,this._over=t}}_dragMove(e){if(null===this._drag)return;const t=Array.prototype.slice.call(this.renderRoot.querySelectorAll(".row"));let i=t.length-1;for(let a=0;a<t.length;a++)if(e.clientY<t[a].getBoundingClientRect().bottom){i=a;break}this._over=i}_dragEnd(){const e=this._drag,t=this._over;if(this._drag=null,this._over=null,null!==e&&null!==t&&e!==t){const i=this._sections(),[a]=i.splice(e,1);i.splice(t,0,a),this._writeSections(i)}}_controlsVariant(){const e=this._sections().find(e=>"controls"===e.name);return e?e.variant:"quick"}_toggleControl(e,t){const i=this._controlsVariant(),a=Pe(this._config,i),n=$e.filter(i=>i===e?t:a.indexOf(i)>=0),s="full"===i?$e:ke,o={...this._config};!function(e,t){return e.length===t.length&&e.every((e,i)=>e===t[i])}(n,s)?o.controls=n:delete o.controls,this._emit(o)}_entrySelector(){const e=this._lang,t=Ge(e,"ed_entry");if(customElements.get("ha-selector"))return Y`<ha-selector
        .hass=${this.hass}
        .selector=${{config_entry:{integration:"luma_presence"}}}
        .value=${this._config.entry_id}
        .label=${t}
        .required=${!1}
        @value-changed=${e=>{e.stopPropagation(),this._set("entry_id",e.detail.value)}}
      ></ha-selector>`;const i=this._entries||[];return Y`<label class="field">
      <span>${t}</span>
      <select
        data-key="entry_id"
        @change=${e=>this._set("entry_id",e.target.value)}
      >
        <option value="" ?selected=${!this._config.entry_id}>
          ${1===i.length?`${i[0].title} ${Ge(e,"ed_only_entry")}`:"—"}
        </option>
        ${i.map(e=>Y`<option value=${e.entry_id} ?selected=${e.entry_id===this._config.entry_id}>
              ${e.title}
            </option>`)}
      </select>
    </label>`}_select(e,t,i){var a;const n=this._lang,s=null!==(a=this._config[e])&&void 0!==a?a:ri[e];return Y`<label class="field">
      <span>${Ge(n,t)}</span>
      <select
        data-key=${e}
        @change=${t=>this._set(e,t.target.value)}
      >
        ${i.map(([e,t])=>Y`<option value=${e} ?selected=${s===e}>${Ge(n,t)}</option>`)}
      </select>
    </label>`}_switch(e,t){var i;const a=this._lang,n=!0===(null!==(i=this._config[e])&&void 0!==i?i:ri[e]),s=Ge(a,`ed_${e}`);return Y`<div class="option">
      <span class="option-text">
        <span>${s}</span>
        ${t?Y`<small>${Ge(a,t)}</small>`:X}
      </span>
      <button
        type="button"
        role="switch"
        class="toggle ${n?"on":""}"
        data-key=${e}
        aria-checked=${n?"true":"false"}
        aria-label=${s}
        @click=${()=>this._set(e,!n)}
      >
        <i></i>
      </button>
    </div>`}_entityField(e,t){const i=(this._config.entities||{})[e]||"";return customElements.get("ha-selector")?Y`<ha-selector
        .hass=${this.hass}
        .selector=${{entity:{domain:t}}}
        .value=${i||void 0}
        .label=${e}
        .required=${!1}
        @value-changed=${t=>{t.stopPropagation(),this._setEntity(e,t.detail.value)}}
      ></ha-selector>`:Y`<label class="field">
      <span>${e}</span>
      <input
        type="text"
        data-entity=${e}
        placeholder=${`${t}.…`}
        .value=${i}
        @change=${t=>this._setEntity(e,t.target.value)}
      />
    </label>`}_renderRow(e,t,i,a){const n=this._lang,s=Ge(n,`sec_${e.name}`),o=_e[e.name],r=this._drag===t,l=null!==this._drag&&this._over===t&&!r;return Y`<li
      class="row ${e.hidden?"off":""} ${r?"dragging":""} ${l?this._over>this._drag?"drop-after":"drop-before":""}"
      data-section=${e.name}
    >
      <span
        class="handle"
        role="img"
        aria-label=${Ge(n,"ed_drag",{name:s})}
        title=${Ge(n,"ed_drag",{name:s})}
        @pointerdown=${e=>this._dragStart(e,t)}
        @pointermove=${e=>this._dragMove(e)}
        @pointerup=${()=>this._dragEnd()}
        @pointercancel=${()=>{this._drag=null,this._over=null}}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 6h.010M15 6h.010M9 12h.010M15 12h.010M9 18h.010M15 18h.010"></path>
        </svg>
      </span>
      <span class="arrows">
        <button
          type="button"
          class="up"
          aria-label=${Ge(n,"ed_move_up",{name:s})}
          title=${Ge(n,"ed_move_up",{name:s})}
          ?disabled=${0===t}
          @click=${()=>this._move(t,t-1)}
        >
          ▲
        </button>
        <button
          type="button"
          class="down"
          aria-label=${Ge(n,"ed_move_down",{name:s})}
          title=${Ge(n,"ed_move_down",{name:s})}
          ?disabled=${t===i-1}
          @click=${()=>this._move(t,t+1)}
        >
          ▼
        </button>
      </span>
      <span class="row-main">
        <span class="row-name">${s}</span>
        ${o.length>1?Y`<span class="variants" role="group" aria-label=${s}>
              ${o.map(i=>Y`<button
                    type="button"
                    class="variant ${i===e.variant?"active":""}"
                    aria-pressed=${i===e.variant?"true":"false"}
                    @click=${()=>this._change(t,{variant:i})}
                  >
                    ${Ge(n,`var_${i}`)}
                  </button>`)}
            </span>`:X}
        ${a?Y`<select
              class="tab-select"
              aria-label=${Ge(n,"ed_tab",{name:s})}
              @change=${t=>this._setTab(e.name,t.target.value)}
            >
              ${be.map(t=>Y`<option
                    value=${t}
                    ?selected=${Le(this._config,e.name)===t}
                  >
                    ${Ge(n,`tab_${t}`)}
                  </option>`)}
            </select>`:X}
      </span>
      <button
        type="button"
        role="switch"
        class="onoff ${e.hidden?"":"on"}"
        aria-checked=${e.hidden?"false":"true"}
        aria-label=${Ge(n,"ed_show",{name:s})}
        @click=${()=>this._change(t,{hidden:!e.hidden})}
      >
        ${Ge(n,e.hidden?"off":"on")}
      </button>
      <button
        type="button"
        class="remove"
        aria-label=${Ge(n,"ed_remove",{name:s})}
        title=${Ge(n,"ed_remove",{name:s})}
        @click=${()=>this._remove(t)}
      >
        ×
      </button>
    </li>`}_renderControls(){if(!this._sections().some(e=>"controls"===e.name))return X;const e=this._lang,t=Pe(this._config,this._controlsVariant()),i=Te(this._config);return Y`<details class="group" open>
      <summary>${Ge(e,"ed_controls")}</summary>
      <p class="hint">${Ge(e,"ed_controls_hint")}</p>
      <div class="checks">
        ${$e.map(a=>Y`<label class="check">
              <input
                type="checkbox"
                data-control=${a}
                .checked=${t.indexOf(a)>=0}
                @change=${e=>this._toggleControl(a,e.target.checked)}
              />
              <span
                >${Ge(e,`ctl_${a}`)}${"mode"===a&&i?Y` <small class="note">${Ge(e,"ed_in_header")}</small>`:X}</span
              >
            </label>`)}
      </div>
      ${this._switch("confirm_stop")}
    </details>`}_renderCode(){const e=this._lang;return customElements.get("ha-yaml-editor")?Y`<p class="hint">${Ge(e,"ed_code_hint")}</p>
        <ha-yaml-editor
          .hass=${this.hass}
          .defaultValue=${this._config}
          @value-changed=${e=>{e.stopPropagation(),this._codeError=!1===e.detail.isValid;const t=e.detail.value;!1!==e.detail.isValid&&t&&"object"==typeof t&&this._emit(t)}}
        ></ha-yaml-editor>
        ${this._codeError?Y`<p class="hint error">${Ge(e,"ed_code_invalid")}</p>`:X}`:Y`<p class="hint">${Ge(e,"ed_code_hint")}</p>
      <textarea
        class="code"
        spellcheck="false"
        aria-label=${Ge(e,"ed_code")}
        .value=${JSON.stringify(this._config,null,2)}
        @change=${e=>{try{const t=JSON.parse(e.target.value);this._codeError=!1,t&&"object"==typeof t&&this._emit(t)}catch{this._codeError=!0}}}
      ></textarea>
      ${this._codeError?Y`<p class="hint error">${Ge(e,"ed_code_invalid")}</p>`:X}`}render(){if(!this.hass)return Y``;const e=this._lang,t=this._config,i=Ee(t),a=ze(t),n=this._sections(),s=this._addable();return Y`<div class="form">
      <div class="views" role="tablist">
        ${["visual","code"].map(t=>Y`<button
              type="button"
              role="tab"
              class="view ${this._view===t?"active":""}"
              aria-selected=${this._view===t?"true":"false"}
              data-view=${t}
              @click=${()=>this._view=t}
            >
              ${Ge(e,`ed_${t}`)}
            </button>`)}
      </div>
      ${"code"===this._view?this._renderCode():Y`${this._entrySelector()}
            <div class="group plain">
              <span class="legend">${Ge(e,"ed_start_from")}</span>
              <div class="presets" role="group" aria-label=${Ge(e,"ed_start_from")}>
                ${xe.map(t=>Y`<button
                      type="button"
                      class="preset ${i===t?"active":""}"
                      data-preset=${t}
                      aria-pressed=${i===t?"true":"false"}
                      @click=${()=>this._pickPreset(t)}
                    >
                      <svg viewBox="0 0 96 68" aria-hidden="true">${di[t]}</svg>
                      <b>${Ge(e,`ed_preset_${t}`)}</b>
                      <small>${Ge(e,`ed_preset_${t}_hint`)}</small>
                    </button>`)}
              </div>
            </div>
            <div class="group plain">
              <span class="legend">${Ge(e,"ed_layout")}</span>
              <div class="segments" role="group" aria-label=${Ge(e,"ed_layout")}>
                ${["stack","tabs"].map(t=>Y`<button
                      type="button"
                      class="segment ${a===t?"active":""}"
                      data-layout=${t}
                      aria-pressed=${a===t?"true":"false"}
                      @click=${()=>this._setLayout(t)}
                    >
                      <b>${Ge(e,`ed_layout_${t}`)}</b>
                      <small>${Ge(e,`ed_layout_${t}_hint`)}</small>
                    </button>`)}
              </div>
              ${this._switch("hide_empty","ed_hide_empty_hint")}
            </div>
            <div class="group plain">
              <span class="legend">${Ge(e,"ed_sections")}</span>
              <p class="hint">${Ge(e,"ed_sections_hint")}</p>
              <ol class="rows">
                ${n.map((e,t)=>this._renderRow(e,t,n.length,"tabs"===a))}
              </ol>
              <div class="adder">
                <button
                  type="button"
                  class="add"
                  aria-haspopup="true"
                  aria-expanded=${this._adding?"true":"false"}
                  ?disabled=${!s.length}
                  title=${s.length?"":Ge(e,"ed_add_none")}
                  @click=${()=>this._adding=!this._adding}
                >
                  + ${Ge(e,"ed_add")}
                </button>
                ${this._adding&&s.length?Y`<div class="menu" role="menu">
                      ${s.map(([t,i])=>Y`<button
                            type="button"
                            role="menuitem"
                            data-add=${t}
                            @click=${()=>this._add(t,i)}
                          >
                            ${Ge(e,`sec_${t}`)}
                            ${_e[t].length>1?Y`<small>${Ge(e,`var_${i}`)}</small>`:X}
                          </button>`)}
                    </div>`:X}
              </div>
            </div>
            ${this._renderControls()}
            <div class="group plain">
              <span class="legend">${Ge(e,"ed_appearance")}</span>
              <div class="pair">
                ${this._select("theme","ed_theme",[["glass","ed_theme_glass"],["auto","ed_theme_auto"]])}
                ${this._select("language","ed_language",oi.map(e=>[e,`ed_language_${e}`]))}
              </div>
              ${this._switch("animations","ed_animations_hint")}
            </div>
            <details
              class="group"
              ?open=${Boolean(t.entities&&Object.keys(t.entities).length)}
            >
              <summary>${Ge(e,"ed_entities")}</summary>
              <p class="hint">${Ge(e,"ed_entities_hint")}</p>
              <div class="entities">
                ${li.map(([e,t])=>this._entityField(e,t))}
              </div>
            </details>`}
    </div>`}}ci.properties={hass:{attribute:!1},_config:{state:!0},_entries:{state:!0},_view:{state:!0},_adding:{state:!0},_drag:{state:!0},_over:{state:!0},_codeError:{state:!0}},ci.styles=p`
    :host {
      --ed-amber: #f5b84a;
      --ed-on-amber: #1c1404;
      --ed-line: var(--divider-color, rgba(127, 127, 127, 0.4));
      --ed-fill: var(--input-fill-color, var(--secondary-background-color, rgba(127, 127, 127, 0.1)));
    }
    * {
      box-sizing: border-box;
    }
    .form {
      display: grid;
      gap: 16px;
      color: var(--primary-text-color);
      font-size: 14px;
    }
    button,
    select,
    input,
    textarea {
      font: inherit;
      color: inherit;
    }
    button {
      background: none;
      border: 0;
      padding: 0;
      margin: 0;
      cursor: pointer;
      text-align: inherit;
    }
    button:disabled {
      cursor: default;
      opacity: 0.4;
    }
    button:focus-visible,
    select:focus-visible,
    input:focus-visible,
    textarea:focus-visible,
    summary:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }
    small,
    .hint,
    .legend,
    .field > span {
      color: var(--secondary-text-color);
      font-size: 12px;
    }
    .hint {
      margin: 0;
    }
    .hint.error {
      color: var(--error-color, #db4437);
    }
    .views,
    .segments {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
      gap: 4px;
      padding: 4px;
      border-radius: 12px;
      background: var(--ed-fill);
    }
    .view,
    .segment {
      padding: 8px 10px;
      border-radius: 9px;
      text-align: center;
      font-weight: 600;
    }
    .segment b,
    .segment small {
      display: block;
    }
    .view.active,
    .segment.active,
    .variant.active,
    .onoff.on {
      color: var(--ed-on-amber);
      background: var(--ed-amber);
    }
    .segment.active small {
      color: var(--ed-on-amber);
    }
    .group {
      display: grid;
      gap: 10px;
      border: 1px solid var(--ed-line);
      border-radius: 12px;
      padding: 12px;
    }
    .legend {
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    .presets {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
    }
    @media (max-width: 520px) {
      .presets {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    .preset {
      display: block;
      padding: 8px;
      border-radius: 12px;
      border: 2px solid var(--ed-line);
      background: var(--ed-fill);
    }
    .preset.active {
      border-color: var(--ed-amber);
    }
    .preset svg {
      display: block;
      width: 100%;
      height: auto;
      margin-bottom: 6px;
      border-radius: 8px;
      background: #0d1729;
    }
    .preset b,
    .preset small {
      display: block;
    }
    .preset .sky {
      fill: #13233f;
    }
    .preset .house {
      fill: #22324f;
    }
    .preset .lit,
    .preset .moon {
      fill: #ffcc6b;
    }
    .preset .box {
      fill: #1d2d45;
    }
    .preset .bar {
      fill: #f5b84a;
      opacity: 0.5;
    }
    .preset .ringtrack {
      fill: none;
      stroke: #243249;
      stroke-width: 5;
    }
    .preset .arc {
      fill: none;
      stroke: #f5b84a;
      stroke-width: 5;
      stroke-linecap: round;
    }
    .preset .hand,
    .preset .plus {
      fill: none;
      stroke: #eef2f8;
      stroke-width: 2;
      stroke-linecap: round;
    }
    .preset .indigo {
      fill: #8b9cff;
      opacity: 0.6;
    }
    .preset .lilac {
      fill: #c084fc;
      opacity: 0.6;
    }
    .preset .dashed {
      fill: none;
      stroke: #93a0b6;
      stroke-width: 1.5;
      stroke-dasharray: 4 3;
    }
    .option {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 12px;
      min-height: 40px;
    }
    .option-text span,
    .option-text small {
      display: block;
    }
    .toggle {
      position: relative;
      width: 46px;
      height: 28px;
      border-radius: 999px;
      background: var(--ed-fill);
      border: 1px solid var(--ed-line);
    }
    .toggle i {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: var(--secondary-text-color, #888);
      transition: transform 0.15s;
    }
    .toggle.on {
      background: var(--ed-amber);
      border-color: var(--ed-amber);
    }
    .toggle.on i {
      transform: translateX(18px);
      background: #fff;
    }
    .rows {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 6px;
    }
    .row {
      display: grid;
      grid-template-columns: auto auto minmax(0, 1fr) auto auto;
      align-items: center;
      gap: 8px;
      padding: 8px;
      border-radius: 12px;
      background: var(--ed-fill);
      border: 1px solid transparent;
    }
    .row.off .row-main {
      opacity: 0.5;
    }
    .row.dragging {
      opacity: 0.5;
      border-color: var(--ed-amber);
    }
    .row.drop-before {
      box-shadow: 0 -3px 0 var(--ed-amber);
    }
    .row.drop-after {
      box-shadow: 0 3px 0 var(--ed-amber);
    }
    .handle {
      display: grid;
      place-items: center;
      width: 28px;
      height: 36px;
      cursor: grab;
      touch-action: none;
      color: var(--secondary-text-color);
    }
    .handle svg {
      width: 20px;
      height: 20px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.6;
      stroke-linecap: round;
    }
    .arrows {
      display: grid;
      gap: 2px;
    }
    .arrows button {
      width: 28px;
      height: 20px;
      border-radius: 6px;
      font-size: 10px;
      text-align: center;
      color: var(--secondary-text-color);
    }
    .row-main {
      display: grid;
      gap: 6px;
      min-width: 0;
    }
    .row-name {
      font-weight: 600;
    }
    .variants {
      display: flex;
      flex-wrap: wrap;
      margin: -3px;
    }
    .variant {
      margin: 3px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      border: 1px solid var(--ed-line);
    }
    .variant.active {
      border-color: var(--ed-amber);
    }
    .onoff {
      min-width: 46px;
      padding: 6px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      text-align: center;
      border: 1px solid var(--ed-line);
    }
    .onoff.on {
      border-color: var(--ed-amber);
    }
    .remove {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      font-size: 18px;
      line-height: 1;
      text-align: center;
      color: var(--secondary-text-color);
    }
    .adder {
      position: relative;
    }
    .add {
      padding: 8px 14px;
      border-radius: 999px;
      font-weight: 600;
      border: 1px dashed var(--ed-line);
    }
    .menu {
      display: grid;
      gap: 2px;
      margin-top: 6px;
      padding: 6px;
      border-radius: 12px;
      border: 1px solid var(--ed-line);
      background: var(--card-background-color, var(--ed-fill));
    }
    .menu button {
      padding: 8px 10px;
      border-radius: 8px;
    }
    .menu button:hover {
      background: var(--ed-fill);
    }
    .menu small {
      margin-left: 6px;
    }
    .field {
      display: grid;
      gap: 6px;
    }
    .pair {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    input[type="text"],
    select,
    textarea {
      font-size: 14px;
      color: var(--primary-text-color);
      background: var(--ed-fill);
      border: 1px solid var(--ed-line);
      border-radius: 8px;
      padding: 10px 12px;
      min-height: 42px;
      width: 100%;
    }
    .tab-select {
      min-height: 34px;
      padding: 4px 8px;
      max-width: 170px;
    }
    textarea.code {
      min-height: 280px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
      resize: vertical;
    }
    .checks {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 6px 12px;
    }
    .check {
      display: grid;
      grid-template-columns: auto 1fr;
      align-items: center;
      gap: 8px;
      min-height: 32px;
      cursor: pointer;
    }
    .check .note {
      display: block;
      font-size: 11px;
      color: var(--ed-muted);
    }
    .check input {
      width: 18px;
      height: 18px;
      accent-color: var(--ed-amber);
    }
    summary {
      cursor: pointer;
      font-weight: 600;
    }
    .entities {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
      gap: 12px;
    }
  `;const pi=[["luma-presence-card",si],["luma-presence-card-editor",ci]];for(const[e,t]of pi)customElements.get(e)||customElements.define(e,t);const hi=window;hi.customCards=hi.customCards||[];const ui={type:"luma-presence-card",name:"LumaPresence",description:Ge((document.documentElement.lang||navigator.language||"en").toLowerCase(),"picker"),preview:!0,documentationURL:"https://github.com/horizonteroot/ha-luma-presence#lovelace-card"};hi.customCards.some(e=>e.type===ui.type)||hi.customCards.push(ui);
