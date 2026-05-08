const functions = require('firebase-functions');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');
admin.initializeApp();
const db = admin.firestore();

function code6(){ return Math.floor(100000 + Math.random()*900000).toString(); }

exports.sendVerificationCode = functions.https.onCall(async (data) => {
  const { email, deviceFingerprint } = data;
  const code = code6();
  await db.collection('emailCodes').doc(email).set({ code, createdAt: admin.firestore.FieldValue.serverTimestamp() });
  const bot = (await db.collection('Assets').doc('Bot').get()).data();
  const transport = nodemailer.createTransport({ host: 'smtp.mail.ru', port: 465, secure: true, auth: { user: bot.adress, pass: bot.password } });
  await transport.sendMail({ from: bot.adress, to: email, subject: 'Подтверждение почты', text: `Подтверждение почты.\nКод: ${code}\nЕсли вы не регистрировались, сообщите модератору.` });
  await db.collection('users').doc(email).set({ deviceFingerprint }, { merge: true });
  return { ok: true };
});

exports.confirmEmailCode = functions.https.onCall(async (data) => {
  const { email, code } = data;
  const snap = await db.collection('emailCodes').doc(email).get();
  if (!snap.exists || snap.data().code !== code) throw new functions.https.HttpsError('invalid-argument', 'bad code');
  await db.collection('users').doc(email).set({ emailChecked: true }, { merge: true });
  return { ok: true };
});
