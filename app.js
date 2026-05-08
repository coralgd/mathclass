import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  orderBy,
  where,
  addDoc,
  serverTimestamp,
  deleteDoc,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBE3othIWg7bdyO_MJ4W7kpv-tyVc5KHyA",
  authDomain: "mathclass-fun.firebaseapp.com",
  projectId: "mathclass-fun",
  storageBucket: "mathclass-fun.firebasestorage.app",
  messagingSenderId: "95480038072",
  appId: "1:95480038072:web:b086f9cca4c24b623cea4d",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const $app = document.getElementById("app");
const criteria = ["Математические способности","Естественно-научные способности","Гуманитарные способности","Физическая форма","Внешний вид"];

const state = { user: null, device: localStorage.deviceFp || crypto.randomUUID(), voteDraft: null };
localStorage.deviceFp = state.device;

const h = (s) => s.replace(/[&<>"]/g, (x) => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[x]));

async function loadUser(email){ const d=await getDoc(doc(db,"users",email)); return d.exists()?d.data():null; }
function saveSession(email){ localStorage.currentUser=email; }
function logout(){ localStorage.removeItem("currentUser"); state.user=null; router(); }

async function checkBlocked(){
  const d = await getDoc(doc(db,"blocked",state.device));
  const blocked = d.exists();
  document.getElementById("blocked-overlay").classList.toggle("hidden", !blocked);
  return blocked;
}

async function init(){
  const email = localStorage.currentUser;
  if(email){ const u = await loadUser(email); if(u) state.user={email,...u}; }
  window.addEventListener("hashchange", router);
  await router();
}

function needAuth(){ return !state.user; }
function needVerification(){ return state.user && state.user.verification !== "verified"; }

async function router(){
  if(await checkBlocked()) return;
  const p = location.hash || "#/";
  if(p === "#/" ) return renderLogin();
  if(p === "#/verify") return renderVerify();
  if(p === "#/main") return renderMain();
  if(p === "#/vote") return renderVote();
  if(p === "#/leaderboard") return renderLeaderboard();
  if(p === "#/moder") return renderModer("moder");
  if(p === "#/elder") return renderModer("elder");
  location.hash="#/";
}

function renderLogin(msg=""){
  $app.innerHTML=`<div class='card'><h2>Вход</h2><input id='email' placeholder='Почта'><input id='password' type='password' placeholder='Пароль'><div class='row'><button id='loginBtn'>Войти</button><button id='regBtn'>Регистрация</button></div><div class='error'>${h(msg)}</div></div>`;
  document.getElementById("loginBtn").onclick = async()=>{
    const email=emailEl().value.trim(), password=passEl().value;
    const user = await loadUser(email);
    if(!user || user.password!==password) return renderLogin("Неверные данные.");
    state.user={email,...user}; saveSession(email);
    location.hash = user.verification === "verified" ? "#/main":"#/verify";
  };
  document.getElementById("regBtn").onclick = async()=>{
    const email=emailEl().value.trim(), password=passEl().value;
    if(!email || !password) return renderLogin("Заполните поля.");
    const user = await loadUser(email); if(user) return renderLogin("Почта уже занята.");
    await setDoc(doc(db,"users",email),{email,password,deviceFingerprint:state.device,verification:"none",emailChecked:false,role:"player",name:email.split("@")[0],createdAt:serverTimestamp()});
    await setDoc(doc(db,"emailCodes",email),{code:String(Math.floor(100000+Math.random()*900000)),createdAt:serverTimestamp()});
    alert("Регистрация выполнена. Код сохранен в emailCodes/{email}. Для реальной почты нужен Cloud Function/сервер.");
    state.user={...(await loadUser(email)),email}; saveSession(email); location.hash="#/verify";
  };
}
const emailEl=()=>document.getElementById("email"); const passEl=()=>document.getElementById("password");

async function renderVerify(){
  if(needAuth()) return location.hash="#/";
  state.user = {email:state.user.email,...await loadUser(state.user.email)};
  const canEnter = state.user.verification === "verified";
  if(!state.user.emailChecked){
    $app.innerHTML=`<div class='card'><h2>Подтверждение почты</h2><input id='code' placeholder='Код из письма'><button id='check'>Проверить</button><p class='muted'>Подтверждение почты. Код: XXXXXX. Если вы не регистрировались, сообщите модератору.</p><button class='gray' id='out'>Выйти</button></div>`;
    document.getElementById("out").onclick=logout;
    document.getElementById("check").onclick=async()=>{
      const d=await getDoc(doc(db,"emailCodes",state.user.email));
      if(!d.exists()||d.data().code!==document.getElementById("code").value.trim()) return alert("Неверный код");
      await updateDoc(doc(db,"users",state.user.email),{emailChecked:true});
      router();
    }; return;
  }
  if(state.user.verification === "none"){
    $app.innerHTML=`<div class='card'><button id='req'>Подать заявку на верификацию</button><button class='gray' id='out'>Выйти</button></div>`;
    document.getElementById("out").onclick=logout;
    document.getElementById("req").onclick=async()=>{ await updateDoc(doc(db,"users",state.user.email),{verification:"requested"}); router(); };
    return;
  }
  if(state.user.verification === "requested"){
    $app.innerHTML=`<div class='card'><p>Заявка подана, для верификации обратитесь к модератору (возможно он сам к вам подойдет)</p><button class='gray' id='out'>Выйти</button></div>`;
    document.getElementById("out").onclick=logout; return;
  }
  $app.innerHTML=`<div class='card'><p>Верификация получена</p>${canEnter?"<button id='go'>Войти</button>":""}<button class='gray' id='out'>Выйти</button></div>`;
  document.getElementById("out").onclick=logout; const b=document.getElementById("go"); if(b)b.onclick=()=>location.hash="#/main";
}

async function renderMain(){
  if(needAuth()) return location.hash="#/";
  state.user = {email:state.user.email,...await loadUser(state.user.email)};
  if(needVerification()) return location.hash="#/verify";
  $app.innerHTML=`<div class='card'><button class='gray' id='out'>Выйти</button><h2>Главная</h2><p>место: XX</p><p>Points: XX...(X...)</p><div class='row'><button id='lb'>Лидерборд</button><button id='vote'>Голосовать</button><button id='check'>Проверить</button></div><p id='err' class='error'></p></div>`;
  out.onclick=logout; lb.onclick=()=>location.hash="#/leaderboard"; vote.onclick=()=>location.hash="#/vote";
  check.onclick=()=>{ if(state.user.role==="moder") location.hash="#/moder"; else if(state.user.role==="elder") location.hash="#/elder"; else document.getElementById("err").textContent="Ошибка: модерки нет!"; };
}

async function renderVote(){
  if(needAuth()) return location.hash="#/"; if(needVerification()) return location.hash="#/verify";
  const myDoc = await getDoc(doc(db,"leaderboard",state.user.email));
  if(myDoc.exists()){
    $app.innerHTML=`<div class='card'><h2>Ваша отправка</h2><pre>${h(JSON.stringify(myDoc.data().tables,null,2))}</pre><p>верификация таблицы: ${myDoc.data().verification||"pending"}</p><button class='red' id='wd'>Отозвать</button><button class='gray' id='back'>Назад</button></div>`;
    wd.onclick=async()=>{ await updateDoc(doc(db,"leaderboard",state.user.email),{verification:"withdrawn",tables:null}); router();}; back.onclick=()=>location.hash="#/main"; return;
  }
  $app.innerHTML=`<div class='card'><h2 class='flash'>Голосование</h2><p>Реализован базовый вариант: заполните оценки JSON для 5 критериев.</p><textarea id='json' style='width:100%;height:180px;'>${h(JSON.stringify(Object.fromEntries(criteria.map(c=>[c,{}])),null,2))}</textarea><button id='send'>Отправить</button><button class='gray' id='back'>Назад</button></div>`;
  back.onclick=()=>location.hash="#/main";
  send.onclick=async()=>{ const tables=JSON.parse(document.getElementById("json").value); await setDoc(doc(db,"leaderboard",state.user.email),{sender:state.user.email,tables,verification:"pending",createdAt:serverTimestamp()}); location.hash="#/main"; };
}

async function renderLeaderboard(){
  if(needAuth()) return location.hash="#/"; if(needVerification()) return location.hash="#/verify";
  const users = await getDocs(query(collection(db,"users"),where("verification","==","verified")));
  const rows=[...users.docs].map(d=>d.data());
  $app.innerHTML=`<div class='card'><h2>Лидерборд</h2><table class='table'><tr><th>Место</th><th>Имя</th><th>I</th><th>II</th><th>III</th><th>IV</th><th>V</th><th>Общ.</th></tr>${rows.map((u,i)=>`<tr><td>${i+1}</td><td class='${u.role}'>${h(u.name||u.email)}</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>`).join("")}</table><button class='gray' id='back'>Назад</button></div>`;
  back.onclick=()=>location.hash="#/main";
}

async function renderModer(requiredRole){
  if(needAuth()) return location.hash="#/"; if(needVerification()) return location.hash="#/verify";
  if(state.user.role!==requiredRole) return location.hash="#/main";
  const users = await getDocs(query(collection(db,"users"),orderBy("name")));
  $app.innerHTML=`<div class='card'><h2>${requiredRole==="elder"?"Старший модератор":"Модератор"}</h2><p>Базовый список пользователей:</p>${users.docs.map(x=>`<div class='card'><span class='${x.data().role}'>${h(x.data().name||x.id)}</span> (${h(x.id)})<div class='row'><button data-e='${h(x.id)}' class='ver'>${x.data().verification==='verified'?'Снять верификацию':'Верифицировать'}</button>${requiredRole==='elder'?`<button data-e='${h(x.id)}' class='role'>Сменить роль</button><button data-e='${h(x.id)}' class='blk red'>Блокировать</button>`:''}</div></div>`).join("")}<button class='gray' id='back'>Назад</button></div>`;
  document.querySelectorAll('.ver').forEach(b=>b.onclick=async()=>{ const e=b.dataset.e; const u=await loadUser(e); await updateDoc(doc(db,'users',e),{verification:u.verification==='verified'?'requested':'verified'}); router();});
  document.querySelectorAll('.role').forEach(b=>b.onclick=async()=>{ const e=b.dataset.e; const r=prompt('role: player/moder/elder'); if(r) await updateDoc(doc(db,'users',e),{role:r}); router();});
  document.querySelectorAll('.blk').forEach(b=>b.onclick=async()=>{ const e=b.dataset.e; const u=await loadUser(e); await setDoc(doc(db,'blocked',u.deviceFingerprint),{accounts:[e],updatedAt:serverTimestamp()}); router();});
  back.onclick=()=>location.hash="#/main";
}

init();
