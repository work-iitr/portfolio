import {projects} from './catalog.mjs';

const main = document.querySelector('#main');
function element(tag, text, attributes = {}) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}
const source = 'https://github.com/work-iitr/portfolio';
const inquiry = source + '/issues/new?title=Project%20inquiry';
const link = (label, url, className) => element('a', label, {href:url, ...(className ? {class:className} : {})});
const heading = (tag, text) => element(tag,text);
const paragraph = (text, className='') => element('p',text,{class:className});
const block = (tag, className) => element(tag,undefined,{class:className});

function portfolio() {
  const hero = block('section','hero');
  hero.append(paragraph('Independent software portfolio','eyebrow'),
    heading('h1','Tools for everyday business.'),
    paragraph('Try ten interactive demos for quoting, sales reporting, scheduling, and the work that keeps a small business moving.','lede'),
    link('Explore the demos','#projects','button primary'));
  const section = block('section','section');
  section.id = 'projects';
  section.append(heading('h2','Projects'));
  const filters = block('div','filters');
  filters.setAttribute('aria-label','Filter projects');
  const grid = block('div','grid');
  for (const group of ['All', ...new Set(projects.map(project => project.group))]) {
    const button = element('button',group,{type:'button',class:'button','aria-pressed':String(group==='All')});
    button.addEventListener('click', () => {
      for (const sibling of filters.children) sibling.setAttribute('aria-pressed',String(sibling===button));
      for (const card of grid.children) card.hidden = group!=='All' && card.dataset.group!==group;
    });
    filters.append(button);
  }
  for (const project of projects) {
    const card = block('article','card');
    card.style.setProperty('--accent',project.color);
    card.dataset.group = project.group;
    card.append(element('small',project.group),heading('h3',project.name),paragraph(project.pitch),
      link('Open '+project.name,'?demo='+project.id,'button'));
    grid.append(card);
  }
  section.append(filters,grid);
  const contact = block('section','section');
  contact.append(heading('h2','Have a workflow in mind?'),
    paragraph('Share what you do today, where the manual work adds up, and what a first version needs to deliver. The inquiry link opens a public GitHub issue.','lede'),
    link('Start a GitHub inquiry',inquiry,'button primary'));
  main.append(hero,section,contact);
}

function download({headers, records}, name) {
  const cell = value => {
    let text = String(value);
    if (typeof value === 'string' && /^[\s]*[=+\-@\t\r\n]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"','""') + '"';
  };
  const csv = [headers,...records].map(row=>row.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  const anchor = element('a',undefined,{href:url,download:name+'.csv'});
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function demo(project) {
  document.title = project.name+' | work-iitr';
  const intro = block('section','demo-head');
  intro.append(link('All projects','./#projects'),paragraph(project.group,'eyebrow'),
    heading('h1',project.name),paragraph(project.pitch,'lede'));
  const layout = block('div','demo');
  const form = block('form','box');
  form.append(heading('h2','Inputs'),paragraph('Start with the sample data or enter your own. The demo processes it in this browser.','subtle'));
  for (const field of project.fields) {
    const label = element('label',field.label);
    const input = field.type==='textarea'
      ? element('textarea',undefined,{name:field.name,spellcheck:'false'})
      : element('input',undefined,{name:field.name,type:field.type,...(field.type==='number'?{step:'any'}:{})});
    input.defaultValue = field.value;
    label.append(input);
    form.append(label);
  }
  const controls = block('div','actions');
  controls.append(element('button','Run demo',{type:'submit',class:'button primary'}),
    element('button','Reset sample',{type:'reset',class:'button'}));
  form.append(controls);
  const output = block('section','box');
  const resultPanel = block('div','result');
  const status = paragraph('','subtle');
  status.setAttribute('role','status');
  output.append(heading('h2','Results'),status,resultPanel);
  function run() {
    resultPanel.replaceChildren();
    status.className = 'subtle';
    try {
      const result = project.run(Object.fromEntries(new FormData(form)));
      const metrics = block('dl','metrics');
      for (const [label,value] of result.metrics) {
        const metric = element('div');
        metric.append(element('dt',label),element('dd',value));
        metrics.append(metric);
      }
      const scroll = block('div','table-wrap');
      const table = element('table',undefined,{'aria-label':project.name+' results'});
      const head = table.createTHead().insertRow();
      for (const value of result.headers) head.append(element('th',value,{scope:'col'}));
      const body = table.createTBody();
      for (const record of result.records) {
        const row = body.insertRow();
        for (const value of record) row.append(element('td',value));
      }
      scroll.append(table);
      const exportButton = element('button','Download CSV',{type:'button',class:'button'});
      exportButton.addEventListener('click',()=>download(result.exportTable??result,project.id));
      status.textContent = result.records.length ? '' : 'No rows match these inputs.';
      resultPanel.append(metrics,scroll,exportButton);
    } catch (error) {
      status.className = 'error';
      status.textContent = error.message;
    }
  }
  form.addEventListener('submit',event=>{event.preventDefault();run();});
  form.addEventListener('reset',()=>queueMicrotask(run));
  layout.append(form,output);
  const offer = block('section','section');
  offer.append(heading('h2','Custom implementation'),
    paragraph('For '+project.client.toLowerCase()+'.','subtle'),paragraph(project.service,'lede'),
    link('Discuss this project',inquiry+'%20%E2%80%94%20'+encodeURIComponent(project.name),'button primary'));
  main.append(intro,layout,offer);
  run();
}

const id = new URLSearchParams(location.search).get('demo');
const project = projects.find(project=>project.id===id);
if (project) demo(project);
else portfolio();
