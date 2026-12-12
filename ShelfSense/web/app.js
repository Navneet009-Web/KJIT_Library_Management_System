/* Shelf Sense - browser version of the Java servlet flow.
   Roles: Librarian (issues/returns books, removes old books) and Student (views books and own loans). */
const $ = id => document.getElementById(id);
const store = { get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}, set:(k,v)=>localStorage.setItem(k,JSON.stringify(v)) };
const esc = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const MAX_BOOKS = 3;
const FINE_PER_DAY = 10;   // rupees per day for each overdue book
let books = [], users = [], loans = [];

/* ---------- Dates ---------- */
const DAY = 864e5;
const offset = () => +(store.get('ss_offset') || 0);
const pad = n => String(n).padStart(2,'0');
const toISO = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse = s => { const [y,m,d] = s.split('-'); return new Date(y, m-1, d); };
const today = () => { const d = new Date(); d.setHours(0,0,0,0); return new Date(d.getTime() + offset()*DAY); };
const diff = (a,b) => Math.round((a-b)/DAY);
const fmt = s => parse(s).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});

/* ---------- Phase 1/3: validation + custom exception ---------- */
class InvalidInputError extends Error {}
function validate(u, p) {
  u = (u||'').trim();
  if (!u || !p) throw new InvalidInputError('Username and password cannot be empty.');
  if (!/^[A-Za-z][A-Za-z0-9_]{3,14}$/.test(u)) throw new InvalidInputError('Username: 4-15 letters/digits/_, starting with a letter.');
  if (!/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{6,}$/.test(p)) throw new InvalidInputError('Password: min 6 chars with upper, lower and a digit.');
}

/* ---------- Session (HttpSession equivalent) ---------- */
const session = { start:u=>sessionStorage.setItem('user',u), user:()=>sessionStorage.getItem('user'), end:()=>sessionStorage.removeItem('user') };
const me = () => users.find(u => u.username === session.user());
const isLib = () => me() && me().role === 'Librarian';
const saveAll = () => { store.set('books_v2',books); store.set('users_v3',users); store.set('loans_v1',loans); };

async function init() {
  books = store.get('books_v2') || await (await fetch('data/books.json')).json();
  users = store.get('users_v3') || await (await fetch('data/users.json')).json();
  loans = store.get('loans_v1') || [];
  saveAll(); route();
}

/* ---------- Loans: days issued, overdue status and fine ---------- */
const active = () => loans.filter(l => !l.returnedOn);
const availableOf = b => b.copies - active().filter(l => l.bookId === b.id).length;
const bookOf = id => books.find(b => b.id === id);
function loanInfo(l) {
  const end = l.returnedOn ? parse(l.returnedOn) : today();
  const days = diff(end, parse(l.issuedOn));
  const left = diff(parse(l.dueOn), today());
  let status = 'Returned', cls = 'ok', fine = 0;
  if (!l.returnedOn) {
    if (left < 0) { status = `Overdue by ${-left} day${-left>1?'s':''}`; cls = 'bad'; fine = -left * FINE_PER_DAY; }
    else if (left === 0) { status = 'Due today'; cls = 'warn'; }
    else { status = `${left} day${left>1?'s':''} left`; cls = left <= 3 ? 'warn' : 'ok'; }
  } else {
    const late = diff(parse(l.returnedOn), parse(l.dueOn));   // days returned after the due date
    if (late > 0) { status = `Returned ${late} day${late>1?'s':''} late`; cls = 'warn'; fine = late * FINE_PER_DAY; }
  }
  return { days, status, cls, fine };
}

/* ---------- Phase 4: restrict dashboard without login + role check ---------- */
function route() {
  const logged = !!me();
  $('authView').hidden = logged; $('dash').hidden = !logged; $('nav').hidden = !logged;
  if (logged) { $('who').textContent = `${me().username} (${me().role})`; render(); }
}
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2800)}
$('tLogin').onclick = () => tab(true); $('tReg').onclick = () => tab(false);
function tab(login){ $('loginForm').hidden=!login; $('regForm').hidden=login; $('tLogin').classList.toggle('on',login); $('tReg').classList.toggle('on',!login); }
const flag = (ids,bad) => ids.forEach(i => $(i).classList.toggle('bad',bad));

/* ---------- Register (students only) ---------- */
$('regForm').onsubmit = e => {
  e.preventDefault(); const m=$('rm'); m.className='msg'; flag(['ru','rp','rc'],false);
  try {
    const u=$('ru').value.trim(), p=$('rp').value;
    validate(u,p);
    if (p !== $('rc').value) throw new InvalidInputError('Passwords do not match.');
    if (users.some(x=>x.username.toLowerCase()===u.toLowerCase())) throw new InvalidInputError('Username already exists.');
    users.push({username:u,password:p,role:$('rr').value}); saveAll();
    m.textContent='Account created. You can log in now.'; m.className='msg ok';
    $('regForm').reset(); setTimeout(()=>tab(true),900);
  } catch(err){ if(!(err instanceof InvalidInputError)) throw err; m.textContent=err.message; flag(['ru','rp','rc'],true); }
};

/* ---------- Login / Logout ---------- */
$('loginForm').onsubmit = e => {
  e.preventDefault(); const m=$('lm'); m.className='msg'; flag(['lu','lp'],false);
  const u=$('lu').value.trim(), p=$('lp').value;
  if(!u||!p){ m.textContent='Username and password cannot be empty.'; flag(['lu','lp'],true); return; }
  const found = users.find(x=>x.username===u && x.password===p);
  if(!found){ m.textContent='Invalid username or password.'; flag(['lu','lp'],true); return; }
  session.start(found.username); $('loginForm').reset(); route();
};
$('logout').onclick = () => { session.end(); route(); tab(true); toast('Logged out'); };

/* ---------- Book cover: real photo if present, else a drawn front cover ---------- */
function cover(b) {
  let h = 0; for (const c of b.subject) h = (h*31 + c.charCodeAt(0)) % 360;
  const style = h % 3, acc = `hsl(${(h+45)%360},90%,68%)`;
  const max = b.title.length > 38 ? 15 : 13, lines = []; let cur = '';
  b.title.split(' ').forEach(w => { if ((cur+' '+w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur+' '+w).trim(); });
  lines.push(cur);
  const L = lines.slice(0,6), fs = L.length <= 3 ? 34 : L.length <= 4 ? 29 : 24, lh = fs + 8;
  const title = L.map((l,i)=>`<text x="40" y="${150+i*lh}" font-family="Georgia,serif" font-size="${fs}" font-weight="bold" fill="#fff">${esc(l)}</text>`).join('');
  const ty = 150 + L.length*lh;
  let pat = '';
  if (style === 0) for (let i=0;i<6;i++) pat += `<circle cx="${250-i*8}" cy="${40+i*6}" r="${70-i*10}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="2"/>`;
  else if (style === 1) for (let i=0;i<14;i++) pat += `<line x1="${i*30-60}" y1="0" x2="${i*30+80}" y2="120" stroke="#fff" stroke-opacity=".12" stroke-width="3"/>`;
  else for (let x=0;x<8;x++) for (let y=0;y<4;y++) pat += `<rect x="${60+x*30}" y="${14+y*26}" width="20" height="16" rx="3" fill="#fff" fill-opacity="${(x+y)%2?.05:.14}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420" viewBox="0 0 300 420">
   <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},60%,34%)"/><stop offset="1" stop-color="hsl(${h},65%,17%)"/></linearGradient></defs>
   <rect width="300" height="420" fill="url(#g)"/>${pat}
   <rect width="24" height="420" fill="#000" fill-opacity=".3"/><rect x="24" width="3" height="420" fill="#fff" fill-opacity=".18"/>
   <rect x="40" y="26" width="220" height="30" rx="3" fill="#000" fill-opacity=".28"/>
   <text x="52" y="46" font-family="Arial,sans-serif" font-size="13" letter-spacing="2" fill="${acc}">${esc(b.subject.toUpperCase().slice(0,24))}</text>
   <rect x="40" y="108" width="60" height="5" fill="${acc}"/>${title}
   <rect x="40" y="${ty-6}" width="40" height="3" fill="${acc}" fill-opacity=".8"/>
   <text x="40" y="355" font-family="Georgia,serif" font-style="italic" font-size="16" fill="#ffffffee">${esc(b.author.split(',')[0].slice(0,26))}</text>
   <rect x="40" y="372" width="54" height="24" rx="12" fill="${acc}"/><text x="67" y="389" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="13" fill="#1d2433">${esc(b.course)}</text>
   <text x="260" y="389" text-anchor="end" font-family="Arial,sans-serif" font-size="10" letter-spacing="1" fill="#ffffffaa">SHELF SENSE</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
window.fallback = img => { img.onerror = null; img.src = cover(bookOf(+img.dataset.id)); };

/* ---------- Rendering ---------- */
['q','fs','fc'].forEach(i => $(i).addEventListener('input', render));
function card(b) {
  const a = availableOf(b), out = b.copies - a;
  const src = b.image ? esc(b.image) : cover(b);
  const rm = isLib() ? `<button class="danger" data-remove="${b.id}" ${out?'disabled':''}>${out?`Cannot remove (${out} issued)`:'Remove from library'}</button>` : '';
  return `<article class="book"><img class="cover" loading="lazy" data-id="${b.id}" src="${src}" alt="Cover of ${esc(b.title)}" onerror="fallback(this)">
   <span class="tag">${esc(b.course)} &middot; ${esc(b.subject)}</span><h3>${esc(b.title)}</h3><small>${esc(b.author)}</small>
   <small class="${a?'okt':'badt'}">${a?`${a} of ${b.copies} copies available`:'All copies issued'}</small>${rm}</article>`;
}
function loanTable(list, showStudent, showReturn, empty) {
  if (!list.length) return `<p class="empty">${empty}</p>`;
  const rows = list.map(l => {
    const b = bookOf(l.bookId), i = loanInfo(l);
    return `<tr>${showStudent?`<td>${esc(l.student)}</td>`:''}<td>${esc(b.title)}</td><td>${fmt(l.issuedOn)}</td><td>${fmt(l.dueOn)}</td>
     <td><b>${i.days}</b> day${i.days===1?'':'s'}</td><td><span class="pill ${i.cls}">${i.status}</span></td>
     <td>${i.fine?`<span class="pill bad">&#8377;${i.fine}</span>`:'&mdash;'}</td>
     ${showReturn?`<td><button class="ghost" data-return="${l.id}">Mark returned</button></td>`:''}</tr>`;
  }).join('');
  return `<table><thead><tr>${showStudent?'<th>Student</th>':''}<th>Book</th><th>Issued on</th><th>Due date</th><th>Days issued</th><th>Status</th><th>Fine</th>${showReturn?'<th></th>':''}</tr></thead><tbody>${rows}</tbody></table>`;
}
function render() {
  const u = me(); if (!u) return;
  const lib = isLib();
  $('libPanel').hidden = !lib; $('stuPanel').hidden = lib;
  const shown = books.filter(b => !b.removed), gone = books.filter(b => b.removed);
  const act = active(), over = act.filter(l => diff(parse(l.dueOn), today()) < 0).length;
  const mine = act.filter(l => l.student === u.username);
  const fineAll = act.reduce((s,l) => s + loanInfo(l).fine, 0), fineMine = mine.reduce((s,l) => s + loanInfo(l).fine, 0);
  $('stats').innerHTML = lib
    ? `<div><b>${shown.length}</b>Titles</div><div><b>${act.length}</b>Books issued now</div><div><b>${over}</b>Overdue</div><div><b>&#8377;${fineAll}</b>Fine pending</div><div><b>${users.filter(x=>x.role!=='Librarian').length}</b>Students</div>`
    : `<div><b>${shown.length}</b>Titles</div><div><b>${mine.length}</b>Issued to you</div><div><b>${mine.filter(l=>diff(parse(l.dueOn),today())<0).length}</b>Overdue</div><div><b>&#8377;${fineMine}</b>Fine pending</div>`;
  /* catalogue (removed books are hidden) */
  const subj = [...new Set(shown.map(b=>b.subject))].sort(), cur=$('fs').value;
  $('fs').innerHTML = '<option value="">All subjects</option>'+subj.map(s=>`<option ${s===cur?'selected':''}>${esc(s)}</option>`).join('');
  const q=$('q').value.toLowerCase(), fc=$('fc').value;
  const list = shown.filter(b => (!cur||b.subject===cur) && (!fc||b.course===fc) && (b.title+b.author+b.subject).toLowerCase().includes(q));
  $('catHint').textContent = lib ? '' : `Found a book you need? Ask the librarian to issue it to you. Late fine: \u20B9${FINE_PER_DAY} per day for each overdue book.`;
  $('books').innerHTML = list.map(card).join('') || '<p class="empty">No books match your search. Clear a filter to see more.</p>';
  if (lib) {
    const stu = users.filter(x=>x.role!=='Librarian'), keepS=$('isStu').value, keepB=$('isBook').value;
    $('isStu').innerHTML = stu.map(s=>`<option ${s.username===keepS?'selected':''}>${esc(s.username)}</option>`).join('');
    $('isBook').innerHTML = shown.filter(b=>availableOf(b)>0).map(b=>`<option value="${b.id}" ${b.id==keepB?'selected':''}>${esc(b.title)} (${availableOf(b)} left)</option>`).join('');
    $('libLoans').innerHTML = loanTable(act, true, true, 'No books are issued right now. Use the form above to issue one.');
    $('libHist').innerHTML = loanTable(loans.filter(l=>l.returnedOn).reverse(), true, false, 'No returned books yet.');
    $('removedList').innerHTML = gone.length
      ? gone.map(b=>`<p class="rmrow"><span>${esc(b.title)} <small>(${esc(b.author)})</small></span><button class="ghost" data-restore="${b.id}">Restore</button></p>`).join('')
      : '<p class="empty">No books have been removed.</p>';
    $('today').textContent = 'Library date: ' + fmt(toISO(today()));
    $('jsonView').textContent = JSON.stringify(loans, null, 2);
  } else {
    $('myLoans').innerHTML = loanTable(mine, false, false, 'You have no issued books. Ask the librarian to issue one.');
    $('myHist').innerHTML = loanTable(loans.filter(l=>l.student===u.username && l.returnedOn).reverse(), false, false, 'You have not returned any books yet.');
  }
}

/* ---------- Librarian actions (role checked again on every action) ---------- */
$('issueForm').onsubmit = e => {
  e.preventDefault(); if (!isLib()) return;
  const m = $('im'); m.className = 'msg'; m.textContent = '';
  const stu = $('isStu').value, bid = +$('isBook').value, days = +$('isDays').value;
  if (!stu || !bid) { m.textContent = 'Choose a student and a book.'; return; }
  const b = bookOf(bid);
  if (availableOf(b) < 1) { m.textContent = 'No copies of this book are available.'; return; }
  if (active().filter(l=>l.student===stu).length >= MAX_BOOKS) { m.textContent = `${stu} already has ${MAX_BOOKS} books. A book must be returned first.`; return; }
  if (active().some(l=>l.student===stu && l.bookId===bid)) { m.textContent = `${stu} already has this book.`; return; }
  const t = today();
  loans.push({ id: Date.now(), bookId: bid, student: stu, issuedOn: toISO(t), dueOn: toISO(new Date(t.getTime()+days*DAY)), returnedOn: null });
  saveAll(); render(); toast(`Issued to ${stu} for ${days} days`);
};
$('addForm').onsubmit = e => {
  e.preventDefault(); if (!isLib()) return;
  const m = $('am'); m.className = 'msg'; m.textContent = '';
  const t=$('abT').value.trim(), a=$('abA').value.trim(), s=$('abS').value.trim(), n=+$('abN').value;
  if (!t || !a || !s) { m.textContent = 'Title, author and subject are required.'; return; }
  if (!(n >= 1 && n <= 20)) { m.textContent = 'Copies must be between 1 and 20.'; return; }
  books.push({ id: Math.max(0,...books.map(b=>b.id))+1, title:t, author:a, subject:s, course:$('abC').value, image:'', copies:n });
  saveAll(); $('addForm').reset(); render(); toast('Book added');
};
document.addEventListener('click', e => {
  if (!isLib()) return;
  const r = e.target.closest('[data-return]');
  if (r) {
    const l = loans.find(x => x.id == r.dataset.return);
    const late = diff(today(), parse(l.dueOn)), fine = late > 0 ? late * FINE_PER_DAY : 0;
    if (fine && !confirm(`This book is ${late} day(s) late.\nFine to collect: \u20B9${fine}\n\nMark it as returned?`)) return;
    l.returnedOn = toISO(today()); saveAll(); render();
    toast(fine ? `Returned late. Fine to collect: \u20B9${fine}` : 'Book marked as returned');
    return;
  }
  const rm = e.target.closest('[data-remove]');
  if (rm) {
    const b = bookOf(+rm.dataset.remove);
    if (active().some(l => l.bookId === b.id)) { toast('Cannot remove: some copies are still issued.'); return; }
    if (!confirm(`Remove "${b.title}" from the library?\n\nIt will be hidden from the catalogue and cannot be issued. You can restore it later from "Removed books".`)) return;
    b.removed = true; saveAll(); render(); toast('Removed: ' + b.title);
    return;
  }
  const rs = e.target.closest('[data-restore]');
  if (rs) { const b = bookOf(+rs.dataset.restore); b.removed = false; saveAll(); render(); toast('Restored: ' + b.title); }
});
const shift = d => () => { store.set('ss_offset', d===0?0:offset()+d); render(); };
$('plus1').onclick = shift(1); $('plus7').onclick = shift(7); $('resetDay').onclick = shift(0);
init();
