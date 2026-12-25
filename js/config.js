// Firebase の設定。null のままだと「おためしモード」(ひとりで遊ぶ・この端末だけに保存)で動きます。
// Firebase コンソール > プロジェクトの設定 > マイアプリ > SDK の設定と構成 に出る値を貼ってください。
//
// export const firebaseConfig = {
//   apiKey: '...',
//   authDomain: '....firebaseapp.com',
//   databaseURL: 'https://....firebasedatabase.app',  // Realtime Database の URL(必須)
//   projectId: '...',
//   appId: '...',
// };
export const firebaseConfig = {
  apiKey: "AIzaSyD_WNbwnRbohRsZJERzJ-tPEyfi5oE6Yi4",
  authDomain: "penguinchristmas-b3ea6.firebaseapp.com",
  databaseURL: "https://penguinchristmas-b3ea6-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "penguinchristmas-b3ea6",
  storageBucket: "penguinchristmas-b3ea6.firebasestorage.app",
  messagingSenderId: "55508414061",
  appId: "1:55508414061:web:fac86897eb654da5b25964"
};

// 部屋の名前。firestore.rules と database.rules.json の room 名とそろえること。
export const ROOM = 'main';
