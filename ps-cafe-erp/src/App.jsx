import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot,
  increment
} from 'firebase/firestore';
import { 
  Gamepad2, 
  Coffee, 
  Package, 
  Users, 
  ShoppingCart, 
  LayoutDashboard, 
  Plus, 
  Trash2, 
  Play, 
  Square, 
  Clock, 
  AlertTriangle, 
  LogOut, 
  TrendingUp, 
  DollarSign, 
  Receipt, 
  Calendar,
  Edit3,
  Printer,
  X
} from 'lucide-react';

const firebaseConfig = {
  apiKey: "AIzaSyDQUQNazRdQMQiqo036CG6_Wo8LU6GK-AM",
  authDomain: "playstation-54562.firebaseapp.com",
  projectId: "playstation-54562",
  storageBucket: "playstation-54562.firebasestorage.app",
  messagingSenderId: "719308367485",
  appId: "1:719308367485:web:fedaf94e50e0ea69667314",
  measurementId: "G-JV9E4B22V7"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const APP_ID = "ps-cafe-erp-v1";

const ALL_PERMISSIONS = ['dashboard', 'rooms', 'pos', 'menu', 'inventory', 'users', 'reports'];

const DEFAULT_USERS = [
  { id: 'admin-1', name: 'المدير العام', role: 'admin', pin: '1234', permissions: ALL_PERMISSIONS },
  { id: 'cashier-1', name: 'كاشير الفترة الصباحية', role: 'cashier', pin: '1111', permissions: ['rooms', 'pos'] }
];

const DEFAULT_ROOMS = [
  { id: 'room-1', name: 'Room 1 - VIP (PS5)', singlePrice: 50, multiPrice: 70, status: 'available', activeSession: null, reservations: [] },
  { id: 'room-2', name: 'Room 2 - Standard (PS5)', singlePrice: 40, multiPrice: 60, status: 'available', activeSession: null, reservations: [] },
  { id: 'room-3', name: 'Room 3 - Classic (PS4)', singlePrice: 30, multiPrice: 45, status: 'available', activeSession: null, reservations: [] },
];

const DEFAULT_INVENTORY = [
  { id: 'ing-1', name: 'بن اسبريسو محمص', unit: 'جرام', stock: 2000, minStock: 300, costPerUnit: 0.8 },
  { id: 'ing-2', name: 'حليب طازج', unit: 'مل', stock: 10000, minStock: 2000, costPerUnit: 0.04 },
  { id: 'ing-3', name: 'سكر أبيض', unit: 'جرام', stock: 5000, minStock: 1000, costPerUnit: 0.035 },
  { id: 'ing-4', name: 'كانز بيبسي / مشروبات غازية', unit: 'قطعة', stock: 48, minStock: 12, costPerUnit: 11 },
  { id: 'ing-5', name: 'مياه معدنية صغيرة', unit: 'زجاجة', stock: 60, minStock: 15, costPerUnit: 4 },
];

const DEFAULT_MENU = [
  { 
    id: 'prod-1', 
    name: 'لاتيه ساخن', 
    category: 'مشروبات ساخنة', 
    sellPrice: 45, 
    recipe: [
      { ingredientId: 'ing-1', quantity: 18 },
      { ingredientId: 'ing-2', quantity: 200 },
      { ingredientId: 'ing-3', quantity: 10 }
    ]
  },
  { 
    id: 'prod-2', 
    name: 'اسبريسو سنجل', 
    category: 'مشروبات ساخنة', 
    sellPrice: 30, 
    recipe: [
      { ingredientId: 'ing-1', quantity: 14 },
      { ingredientId: 'ing-3', quantity: 5 }
    ]
  },
  { 
    id: 'prod-3', 
    name: 'كانز بيبسي', 
    category: 'مشروبات باردة', 
    sellPrice: 20, 
    recipe: [
      { ingredientId: 'ing-4', quantity: 1 }
    ]
  }
];

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [now, setNow] = useState(Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [runtimeError, setRuntimeError] = useState('');

  const [users, setUsers] = useState(DEFAULT_USERS);
  const [rooms, setRooms] = useState(DEFAULT_ROOMS);
  const [inventory, setInventory] = useState(DEFAULT_INVENTORY);
  const [menu, setMenu] = useState(DEFAULT_MENU);
  const [sales, setSales] = useState([]);

  const [showRoomModal, setShowRoomModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(null);
  const [showReserveModal, setShowReserveModal] = useState(null);
  const [invoiceModal, setInvoiceModal] = useState(null);
  const [showIngModal, setShowIngModal] = useState(false);
  const [restockModal, setRestockModal] = useState(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);

  const [posCart, setPosCart] = useState([]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fallbackTimeout = setTimeout(() => {
      setIsLoading(false);
    }, 3500);

    signInAnonymously(auth).catch((err) => {
      console.error("Firebase Auth Error:", err);
      setIsLoading(false);
    });

    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        clearTimeout(fallbackTimeout);
      }
    });

    return () => {
      clearTimeout(fallbackTimeout);
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;

    const getColRef = (colName) => collection(db, 'artifacts', APP_ID, 'public', 'data', colName);

    const unsubUsers = onSnapshot(getColRef('users'), async (snap) => {
      try {
        if (snap.empty) {
          for (const u of DEFAULT_USERS) {
            await setDoc(doc(getColRef('users'), u.id), u);
          }
        } else {
          const loaded = snap.docs.map(d => ({
            id: d.id,
            ...d.data(),
            permissions: Array.isArray(d.data()?.permissions) ? d.data().permissions : ALL_PERMISSIONS
          }));
          setUsers(loaded.length ? loaded : DEFAULT_USERS);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }, () => setIsLoading(false));

    const unsubRooms = onSnapshot(getColRef('rooms'), async (snap) => {
      try {
        if (snap.empty) {
          for (const r of DEFAULT_ROOMS) {
            await setDoc(doc(getColRef('rooms'), r.id), r);
          }
        } else {
          setRooms(snap.docs.map(d => ({
            id: d.id,
            singlePrice: 40,
            multiPrice: 60,
            status: 'available',
            activeSession: null,
            reservations: [],
            ...d.data()
          })));
        }
      } catch (e) {
        console.error(e);
      }
    });

    const unsubInv = onSnapshot(getColRef('inventory'), async (snap) => {
      try {
        if (snap.empty) {
          for (const i of DEFAULT_INVENTORY) {
            await setDoc(doc(getColRef('inventory'), i.id), i);
          }
        } else {
          setInventory(snap.docs.map(d => ({
            id: d.id,
            stock: 0,
            minStock: 0,
            costPerUnit: 0,
            unit: 'وحدة',
            ...d.data()
          })));
        }
      } catch (e) {
        console.error(e);
      }
    });

    const unsubMenu = onSnapshot(getColRef('menu'), async (snap) => {
      try {
        if (snap.empty) {
          for (const m of DEFAULT_MENU) {
            await setDoc(doc(getColRef('menu'), m.id), m);
          }
        } else {
          setMenu(snap.docs.map(d => ({
            id: d.id,
            sellPrice: 0,
            recipe: [],
            category: 'مشروبات',
            ...d.data()
          })));
        }
      } catch (e) {
        console.error(e);
      }
    });

    const unsubSales = onSnapshot(getColRef('sales'), (snap) => {
      try {
        const list = snap.docs.map(d => ({
          id: d.id,
          grandTotal: 0,
          netProfit: 0,
          playingTotal: 0,
          ordersTotal: 0,
          orders: [],
          timestamp: Date.now(),
          ...d.data()
        }));
        list.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
        setSales(list);
      } catch (e) {
        console.error(e);
      }
    });

    return () => {
      unsubUsers();
      unsubRooms();
      unsubInv();
      unsubMenu();
      unsubSales();
    };
  }, [firebaseUser]);

  const calculateProductCost = (recipe = []) => {
    if (!Array.isArray(recipe)) return 0;
    return recipe.reduce((total, item) => {
      const ing = inventory.find(i => i.id === item.ingredientId);
      return total + (ing ? (Number(ing.costPerUnit) || 0) * (Number(item.quantity) || 0) : 0);
    }, 0);
  };

  const formatDuration = (ms) => {
    const totalSeconds = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const calculateSessionCost = (session) => {
    if (!session || !session.startTime) return 0;
    const elapsedHours = Math.max(0, (now - Number(session.startTime)) / (1000 * 60 * 60));
    return Math.round(elapsedHours * (Number(session.hourlyRate) || 0) * 100) / 100;
  };

  const deductInventoryForItems = async (orderItems) => {
    const deductions = {};
    (orderItems || []).forEach(item => {
      const prod = menu.find(m => m.id === item.productId);
      if (prod && Array.isArray(prod.recipe)) {
        prod.recipe.forEach(r => {
          deductions[r.ingredientId] = (deductions[r.ingredientId] || 0) + ((Number(r.quantity) || 0) * (Number(item.qty) || 0));
        });
      }
    });

    for (const [ingId, qtyToDeduct] of Object.entries(deductions)) {
      const ingRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'inventory', ingId);
      await updateDoc(ingRef, {
        stock: increment(-qtyToDeduct)
      });
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const cleanPin = String(pinInput || '').trim();
    const pool = users.length ? users : DEFAULT_USERS;
    const found = pool.find(u => String(u.pin).trim() === cleanPin);

    if (found) {
      const safeUser = {
        ...found,
        permissions: Array.isArray(found.permissions) && found.permissions.length
          ? found.permissions
          : (found.role === 'admin' ? ALL_PERMISSIONS : ['rooms', 'pos'])
      };
      setCurrentUser(safeUser);
      setPinInput('');
      setLoginError('');
      setRuntimeError('');
      setActiveTab(safeUser.permissions[0] || 'rooms');
    } else {
      setLoginError('رمز الدخول (PIN) غير صحيح');
    }
  };

  if (isLoading) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center">
        <Gamepad2 className="w-16 h-16 text-indigo-500 animate-bounce mb-4" />
        <p className="text-lg font-medium text-slate-300">جاري الاتصال بقاعدة البيانات السحابية...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 w-full max-w-md shadow-2xl">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-16 h-16 bg-indigo-600/20 border border-indigo-500/30 rounded-2xl flex items-center justify-center mb-4">
              <Gamepad2 className="w-9 h-9 text-indigo-400" />
            </div>
            <h1 className="text-2xl font-bold text-white">PlayStation Cafe ERP</h1>
            <p className="text-slate-400 text-sm mt-1">نظام الإدارة السحابي المتكامل</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">أدخل رمز الدخول السريع (PIN)</label>
              <input
                type="password"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="••••"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3.5 text-center text-2xl tracking-[0.5em] font-bold text-white focus:outline-none focus:border-indigo-500"
                autoFocus
              />
            </div>

            {loginError && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm p-3 rounded-xl text-center">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 rounded-xl transition shadow-lg shadow-indigo-600/20"
            >
              تسجيل الدخول للنظام
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-800/80 text-xs text-slate-500 text-center space-y-1">
            <p>رموز الدخول التجريبية الافتراضية:</p>
            <p className="text-slate-400">المدير العام: <span className="font-mono text-indigo-400">1234</span> | الكاشير: <span className="font-mono text-emerald-400">1111</span></p>
          </div>
        </div>
      </div>
    );
  }

  const startRoomSession = async (room, mode) => {
    try {
      const hourlyRate = mode === 'single' ? Number(room.singlePrice) : Number(room.multiPrice);
      const roomRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'rooms', room.id);
      await updateDoc(roomRef, {
        status: 'occupied',
        activeSession: {
          mode,
          hourlyRate,
          startTime: Date.now(),
          orders: [],
          startedBy: currentUser.name
        }
      });
    } catch (e) {
      setRuntimeError('تعذر بدء الجلسة، تأكد من اتصال قاعدة البيانات.');
    }
  };

  const addOrderToRoom = async (room, product) => {
    try {
      const session = room.activeSession;
      if (!session) return;

      const existingOrders = [...(session.orders || [])];
      const idx = existingOrders.findIndex(o => o.productId === product.id);
      const unitCost = calculateProductCost(product.recipe);

      if (idx > -1) {
        existingOrders[idx].qty += 1;
      } else {
        existingOrders.push({
          productId: product.id,
          name: product.name,
          sellPrice: Number(product.sellPrice) || 0,
          unitCost,
          qty: 1
        });
      }

      const roomRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'rooms', room.id);
      await updateDoc(roomRef, {
        'activeSession.orders': existingOrders
      });
    } catch (e) {
      setRuntimeError('تعذر إضافة المشروب للروم.');
    }
  };

  const checkoutRoomSession = async (room) => {
    try {
      const session = room.activeSession;
      if (!session) return;

      const endTime = Date.now();
      const durationMs = endTime - (Number(session.startTime) || endTime);
      const playingTotal = calculateSessionCost(session);
      const orders = Array.isArray(session.orders) ? session.orders : [];
      const ordersTotal = orders.reduce((sum, o) => sum + ((Number(o.sellPrice) || 0) * (Number(o.qty) || 0)), 0);
      const ordersCost = orders.reduce((sum, o) => sum + ((Number(o.unitCost) || 0) * (Number(o.qty) || 0)), 0);
      const grandTotal = Math.round((playingTotal + ordersTotal) * 100) / 100;
      const netProfit = Math.round((grandTotal - ordersCost) * 100) / 100;

      if (orders.length > 0) {
        await deductInventoryForItems(orders);
      }

      const saleRecord = {
        type: 'room_session',
        roomName: room.name,
        mode: session.mode,
        durationFormatted: formatDuration(durationMs),
        playingTotal,
        orders,
        ordersTotal,
        ordersCost,
        grandTotal,
        netProfit,
        cashier: currentUser.name,
        timestamp: endTime
      };

      await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'sales'), saleRecord);

      const roomRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'rooms', room.id);
      await updateDoc(roomRef, {
        status: 'available',
        activeSession: null
      });

      setInvoiceModal(saleRecord);
    } catch (e) {
      setRuntimeError('حدث خطأ أثناء إنهاء الجلسة.');
    }
  };

  const handlePosCheckout = async () => {
    try {
      if (posCart.length === 0) return;

      const ordersTotal = posCart.reduce((sum, item) => sum + ((Number(item.sellPrice) || 0) * (Number(item.qty) || 0)), 0);
      const ordersCost = posCart.reduce((sum, item) => sum + ((Number(item.unitCost) || 0) * (Number(item.qty) || 0)), 0);
      const netProfit = Math.round((ordersTotal - ordersCost) * 100) / 100;

      await deductInventoryForItems(posCart);

      const saleRecord = {
        type: 'pos_direct',
        roomName: 'كاشير مباشر (تيك أواي)',
        orders: posCart,
        playingTotal: 0,
        ordersTotal,
        ordersCost,
        grandTotal: ordersTotal,
        netProfit,
        cashier: currentUser.name,
        timestamp: Date.now()
      };

      await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'sales'), saleRecord);
      setPosCart([]);
      setInvoiceModal(saleRecord);
    } catch (e) {
      setRuntimeError('حدث خطأ أثناء إتمام البيع.');
    }
  };

  const todayStats = useMemo(() => {
    const startOfDay = new Date().setHours(0, 0, 0, 0);
    const todaySales = (sales || []).filter(s => (Number(s?.timestamp) || 0) >= startOfDay);
    const revenue = todaySales.reduce((sum, s) => sum + (Number(s?.grandTotal) || 0), 0);
    const profit = todaySales.reduce((sum, s) => sum + (Number(s?.netProfit) || 0), 0);
    const activeRoomsCount = (rooms || []).filter(r => r?.status === 'occupied').length;
    const lowStockCount = (inventory || []).filter(i => (Number(i?.stock) || 0) <= (Number(i?.minStock) || 0)).length;
    return { revenue, profit, count: todaySales.length, activeRoomsCount, lowStockCount };
  }, [sales, rooms, inventory]);

  const userPerms = Array.isArray(currentUser?.permissions) ? currentUser.permissions : ALL_PERMISSIONS;
  const navItems = [
    { id: 'dashboard', label: 'لوحة القيادة', icon: LayoutDashboard },
    { id: 'rooms', label: 'الرومات والحجوزات', icon: Gamepad2 },
    { id: 'pos', label: 'كاشير سريع', icon: ShoppingCart },
    { id: 'menu', label: 'المشروبات والوصفات', icon: Coffee },
    { id: 'inventory', label: 'المخزون والمواد الخام', icon: Package },
    { id: 'users', label: 'المستخدمون والصلاحيات', icon: Users },
    { id: 'reports', label: 'التقارير والفواتير', icon: Receipt },
  ].filter(item => userPerms.includes(item.id));

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans">
      <aside className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-l border-slate-800 flex flex-col justify-between shrink-0">
        <div>
          <div className="p-5 border-b border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <Gamepad2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-white leading-tight">PS Cafe ERP</h2>
              <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> متصل أونلاين
              </span>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                    isActive 
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' 
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                  {item.id === 'inventory' && todayStats.lowStockCount > 0 && (
                    <span className="mr-auto bg-rose-500 text-white text-xs px-2 py-0.5 rounded-full">
                      {todayStats.lowStockCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900/50">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-bold text-white">{currentUser.name}</p>
              <p className="text-xs text-slate-400">{currentUser.role === 'admin' ? 'مدير النظام' : 'كاشير / موظف'}</p>
            </div>
            <button
              onClick={() => setCurrentUser(null)}
              title="تسجيل الخروج"
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        {runtimeError && (
          <div className="mb-4 bg-rose-500/10 border border-rose-500/30 text-rose-300 px-4 py-3 rounded-xl flex items-center justify-between text-sm">
            <span>{runtimeError}</span>
            <button onClick={() => setRuntimeError('')} className="text-rose-400 hover:text-white"><X className="w-4 h-4" /></button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-white">لوحة القيادة والملخص اليومي</h1>
              <p className="text-slate-400 text-sm">متابعة حية للإيرادات، الأرباح، وحالة الرومات والمخزون</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-sm">إيرادات اليوم</span>
                  <DollarSign className="w-5 h-5 text-emerald-400" />
                </div>
                <p className="text-2xl font-bold text-white">{todayStats.revenue.toFixed(2)} <span className="text-sm font-normal text-slate-400">ج.م</span></p>
                <p className="text-xs text-slate-500 mt-1">من {todayStats.count} فاتورة اليوم</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-sm">صافي أرباح اليوم</span>
                  <TrendingUp className="w-5 h-5 text-indigo-400" />
                </div>
                <p className="text-2xl font-bold text-indigo-400">{todayStats.profit.toFixed(2)} <span className="text-sm font-normal text-slate-400">ج.م</span></p>
                <p className="text-xs text-slate-500 mt-1">بعد خصم تكلفة المواد الخام</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-sm">الرومات المشغولة حالياً</span>
                  <Gamepad2 className="w-5 h-5 text-amber-400" />
                </div>
                <p className="text-2xl font-bold text-white">{todayStats.activeRoomsCount} <span className="text-sm font-normal text-slate-400">/ {rooms.length}</span></p>
                <p className="text-xs text-slate-500 mt-1">جلسات نشطة الآن</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-sm">تنبيهات المخزون</span>
                  <AlertTriangle className={`w-5 h-5 ${todayStats.lowStockCount > 0 ? 'text-rose-500' : 'text-emerald-400'}`} />
                </div>
                <p className="text-2xl font-bold text-white">{todayStats.lowStockCount}</p>
                <p className="text-xs text-slate-500 mt-1">أصناف وصلت للحد الأدنى</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-500" /> نواقص المواد الخام
                </h3>
                {inventory.filter(i => (Number(i.stock) || 0) <= (Number(i.minStock) || 0)).length === 0 ? (
                  <p className="text-slate-400 text-sm py-4">جميع المواد الخام متوفرة بكميات آمنة.</p>
                ) : (
                  <div className="space-y-3">
                    {inventory.filter(i => (Number(i.stock) || 0) <= (Number(i.minStock) || 0)).map(item => (
                      <div key={item.id} className="flex items-center justify-between bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl">
                        <div>
                          <p className="font-medium text-rose-200">{item.name}</p>
                          <p className="text-xs text-rose-400">الحد الأدنى: {item.minStock} {item.unit}</p>
                        </div>
                        <span className="font-bold text-rose-400">{item.stock} {item.unit}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-indigo-400" /> أحدث العمليات
                </h3>
                <div className="space-y-3">
                  {sales.slice(0, 5).map(sale => (
                    <div key={sale.id} className="flex items-center justify-between bg-slate-950/60 border border-slate-800 p-3 rounded-xl">
                      <div>
                        <p className="font-medium text-slate-200">{sale.roomName}</p>
                        <p className="text-xs text-slate-500">{new Date(sale.timestamp).toLocaleTimeString('ar-EG')} • {sale.cashier}</p>
                      </div>
                      <div className="text-left">
                        <p className="font-bold text-emerald-400">{Number(sale.grandTotal || 0).toFixed(2)} ج.م</p>
                        <p className="text-[11px] text-slate-400">ربح: {Number(sale.netProfit || 0).toFixed(2)} ج.م</p>
                      </div>
                    </div>
                  ))}
                  {sales.length === 0 && <p className="text-slate-400 text-sm">لا توجد مبيعات مسجلة بعد.</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'rooms' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white">إدارة الرومات والحجوزات</h1>
                <p className="text-slate-400 text-sm">التحكم في الجلسات، أسعار الساعات، الطلبات، والحجوزات المسبقة</p>
              </div>
              {currentUser.role === 'admin' && (
                <button
                  onClick={() => { setEditingRoom(null); setShowRoomModal(true); }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-medium flex items-center gap-2 transition"
                >
                  <Plus className="w-5 h-5" /> إضافة روم جديدة
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {rooms.map(room => {
                const isOccupied = room.status === 'occupied' && room.activeSession;
                const playingCost = isOccupied ? calculateSessionCost(room.activeSession) : 0;
                const ordersTotal = isOccupied ? (room.activeSession.orders || []).reduce((s, o) => s + ((Number(o.sellPrice) || 0) * (Number(o.qty) || 0)), 0) : 0;
                const currentTotal = playingCost + ordersTotal;

                return (
                  <div
                    key={room.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between transition ${
                      isOccupied 
                        ? 'bg-slate-900 border-amber-500/50 shadow-lg shadow-amber-500/5' 
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`w-3 h-3 rounded-full ${isOccupied ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}`}></span>
                            <h3 className="font-bold text-lg text-white">{room.name}</h3>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            سنجل: <span className="text-slate-200 font-semibold">{room.singlePrice} ج.م/س</span> • 
                            مالتي: <span className="text-slate-200 font-semibold">{room.multiPrice} ج.م/س</span>
                          </p>
                        </div>

                        {currentUser.role === 'admin' && !isOccupied && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => { setEditingRoom(room); setShowRoomModal(true); }}
                              className="p-1.5 text-slate-400 hover:text-indigo-400 rounded-lg"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={async () => {
                                if (window.confirm('هل أنت متأكد من حذف هذه الروم؟')) {
                                  await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'rooms', room.id));
                                }
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      {isOccupied ? (
                        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 mb-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-400 font-medium">
                              {room.activeSession.mode === 'single' ? 'وضع Single' : 'وضع Multi'} ({room.activeSession.hourlyRate} ج.م/س)
                            </span>
                            <span className="font-mono text-xl font-bold text-amber-400 flex items-center gap-1.5">
                              <Clock className="w-4 h-4" />
                              {formatDuration(now - (Number(room.activeSession.startTime) || now))}
                            </span>
                          </div>

                          <div className="border-t border-slate-800 pt-2 text-sm space-y-1">
                            <div className="flex justify-between text-slate-400">
                              <span>حساب اللعب:</span>
                              <span className="text-white font-medium">{playingCost.toFixed(2)} ج.م</span>
                            </div>
                            <div className="flex justify-between text-slate-400">
                              <span>المشروبات ({(room.activeSession.orders || []).reduce((s, o) => s + (Number(o.qty) || 0), 0)}):</span>
                              <span className="text-white font-medium">{ordersTotal.toFixed(2)} ج.م</span>
                            </div>
                            <div className="flex justify-between text-base font-bold text-emerald-400 pt-1 border-t border-slate-800/80">
                              <span>الإجمالي الحالي:</span>
                              <span>{currentTotal.toFixed(2)} ج.م</span>
                            </div>
                          </div>

                          {(room.activeSession.orders || []).length > 0 && (
                            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-1.5">
                              {room.activeSession.orders.map(o => (
                                <span key={o.productId} className="text-[11px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                                  {o.name} ×{o.qty}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="bg-slate-950/50 border border-dashed border-slate-800 rounded-xl p-6 mb-4 text-center">
                          <p className="text-emerald-400 font-medium text-sm">الروم متاحة الآن</p>
                          <p className="text-xs text-slate-500 mt-1">اختر وضع اللعب لبدء الجلسة</p>
                        </div>
                      )}

                      {(room.reservations || []).length > 0 && (
                        <div className="mb-4 bg-indigo-950/30 border border-indigo-500/20 rounded-xl p-3">
                          <p className="text-xs font-bold text-indigo-300 mb-1.5 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" /> حجوزات قادمة:
                          </p>
                          {room.reservations.map((res, i) => (
                            <div key={i} className="flex items-center justify-between text-xs text-slate-300 py-1">
                              <span>{res.customerName} ({res.time})</span>
                              <button
                                onClick={async () => {
                                  const updated = room.reservations.filter((_, idx) => idx !== i);
                                  await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'rooms', room.id), { reservations: updated });
                                }}
                                className="text-rose-400 hover:underline"
                              >
                                إلغاء
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      {isOccupied ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => setShowOrderModal(room)}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition"
                          >
                            <Coffee className="w-4 h-4" /> إضافة مشروب
                          </button>
                          <button
                            onClick={() => checkoutRoomSession(room)}
                            className="bg-rose-600 hover:bg-rose-500 text-white py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition"
                          >
                            <Square className="w-4 h-4" /> إنهاء وحساب
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => startRoomSession(room, 'single')}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition"
                            >
                              <Play className="w-4 h-4" /> بدء Single
                            </button>
                            <button
                              onClick={() => startRoomSession(room, 'multi')}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition"
                            >
                              <Play className="w-4 h-4" /> بدء Multi
                            </button>
                          </div>
                          <button
                            onClick={() => setShowReserveModal(room)}
                            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition"
                          >
                            <Calendar className="w-3.5 h-3.5" /> تسجيل حجز مسبق
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'pos' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div>
                <h1 className="text-2xl font-bold text-white">كاشير البيع المباشر (تيك أواي)</h1>
                <p className="text-slate-400 text-sm">بيع المشروبات مباشرة مع خصم تلقائي لمكوناتها من المخزون</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {menu.map(prod => (
                  <button
                    key={prod.id}
                    onClick={() => {
                      const unitCost = calculateProductCost(prod.recipe);
                      setPosCart(prev => {
                        const exists = prev.find(i => i.productId === prod.id);
                        if (exists) {
                          return prev.map(i => i.productId === prod.id ? { ...i, qty: i.qty + 1 } : i);
                        }
                        return [...prev, { productId: prod.id, name: prod.name, sellPrice: Number(prod.sellPrice) || 0, unitCost, qty: 1 }];
                      });
                    }}
                    className="bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/50 p-4 rounded-2xl text-right transition flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[11px] text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">{prod.category}</span>
                      <h3 className="font-bold text-white mt-2">{prod.name}</h3>
                    </div>
                    <p className="text-lg font-bold text-emerald-400 mt-4">{prod.sellPrice} ج.م</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between h-fit">
              <div>
                <h3 className="font-bold text-lg text-white border-b border-slate-800 pb-3 mb-4 flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-indigo-400" /> الفاتورة الحالية
                </h3>

                {posCart.length === 0 ? (
                  <p className="text-slate-500 text-sm text-center py-8">اختر مشروباً لإضافته للفاتورة</p>
                ) : (
                  <div className="space-y-3 mb-6">
                    {posCart.map(item => (
                      <div key={item.productId} className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <div>
                          <p className="font-medium text-white text-sm">{item.name}</p>
                          <p className="text-xs text-slate-400">{item.sellPrice} × {item.qty}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-emerald-400 text-sm">{item.sellPrice * item.qty} ج.م</span>
                          <button
                            onClick={() => setPosCart(prev => prev.filter(i => i.productId !== item.productId))}
                            className="text-rose-400 hover:bg-rose-500/10 p-1 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-4">
                <div className="flex justify-between items-center text-lg font-bold">
                  <span className="text-slate-300">الإجمالي:</span>
                  <span className="text-emerald-400">{posCart.reduce((s, i) => s + ((Number(i.sellPrice) || 0) * (Number(i.qty) || 0)), 0)} ج.م</span>
                </div>
                <button
                  disabled={posCart.length === 0}
                  onClick={handlePosCheckout}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold py-3 rounded-xl transition"
                >
                  إتمام البيع وخصم المخزون
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'menu' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white">قائمة المشروبات والوصفات (Recipes)</h1>
                <p className="text-slate-400 text-sm">ربط كل مشروب بمكوناته الخام لحساب التكلفة الفعلية وصافي الربح تلقائياً</p>
              </div>
              <button
                onClick={() => setShowProductModal(true)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-medium flex items-center gap-2 transition"
              >
                <Plus className="w-5 h-5" /> إضافة مشروب جديد
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {menu.map(prod => {
                const cost = calculateProductCost(prod.recipe);
                const sell = Number(prod.sellPrice) || 0;
                const profit = sell - cost;
                const margin = sell > 0 ? Math.round((profit / sell) * 100) : 0;

                return (
                  <div key={prod.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <span className="text-xs text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">{prod.category}</span>
                          <h3 className="font-bold text-lg text-white mt-1.5">{prod.name}</h3>
                        </div>
                        <button
                          onClick={async () => {
                            if (window.confirm('حذف هذا المشروب؟')) {
                              await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'menu', prod.id));
                            }
                          }}
                          className="text-slate-500 hover:text-rose-400 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 mb-4 space-y-1.5">
                        <p className="text-xs font-semibold text-slate-400 mb-1">المكونات الخام للوحدة الواحدة:</p>
                        {(prod.recipe || []).map((r, idx) => {
                          const ing = inventory.find(i => i.id === r.ingredientId);
                          return (
                            <div key={idx} className="flex justify-between text-xs text-slate-300">
                              <span>• {ing ? ing.name : 'مكون محذوف'}</span>
                              <span className="text-slate-400">{r.quantity} {ing?.unit}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-slate-800 pt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="bg-slate-950 p-2 rounded-lg">
                        <p className="text-[11px] text-slate-400">التكلفة</p>
                        <p className="font-bold text-rose-400 text-sm">{cost.toFixed(2)} ج.م</p>
                      </div>
                      <div className="bg-slate-950 p-2 rounded-lg">
                        <p className="text-[11px] text-slate-400">سعر البيع</p>
                        <p className="font-bold text-white text-sm">{sell} ج.م</p>
                      </div>
                      <div className="bg-slate-950 p-2 rounded-lg">
                        <p className="text-[11px] text-slate-400">الربح ({margin}%)</p>
                        <p className="font-bold text-emerald-400 text-sm">{profit.toFixed(2)} ج.م</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'inventory' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white">المخزون والمواد الخام</h1>
                <p className="text-slate-400 text-sm">إدارة الكميات المتاحة، أسعار التكلفة، وتوريد المشتريات الجديدة</p>
              </div>
              <button
                onClick={() => setShowIngModal(true)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-medium flex items-center gap-2 transition"
              >
                <Plus className="w-5 h-5" /> إضافة مادة خام جديدة
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="p-4">المادة الخام</th>
                      <th className="p-4">الرصيد المتاح</th>
                      <th className="p-4">حد التنبيه</th>
                      <th className="p-4">تكلفة الوحدة</th>
                      <th className="p-4">إجمالي قيمة المخزون</th>
                      <th className="p-4">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {inventory.map(item => {
                      const stockNum = Number(item.stock) || 0;
                      const minNum = Number(item.minStock) || 0;
                      const costNum = Number(item.costPerUnit) || 0;
                      const isLow = stockNum <= minNum;
                      return (
                        <tr key={item.id} className="hover:bg-slate-800/40">
                          <td className="p-4 font-bold text-white">{item.name}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-lg font-bold ${isLow ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                              {stockNum.toFixed(1)} {item.unit}
                            </span>
                          </td>
                          <td className="p-4 text-slate-400">{minNum} {item.unit}</td>
                          <td className="p-4 text-slate-300">{costNum} ج.م / {item.unit}</td>
                          <td className="p-4 font-bold text-indigo-400">{(stockNum * costNum).toFixed(2)} ج.م</td>
                          <td className="p-4 flex items-center gap-2">
                            <button
                              onClick={() => setRestockModal(item)}
                              className="bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white px-3 py-1.5 rounded-lg text-xs font-medium transition"
                            >
                              + شراء / توريد
                            </button>
                            <button
                              onClick={async () => {
                                if (window.confirm('حذف المادة الخام؟')) {
                                  await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'inventory', item.id));
                                }
                              }}
                              className="text-slate-500 hover:text-rose-400 p-1.5"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white">إدارة المستخدمين والصلاحيات</h1>
                <p className="text-slate-400 text-sm">إضافة موظفين وتحديد الشاشات المسموح لكل مستخدم بالوصول إليها</p>
              </div>
              <button
                onClick={() => setShowUserModal(true)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-medium flex items-center gap-2 transition"
              >
                <Plus className="w-5 h-5" /> إضافة مستخدم جديد
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {users.map(u => (
                <div key={u.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-lg text-white">{u.name}</h3>
                      <span className="text-xs text-indigo-400">{u.role === 'admin' ? 'مدير نظام' : 'موظف / كاشير'}</span>
                    </div>
                    {u.id !== 'admin-1' && (
                      <button
                        onClick={async () => {
                          if (window.confirm('حذف هذا المستخدم؟')) {
                            await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'users', u.id));
                          }
                        }}
                        className="text-slate-500 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs flex justify-between">
                    <span className="text-slate-400">رمز الدخول السريع (PIN):</span>
                    <span className="font-mono font-bold text-amber-400">{u.pin}</span>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400 mb-2">الصلاحيات الممنوحة:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(u.permissions || []).map(p => (
                        <span key={p} className="text-[11px] bg-slate-800 text-slate-300 px-2.5 py-1 rounded-md">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-white">سجل الفواتير والتقارير المالية</h1>
              <p className="text-slate-400 text-sm">جميع فواتير الجلسات والكاشير المباشر مع صافي الربح لكل عملية</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="p-4">التاريخ والوقت</th>
                      <th className="p-4">المصدر / الروم</th>
                      <th className="p-4">حساب اللعب</th>
                      <th className="p-4">المشروبات</th>
                      <th className="p-4">الإجمالي</th>
                      <th className="p-4">صافي الربح</th>
                      <th className="p-4">الموظف</th>
                      <th className="p-4">عرض</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {sales.map(sale => (
                      <tr key={sale.id} className="hover:bg-slate-800/40">
                        <td className="p-4 text-slate-300">{new Date(sale.timestamp).toLocaleString('ar-EG')}</td>
                        <td className="p-4 font-bold text-white">{sale.roomName}</td>
                        <td className="p-4 text-slate-300">{Number(sale.playingTotal || 0).toFixed(2)} ج.م</td>
                        <td className="p-4 text-slate-300">{Number(sale.ordersTotal || 0).toFixed(2)} ج.م</td>
                        <td className="p-4 font-bold text-emerald-400">{Number(sale.grandTotal || 0).toFixed(2)} ج.م</td>
                        <td className="p-4 font-bold text-indigo-400">{Number(sale.netProfit || 0).toFixed(2)} ج.م</td>
                        <td className="p-4 text-slate-400">{sale.cashier}</td>
                        <td className="p-4">
                          <button
                            onClick={() => setInvoiceModal(sale)}
                            className="text-indigo-400 hover:underline text-xs"
                          >
                            الفاتورة
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {showRoomModal && (
        <RoomFormModal
          room={editingRoom}
          onClose={() => setShowRoomModal(false)}
          onSave={async (data) => {
            if (editingRoom) {
              await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'rooms', editingRoom.id), data);
            } else {
              await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'rooms'), {
                ...data,
                status: 'available',
                activeSession: null,
                reservations: []
              });
            }
            setShowRoomModal(false);
          }}
        />
      )}

      {showOrderModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-lg">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg text-white">إضافة مشروبات إلى {showOrderModal.name}</h3>
              <button onClick={() => setShowOrderModal(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 max-h-80 overflow-y-auto">
              {menu.map(prod => (
                <button
                  key={prod.id}
                  onClick={async () => {
                    await addOrderToRoom(showOrderModal, prod);
                    setShowOrderModal(null);
                  }}
                  className="bg-slate-950 hover:bg-indigo-600/20 border border-slate-800 hover:border-indigo-500 p-3 rounded-xl text-right transition"
                >
                  <p className="font-bold text-white text-sm">{prod.name}</p>
                  <p className="text-emerald-400 font-bold text-xs mt-1">{prod.sellPrice} ج.م</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showReserveModal && (
        <ReserveRoomModal
          room={showReserveModal}
          onClose={() => setShowReserveModal(null)}
          onSave={async (resData) => {
            const updated = [...(showReserveModal.reservations || []), resData];
            await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'rooms', showReserveModal.id), { reservations: updated });
            setShowReserveModal(null);
          }}
        />
      )}

      {showIngModal && (
        <IngredientModal
          onClose={() => setShowIngModal(false)}
          onSave={async (data) => {
            await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'inventory'), data);
            setShowIngModal(false);
          }}
        />
      )}

      {restockModal && (
        <RestockModal
          item={restockModal}
          onClose={() => setRestockModal(null)}
          onSave={async (addedQty, newUnitCost) => {
            const totalOldVal = (Number(restockModal.stock) || 0) * (Number(restockModal.costPerUnit) || 0);
            const totalNewVal = addedQty * newUnitCost;
            const totalQty = (Number(restockModal.stock) || 0) + Number(addedQty);
            const avgCost = totalQty > 0 ? Math.round(((totalOldVal + totalNewVal) / totalQty) * 1000) / 1000 : newUnitCost;

            await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'inventory', restockModal.id), {
              stock: totalQty,
              costPerUnit: avgCost
            });
            setRestockModal(null);
          }}
        />
      )}

      {showProductModal && (
        <ProductRecipeModal
          inventory={inventory}
          onClose={() => setShowProductModal(false)}
          onSave={async (prodData) => {
            await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'menu'), prodData);
            setShowProductModal(false);
          }}
        />
      )}

      {showUserModal && (
        <UserModal
          onClose={() => setShowUserModal(false)}
          onSave={async (userData) => {
            await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'users'), userData);
            setShowUserModal(false);
          }}
        />
      )}

      {invoiceModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-white text-slate-900 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="text-center border-b border-dashed border-slate-300 pb-4 mb-4">
              <h3 className="font-bold text-xl">PlayStation Cafe</h3>
              <p className="text-xs text-slate-500 mt-1">{new Date(invoiceModal.timestamp).toLocaleString('ar-EG')}</p>
              <p className="text-xs font-semibold text-slate-700 mt-1">{invoiceModal.roomName}</p>
            </div>

            <div className="space-y-2 text-sm border-b border-dashed border-slate-300 pb-4 mb-4">
              {Number(invoiceModal.playingTotal || 0) > 0 && (
                <div className="flex justify-between">
                  <span>وقت اللعب ({invoiceModal.durationFormatted})</span>
                  <span className="font-bold">{Number(invoiceModal.playingTotal).toFixed(2)} ج.م</span>
                </div>
              )}
              {(invoiceModal.orders || []).map((o, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>{o.name} ×{o.qty}</span>
                  <span className="font-bold">{((Number(o.sellPrice) || 0) * (Number(o.qty) || 0)).toFixed(2)} ج.م</span>
                </div>
              ))}
            </div>

            <div className="flex justify-between text-lg font-bold mb-6">
              <span>الإجمالي المطلوب:</span>
              <span>{Number(invoiceModal.grandTotal || 0).toFixed(2)} ج.م</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => window.print()}
                className="bg-slate-900 text-white py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> طباعة
              </button>
              <button
                onClick={() => setInvoiceModal(null)}
                className="bg-slate-200 text-slate-800 py-2.5 rounded-xl text-sm font-bold"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RoomFormModal({ room, onClose, onSave }) {
  const [name, setName] = useState(room?.name || '');
  const [singlePrice, setSinglePrice] = useState(room?.singlePrice || 40);
  const [multiPrice, setMultiPrice] = useState(room?.multiPrice || 60);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name, singlePrice: Number(singlePrice), multiPrice: Number(multiPrice) });
        }}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4"
      >
        <h3 className="font-bold text-lg text-white">{room ? 'تعديل بيانات الروم' : 'إضافة روم بلاي ستيشن جديدة'}</h3>
        <div>
          <label className="block text-xs text-slate-400 mb-1">اسم الروم / الجهاز</label>
          <input required value={name} onChange={e => setName(e.target.value)} placeholder="مثال: Room 4 - VIP" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">سعر الساعة Single (ج.م)</label>
            <input required type="number" min="0" value={singlePrice} onChange={e => setSinglePrice(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">سعر الساعة Multi (ج.م)</label>
            <input required type="number" min="0" value={multiPrice} onChange={e => setMultiPrice(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">حفظ</button>
        </div>
      </form>
    </div>
  );
}

function ReserveRoomModal({ room, onClose, onSave }) {
  const [customerName, setCustomerName] = useState('');
  const [time, setTime] = useState('');

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ customerName, time });
        }}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4"
      >
        <h3 className="font-bold text-lg text-white">حجز مسبق لـ {room.name}</h3>
        <div>
          <label className="block text-xs text-slate-400 mb-1">اسم العميل / رقم الهاتف</label>
          <input required value={customerName} onChange={e => setCustomerName(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">موعد الحجز</label>
          <input required type="time" value={time} onChange={e => setTime(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">تأكيد الحجز</button>
        </div>
      </form>
    </div>
  );
}

function IngredientModal({ onClose, onSave }) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('جرام');
  const [stock, setStock] = useState(0);
  const [minStock, setMinStock] = useState(100);
  const [costPerUnit, setCostPerUnit] = useState(0);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name, unit, stock: Number(stock), minStock: Number(minStock), costPerUnit: Number(costPerUnit) });
        }}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4"
      >
        <h3 className="font-bold text-lg text-white">إضافة مادة خام جديدة</h3>
        <div>
          <label className="block text-xs text-slate-400 mb-1">اسم المادة الخام</label>
          <input required value={name} onChange={e => setName(e.target.value)} placeholder="مثال: بن تركي، حليب، سكر..." className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">وحدة القياس</label>
            <select value={unit} onChange={e => setUnit(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
              <option value="جرام">جرام</option>
              <option value="مل">مل</option>
              <option value="قطعة">قطعة / علبة</option>
              <option value="زجاجة">زجاجة</option>
              <option value="كيس">كيس / باكيت</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">سعر التكلفة للوحدة (ج.م)</label>
            <input required type="number" step="0.001" min="0" value={costPerUnit} onChange={e => setCostPerUnit(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">الرصيد الافتتاحي</label>
            <input required type="number" min="0" value={stock} onChange={e => setStock(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">حد التنبيه للنواقص</label>
            <input required type="number" min="0" value={minStock} onChange={e => setMinStock(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">حفظ المادة</button>
        </div>
      </form>
    </div>
  );
}

function RestockModal({ item, onClose, onSave }) {
  const [addedQty, setAddedQty] = useState(0);
  const [newUnitCost, setNewUnitCost] = useState(item.costPerUnit);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(Number(addedQty), Number(newUnitCost));
        }}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4"
      >
        <h3 className="font-bold text-lg text-white">توريد كمية جديدة: {item.name}</h3>
        <div>
          <label className="block text-xs text-slate-400 mb-1">الكمية المشتراة ({item.unit})</label>
          <input required type="number" min="1" value={addedQty} onChange={e => setAddedQty(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">سعر تكلفة الوحدة الجديدة (ج.م)</label>
          <input required type="number" step="0.001" min="0" value={newUnitCost} onChange={e => setNewUnitCost(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-emerald-600 text-white px-5 py-2 rounded-xl font-medium">إضافة للمخزون</button>
        </div>
      </form>
    </div>
  );
}

function ProductRecipeModal({ inventory, onClose, onSave }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('مشروبات ساخنة');
  const [sellPrice, setSellPrice] = useState(0);
  const [recipe, setRecipe] = useState([]);

  const addIngredientRow = () => {
    if (inventory.length === 0) return;
    setRecipe([...recipe, { ingredientId: inventory[0].id, quantity: 1 }]);
  };

  const calculatedCost = recipe.reduce((sum, r) => {
    const ing = inventory.find(i => i.id === r.ingredientId);
    return sum + (ing ? (Number(ing.costPerUnit) || 0) * (Number(r.quantity) || 0) : 0);
  }, 0);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name, category, sellPrice: Number(sellPrice), recipe });
        }}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <h3 className="font-bold text-lg text-white">إضافة مشروب جديد وتحديد مكوناته</h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">اسم المشروب</label>
            <input required value={name} onChange={e => setName(e.target.value)} placeholder="مثال: موكا مثلج" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">التصنيف</label>
            <input required value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
          </div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">المواد الخام المستهلكة في المشروب:</span>
            <button type="button" onClick={addIngredientRow} className="text-xs bg-indigo-600 text-white px-2.5 py-1 rounded-lg">
              + إضافة مكون
            </button>
          </div>

          {recipe.map((row, idx) => {
            const selectedIng = inventory.find(i => i.id === row.ingredientId);
            return (
              <div key={idx} className="flex items-center gap-2">
                <select
                  value={row.ingredientId}
                  onChange={e => {
                    const updated = [...recipe];
                    updated[idx].ingredientId = e.target.value;
                    setRecipe(updated);
                  }}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
                >
                  {inventory.map(ing => (
                    <option key={ing.id} value={ing.id}>{ing.name} ({ing.unit})</option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={row.quantity}
                  onChange={e => {
                    const updated = [...recipe];
                    updated[idx].quantity = Number(e.target.value);
                    setRecipe(updated);
                  }}
                  className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white text-center"
                />
                <span className="text-xs text-slate-400 w-10">{selectedIng?.unit}</span>
                <button
                  type="button"
                  onClick={() => setRecipe(recipe.filter((_, i) => i !== idx))}
                  className="text-rose-400 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
          {recipe.length === 0 && <p className="text-xs text-slate-500">اضغط على "+ إضافة مكون" لربط المشروب بالمخزون.</p>}
        </div>

        <div className="grid grid-cols-2 gap-3 items-end">
          <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
            <span className="text-xs text-slate-400 block">التكلفة المحسوبة تلقائياً:</span>
            <span className="text-lg font-bold text-rose-400">{calculatedCost.toFixed(2)} ج.م</span>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">سعر البيع للعميل (ج.م)</label>
            <input required type="number" min="0" value={sellPrice} onChange={e => setSellPrice(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white font-bold" />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">حفظ المشروب</button>
        </div>
      </form>
    </div>
  );
}

function UserModal({ onClose, onSave }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('cashier');
  const [pin, setPin] = useState('');
  const [permissions, setPermissions] = useState(['rooms', 'pos']);

  const allPerms = [
    { id: 'dashboard', label: 'لوحة القيادة والأرباح' },
    { id: 'rooms', label: 'الرومات والحجوزات' },
    { id: 'pos', label: 'الكاشير السريع' },
    { id: 'menu', label: 'المشروبات والوصفات' },
    { id: 'inventory', label: 'المخزون والمواد الخام' },
    { id: 'users', label: 'المستخدمون والصلاحيات' },
    { id: 'reports', label: 'التقارير والفواتير' },
  ];

  const togglePerm = (id) => {
    setPermissions(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name, role, pin: String(pin).trim(), permissions });
        }}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4"
      >
        <h3 className="font-bold text-lg text-white">إضافة مستخدم جديد</h3>
        <div>
          <label className="block text-xs text-slate-400 mb-1">اسم الموظف</label>
          <input required value={name} onChange={e => setName(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">الدور الوظيفي</label>
            <select value={role} onChange={e => setRole(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
              <option value="cashier">كاشير / موظف</option>
              <option value="admin">مدير</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">رمز الدخول (PIN)</label>
            <input required maxLength={6} value={pin} onChange={e => setPin(e.target.value)} placeholder="4 أرقام" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono" />
          </div>
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-2">تحديد الصلاحيات:</label>
          <div className="grid grid-cols-2 gap-2">
            {allPerms.map(p => (
              <label key={p.id} className="flex items-center gap-2 text-xs text-slate-300 bg-slate-950 p-2 rounded-lg border border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={permissions.includes(p.id)}
                  onChange={() => togglePerm(p.id)}
                  className="accent-indigo-600"
                />
                <span>{p.label}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">حفظ المستخدم</button>
        </div>
      </form>
    </div>
  );
}
