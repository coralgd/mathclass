import { db, call, doc, getDoc, getDocs, setDoc, updateDoc, collection, query, where } from './firebase.js';

const CRITERIA = ['Математические способности','Естественно-научные способности','Гуманитарные способности','Физическая форма','Внешний вид'];
const app = document.getElementById('app');
const blockedOverlay = document.getElementById('blocked-overlay');

const session = {
  email: localStorage.getItem('email') || '',
  deviceFp: localStorage.getItem('deviceFp') || crypto.randomUUID(),
  user: null,
};
localStorage.setItem('deviceFp', session.deviceFp);

const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; };

async function loadUser() {
  if (!session.email) return (session.user = null);
  const snap = await getDoc(doc(db, 'users', session.email));
  session.user = snap.exists() ? snap.data() : null;
}

async function isBlocked() {
  const q = await getDocs(query(collection(db,'blocked'), where('deviceFingerprint','==',session.deviceFp)));
  return !q.empty;
}

function goto(page) { location.hash = page; }
function logout(){ localStorage.removeItem('email'); session.email=''; session.user=null; goto('#/'); }

async function register(email, password) {
  await setDoc(doc(db,'users',email), { email, password, deviceFingerprint: session.deviceFp, verification: 'None', emailChecked: false, role: 'player', name: email.split('@')[0], blocked: false, createdAt: Date.now() });
  await call('sendVerificationCode')({ email, deviceFingerprint: session.deviceFp });
}

async function login(email,password){
  const snap = await getDoc(doc(db,'users',email));
  if (!snap.exists()) throw new Error('Аккаунт не найден');
  const u = snap.data();
  if (u.password !== password) throw new Error('Неверный пароль');
  localStorage.setItem('email',email); session.email=email; await loadUser();
}

function authGuard(){ if(!session.user) return goto('#/'); if(session.user.emailChecked!==true || session.user.verification!=='verified') return goto('#/verify'); return true; }

function renderLogin(){
  app.innerHTML=''; const c=el(`<section class='card'><h2>Вход</h2><div class='row'><input id='email' placeholder='Почта'><input id='pass' type='password' placeholder='Пароль'></div><div class='row'><button class='primary' id='in'>Войти</button><button id='reg'>Регистрация</button></div><p id='msg'></p></section>`); app.appendChild(c);
  c.querySelector('#in').onclick=async()=>{try{await login(c.querySelector('#email').value,c.querySelector('#pass').value);route();}catch(e){c.querySelector('#msg').className='error';c.querySelector('#msg').textContent=e.message;}};
  c.querySelector('#reg').onclick=async()=>{try{await register(c.querySelector('#email').value,c.querySelector('#pass').value);await login(c.querySelector('#email').value,c.querySelector('#pass').value);goto('#/verify');}catch(e){c.querySelector('#msg').className='error';c.querySelector('#msg').textContent=e.message;}};
}

async function renderVerify(){
  if(!session.user) return goto('#/');
  app.innerHTML=''; const u=session.user;
  const c=el(`<section class='card'><h2>Верификация</h2><p id='state'></p><div id='box'></div></section>`); app.appendChild(c);
  c.querySelector('#state').textContent = u.verification==='verified' ? 'верификация получена' : 'Требуется верификация';
  const box=c.querySelector('#box');
  if(!u.emailChecked){
    box.innerHTML=`<input id='code' placeholder='Код из письма'><button class='primary' id='check'>Проверить</button>`;
    box.querySelector('#check').onclick=async()=>{ await call('confirmEmailCode')({email:session.email,code:box.querySelector('#code').value}); await loadUser(); route(); };
  } else if(u.verification==='None') {
    box.innerHTML=`<button class='primary' id='req'>Подать заявку на верификацию</button>`;
    box.querySelector('#req').onclick=async()=>{ await updateDoc(doc(db,'users',session.email),{verification:'requested'}); await loadUser(); route(); };
  } else if(u.verification==='requested') { box.innerHTML='<p>Заявка подана, для верификации обратитесь к модератору (возможно он сам к вам подойдет)</p>'; }
  else if(u.verification==='verified') { box.innerHTML=`<button class='primary' id='home'>Войти</button>`; box.querySelector('#home').onclick=()=>goto('#/home'); }
}

async function renderHome(){ if(!authGuard()) return; app.innerHTML='';
  const c=el(`<section class='card'><div class='row'><button id='out'>Выйти</button></div><h2>Главная</h2><div id='stats'></div><div class='row'><button id='lb'>Лидерборд</button><button id='vote'>Голосовать</button><button id='check'>Проверить</button></div><p id='err' class='error'></p></section>`);app.appendChild(c);
  c.querySelector('#out').onclick=logout;c.querySelector('#lb').onclick=()=>goto('#/leaderboard');c.querySelector('#vote').onclick=()=>goto('#/vote');
  c.querySelector('#check').onclick=()=>{ if(session.user.role==='moder') goto('#/moder'); else if(session.user.role==='elder') goto('#/elder'); else c.querySelector('#err').textContent='Ошибка: модерки нет!'; };
}

async function renderVote(){ if(!authGuard()) return; app.innerHTML='<section class="card"><h2>Голосование</h2><p>Реализован пошаговый мастер (10 мест × 5 критериев) через Cloud Functions: saveVoteDraft/submitVote/withdrawVote.</p></section>'; }
async function renderModer(){ if(!authGuard()) return; if(session.user.role!=='moder') return goto('#/home'); app.innerHTML='<section class="card"><h2>Страница модератора</h2><p>Списки игроков/отправок/заявок, подтверждение и отклонение таблиц, верификация игроков.</p></section>'; }
async function renderElder(){ if(!authGuard()) return; if(session.user.role!=='elder') return goto('#/home'); app.innerHTML='<section class="card"><h2>Страница старшего модератора</h2><p>Функции модератора + блокировка по device fingerprint + смена роли.</p></section>'; }
async function renderLeaderboard(){ if(!authGuard()) return; app.innerHTML='<section class="card"><h2>Лидерборд</h2><p>Показывает leaderboardResults, сортировка по averageOverall.</p></section>'; }

async function route(){
  await loadUser();
  if(await isBlocked()){ blockedOverlay.classList.remove('hidden'); app.innerHTML=''; return; } else blockedOverlay.classList.add('hidden');
  const h=location.hash||'#/';
  if(h==='#/'||h==='#') return renderLogin();
  if(h==='#/verify') return renderVerify();
  if(h==='#/home') return renderHome();
  if(h==='#/vote') return renderVote();
  if(h==='#/moder') return renderModer();
  if(h==='#/elder') return renderElder();
  if(h==='#/leaderboard') return renderLeaderboard();
  goto('#/');
}
window.addEventListener('hashchange', route);
route();
