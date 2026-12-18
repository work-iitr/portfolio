const number = (value, name, min = 0, max = 1e12) => {
  if (!String(value ?? '').trim()) throw Error(name + ' is required.');
  const result = Number(value);
  if (!Number.isFinite(result) || result < min || result > max) throw Error(name + ' must be between ' + min + ' and ' + max + '.');
  return result;
};
const money = value => new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR'}).format(value);
const count = value => new Intl.NumberFormat('en-IN').format(value);
const lines = value => String(value ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
const rows = (value, columns) => {
  const entries = lines(value);
  if (!entries.length) throw Error('Enter at least one row.');
  return entries.map((entry, index) => {
    const values = entry.split('|').map(value => value.trim());
    if (values.length !== columns || values.some(value => !value)) throw Error('Check the format of row ' + (index + 1) + '.');
    return values;
  });
};
const table = (headers, records) => ({headers, records});
const field = (name, label, value, type = 'number') => ({name, label, value, type});
export const projects = [
  {
    id:'scopequote', name:'ScopeQuote', group:'Finance', color:'#c6f06a',
    pitch:'Turn a project brief into an itemized estimate.', client:'Freelancers and small agencies',
    service:'Build a branded quote tool with an editable service catalog and approval workflow.',
    fields:[field('items','Service | quantity | unit rate (₹)','Discovery | 1 | 6000\nDesign | 3 | 4500\nBuild | 12 | 1600','textarea'),field('discount','Discount (%)',5),field('tax','Tax rate (%)',18)],
    run(input) {
      const items = rows(input.items,3).map(([name,qty,rate]) => [name,number(qty,'Quantity',1),number(rate,'Rate')]);
      const subtotal = items.reduce((sum,[,qty,rate]) => sum + qty * rate,0);
      const discount = subtotal * number(input.discount,'Discount',0,100) / 100;
      const tax = (subtotal - discount) * number(input.tax,'Tax',0,100) / 100;
      return {metrics:[['Subtotal',money(subtotal)],['Discount',money(discount)],['Tax',money(tax)],['Estimate total',money(subtotal-discount+tax)]], ...table(['Service','Units','Rate','Amount'],items.map(([name,qty,rate]) => [name,qty,money(rate),money(qty*rate)]))};
    }
  },
  {
    id:'break-even', name:'Break-even Lab', group:'Finance', color:'#ffd2a5',
    pitch:'See how price and operating costs affect the sales target.', client:'Shop owners and product founders',
    service:'Build a scenario calculator tailored to a catalog, location, or subscription model.',
    fields:[field('fixed','Fixed costs per month (₹)',45000),field('price','Sale price per unit (₹)',850),field('cost','Variable cost per unit (₹)',320),field('forecast','Expected units sold',125)],
    run(input) {
      const fixed=number(input.fixed,'Fixed costs'), price=number(input.price,'Price'), cost=number(input.cost,'Variable cost'), forecast=number(input.forecast,'Expected units');
      const margin=price-cost;
      return {metrics:[['Unit contribution',money(margin)],['Break-even units',margin>0?count(Math.ceil(fixed/margin)):'Unreachable at this margin'],['Forecast profit',money(forecast*margin-fixed)]],...table(['Scenario','Units','Revenue','Profit'],[.75,1,1.25].map(factor=>{const units=Math.round(forecast*factor);return [Math.round(factor*100)+'% of forecast',units,money(units*price),money(units*margin-fixed)];}))};
    }
  },
  {
    id:'stockroom', name:'Stockroom', group:'Operations', color:'#c8e7fd',
    pitch:'Turn current inventory into a purchasing shortlist.', client:'Independent retailers and stock managers',
    service:'Connect inventory imports and add supplier-specific reorder reports.',
    fields:[field('items','SKU | on hand | daily sales | lead days | safety stock','PAPER-A4 | 120 | 14 | 10 | 30\nINK-BK | 34 | 3 | 5 | 10\nLABEL-S | 12 | 5 | 7 | 15','textarea')],
    run(input) {
      const items=rows(input.items,5).map(([sku,onHand,sales,lead,safety])=>{
        const available=number(onHand,'On hand');
        const threshold=Math.ceil(number(sales,'Daily sales')*number(lead,'Lead days')+number(safety,'Safety stock'));
        return [sku,available,threshold,Math.max(0,threshold-available)];
      }).sort((a,b)=>b[3]-a[3]);
      return {metrics:[['SKUs tracked',items.length],['Below reorder point',items.filter(item=>item[3]>0).length],['Units to cover shortfalls',items.reduce((sum,item)=>sum+item[3],0)]],...table(['SKU','On hand','Reorder point','Shortfall'],items)};
    }
  },
  {
    id:'pipeline', name:'Pipeline Brief', group:'Sales', color:'#e1d3ff',
    pitch:'Forecast open opportunities and flag deals that need a follow-up.', client:'Small sales teams and independent consultants',
    service:'Automate a weekly pipeline summary using CRM exports and team-defined follow-up rules.',
    fields:[field('deals','Deal | value (₹) | win probability (%) | days since contact','Website refresh | 95000 | 65 | 12\nReporting retainer | 48000 | 80 | 4\nOrder dashboard | 120000 | 30 | 18','textarea'),field('limit','Follow-up after days',10)],
    run(input) {
      const limit=number(input.limit,'Follow-up threshold');
      const deals=rows(input.deals,4).map(([name,amount,probability,days])=>{
        const value=number(amount,'Deal value'), chance=number(probability,'Probability',0,100), age=number(days,'Days since contact');
        return {name,value,chance,age,weighted:value*chance/100};
      }).sort((a,b)=>b.weighted-a.weighted);
      return {metrics:[['Open pipeline',money(deals.reduce((total,deal)=>total+deal.value,0))],['Weighted forecast',money(deals.reduce((total,deal)=>total+deal.weighted,0))],['Follow-ups due',deals.filter(deal=>deal.age>=limit).length]], ...table(['Deal','Probability','Weighted value','Next action'],deals.map(deal=>[deal.name,deal.chance+'%',money(deal.weighted),deal.age>=limit?'Follow up':'Monitor']))};
    }
  },
  {
    id:'campaign-brief', name:'Campaign Brief', group:'Sales', color:'#ffc8d3',
    pitch:'Compare acquisition cost and return across ad channels.', client:'Marketing teams and direct-to-consumer brands',
    service:'Build a recurring channel report from campaign exports with client-defined KPI targets.',
    fields:[field('channels','Channel | spend (₹) | conversions | attributed revenue (₹)','Search | 15000 | 42 | 65000\nSocial | 20000 | 35 | 47000\nNewsletter | 4000 | 18 | 26000','textarea')],
    run(input) {
      const channels=rows(input.channels,4).map(([name,spend,conversions,revenue])=>[name,number(spend,'Spend'),number(conversions,'Conversions'),number(revenue,'Revenue')]);
      const totals=channels.reduce(([cost,sales,revenue],[,s,c,r])=>[cost+s,sales+c,revenue+r],[0,0,0]);
      const ratio=(revenue,spend)=>spend?(revenue/spend).toFixed(2)+'×':'—';
      return {metrics:[['Total spend',money(totals[0])],['Cost per conversion',totals[1]?money(totals[0]/totals[1]):'—'],['Return on ad spend',ratio(totals[2],totals[0])]],...table(['Channel','Spend','Conversions','Cost per conversion','Return'],channels.map(([name,s,c,r])=>[name,money(s),c,c?money(s/c):'—',ratio(r,s)]))};
    }
  },
  {
    id:'slotplanner', name:'SlotPlanner', group:'Operations', color:'#bcead6',
    pitch:'Generate appointment slots around existing bookings.', client:'Tutors, studios, and service businesses',
    service:'Create a booking calendar with staff schedules, buffers, and reminders.',
    fields:[field('start','Opening time','09:00','time'),field('end','Closing time','16:00','time'),field('duration','Appointment minutes',45),field('buffer','Gap between appointments (minutes)',15),field('busy','Booked start | booked end','10:15 | 11:15\n13:00 | 14:00','textarea')],
    run(input) {
      const minutes=value=>{
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw Error('Use HH:MM in 24-hour format.');
        const [h,m]=value.split(':').map(Number);
        return h*60+m;
      };
      const clock=value=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
      const start=minutes(input.start),end=minutes(input.end),duration=number(input.duration,'Duration',1,1440),gap=number(input.buffer,'Gap',0,1440);
      if(end<=start || !Number.isInteger(duration) || !Number.isInteger(gap)) throw Error('Use whole minutes and a closing time after opening.');
      const busy=lines(input.busy).length?rows(input.busy,2).map(([from,to])=>{
        const begin=minutes(from), finish=minutes(to);
        if(finish<=begin) throw Error('Each booking must end after it starts.');
        return [begin,finish];
      }).sort((a,b)=>a[0]-b[0]):[];
      const slots=[];
      for(let from=start;from+duration<=end;){
        const collision=busy.find(([a,b])=>from<b+gap&&from+duration+gap>a);
        if(collision){from=collision[1]+gap;continue;}
        slots.push([clock(from),clock(from+duration)]);
        from+=duration+gap;
      }
      return {metrics:[['Available appointments',slots.length],['Bookable minutes',slots.length*duration]],...table(['Start','End'],slots)};
    }
  },
  {
    id:'support-board', name:'Support Board', group:'Operations', color:'#ffdca0',
    pitch:'Sort incoming support tickets by urgency and time waiting.', client:'Support and operations leads',
    service:'Build a triage dashboard with service targets and ticket system integration.',
    fields:[field('tickets','Ticket | priority (urgent/high/normal/low) | hours open','Cannot access account | urgent | 3\nInvoice address change | low | 33\nProduct export missing | high | 15\nUpdate request | normal | 7','textarea'),field('target','Normal priority response target (hours)',24)],
    run(input) {
      const target=number(input.target,'Response target',1);
      const priority={urgent:.125,high:.5,normal:1,low:2};
      const tickets=rows(input.tickets,3).map(([name,level,hours])=>{
        level=level.toLowerCase();
        if(!Object.hasOwn(priority,level)) throw Error('Unknown priority for '+name+'.');
        const age=number(hours,'Hours open'), due=target*priority[level];
        return {name,level,age,due,ratio:age/due};
      }).sort((a,b)=>b.ratio-a.ratio);
      return {metrics:[['Open tickets',tickets.length],['At or over target',tickets.filter(ticket=>ticket.ratio>=1).length]],...table(['Ticket','Priority','Hours open','Target hours','Status'],tickets.map(ticket=>[ticket.name,ticket.level,ticket.age,ticket.due,ticket.ratio>=1?'Respond now':'Within target']))};
    }
  },
  {
    id:'capacity-map', name:'Capacity Map', group:'Operations', color:'#bfd3ff',
    pitch:'Spot overloaded teammates before you commit to a deadline.', client:'Project managers and agencies',
    service:'Build a team utilization report with weekly planning, role filters, and project imports.',
    fields:[field('team','Person | weekly capacity | booked hours','Asha | 30 | 26\nDev | 35 | 43\nMeera | 28 | 18\nIshan | 20 | 22','textarea')],
    run(input) {
      const people=rows(input.team,3).map(([name,capacity,booked])=>{
        const available=number(capacity,'Capacity'), hours=number(booked,'Booked hours');
        return [name,available,hours,available-hours];
      }).sort((a,b)=>a[3]-b[3]);
      return {metrics:[['People over capacity',people.filter(person=>person[3]<0).length],['Unallocated hours',people.reduce((sum,person)=>sum+Math.max(0,person[3]),0)],['Hours to redistribute',people.reduce((sum,person)=>sum+Math.max(0,-person[3]),0)]],...table(['Person','Capacity','Booked','Hours remaining'],people)};
    }
  },
  {
    id:'feedback-radar', name:'Feedback Radar', group:'Analytics', color:'#d9efb7',
    pitch:'Summarize survey ratings and find categories with low scores.', client:'Product teams and service owners',
    service:'Build a recurring survey dashboard with segment filters and exportable summaries.',
    fields:[field('responses','Category | rating (1–5) | comment','Checkout | 2 | Address form is confusing\nSupport | 5 | Fast response\nCheckout | 3 | Payment options were hard to find\nDelivery | 4 | Arrived on time\nSupport | 4 | Helpful instructions','textarea')],
    run(input) {
      const categories=new Map();
      const responses=rows(input.responses,3).map(([category,rating,comment])=>{
        const score=number(rating,'Rating',1,5);
        if(!Number.isInteger(score)) throw Error('Use whole-number ratings from 1 to 5.');
        const current=categories.get(category)||{sum:0,count:0};
        current.sum+=score;
        current.count++;
        categories.set(category,current);
        return [category,score,comment];
      });
      const ranked=[...categories].sort((a,b)=>a[1].sum/a[1].count-b[1].sum/b[1].count);
      return {metrics:[['Responses',responses.length],['Average rating',(responses.reduce((sum,row)=>sum+row[1],0)/responses.length).toFixed(2)+' / 5'],['Lowest-rated category',ranked[0][0]]],...table(['Category','Responses','Average rating','Example comment'],ranked.map(([category,values])=>[category,values.count,(values.sum/values.count).toFixed(2),(responses.find(row=>row[0]===category&&row[1]<=3)||responses.find(row=>row[0]===category))[2]]))};
    }
  },
  {
    id:'catalog-cleaner', name:'Catalog Cleaner', group:'Analytics', color:'#f4c4f7',
    pitch:'Normalize product listings and surface duplicates before import.', client:'E-commerce operators and marketplace sellers',
    service:'Build a catalog migration tool with field mapping, validation, and exception reports.',
    fields:[field('products','SKU | product name | price (₹)',' ab-01 | Travel Mug | 599\nAB-01 | Travel Mug v2 | 649\n hg 23 | Desk Lamp | 1299\nPT-10 | Cotton Tote | 399','textarea')],
    run(input) {
      const seen=new Set();
      const catalog=rows(input.products,3).map(([sku,name,price],index)=>{
        const normalized=sku.toUpperCase().replace(/\s+/g,'-');
        const duplicate=seen.has(normalized);
        seen.add(normalized);
        return [index+1,normalized,name.replace(/\s+/g,' '),number(price,'Price').toFixed(2),duplicate?'Duplicate':'Ready'];
      });
      const clean=catalog.filter(row=>row[4]==='Ready').map(row=>row.slice(1,4));
      return {metrics:[['Rows received',catalog.length],['Unique SKUs',clean.length],['Duplicates flagged',catalog.length-clean.length]],...table(['Input row','SKU','Product','Price (INR)','Status'],catalog),exportTable:table(['SKU','Product','Price (INR)'],clean)};
    }
  }
];
