import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getFirestore, doc, getDoc, getDocs, setDoc, updateDoc, collection, query, where, orderBy, addDoc, serverTimestamp, deleteField } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js';

const firebaseConfig = {
  apiKey: 'AIzaSyBE3othIWg7bdyO_MJ4W7kpv-tyVc5KHyA',
  authDomain: 'mathclass-fun.firebaseapp.com',
  projectId: 'mathclass-fun',
  storageBucket: 'mathclass-fun.firebasestorage.app',
  messagingSenderId: '95480038072',
  appId: '1:95480038072:web:b086f9cca4c24b623cea4d'
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const fn = getFunctions(app, 'us-central1');
export const call = (name) => httpsCallable(fn, name);
export { doc, getDoc, getDocs, setDoc, updateDoc, collection, query, where, orderBy, addDoc, serverTimestamp, deleteField };
