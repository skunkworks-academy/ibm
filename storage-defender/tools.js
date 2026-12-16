/* Local teaching models. No network calls, appliance access or persistent inputs. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const node = (tag, value) => {
    const el = document.createElement(tag);
    el.textContent = value;
    return el;
  };
  const choose = (text, selected, select) => {
    const button = node('button', text);
    button.type = 'button';
    button.setAttribute('aria-pressed',String(selected));
    button.addEventListener('click',select);
    return button;
  };
  const status = (id, message, good) => {
    const el = byId(id);
    el.classList.toggle('passed',good);
    el.textContent = message;
  };

  function calculator(form) {
    const k = byId('ec-k'), m = byId('ec-m'), size = byId('ec-size');
    const stripe = byId('ec-blocks');
    const gone = new Set();
    const format = new Intl.NumberFormat('en-ZA',{maximumFractionDigits:5});
    const tib = n => format.format(n)+' TiB';
    const percent = n => (n*100).toFixed(2).replace(/\.00$/,'')+'%';
    function assess() {
      const remaining = k.valueAsNumber + m.valueAsNumber - gone.size;
      const spare = remaining - k.valueAsNumber;
      const text = spare < 0 ? 'Unrecoverable. Short by '+(-spare)+' fragment(s).' :
        (gone.size ? 'Recoverable. ' : 'Intact. ') + 'Additional losses tolerated: '+spare+'.';
      status('ec-result',remaining+' available · '+gone.size+' missing · '+text,spare >= 0);
    }
    function calculate() {
      const bad = [k,m,size].find(field => !field.validity.valid);
      byId('ec-data').hidden = Boolean(bad);
      byId('ec-error').hidden = !bad;
      if (bad) {
        byId('ec-error').textContent = 'Use whole values for k (2–16) and m (1–6) and a payload of 0.01–1 000 000 TiB with up to two decimals.';
        return;
      }
      const data = k.valueAsNumber, parity = m.valueAsNumber, total = data+parity;
      const amount = size.valueAsNumber, fragment = amount/data;
      byId('ec-count').textContent = total;
      byId('ec-raw').textContent = tib(fragment*total);
      byId('ec-eff').textContent = percent(data/total);
      byId('ec-over').textContent = percent(parity/data);
      byId('ec-work').textContent = data+' data + '+parity+' parity. Each fragment represents '+tib(fragment)+'. Parity uses '+tib(fragment*parity)+'.';
      const layout = data+'-'+parity;
      if (stripe.dataset.layout !== layout) {
        stripe.dataset.layout = layout;
        stripe.replaceChildren();
        gone.clear();
        for (let i=0; i<total; i++) {
          const isData = i < data;
          const label = (isData ? 'D' : 'P') + (isData ? i+1 : i-data+1);
          const button = choose(label,false,()=>{
            if (gone.has(i)) gone.delete(i);
            else gone.add(i);
            button.setAttribute('aria-pressed',String(gone.has(i)));
            button.textContent = gone.has(i) ? label+' ×' : label;
            assess();
          });
          button.dataset.label = label;
          button.className = isData ? 'data-cell' : 'parity-cell';
          button.setAttribute('aria-label',label+' missing');
          stripe.append(button);
        }
      }
      assess();
    }
    function restore() {
      gone.clear();
      for (const button of stripe.children) {
        button.setAttribute('aria-pressed','false');
        button.textContent = button.dataset.label;
      }
      calculate();
    }
    form.querySelectorAll('[data-ec]').forEach(button=>button.addEventListener('click',()=>{
      [k.value,m.value] = button.dataset.ec.split(',');
      restore();
    }));
    byId('ec-restore').addEventListener('click',restore);
    form.addEventListener('input',calculate);
    byId('ec-reset').addEventListener('click',()=>{form.reset();restore();});
    form.addEventListener('submit',e=>{e.preventDefault();calculate();});
    calculate();
  }

  function lab() {
    const examples = [
      {label:'Operations',crypt:'On',dedupe:'Inline',compress:'On',views:[
        {label:'dispatch',protocol:'SMB',team:'Dispatch',lock:'0'},
        {label:'delivery-proof',protocol:'NFS',team:'Audit',lock:'30'}]},
      {label:'Archive',crypt:'On',dedupe:'Off',compress:'Off',views:[
        {label:'signed-receipts',protocol:'SMB',team:'Finance',lock:'7'}]}
    ];
    let domains, domain, view;
    const form = byId('access');
    function paint(focus) {
      byId('domains').replaceChildren(...domains.map(d=>
        choose(d.label+' · '+d.views.length+' view'+(d.views.length===1?'':'s'),d===domain,()=>{
          domain=d; view=d.views[0]; paint('domains');
        })));
      const settings = [['Domain',domain.label],['Encryption',domain.crypt],['Deduplication',domain.dedupe],['Compression',domain.compress]];
      byId('domain-settings').replaceChildren(...settings.map(([label,value])=>{
        const item = node('div','');
        item.append(node('dt',label),node('dd',value));
        return item;
      }));
      byId('views').replaceChildren(...domain.views.map(v=>
        choose(v.label+' · '+v.protocol,view===v,()=>{ view=v; paint('views'); })));
      byId('view-parent').textContent = 'Target domain: '+domain.label+'. Inherits the storage settings above.';
      byId('access-result').textContent = '';
      byId('storage-status').textContent = '';
      form.hidden = !view;
      const box = byId('view-detail');
      if (view) {
        const location = view.protocol === 'SMB' ? '\\\\depot-jhb-01\\'+view.label : 'depot-jhb-01:/'+view.label;
        box.replaceChildren(node('strong',domain.label+' / '+view.label),node('code',location),
          node('p','Allowed group: '+view.team+' · File lock: '+(+view.lock ? view.lock+' days' : 'Off')+'.'));
      } else {
        box.textContent = 'This domain has no views. Add a view to test access.';
      }
      if (focus) byId(focus).querySelector('[aria-pressed="true"]').focus();
    }
    function reset() {
      domains=structuredClone(examples);
      domain=domains[0];view=domain.views[0];
      for (const f of [form,byId('domain-form'),byId('view-form')]) f.reset();
      byId('make-domain').open=byId('make-view').open=false;
      paint();
    }
    function notice(message,ok) {
      status('storage-status',message,ok);
      byId('storage-status').focus();
    }
    for (const id of ['domain-form','view-form']) {
      byId(id).addEventListener('submit',event=>{
        event.preventDefault();
        const item=Object.fromEntries(new FormData(event.currentTarget));
        const creatingDomain=id==='domain-form';
        const existing=creatingDomain ? domains : domains.flatMap(d=>d.views);
        if (!/^[a-z0-9][a-z0-9-]{0,23}$/i.test(item.label))
          return notice('Begin with a letter or digit. Use only letters, digits and hyphens in this example.',false);
        if (existing.some(d=>d.label.toLowerCase()===item.label.toLowerCase()))
          return notice('Name already used. Choose a unique name for the simulation.',false);
        if (creatingDomain) {
          domain={...item,views:[]};domains.push(domain);view=undefined;
        } else {
          view=item;domain.views.push(view);
        }
        event.currentTarget.closest('details').open=false;
        paint();
        notice(creatingDomain ? 'Created '+domain.label+'. Add a view to continue.' : 'Created '+view.label+' in '+domain.label+'. Try a file operation.',true);
      });
    }
    form.addEventListener('input',()=>{byId('access-result').textContent='';});
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const {team,age,action}=Object.fromEntries(new FormData(form));
      if (!view) return;
      const who = team+' · '+action+' · '+view.label+' · ';
      if (team!==view.team) return status('access-result',who+'Denied. Only the '+view.team+' group is authorised in this example.',false);
      if (action!=='Read' && Number(age)<Number(view.lock))
        return status('access-result',who+'Blocked. This file stays locked until day '+view.lock+'. Authorised reads remain available.',false);
      status('access-result',who+'Allowed by the simulated group and file rules. No file was changed.',true);
    });
    byId('storage-reset').addEventListener('click',()=>{
      reset();
      notice('Restored the two original domains and their three example views.',true);
    });
    reset();
  }

  function guide(select) {
    const paths = {
      ibm:['Start with IBM Support','For an IBM-entitled cluster, open an IBM case under the affected product. For an installation issue, IBM coordinates with Cohesity if necessary. If your agreement names a first-line partner, start there.'],
      cohesity:['Use your Cohesity entitlement','For a separately licensed Cohesity product covered by an active direct agreement, use the Cohesity Support Portal. Integration with Defender does not transfer your support agreement.'],
      plugin:['Identify the failing component','For a third-party plug-in defect or usage question, contact its developer. If evidence points to the Defender API or cluster, open an IBM case and cross-reference the vendor case.'],
      unsure:['Check the support agreement first','Find the product on the order or entitlement record and confirm the contracted first contact with your service owner. Do not infer ownership from the console branding.']
    };
    function display() {
      const [title,body] = paths[select.value];
      byId('support-answer').replaceChildren(node('strong',title),node('p',body));
    }
    select.addEventListener('change',display);
    display();
  }
  if (byId('ec')) calculator(byId('ec'));
  if (byId('domain-lab')) lab();
  if (byId('support-case')) guide(byId('support-case'));
})();
