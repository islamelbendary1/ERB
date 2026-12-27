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
  Minus,
  Trash2,
  Play,
  Square,
  Clock,
  LogOut,
  Receipt,
  Calendar,
  Edit3,
  Printer,
  X,
  Landmark,
  Wallet,
  Sparkles,
  Settings,
  UserCheck,
  ArrowDownCircle,
  CreditCard,
  BarChart3,
  ImagePlus,
  KeyRound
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

const ALL_PERMISSIONS = [
  'dashboard', 'rooms', 'pos', 'services', 'menu', 'inventory',
  'treasuries', 'expenses', 'shifts', 'users', 'reports', 'settings'
];

const DEFAULT_PIN = '1010asZX';

const DEFAULT_USERS = [
  { id: 'admin-1', name: 'المدير العام', role: 'admin', pin: DEFAULT_PIN, permissions: ALL_PERMISSIONS },
  { id: 'cashier-1', name: 'كاشير الفترة الصباحية', role: 'cashier', pin: DEFAULT_PIN, permissions: ['rooms', 'pos', 'services', 'shifts', 'expenses'] }
];

const DEFAULT_ROOMS = [
  { id: 'room-1', name: 'Room 1 - VIP', consoleType: 'PS5', singlePrice: 50, multiPrice: 70, status: 'available', activeSession: null, reservations: [] },
  { id: 'room-2', name: 'Room 2 - Standard', consoleType: 'PS5', singlePrice: 40, multiPrice: 60, status: 'available', activeSession: null, reservations: [] },
  { id: 'room-3', name: 'Room 3 - Classic', consoleType: 'PS4', singlePrice: 30, multiPrice: 45, status: 'available', activeSession: null, reservations: [] },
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

const DEFAULT_SERVICES = [
  { id: 'srv-1', name: 'تزيين عيد ميلاد', price: 250, description: 'بالونات + تزيين الروم' },
  { id: 'srv-2', name: 'تجهيز قاعة خاصة', price: 150, description: 'تجهيز إضافي للجلسات' },
];

const DEFAULT_TREASURIES = [
  { id: 'tr-cash', name: 'الخزنة الرئيسية (كاش)', type: 'treasury', balance: 0 },
  { id: 'tr-vf', name: 'محفظة فودافون كاش', type: 'bank', balance: 0 },
  { id: 'tr-insta', name: 'إنستاباي / حساب بنكي', type: 'bank', balance: 0 },
];

const DEFAULT_PAYMENT_METHODS = [
  { id: 'pm-cash', name: 'كاش (نقدي)', treasuryId: 'tr-cash' },
  { id: 'pm-vf', name: 'فودافون كاش', treasuryId: 'tr-vf' },
  { id: 'pm-insta', name: 'إنستاباي / فيزا', treasuryId: 'tr-insta' },
];

const DEFAULT_SETTINGS = {
  shopName: 'PlayStation Cafe ERP',
  logoUrl: ''
};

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
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [treasuries, setTreasuries] = useState(DEFAULT_TREASURIES);
  const [paymentMethods, setPaymentMethods] = useState(DEFAULT_PAYMENT_METHODS);
  const [expenses, setExpenses] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [sales, setSales] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const [showRoomModal, setShowRoomModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(null);
  const [checkoutRoomModal, setCheckoutRoomModal] = useState(null);
  const [showReserveModal, setShowReserveModal] = useState(null);
  const [invoiceModal, setInvoiceModal] = useState(null);
  const [showIngModal, setShowIngModal] = useState(false);
  const [restockModal, setRestockModal] = useState(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [showTreasuryModal, setShowTreasuryModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  const [reportTypeFilter, setReportTypeFilter] = useState('all');
  const [reportPeriodFilter, setReportPeriodFilter] = useState('today');

  const [posCart, setPosCart] = useState([]);
  const [posDiscountType, setPosDiscountType] = useState('amount');
  const [posDiscountValue, setPosDiscountValue] = useState(0);
  const [posPaymentMethodId, setPosPaymentMethodId] = useState('pm-cash');
  const [posCustomerName, setPosCustomerName] = useState('');
  const [posCustomerPhone, setPosCustomerPhone] = useState('');

  const [shiftOpeningCash, setShiftOpeningCash] = useState(0);

  const [shopNameInput, setShopNameInput] = useState(DEFAULT_SETTINGS.shopName);
  const [logoUrlInput, setLogoUrlInput] = useState(DEFAULT_SETTINGS.logoUrl);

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
          setCurrentUser(prev => {
            if (!prev) return null;
            const updatedSelf = loaded.find(u => u.id === prev.id);
            return updatedSelf ? { ...prev, ...updatedSelf } : prev;
          });
        }
      } catch (e) { console.error(e); } finally { setIsLoading(false); }
    }, () => setIsLoading(false));

    const unsubRooms = onSnapshot(getColRef('rooms'), async (snap) => {
      try {
        if (snap.empty) {
          for (const r of DEFAULT_ROOMS) await setDoc(doc(getColRef('rooms'), r.id), r);
        } else {
          setRooms(snap.docs.map(d => ({
            id: d.id,
            consoleType: 'PS5',
            singlePrice: 40,
            multiPrice: 60,
            status: 'available',
            activeSession: null,
            reservations: [],
            ...d.data()
          })));
        }
      } catch (e) { console.error(e); }
    });

    const unsubInv = onSnapshot(getColRef('inventory'), async (snap) => {
      try {
        if (snap.empty) {
          for (const i of DEFAULT_INVENTORY) await setDoc(doc(getColRef('inventory'), i.id), i);
        } else {
          setInventory(snap.docs.map(d => ({ id: d.id, stock: 0, minStock: 0, costPerUnit: 0, unit: 'وحدة', ...d.data() })));
        }
      } catch (e) { console.error(e); }
    });

    const unsubMenu = onSnapshot(getColRef('menu'), async (snap) => {
      try {
        if (snap.empty) {
          for (const m of DEFAULT_MENU) await setDoc(doc(getColRef('menu'), m.id), m);
        } else {
          setMenu(snap.docs.map(d => ({ id: d.id, sellPrice: 0, recipe: [], category: 'مشروبات', ...d.data() })));
        }
      } catch (e) { console.error(e); }
    });

    const unsubServices = onSnapshot(getColRef('services'), async (snap) => {
      try {
        if (snap.empty) {
          for (const s of DEFAULT_SERVICES) await setDoc(doc(getColRef('services'), s.id), s);
        } else {
          setServices(snap.docs.map(d => ({ id: d.id, price: 0, description: '', ...d.data() })));
        }
      } catch (e) { console.error(e); }
    });

    const unsubTreasuries = onSnapshot(getColRef('treasuries'), async (snap) => {
      try {
        if (snap.empty) {
          for (const t of DEFAULT_TREASURIES) await setDoc(doc(getColRef('treasuries'), t.id), t);
        } else {
          setTreasuries(snap.docs.map(d => ({ id: d.id, balance: 0, type: 'treasury', ...d.data() })));
        }
      } catch (e) { console.error(e); }
    });

    const unsubPayments = onSnapshot(getColRef('paymentMethods'), async (snap) => {
      try {
        if (snap.empty) {
          for (const pm of DEFAULT_PAYMENT_METHODS) await setDoc(doc(getColRef('paymentMethods'), pm.id), pm);
        } else {
          const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          setPaymentMethods(list);
          if (list.length > 0 && !posPaymentMethodId) setPosPaymentMethodId(list[0].id);
        }
      } catch (e) { console.error(e); }
    });

    const unsubExpenses = onSnapshot(getColRef('expenses'), (snap) => {
      try {
        const list = snap.docs.map(d => ({ id: d.id, amount: 0, timestamp: Date.now(), ...d.data() }));
        list.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
        setExpenses(list);
      } catch (e) { console.error(e); }
    });

    const unsubShifts = onSnapshot(getColRef('shifts'), (snap) => {
      try {
        const list = snap.docs.map(d => ({ id: d.id, openingCash: 0, openedAt: Date.now(), ...d.data() }));
        list.sort((a, b) => (Number(b.openedAt) || 0) - (Number(a.openedAt) || 0));
        setShifts(list);
      } catch (e) { console.error(e); }
    });

    const unsubSales = onSnapshot(getColRef('sales'), (snap) => {
      try {
        const list = snap.docs.map(d => ({
          id: d.id,
          grandTotal: 0,
          netProfit: 0,
          playingTotal: 0,
          ordersTotal: 0,
          discountAmount: 0,
          orders: [],
          timestamp: Date.now(),
          ...d.data()
        }));
        list.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
        setSales(list);
      } catch (e) { console.error(e); }
    });

    const unsubSettings = onSnapshot(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'main'), async (snap) => {
      try {
        if (!snap.exists()) {
          await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'main'), DEFAULT_SETTINGS);
        } else {
          const data = { ...DEFAULT_SETTINGS, ...snap.data() };
          setSettings(data);
          setShopNameInput(data.shopName || DEFAULT_SETTINGS.shopName);
          setLogoUrlInput(data.logoUrl || '');
        }
      } catch (e) { console.error(e); }
    });

    return () => {
      unsubUsers(); unsubRooms(); unsubInv(); unsubMenu(); unsubServices();
      unsubTreasuries(); unsubPayments(); unsubExpenses(); unsubShifts();
      unsubSales(); unsubSettings();
    };
  }, [firebaseUser]);

  const todayStats = useMemo(() => {
    const startOfDay = new Date().setHours(0, 0, 0, 0);
    const todaySales = (sales || []).filter(s => (Number(s?.timestamp) || 0) >= startOfDay);
    const todayExpensesList = (expenses || []).filter(e => (Number(e?.timestamp) || 0) >= startOfDay);

    const playingRevenue = todaySales.reduce((sum, s) => sum + (Number(s?.playingTotal) || 0), 0);
    const ordersRevenue = todaySales.reduce((sum, s) => sum + (Number(s?.ordersTotal) || 0), 0);
    const totalDiscounts = todaySales.reduce((sum, s) => sum + (Number(s?.discountAmount) || 0), 0);
    const grossRevenue = todaySales.reduce((sum, s) => sum + (Number(s?.grandTotal) || 0), 0);
    const totalExpenses = todayExpensesList.reduce((sum, e) => sum + (Number(e?.amount) || 0), 0);
    const netProfit = todaySales.reduce((sum, s) => sum + (Number(s?.netProfit) || 0), 0) - totalExpenses;
    const netInCashbox = grossRevenue - totalExpenses;

    const activeRoomsCount = (rooms || []).filter(r => r?.status === 'occupied').length;
    const lowStockCount = (inventory || []).filter(i => (Number(i?.stock) || 0) <= (Number(i?.minStock) || 0)).length;
    const totalTreasuriesBalance = (treasuries || []).reduce((sum, t) => sum + (Number(t?.balance) || 0), 0);

    return {
      playingRevenue, ordersRevenue, totalDiscounts, grossRevenue, totalExpenses,
      netProfit, netInCashbox, count: todaySales.length, activeRoomsCount, lowStockCount,
      totalTreasuriesBalance
    };
  }, [sales, expenses, rooms, inventory, treasuries]);

  const customReportData = useMemo(() => {
    const startOfDay = new Date().setHours(0, 0, 0, 0);
    let minTimestamp = 0;

    if (reportPeriodFilter === 'today') {
      minTimestamp = startOfDay;
    } else if (reportPeriodFilter === '7d') {
      minTimestamp = Date.now() - (7 * 24 * 60 * 60 * 1000);
    } else if (reportPeriodFilter === '30d') {
      minTimestamp = Date.now() - (30 * 24 * 60 * 60 * 1000);
    }

    const filteredSales = (sales || []).filter(s => {
      const ts = Number(s?.timestamp) || 0;
      const matchesPeriod = ts >= minTimestamp;
      const matchesType = reportTypeFilter === 'all' ? true : s?.type === reportTypeFilter;
      return matchesPeriod && matchesType;
    });

    const filteredExpenses = (expenses || []).filter(e => {
      const ts = Number(e?.timestamp) || 0;
      return ts >= minTimestamp;
    });

    const playingTotal = filteredSales.reduce((sum, s) => sum + (Number(s?.playingTotal) || 0), 0);
    const ordersTotal = filteredSales.reduce((sum, s) => sum + (Number(s?.ordersTotal) || 0), 0);
    const discountsTotal = filteredSales.reduce((sum, s) => sum + (Number(s?.discountAmount) || 0), 0);
    const grossRevenue = filteredSales.reduce((sum, s) => sum + (Number(s?.grandTotal) || 0), 0);
    const expensesTotal = reportTypeFilter === 'all'
      ? filteredExpenses.reduce((sum, e) => sum + (Number(e?.amount) || 0), 0)
      : 0;
    const netCash = grossRevenue - expensesTotal;

    const dayMap = new Map();
    filteredSales.forEach(s => {
      const d = new Date(Number(s.timestamp) || Date.now());
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = `${d.getDate()}/${d.getMonth() + 1}`;
      if (!dayMap.has(key)) {
        dayMap.set(key, { key, label, revenue: 0, expenses: 0 });
      }
      dayMap.get(key).revenue += Number(s.grandTotal) || 0;
    });

    if (reportTypeFilter === 'all') {
      filteredExpenses.forEach(e => {
        const d = new Date(Number(e.timestamp) || Date.now());
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const label = `${d.getDate()}/${d.getMonth() + 1}`;
        if (!dayMap.has(key)) {
          dayMap.set(key, { key, label, revenue: 0, expenses: 0 });
        }
        dayMap.get(key).expenses += Number(e.amount) || 0;
      });
    }

    const chartSeries = Array.from(dayMap.values()).sort((a, b) => a.key.localeCompare(b.key));

    return {
      filteredSales,
      playingTotal,
      ordersTotal,
      discountsTotal,
      grossRevenue,
      expensesTotal,
      netCash,
      chartSeries
    };
  }, [sales, expenses, reportTypeFilter, reportPeriodFilter]);

  const activeShift = useMemo(() => {
    return (shifts || []).find(s => s.status === 'open') || null;
  }, [shifts]);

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

  const calculateDiscount = (subtotal, type, value) => {
    const val = Math.max(0, Number(value) || 0);
    if (type === 'percent') return Math.min(subtotal, Math.round((subtotal * val) / 100 * 100) / 100);
    return Math.min(subtotal, val);
  };

  const deductInventoryForItems = async (orderItems) => {
    const deductions = {};
    (orderItems || []).forEach(item => {
      if (item.isService) return;
      const prod = menu.find(m => m.id === item.productId);
      if (prod && Array.isArray(prod.recipe)) {
        prod.recipe.forEach(r => {
          deductions[r.ingredientId] = (deductions[r.ingredientId] || 0) + ((Number(r.quantity) || 0) * (Number(item.qty) || 0));
        });
      }
    });

    for (const [ingId, qtyToDeduct] of Object.entries(deductions)) {
      const ingRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'inventory', ingId);
      await updateDoc(ingRef, { stock: increment(-qtyToDeduct) });
    }
  };

  const addMoneyToTreasury = async (paymentMethodId, amount) => {
    const pm = paymentMethods.find(p => p.id === paymentMethodId) || paymentMethods[0];
    if (!pm || !pm.treasuryId || !amount) return;
    const trRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'treasuries', pm.treasuryId);
    await updateDoc(trRef, { balance: increment(Number(amount)) });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const cleanPin = String(pinInput || '').trim();
    const pool = users.length ? users : DEFAULT_USERS;
    let found = pool.find(u => String(u.pin).trim() === cleanPin);

    if (!found && cleanPin === DEFAULT_PIN) {
      const fallbackAdmin = pool.find(u => u.id === 'admin-1') || DEFAULT_USERS[0];
      found = { ...fallbackAdmin, pin: DEFAULT_PIN, permissions: ALL_PERMISSIONS };
      if (firebaseUser) {
        try {
          await setDoc(
            doc(db, 'artifacts', APP_ID, 'public', 'data', 'users', found.id),
            { ...found, permissions: ALL_PERMISSIONS },
            { merge: true }
          );
        } catch (err) {
          console.error(err);
        }
      }
    }

    if (found) {
      const safeUser = {
        ...found,
        permissions: Array.isArray(found.permissions) && found.permissions.length
          ? found.permissions
          : (found.role === 'admin' ? ALL_PERMISSIONS : ['rooms', 'pos', 'services', 'shifts'])
      };
      setCurrentUser(safeUser);
      setPinInput('');
      setLoginError('');
      setRuntimeError('');
      setActiveTab(safeUser.permissions[0] || 'rooms');
    } else {
      setLoginError('كلمة المرور غير صحيحة');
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
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="w-20 h-20 object-contain rounded-2xl mb-4 bg-slate-950 p-1 border border-slate-800" />
            ) : (
              <div className="w-16 h-16 bg-indigo-600/20 border border-indigo-500/30 rounded-2xl flex items-center justify-center mb-4">
                <Gamepad2 className="w-9 h-9 text-indigo-400" />
              </div>
            )}
            <h1 className="text-2xl font-bold text-white">{settings.shopName || 'PlayStation Cafe ERP'}</h1>
            <p className="text-slate-400 text-sm mt-1">نظام الإدارة السحابي المتكامل</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">أدخل كلمة المرور</label>
              <input
                type="password"
                maxLength={32}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3.5 text-center text-xl font-bold text-white focus:outline-none focus:border-indigo-500"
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
    } catch (e) { setRuntimeError('تعذر بدء الجلسة.'); }
  };

  const addOrderToRoom = async (room, item, qty = 1, isService = false) => {
    try {
      const session = room.activeSession;
      if (!session) return;
      const cleanQty = Math.max(1, Number(qty) || 1);
      const existingOrders = [...(session.orders || [])];
      const itemId = isService ? `srv_${item.id}` : item.id;
      const idx = existingOrders.findIndex(o => o.productId === itemId);
      const unitCost = isService ? 0 : calculateProductCost(item.recipe);
      const sellPrice = isService ? Number(item.price) : Number(item.sellPrice);

      if (idx > -1) {
        existingOrders[idx].qty += cleanQty;
      } else {
        existingOrders.push({
          productId: itemId,
          name: item.name,
          sellPrice: sellPrice || 0,
          unitCost,
          qty: cleanQty,
          isService
        });
      }

      const roomRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'rooms', room.id);
      await updateDoc(roomRef, { 'activeSession.orders': existingOrders });
    } catch (e) { setRuntimeError('تعذر إضافة الطلب للروم.'); }
  };

  const confirmRoomCheckout = async ({ room, paymentMethodId, discountType, discountValue, customerName, customerPhone }) => {
    try {
      const session = room.activeSession;
      if (!session) return;

      const endTime = Date.now();
      const durationMs = endTime - (Number(session.startTime) || endTime);
      const playingTotal = calculateSessionCost(session);
      const orders = Array.isArray(session.orders) ? session.orders : [];
      const ordersTotal = orders.reduce((sum, o) => sum + ((Number(o.sellPrice) || 0) * (Number(o.qty) || 0)), 0);
      const ordersCost = orders.reduce((sum, o) => sum + ((Number(o.unitCost) || 0) * (Number(o.qty) || 0)), 0);
      const subtotal = Math.round((playingTotal + ordersTotal) * 100) / 100;
      const discountAmount = calculateDiscount(subtotal, discountType, discountValue);
      const grandTotal = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);
      const netProfit = Math.round((grandTotal - ordersCost) * 100) / 100;

      const pm = paymentMethods.find(p => p.id === paymentMethodId) || paymentMethods[0];

      if (orders.length > 0) await deductInventoryForItems(orders);
      await addMoneyToTreasury(pm?.id, grandTotal);

      const saleRecord = {
        type: 'room_session',
        roomName: `${room.name} (${room.consoleType || 'PS5'})`,
        mode: session.mode,
        durationFormatted: formatDuration(durationMs),
        playingTotal,
        orders,
        ordersTotal,
        ordersCost,
        subtotal,
        discountAmount,
        grandTotal,
        netProfit,
        paymentMethodName: pm?.name || 'كاش',
        customerName: customerName || '',
        customerPhone: customerPhone || '',
        cashier: currentUser.name,
        shiftId: activeShift?.id || null,
        timestamp: endTime
      };

      await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'sales'), saleRecord);
      await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'rooms', room.id), {
        status: 'available',
        activeSession: null
      });

      setCheckoutRoomModal(null);
      setInvoiceModal(saleRecord);
    } catch (e) { setRuntimeError('حدث خطأ أثناء إنهاء الجلسة.'); }
  };

  const handlePosCheckout = async () => {
    try {
      if (posCart.length === 0) return;

      const ordersTotal = posCart.reduce((sum, item) => sum + ((Number(item.sellPrice) || 0) * (Number(item.qty) || 0)), 0);
      const ordersCost = posCart.reduce((sum, item) => sum + ((Number(item.unitCost) || 0) * (Number(item.qty) || 0)), 0);
      const discountAmount = calculateDiscount(ordersTotal, posDiscountType, posDiscountValue);
      const grandTotal = Math.max(0, Math.round((ordersTotal - discountAmount) * 100) / 100);
      const netProfit = Math.round((grandTotal - ordersCost) * 100) / 100;

      const pm = paymentMethods.find(p => p.id === posPaymentMethodId) || paymentMethods[0];

      await deductInventoryForItems(posCart);
      await addMoneyToTreasury(pm?.id, grandTotal);

      const saleRecord = {
        type: 'pos_direct',
        roomName: 'كاشير مباشر (تيك أواي)',
        orders: posCart,
        playingTotal: 0,
        ordersTotal,
        ordersCost,
        subtotal: ordersTotal,
        discountAmount,
        grandTotal,
        netProfit,
        paymentMethodName: pm?.name || 'كاش',
        customerName: posCustomerName,
        customerPhone: posCustomerPhone,
        cashier: currentUser.name,
        shiftId: activeShift?.id || null,
        timestamp: Date.now()
      };

      await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'sales'), saleRecord);
      setPosCart([]);
      setPosDiscountValue(0);
      setPosCustomerName('');
      setPosCustomerPhone('');
      setInvoiceModal(saleRecord);
    } catch (e) { setRuntimeError('حدث خطأ أثناء إتمام البيع.'); }
  };

  const handleOpenShift = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'shifts'), {
        cashierName: currentUser.name,
        openingCash: Number(shiftOpeningCash) || 0,
        status: 'open',
        openedAt: Date.now(),
        closedAt: null,
      });
      setShiftOpeningCash(0);
    } catch (err) { setRuntimeError('تعذر فتح الشيفت.'); }
  };

  const handleCloseShift = async (shift) => {
    if (!window.confirm('هل أنت متأكد من إغلاق الشيفت الحالي؟')) return;
    try {
      const shiftSales = sales.filter(s => s.shiftId === shift.id);
      const totalShiftSales = shiftSales.reduce((sum, s) => sum + (Number(s.grandTotal) || 0), 0);
      await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'shifts', shift.id), {
        status: 'closed',
        closedAt: Date.now(),
        totalSales: totalShiftSales,
        ordersCount: shiftSales.length
      });
    } catch (err) { setRuntimeError('تعذر إغلاق الشيفت.'); }
  };

  const saveLogoOrSettings = async ({ shopName, logoUrl }) => {
    const cleanShopName = (shopName ?? shopNameInput ?? settings.shopName ?? 'PlayStation Cafe ERP').trim() || 'PlayStation Cafe ERP';
    const cleanLogoUrl = (logoUrl ?? logoUrlInput ?? '').trim();
    await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'main'), {
      shopName: cleanShopName,
      logoUrl: cleanLogoUrl
    });
    setShopNameInput(cleanShopName);
    setLogoUrlInput(cleanLogoUrl);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await saveLogoOrSettings({ shopName: shopNameInput, logoUrl: logoUrlInput });
      alert('تم حفظ إعدادات المحل واللوجو بنجاح');
    } catch (err) { setRuntimeError('تعذر حفظ الإعدادات.'); }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoUrlInput(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const userPerms = Array.isArray(currentUser?.permissions) ? currentUser.permissions : ALL_PERMISSIONS;
  const navItems = [
    { id: 'dashboard', label: 'لوحة القيادة', icon: LayoutDashboard },
    { id: 'rooms', label: 'الرومات والحجوزات', icon: Gamepad2 },
    { id: 'pos', label: 'كاشير سريع', icon: ShoppingCart },
    { id: 'services', label: 'الخدمات الإضافية', icon: Sparkles },
    { id: 'menu', label: 'المشروبات والوصفات', icon: Coffee },
    { id: 'inventory', label: 'المخزون والمواد الخام', icon: Package },
    { id: 'treasuries', label: 'الخزائن والبنوك', icon: Landmark },
    { id: 'expenses', label: 'المصروفات', icon: ArrowDownCircle },
    { id: 'shifts', label: 'شيفتات الكاشير', icon: UserCheck },
    { id: 'reports', label: 'التقارير والرسم البياني', icon: Receipt },
    { id: 'users', label: 'المستخدمون والصلاحيات', icon: Users },
    { id: 'settings', label: 'إعدادات المحل واللوجو', icon: Settings },
  ].filter(item => userPerms.includes(item.id));

  const posSubtotal = posCart.reduce((s, i) => s + ((Number(i.sellPrice) || 0) * (Number(i.qty) || 0)), 0);
  const posDiscountAmount = calculateDiscount(posSubtotal, posDiscountType, posDiscountValue);
  const posGrandTotal = Math.max(0, posSubtotal - posDiscountAmount);

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans">
      <aside className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-l border-slate-800 flex flex-col justify-between shrink-0">
        <div className="overflow-y-auto">
          <div className="p-4 border-b border-slate-800 flex items-center gap-3">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="w-10 h-10 object-contain rounded-xl bg-slate-950 p-0.5 border border-slate-700" />
            ) : (
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/30">
                <Gamepad2 className="w-6 h-6 text-white" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-bold text-white leading-tight truncate text-sm">{settings.shopName}</h2>
              <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> متصل أونلاين
              </span>
            </div>
          </div>

          <nav className="p-2 space-y-0.5">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.id === 'inventory' && todayStats.lowStockCount > 0 && (
                    <span className="mr-auto bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                      {todayStats.lowStockCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900/50">
          <div className="flex items-center justify-between">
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

      <main className="flex-1 p-4 md:p-6 overflow-y-auto">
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
              <p className="text-slate-400 text-sm">متابعة شاملة للإيراد اليومي، التايمات، المشاريب، المصروفات، وصافي الخزنة</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-xs text-slate-400 mb-1">الإيراد اليومي</p>
                <p className="text-xl font-bold text-white">{todayStats.grossRevenue.toFixed(2)} ج.م</p>
                <p className="text-[11px] text-slate-500 mt-1">{todayStats.count} فاتورة</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-xs text-slate-400 mb-1">إجمالي التايمات</p>
                <p className="text-xl font-bold text-amber-400">{todayStats.playingRevenue.toFixed(2)} ج.م</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-xs text-slate-400 mb-1">المشاريب والخدمات</p>
                <p className="text-xl font-bold text-sky-400">{todayStats.ordersRevenue.toFixed(2)} ج.م</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-xs text-slate-400 mb-1">الخصومات</p>
                <p className="text-xl font-bold text-purple-400">{todayStats.totalDiscounts.toFixed(2)} ج.م</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-xs text-slate-400 mb-1">المصروفات</p>
                <p className="text-xl font-bold text-rose-400">{todayStats.totalExpenses.toFixed(2)} ج.م</p>
              </div>
              <div className="bg-emerald-950/40 border border-emerald-500/40 p-4 rounded-2xl">
                <p className="text-xs text-emerald-300 mb-1 font-semibold">الصافي في الخزنة اليوم</p>
                <p className="text-xl font-bold text-emerald-400">{todayStats.netInCashbox.toFixed(2)} ج.م</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-indigo-400" /> أرصدة الخزائن والبنوك الحالية
                </h3>
                <div className="space-y-2.5">
                  {treasuries.map(tr => (
                    <div key={tr.id} className="flex items-center justify-between bg-slate-950 border border-slate-800 p-3 rounded-xl">
                      <div>
                        <p className="font-medium text-white text-sm">{tr.name}</p>
                        <p className="text-[11px] text-slate-400">{tr.type === 'bank' ? 'حساب بنكي / محفظة' : 'خزنة نقدية'}</p>
                      </div>
                      <span className="font-bold text-emerald-400">{Number(tr.balance || 0).toFixed(2)} ج.م</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-indigo-400" /> أحدث العمليات
                </h3>
                <div className="space-y-2.5">
                  {sales.slice(0, 5).map(sale => (
                    <div key={sale.id} className="flex items-center justify-between bg-slate-950 border border-slate-800 p-3 rounded-xl">
                      <div>
                        <p className="font-medium text-slate-200 text-sm">{sale.roomName}</p>
                        <p className="text-[11px] text-slate-500">{new Date(sale.timestamp).toLocaleTimeString('ar-EG')} • {sale.paymentMethodName || 'كاش'}</p>
                      </div>
                      <p className="font-bold text-emerald-400 text-sm">{Number(sale.grandTotal || 0).toFixed(2)} ج.م</p>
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
                <p className="text-slate-400 text-sm">اختيار نوع الجهاز (PS4 / PS5)، تعديل أسعار السنجل والمالتي، والطلبات</p>
              </div>
              <button
                onClick={() => { setEditingRoom(null); setShowRoomModal(true); }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-medium flex items-center gap-2 transition"
              >
                <Plus className="w-5 h-5" /> إضافة روم جديدة
              </button>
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
                      isOccupied ? 'bg-slate-900 border-amber-500/50' : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-4">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`w-3 h-3 rounded-full ${isOccupied ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}`}></span>
                            <h3 className="font-bold text-lg text-white">{room.name}</h3>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${room.consoleType === 'PS5' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-slate-700 text-slate-200'}`}>
                              {room.consoleType || 'PS5'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            سنجل: <span className="text-slate-200 font-semibold">{room.singlePrice} ج.م/س</span> •
                            مالتي: <span className="text-slate-200 font-semibold">{room.multiPrice} ج.م/س</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => { setEditingRoom(room); setShowRoomModal(true); }}
                            title="تعديل الروم"
                            className="p-1.5 text-slate-400 hover:text-indigo-400 rounded-lg"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {!isOccupied && (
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
                          )}
                        </div>
                      </div>

                      {isOccupied ? (
                        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 mb-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-400 font-medium">
                              {room.activeSession.mode === 'single' ? 'Single' : 'Multi'} ({room.activeSession.hourlyRate} ج.م/س)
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
                              <span>المشاريب والخدمات:</span>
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
                    </div>

                    <div className="space-y-2">
                      {isOccupied ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => setShowOrderModal(room)}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition"
                          >
                            <Coffee className="w-4 h-4" /> طلب / خدمة
                          </button>
                          <button
                            onClick={() => setCheckoutRoomModal(room)}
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
            <div className="lg:col-span-2 space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-white">كاشير البيع المباشر (تيك أواي)</h1>
                <p className="text-slate-400 text-sm">إضافة مشروبات وخدمات، تعديل الكمية، تطبيق خصم، واختيار طريقة الدفع</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-300 mb-3 flex items-center gap-2"><Coffee className="w-4 h-4 text-indigo-400" /> المشروبات</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {menu.map(prod => (
                    <button
                      key={prod.id}
                      onClick={() => {
                        const unitCost = calculateProductCost(prod.recipe);
                        setPosCart(prev => {
                          const exists = prev.find(i => i.productId === prod.id);
                          if (exists) return prev.map(i => i.productId === prod.id ? { ...i, qty: i.qty + 1 } : i);
                          return [...prev, { productId: prod.id, name: prod.name, sellPrice: Number(prod.sellPrice) || 0, unitCost, qty: 1, isService: false }];
                        });
                      }}
                      className="bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/50 p-4 rounded-2xl text-right transition"
                    >
                      <span className="text-[10px] text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">{prod.category}</span>
                      <h3 className="font-bold text-white mt-2 text-sm">{prod.name}</h3>
                      <p className="text-base font-bold text-emerald-400 mt-2">{prod.sellPrice} ج.م</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-300 mb-3 flex items-center gap-2"><Sparkles className="w-4 h-4 text-amber-400" /> الخدمات الإضافية</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {services.map(srv => (
                    <button
                      key={srv.id}
                      onClick={() => {
                        const srvId = `srv_${srv.id}`;
                        setPosCart(prev => {
                          const exists = prev.find(i => i.productId === srvId);
                          if (exists) return prev.map(i => i.productId === srvId ? { ...i, qty: i.qty + 1 } : i);
                          return [...prev, { productId: srvId, name: srv.name, sellPrice: Number(srv.price) || 0, unitCost: 0, qty: 1, isService: true }];
                        });
                      }}
                      className="bg-slate-900 hover:bg-slate-800 border border-amber-500/20 hover:border-amber-500/60 p-4 rounded-2xl text-right transition"
                    >
                      <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">خدمة</span>
                      <h3 className="font-bold text-white mt-2 text-sm">{srv.name}</h3>
                      <p className="text-base font-bold text-amber-400 mt-2">{srv.price} ج.م</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between h-fit space-y-4">
              <div>
                <h3 className="font-bold text-lg text-white border-b border-slate-800 pb-3 mb-4 flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-indigo-400" /> الفاتورة الحالية
                </h3>

                {posCart.length === 0 ? (
                  <p className="text-slate-500 text-sm text-center py-6">اختر مشروباً أو خدمة</p>
                ) : (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto mb-4">
                    {posCart.map(item => (
                      <div key={item.productId} className="flex items-center justify-between bg-slate-950 p-2.5 rounded-xl border border-slate-800 gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-white text-xs truncate">{item.name}</p>
                          <p className="text-[11px] text-slate-400">{item.sellPrice} ج.م</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setPosCart(prev => prev.map(i => i.productId === item.productId ? { ...i, qty: Math.max(1, i.qty - 1) } : i))}
                            className="bg-slate-800 hover:bg-slate-700 p-1 rounded text-white"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={item.qty}
                            onChange={e => {
                              const val = Math.max(1, Number(e.target.value) || 1);
                              setPosCart(prev => prev.map(i => i.productId === item.productId ? { ...i, qty: val } : i));
                            }}
                            className="w-11 bg-slate-900 border border-slate-700 rounded text-center text-xs py-1 text-white"
                          />
                          <button
                            onClick={() => setPosCart(prev => prev.map(i => i.productId === item.productId ? { ...i, qty: i.qty + 1 } : i))}
                            className="bg-slate-800 hover:bg-slate-700 p-1 rounded text-white"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          onClick={() => setPosCart(prev => prev.filter(i => i.productId !== item.productId))}
                          className="text-rose-400 hover:bg-rose-500/10 p-1 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3 border-t border-slate-800 pt-3">
                  <div className="grid grid-cols-2 gap-2">
                    <input value={posCustomerName} onChange={e => setPosCustomerName(e.target.value)} placeholder="اسم العميل (اختياري)" className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white" />
                    <input value={posCustomerPhone} onChange={e => setPosCustomerPhone(e.target.value)} placeholder="رقم الهاتف (اختياري)" className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white" />
                  </div>

                  <div className="flex items-center gap-2">
                    <select value={posDiscountType} onChange={e => setPosDiscountType(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-xs text-white">
                      <option value="amount">خصم (ج.م)</option>
                      <option value="percent">خصم (%)</option>
                    </select>
                    <input type="number" min="0" value={posDiscountValue} onChange={e => setPosDiscountValue(e.target.value)} placeholder="قيمة الخصم" className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white" />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">طريقة الدفع</label>
                    <select value={posPaymentMethodId} onChange={e => setPosPaymentMethodId(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white">
                      {paymentMethods.map(pm => (
                        <option key={pm.id} value={pm.id}>{pm.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-3 space-y-2 text-sm">
                <div className="flex justify-between text-slate-400">
                  <span>المجموع:</span><span>{posSubtotal.toFixed(2)} ج.م</span>
                </div>
                {posDiscountAmount > 0 && (
                  <div className="flex justify-between text-purple-400">
                    <span>الخصم:</span><span>- {posDiscountAmount.toFixed(2)} ج.م</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-lg font-bold pt-1">
                  <span className="text-slate-200">الإجمالي:</span>
                  <span className="text-emerald-400">{posGrandTotal.toFixed(2)} ج.م</span>
                </div>
                <button
                  disabled={posCart.length === 0}
                  onClick={handlePosCheckout}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold py-3 rounded-xl transition mt-2"
                >
                  إتمام البيع وإصدار الفاتورة
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'services' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white">الخدمات الإضافية</h1>
                <p className="text-slate-400 text-sm">إضافة خدمات مثل تزيين عيد ميلاد أو تجهيز قاعة، مع إمكانية إدارة لوجو المحل</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setShopNameInput(settings.shopName || DEFAULT_SETTINGS.shopName);
                    setLogoUrlInput(settings.logoUrl || '');
                    setActiveTab('settings');
                  }}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 border border-slate-700"
                >
                  <ImagePlus className="w-4 h-4 text-amber-400" /> إضافة / تعديل اللوجو
                </button>
                <button
                  onClick={() => setShowServiceModal(true)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" /> إضافة خدمة جديدة
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {services.map(srv => (
                <div key={srv.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex justify-between items-start">
                  <div>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded">خدمة</span>
                    <h3 className="font-bold text-lg text-white mt-2">{srv.name}</h3>
                    <p className="text-xs text-slate-400 mt-1">{srv.description}</p>
                    <p className="text-lg font-bold text-emerald-400 mt-3">{srv.price} ج.م</p>
                  </div>
                  <button
                    onClick={async () => {
                      if (window.confirm('حذف هذه الخدمة؟')) {
                        await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'services', srv.id));
                      }
                    }}
                    className="text-slate-500 hover:text-rose-400 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'treasuries' && (
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-white">الخزائن والبنوك (Banks & Treasuries)</h1>
                  <p className="text-slate-400 text-sm">متابعة أرصدة الخزنة النقدية والحسابات البنكية والمحافظ</p>
                </div>
                <button onClick={() => setShowTreasuryModal(true)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-medium flex items-center gap-2">
                  <Plus className="w-5 h-5" /> إضافة خزنة / بنك
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {treasuries.map(tr => (
                  <div key={tr.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs px-2.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                        {tr.type === 'bank' ? 'بنك / محفظة' : 'خزنة نقدية'}
                      </span>
                      {tr.type === 'bank' ? <Landmark className="w-5 h-5 text-indigo-400" /> : <Wallet className="w-5 h-5 text-emerald-400" />}
                    </div>
                    <h3 className="font-bold text-white text-lg">{tr.name}</h3>
                    <p className="text-2xl font-bold text-emerald-400">{Number(tr.balance || 0).toFixed(2)} ج.م</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2"><CreditCard className="w-5 h-5 text-amber-400" /> طرق الدفع (Payment Methods)</h2>
                  <p className="text-slate-400 text-sm">ربط كل طريقة دفع بالخزنة أو البنك الذي يتم التحصيل عليه</p>
                </div>
                <button onClick={() => setShowPaymentModal(true)} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2">
                  <Plus className="w-4 h-4" /> إضافة طريقة دفع
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {paymentMethods.map(pm => {
                  const tr = treasuries.find(t => t.id === pm.treasuryId);
                  return (
                    <div key={pm.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-white">{pm.name}</p>
                        <p className="text-xs text-slate-400">مربوطة بـ: {tr ? tr.name : 'غير محدد'}</p>
                      </div>
                      <button
                        onClick={async () => {
                          if (window.confirm('حذف طريقة الدفع؟')) {
                            await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'paymentMethods', pm.id));
                          }
                        }}
                        className="text-slate-500 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'expenses' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white">المصروفات</h1>
                <p className="text-slate-400 text-sm">يتم خصم كل مصروف تلقائياً من رصيد الخزنة المحددة ومن صافي اليوم</p>
              </div>
              <button onClick={() => setShowExpenseModal(true)} className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2.5 rounded-xl font-medium flex items-center gap-2">
                <Plus className="w-5 h-5" /> تسجيل مصروف جديد
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="p-4">التاريخ</th>
                      <th className="p-4">البيان / الوصف</th>
                      <th className="p-4">الخزنة</th>
                      <th className="p-4">المبلغ</th>
                      <th className="p-4">بواسطة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {expenses.map(exp => {
                      const tr = treasuries.find(t => t.id === exp.treasuryId);
                      return (
                        <tr key={exp.id} className="hover:bg-slate-800/40">
                          <td className="p-4 text-slate-400">{new Date(exp.timestamp).toLocaleString('ar-EG')}</td>
                          <td className="p-4 font-bold text-white">{exp.title}</td>
                          <td className="p-4 text-slate-300">{tr ? tr.name : '-'}</td>
                          <td className="p-4 font-bold text-rose-400">- {Number(exp.amount || 0).toFixed(2)} ج.م</td>
                          <td className="p-4 text-slate-400">{exp.byUser}</td>
                        </tr>
                      );
                    })}
                    {expenses.length === 0 && (
                      <tr><td colSpan={5} className="p-6 text-center text-slate-500">لا توجد مصروفات مسجلة بعد.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'shifts' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-white">شيفتات الكاشير</h1>
              <p className="text-slate-400 text-sm">فتح وإغلاق شيفت الكاشير ومتابعة مبيعات كل وردية</p>
            </div>

            {activeShift ? (
              <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full">شيفت مفتوح حالياً</span>
                  <h3 className="text-xl font-bold text-white mt-2">الكاشير: {activeShift.cashierName}</h3>
                  <p className="text-sm text-slate-300 mt-1">بدأ في: {new Date(activeShift.openedAt).toLocaleString('ar-EG')} • عهدة البداية: {activeShift.openingCash} ج.م</p>
                </div>
                <button
                  onClick={() => handleCloseShift(activeShift)}
                  className="bg-rose-600 hover:bg-rose-500 text-white px-6 py-3 rounded-xl font-bold"
                >
                  إغلاق الشيفت الحالي
                </button>
              </div>
            ) : (
              <form onSubmit={handleOpenShift} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-wrap items-end gap-4">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs text-slate-400 mb-1">عهدة بداية الشيفت (ج.م)</label>
                  <input type="number" min="0" value={shiftOpeningCash} onChange={e => setShiftOpeningCash(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white" />
                </div>
                <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl font-bold">
                  فتح شيفت جديد باسم ({currentUser.name})
                </button>
              </form>
            )}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-4">الكاشير</th>
                    <th className="p-4">وقت الفتح</th>
                    <th className="p-4">وقت الإغلاق</th>
                    <th className="p-4">عهدة البداية</th>
                    <th className="p-4">مبيعات الشيفت</th>
                    <th className="p-4">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {shifts.map(sh => (
                    <tr key={sh.id} className="hover:bg-slate-800/40">
                      <td className="p-4 font-bold text-white">{sh.cashierName}</td>
                      <td className="p-4 text-slate-400">{new Date(sh.openedAt).toLocaleString('ar-EG')}</td>
                      <td className="p-4 text-slate-400">{sh.closedAt ? new Date(sh.closedAt).toLocaleString('ar-EG') : '-'}</td>
                      <td className="p-4 text-slate-300">{sh.openingCash} ج.م</td>
                      <td className="p-4 font-bold text-emerald-400">{sh.totalSales ? `${Number(sh.totalSales).toFixed(2)} ج.م` : '-'}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-xs ${sh.status === 'open' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                          {sh.status === 'open' ? 'مفتوح' : 'مغلق'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
              <button onClick={() => setShowProductModal(true)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-medium flex items-center gap-2">
                <Plus className="w-5 h-5" /> إضافة مشروب جديد
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {menu.map(prod => {
                const cost = calculateProductCost(prod.recipe);
                const sell = Number(prod.sellPrice) || 0;
                const profit = sell - cost;
                return (
                  <div key={prod.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <span className="text-xs text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">{prod.category}</span>
                          <h3 className="font-bold text-lg text-white mt-1.5">{prod.name}</h3>
                        </div>
                        <button onClick={async () => { if (window.confirm('حذف؟')) await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'menu', prod.id)); }} className="text-slate-500 hover:text-rose-400 p-1">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="border-t border-slate-800 pt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="bg-slate-950 p-2 rounded-lg"><p className="text-[11px] text-slate-400">التكلفة</p><p className="font-bold text-rose-400 text-sm">{cost.toFixed(2)}</p></div>
                      <div className="bg-slate-950 p-2 rounded-lg"><p className="text-[11px] text-slate-400">البيع</p><p className="font-bold text-white text-sm">{sell}</p></div>
                      <div className="bg-slate-950 p-2 rounded-lg"><p className="text-[11px] text-slate-400">الربح</p><p className="font-bold text-emerald-400 text-sm">{profit.toFixed(2)}</p></div>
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
              <button onClick={() => setShowIngModal(true)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-medium flex items-center gap-2">
                <Plus className="w-5 h-5" /> إضافة مادة خام جديدة
              </button>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr><th className="p-4">المادة الخام</th><th className="p-4">الرصيد</th><th className="p-4">الحد الأدنى</th><th className="p-4">تكلفة الوحدة</th><th className="p-4">إجراءات</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {inventory.map(item => (
                      <tr key={item.id} className="hover:bg-slate-800/40">
                        <td className="p-4 font-bold text-white">{item.name}</td>
                        <td className="p-4 font-bold text-emerald-400">{Number(item.stock).toFixed(1)} {item.unit}</td>
                        <td className="p-4 text-slate-400">{item.minStock} {item.unit}</td>
                        <td className="p-4 text-slate-300">{item.costPerUnit} ج.م</td>
                        <td className="p-4 flex gap-2">
                          <button onClick={() => setRestockModal(item)} className="bg-emerald-600/20 text-emerald-400 px-3 py-1 rounded-lg text-xs">+ توريد</button>
                          <button onClick={async () => { if (window.confirm('حذف؟')) await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'inventory', item.id)); }} className="text-rose-400 p-1"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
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
                <h1 className="text-2xl font-bold text-white">إدارة المستخدمين وكلمات المرور</h1>
                <p className="text-slate-400 text-sm">إضافة موظفين، تعديل كلمة المرور والصلاحيات، وتفعيل التغيير فوراً</p>
              </div>
              <button
                onClick={() => { setEditingUser(null); setShowUserModal(true); }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl font-medium flex items-center gap-2"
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
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => { setEditingUser(u); setShowUserModal(true); }}
                        title="تعديل كلمة المرور والصلاحيات"
                        className="text-slate-400 hover:text-indigo-400 p-1.5 rounded-lg"
                      >
                        <KeyRound className="w-4 h-4" />
                      </button>
                      {u.id !== 'admin-1' && (
                        <button onClick={async () => { if (window.confirm('حذف؟')) await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'users', u.id)); }} className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs flex justify-between items-center">
                    <span className="text-slate-400">كلمة المرور الحالية:</span>
                    <span className="font-mono font-bold text-amber-400">{u.pin}</span>
                  </div>
                  <button
                    onClick={() => { setEditingUser(u); setShowUserModal(true); }}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 py-2 rounded-xl text-xs font-medium transition"
                  >
                    تغيير كلمة المرور / الصلاحيات
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-6 h-6 text-indigo-400" /> التقارير والرسم البياني
                </h1>
                <p className="text-slate-400 text-sm">اختر نوع التقرير والفترة الزمنية لتحديث الأرقام والرسم البياني والجدول تلقائياً</p>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">اختر نوع التقرير</label>
                <select
                  value={reportTypeFilter}
                  onChange={e => setReportTypeFilter(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="all">تقرير شامل (رومات + كاشير + مصروفات)</option>
                  <option value="room_session">تقرير جلسات الرومات فقط</option>
                  <option value="pos_direct">تقرير الكاشير المباشر (تيك أواي) فقط</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">اختر الفترة الزمنية</label>
                <select
                  value={reportPeriodFilter}
                  onChange={e => setReportPeriodFilter(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="today">اليوم فقط</option>
                  <option value="7d">آخر 7 أيام</option>
                  <option value="30d">آخر 30 يوماً</option>
                  <option value="all">كل الفترات المسجلة</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-xs text-slate-400">إجمالي الإيراد</p>
                <p className="text-lg font-bold text-white mt-1">{customReportData.grossRevenue.toFixed(2)} ج.م</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-xs text-slate-400">إيراد التايمات</p>
                <p className="text-lg font-bold text-amber-400 mt-1">{customReportData.playingTotal.toFixed(2)} ج.م</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-xs text-slate-400">المشاريب والخدمات</p>
                <p className="text-lg font-bold text-sky-400 mt-1">{customReportData.ordersTotal.toFixed(2)} ج.م</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-xs text-slate-400">الخصومات</p>
                <p className="text-lg font-bold text-purple-400 mt-1">{customReportData.discountsTotal.toFixed(2)} ج.م</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
                <p className="text-xs text-slate-400">المصروفات</p>
                <p className="text-lg font-bold text-rose-400 mt-1">{customReportData.expensesTotal.toFixed(2)} ج.م</p>
              </div>
              <div className="bg-emerald-950/50 border border-emerald-500/40 p-4 rounded-2xl">
                <p className="text-xs text-emerald-300 font-bold">الصافي للفترة</p>
                <p className="text-lg font-bold text-emerald-400 mt-1">{customReportData.netCash.toFixed(2)} ج.م</p>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-lg font-bold text-white">الرسم البياني للإيرادات والمصروفات</h2>
                <div className="flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block"></span> الإيرادات
                  </span>
                  {reportTypeFilter === 'all' && (
                    <span className="flex items-center gap-1.5 text-rose-400">
                      <span className="w-3 h-3 rounded-sm bg-rose-500 inline-block"></span> المصروفات
                    </span>
                  )}
                </div>
              </div>

              {customReportData.chartSeries.length === 0 ? (
                <p className="text-center text-slate-500 py-8 text-sm">لا توجد بيانات كافية لرسم المخطط لهذه الفلاتر.</p>
              ) : (
                <RevenueExpenseChart series={customReportData.chartSeries} showExpenses={reportTypeFilter === 'all'} />
              )}
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="p-4">التاريخ</th>
                      <th className="p-4">المصدر / الروم</th>
                      <th className="p-4">العميل</th>
                      <th className="p-4">التايم</th>
                      <th className="p-4">المشاريب/الخدمات</th>
                      <th className="p-4">الخصم</th>
                      <th className="p-4">الإجمالي</th>
                      <th className="p-4">الدفع</th>
                      <th className="p-4">عرض</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {customReportData.filteredSales.map(sale => (
                      <tr key={sale.id} className="hover:bg-slate-800/40">
                        <td className="p-4 text-slate-300 text-xs">{new Date(sale.timestamp).toLocaleString('ar-EG')}</td>
                        <td className="p-4 font-bold text-white">{sale.roomName}</td>
                        <td className="p-4 text-slate-300 text-xs">{sale.customerName || '-'}{sale.customerPhone ? ` (${sale.customerPhone})` : ''}</td>
                        <td className="p-4 text-slate-300">{Number(sale.playingTotal || 0).toFixed(2)}</td>
                        <td className="p-4 text-slate-300">{Number(sale.ordersTotal || 0).toFixed(2)}</td>
                        <td className="p-4 text-purple-400">{Number(sale.discountAmount || 0).toFixed(2)}</td>
                        <td className="p-4 font-bold text-emerald-400">{Number(sale.grandTotal || 0).toFixed(2)} ج.م</td>
                        <td className="p-4 text-xs text-slate-300">{sale.paymentMethodName || 'كاش'}</td>
                        <td className="p-4"><button onClick={() => setInvoiceModal(sale)} className="text-indigo-400 hover:underline text-xs">الفاتورة</button></td>
                      </tr>
                    ))}
                    {customReportData.filteredSales.length === 0 && (
                      <tr><td colSpan={9} className="p-6 text-center text-slate-500">لا توجد فواتير مطابقة للاختيار الحالي.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="max-w-xl space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-white">إعدادات المحل واللوجو</h1>
              <p className="text-slate-400 text-sm">اسم المحل واللوجو سيظهران تلقائياً في القائمة الجانبية وصفحة الدخول وعلى الفاتورة المطبوعة</p>
            </div>
            <form onSubmit={handleSaveSettings} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div>
                <label className="block text-sm text-slate-300 mb-2">اسم المحل</label>
                <input required value={shopNameInput} onChange={e => setShopNameInput(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white" />
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-2">لوجو المحل (ارفع صورة أو ضع رابط صورة)</label>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 mb-2" />
                <input value={logoUrlInput} onChange={e => setLogoUrlInput(e.target.value)} placeholder="أو الصق رابط صورة مباشر (https://...)" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white" />
              </div>
              {logoUrlInput && (
                <div className="flex items-center justify-between gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-3">
                    <img src={logoUrlInput} alt="Preview" className="w-16 h-16 object-contain rounded-lg bg-white p-1" />
                    <span className="text-xs text-slate-400">معاينة اللوجو</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLogoUrlInput('')}
                    className="text-xs text-rose-400 hover:underline"
                  >
                    إزالة اللوجو
                  </button>
                </div>
              )}
              <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold w-full">
                حفظ الإعدادات واللوجو
              </button>
            </form>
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
                ...data, status: 'available', activeSession: null, reservations: []
              });
            }
            setShowRoomModal(false);
          }}
        />
      )}

      {showOrderModal && (
        <RoomOrderModal
          room={showOrderModal}
          menu={menu}
          services={services}
          onClose={() => setShowOrderModal(null)}
          onAdd={async (item, qty, isService) => {
            await addOrderToRoom(showOrderModal, item, qty, isService);
            setShowOrderModal(null);
          }}
        />
      )}

      {checkoutRoomModal && (
        <RoomCheckoutModal
          room={checkoutRoomModal}
          playingCost={calculateSessionCost(checkoutRoomModal.activeSession)}
          paymentMethods={paymentMethods}
          onClose={() => setCheckoutRoomModal(null)}
          onConfirm={confirmRoomCheckout}
        />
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
            await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'inventory', restockModal.id), { stock: totalQty, costPerUnit: avgCost });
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

      {showServiceModal && (
        <ServiceModal
          onClose={() => setShowServiceModal(false)}
          onSave={async (srvData) => {
            await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'services'), srvData);
            setShowServiceModal(false);
          }}
        />
      )}

      {showTreasuryModal && (
        <TreasuryModal
          onClose={() => setShowTreasuryModal(false)}
          onSave={async (data) => {
            await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'treasuries'), data);
            setShowTreasuryModal(false);
          }}
        />
      )}

      {showPaymentModal && (
        <PaymentMethodModal
          treasuries={treasuries}
          onClose={() => setShowPaymentModal(false)}
          onSave={async (data) => {
            await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'paymentMethods'), data);
            setShowPaymentModal(false);
          }}
        />
      )}

      {showExpenseModal && (
        <ExpenseModal
          treasuries={treasuries}
          onClose={() => setShowExpenseModal(false)}
          onSave={async (data) => {
            await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'expenses'), {
              ...data, byUser: currentUser.name, timestamp: Date.now()
            });
            await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'treasuries', data.treasuryId), {
              balance: increment(-Number(data.amount))
            });
            setShowExpenseModal(false);
          }}
        />
      )}

      {showUserModal && (
        <UserModal
          user={editingUser}
          onClose={() => { setShowUserModal(false); setEditingUser(null); }}
          onSave={async (userData) => {
            if (editingUser) {
              const userRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'users', editingUser.id);
              await updateDoc(userRef, userData);
              if (currentUser?.id === editingUser.id) {
                setCurrentUser(prev => ({ ...prev, ...userData }));
              }
            } else {
              await addDoc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'users'), userData);
            }
            setShowUserModal(false);
            setEditingUser(null);
          }}
        />
      )}

      {invoiceModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-white text-slate-900 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="text-center border-b border-dashed border-slate-300 pb-4 mb-4">
              {settings.logoUrl && (
                <img src={settings.logoUrl} alt="Shop Logo" className="w-16 h-16 object-contain mx-auto mb-2" />
              )}
              <h3 className="font-bold text-xl">{settings.shopName}</h3>
              <p className="text-xs text-slate-500 mt-1">{new Date(invoiceModal.timestamp).toLocaleString('ar-EG')}</p>
              <p className="text-xs font-semibold text-slate-700 mt-1">{invoiceModal.roomName}</p>
              {(invoiceModal.customerName || invoiceModal.customerPhone) && (
                <p className="text-xs text-slate-600 mt-1">
                  العميل: {invoiceModal.customerName || '-'} {invoiceModal.customerPhone ? `| ${invoiceModal.customerPhone}` : ''}
                </p>
              )}
              <p className="text-[11px] text-slate-500 mt-0.5">طريقة الدفع: {invoiceModal.paymentMethodName || 'كاش'}</p>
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
              {Number(invoiceModal.discountAmount || 0) > 0 && (
                <div className="flex justify-between text-purple-700">
                  <span>الخصم</span>
                  <span className="font-bold">- {Number(invoiceModal.discountAmount).toFixed(2)} ج.م</span>
                </div>
              )}
            </div>

            <div className="flex justify-between text-lg font-bold mb-6">
              <span>الإجمالي المطلوب:</span>
              <span>{Number(invoiceModal.grandTotal || 0).toFixed(2)} ج.م</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => window.print()} className="bg-slate-900 text-white py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5">
                <Printer className="w-4 h-4" /> طباعة
              </button>
              <button onClick={() => setInvoiceModal(null)} className="bg-slate-200 text-slate-800 py-2.5 rounded-xl text-sm font-bold">
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RevenueExpenseChart({ series, showExpenses }) {
  const maxVal = Math.max(
    1,
    ...series.map(d => Math.max(Number(d.revenue) || 0, showExpenses ? (Number(d.expenses) || 0) : 0))
  );

  const barWidth = 24;
  const gap = showExpenses ? 28 : 22;
  const chartHeight = 190;
  const topPad = 24;
  const bottomPad = 28;
  const svgWidth = Math.max(360, series.length * (barWidth * (showExpenses ? 2 : 1) + gap) + 40);
  const svgHeight = chartHeight + topPad + bottomPad;

  return (
    <div className="w-full overflow-x-auto pb-2">
      <svg
        width={svgWidth}
        height={svgHeight}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="mx-auto select-none"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = topPad + chartHeight * (1 - ratio);
          return (
            <line
              key={idx}
              x1={16}
              x2={svgWidth - 16}
              y1={y}
              y2={y}
              stroke="#1e293b"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          );
        })}

        {series.map((item, idx) => {
          const groupWidth = showExpenses ? barWidth * 2 + 4 : barWidth;
          const xStart = 24 + idx * (groupWidth + gap);

          const revVal = Number(item.revenue) || 0;
          const revH = Math.max(2, (revVal / maxVal) * (chartHeight - 10));
          const revY = topPad + chartHeight - revH;

          const expVal = Number(item.expenses) || 0;
          const expH = Math.max(2, (expVal / maxVal) * (chartHeight - 10));
          const expY = topPad + chartHeight - expH;

          return (
            <g key={item.key}>
              <rect
                x={xStart}
                y={revY}
                width={barWidth}
                height={revH}
                rx="4"
                fill="#10b981"
              />
              <text
                x={xStart + barWidth / 2}
                y={revY - 5}
                textAnchor="middle"
                fill="#6ee7b7"
                fontSize="10"
                fontWeight="bold"
              >
                {revVal > 0 ? Math.round(revVal) : ''}
              </text>

              {showExpenses && (
                <>
                  <rect
                    x={xStart + barWidth + 4}
                    y={expY}
                    width={barWidth}
                    height={expH}
                    rx="4"
                    fill="#f43f5e"
                  />
                  <text
                    x={xStart + barWidth + 4 + barWidth / 2}
                    y={expY - 5}
                    textAnchor="middle"
                    fill="#fda4af"
                    fontSize="10"
                    fontWeight="bold"
                  >
                    {expVal > 0 ? Math.round(expVal) : ''}
                  </text>
                </>
              )}

              <text
                x={xStart + groupWidth / 2}
                y={topPad + chartHeight + 18}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="11"
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function RoomFormModal({ room, onClose, onSave }) {
  const [name, setName] = useState(room?.name || '');
  const [consoleType, setConsoleType] = useState(room?.consoleType || 'PS5');
  const [singlePrice, setSinglePrice] = useState(room?.singlePrice || 40);
  const [multiPrice, setMultiPrice] = useState(room?.multiPrice || 60);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form onSubmit={(e) => { e.preventDefault(); onSave({ name, consoleType, singlePrice: Number(singlePrice), multiPrice: Number(multiPrice) }); }} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
        <h3 className="font-bold text-lg text-white">{room ? 'تعديل بيانات الروم' : 'إضافة روم جديدة'}</h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">اسم الروم</label>
            <input required value={name} onChange={e => setName(e.target.value)} placeholder="Room 4" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">نوع الجهاز</label>
            <select value={consoleType} onChange={e => setConsoleType(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
              <option value="PS5">PS5</option>
              <option value="PS4">PS4</option>
            </select>
          </div>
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

function RoomOrderModal({ room, menu, services, onClose, onAdd }) {
  const [qty, setQty] = useState(1);
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-lg space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-lg text-white">إضافة طلب أو خدمة إلى {room.name}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="flex items-center gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
          <span className="text-xs text-slate-300 font-bold">الكمية / العدد:</span>
          <input type="number" min="1" value={qty} onChange={e => setQty(Math.max(1, Number(e.target.value) || 1))} className="w-24 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-center text-white font-bold" />
        </div>
        <div className="space-y-3 max-h-80 overflow-y-auto">
          <p className="text-xs font-bold text-indigo-400">المشروبات</p>
          <div className="grid grid-cols-2 gap-2">
            {menu.map(prod => (
              <button key={prod.id} onClick={() => onAdd(prod, qty, false)} className="bg-slate-950 hover:bg-indigo-600/20 border border-slate-800 hover:border-indigo-500 p-3 rounded-xl text-right">
                <p className="font-bold text-white text-sm">{prod.name}</p>
                <p className="text-emerald-400 font-bold text-xs mt-1">{prod.sellPrice} ج.م</p>
              </button>
            ))}
          </div>
          <p className="text-xs font-bold text-amber-400 pt-2">الخدمات الإضافية</p>
          <div className="grid grid-cols-2 gap-2">
            {services.map(srv => (
              <button key={srv.id} onClick={() => onAdd(srv, qty, true)} className="bg-slate-950 hover:bg-amber-600/20 border border-slate-800 hover:border-amber-500 p-3 rounded-xl text-right">
                <p className="font-bold text-white text-sm">{srv.name}</p>
                <p className="text-amber-400 font-bold text-xs mt-1">{srv.price} ج.م</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function RoomCheckoutModal({ room, playingCost, paymentMethods, onClose, onConfirm }) {
  const orders = room.activeSession?.orders || [];
  const ordersTotal = orders.reduce((s, o) => s + ((Number(o.sellPrice) || 0) * (Number(o.qty) || 0)), 0);
  const subtotal = playingCost + ordersTotal;
  const [discountType, setDiscountType] = useState('amount');
  const [discountValue, setDiscountValue] = useState(0);
  const [paymentMethodId, setPaymentMethodId] = useState(paymentMethods[0]?.id || 'pm-cash');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const discountAmount = discountType === 'percent'
    ? Math.min(subtotal, (subtotal * (Number(discountValue) || 0)) / 100)
    : Math.min(subtotal, Number(discountValue) || 0);
  const finalTotal = Math.max(0, subtotal - discountAmount);

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm({ room, paymentMethodId, discountType, discountValue, customerName, customerPhone });
        }}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4"
      >
        <h3 className="font-bold text-lg text-white">إنهاء وحساب {room.name}</h3>
        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-sm space-y-1">
          <div className="flex justify-between text-slate-400"><span>حساب اللعب:</span><span className="text-white">{playingCost.toFixed(2)} ج.م</span></div>
          <div className="flex justify-between text-slate-400"><span>المشاريب والخدمات:</span><span className="text-white">{ordersTotal.toFixed(2)} ج.م</span></div>
          <div className="flex justify-between text-slate-300 font-bold border-t border-slate-800 pt-1"><span>المجموع:</span><span>{subtotal.toFixed(2)} ج.م</span></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="اسم العميل (اختياري)" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
          <input value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} placeholder="رقم الهاتف (اختياري)" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
        </div>
        <div className="flex gap-2">
          <select value={discountType} onChange={e => setDiscountType(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white">
            <option value="amount">خصم (ج.م)</option>
            <option value="percent">خصم (%)</option>
          </select>
          <input type="number" min="0" value={discountValue} onChange={e => setDiscountValue(e.target.value)} placeholder="قيمة الخصم" className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">طريقة الدفع</label>
          <select value={paymentMethodId} onChange={e => setPaymentMethodId(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white">
            {paymentMethods.map(pm => <option key={pm.id} value={pm.id}>{pm.name}</option>)}
          </select>
        </div>
        <div className="flex justify-between items-center text-lg font-bold text-emerald-400 pt-2">
          <span>الإجمالي النهائي:</span><span>{finalTotal.toFixed(2)} ج.م</span>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-bold">تأكيد وإصدار الفاتورة</button>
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
      <form onSubmit={(e) => { e.preventDefault(); onSave({ customerName, time }); }} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
        <h3 className="font-bold text-lg text-white">حجز مسبق لـ {room.name}</h3>
        <input required value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="اسم العميل / الهاتف" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <input required type="time" value={time} onChange={e => setTime(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">حفظ</button>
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
      <form onSubmit={(e) => { e.preventDefault(); onSave({ name, unit, stock: Number(stock), minStock: Number(minStock), costPerUnit: Number(costPerUnit) }); }} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
        <h3 className="font-bold text-lg text-white">إضافة مادة خام جديدة</h3>
        <input required value={name} onChange={e => setName(e.target.value)} placeholder="اسم المادة" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <div className="grid grid-cols-2 gap-3">
          <select value={unit} onChange={e => setUnit(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
            <option value="جرام">جرام</option><option value="مل">مل</option><option value="قطعة">قطعة</option><option value="زجاجة">زجاجة</option>
          </select>
          <input required type="number" step="0.001" value={costPerUnit} onChange={e => setCostPerUnit(e.target.value)} placeholder="التكلفة" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input required type="number" value={stock} onChange={e => setStock(e.target.value)} placeholder="الرصيد" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
          <input required type="number" value={minStock} onChange={e => setMinStock(e.target.value)} placeholder="حد التنبيه" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">حفظ</button>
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
      <form onSubmit={(e) => { e.preventDefault(); onSave(Number(addedQty), Number(newUnitCost)); }} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
        <h3 className="font-bold text-lg text-white">توريد: {item.name}</h3>
        <input required type="number" value={addedQty} onChange={e => setAddedQty(e.target.value)} placeholder="الكمية" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <input required type="number" step="0.001" value={newUnitCost} onChange={e => setNewUnitCost(e.target.value)} placeholder="سعر الوحدة" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-emerald-600 text-white px-5 py-2 rounded-xl font-medium">إضافة</button>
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
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form onSubmit={(e) => { e.preventDefault(); onSave({ name, category, sellPrice: Number(sellPrice), recipe }); }} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
        <h3 className="font-bold text-lg text-white">إضافة مشروب جديد</h3>
        <input required value={name} onChange={e => setName(e.target.value)} placeholder="اسم المشروب" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <input required value={category} onChange={e => setCategory(e.target.value)} placeholder="التصنيف" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <input required type="number" value={sellPrice} onChange={e => setSellPrice(e.target.value)} placeholder="سعر البيع" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <button type="button" onClick={() => inventory.length && setRecipe([...recipe, { ingredientId: inventory[0].id, quantity: 1 }])} className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg">+ إضافة مكون خام</button>
        {recipe.map((row, idx) => (
          <div key={idx} className="flex gap-2">
            <select value={row.ingredientId} onChange={e => { const u = [...recipe]; u[idx].ingredientId = e.target.value; setRecipe(u); }} className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white">
              {inventory.map(ing => <option key={ing.id} value={ing.id}>{ing.name}</option>)}
            </select>
            <input type="number" step="0.1" value={row.quantity} onChange={e => { const u = [...recipe]; u[idx].quantity = Number(e.target.value); setRecipe(u); }} className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white" />
          </div>
        ))}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">حفظ</button>
        </div>
      </form>
    </div>
  );
}

function ServiceModal({ onClose, onSave }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState(0);
  const [description, setDescription] = useState('');
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form onSubmit={(e) => { e.preventDefault(); onSave({ name, price: Number(price), description }); }} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
        <h3 className="font-bold text-lg text-white">إضافة خدمة جديدة</h3>
        <input required value={name} onChange={e => setName(e.target.value)} placeholder="مثال: تزيين عيد ميلاد" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <input required type="number" min="0" value={price} onChange={e => setPrice(e.target.value)} placeholder="السعر (ج.م)" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <input value={description} onChange={e => setDescription(e.target.value)} placeholder="وصف مختصر" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">حفظ</button>
        </div>
      </form>
    </div>
  );
}

function TreasuryModal({ onClose, onSave }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('treasury');
  const [balance, setBalance] = useState(0);
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form onSubmit={(e) => { e.preventDefault(); onSave({ name, type, balance: Number(balance) }); }} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
        <h3 className="font-bold text-lg text-white">إضافة خزنة أو بنك</h3>
        <input required value={name} onChange={e => setName(e.target.value)} placeholder="اسم الخزنة / البنك" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <select value={type} onChange={e => setType(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
          <option value="treasury">خزنة نقدية</option>
          <option value="bank">بنك / محفظة إلكترونية</option>
        </select>
        <input type="number" value={balance} onChange={e => setBalance(e.target.value)} placeholder="الرصيد الافتتاحي" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">حفظ</button>
        </div>
      </form>
    </div>
  );
}

function PaymentMethodModal({ treasuries, onClose, onSave }) {
  const [name, setName] = useState('');
  const [treasuryId, setTreasuryId] = useState(treasuries[0]?.id || '');
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form onSubmit={(e) => { e.preventDefault(); onSave({ name, treasuryId }); }} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
        <h3 className="font-bold text-lg text-white">إضافة طريقة دفع</h3>
        <input required value={name} onChange={e => setName(e.target.value)} placeholder="مثال: فيزا بنك مصر" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <select value={treasuryId} onChange={e => setTreasuryId(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
          {treasuries.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">حفظ</button>
        </div>
      </form>
    </div>
  );
}

function ExpenseModal({ treasuries, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState(0);
  const [treasuryId, setTreasuryId] = useState(treasuries[0]?.id || '');
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form onSubmit={(e) => { e.preventDefault(); onSave({ title, amount: Number(amount), treasuryId }); }} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
        <h3 className="font-bold text-lg text-white">تسجيل مصروف جديد</h3>
        <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="بيان المصروف (كهرباء، صيانة...)" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <input required type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="المبلغ (ج.م)" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <select value={treasuryId} onChange={e => setTreasuryId(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
          {treasuries.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-rose-600 text-white px-5 py-2 rounded-xl font-medium">حفظ وخصم</button>
        </div>
      </form>
    </div>
  );
}

function UserModal({ user, onClose, onSave }) {
  const [name, setName] = useState(user?.name || '');
  const [role, setRole] = useState(user?.role || 'cashier');
  const [pin, setPin] = useState(user?.pin || DEFAULT_PIN);
  const [permissions, setPermissions] = useState(
    Array.isArray(user?.permissions) && user.permissions.length
      ? user.permissions
      : ['rooms', 'pos', 'services', 'shifts', 'expenses']
  );

  const allPerms = [
    { id: 'dashboard', label: 'لوحة القيادة' },
    { id: 'rooms', label: 'الرومات' },
    { id: 'pos', label: 'الكاشير' },
    { id: 'services', label: 'الخدمات' },
    { id: 'menu', label: 'المشروبات' },
    { id: 'inventory', label: 'المخزون' },
    { id: 'treasuries', label: 'الخزائن والبنوك' },
    { id: 'expenses', label: 'المصروفات' },
    { id: 'shifts', label: 'الشيفتات' },
    { id: 'reports', label: 'التقارير' },
    { id: 'users', label: 'المستخدمين' },
    { id: 'settings', label: 'الإعدادات' },
  ];

  const togglePerm = (id) => setPermissions(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <form onSubmit={(e) => { e.preventDefault(); onSave({ name, role, pin: String(pin).trim(), permissions }); }} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4">
        <h3 className="font-bold text-lg text-white">{user ? `تعديل بيانات: ${user.name}` : 'إضافة مستخدم جديد'}</h3>
        <input required value={name} onChange={e => setName(e.target.value)} placeholder="اسم الموظف" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
        <div className="grid grid-cols-2 gap-3">
          <select value={role} onChange={e => setRole(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
            <option value="cashier">كاشير</option>
            <option value="admin">مدير</option>
          </select>
          <input required value={pin} onChange={e => setPin(e.target.value)} placeholder="كلمة المرور الجديدة" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono" />
        </div>
        <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
          {allPerms.map(p => (
            <label key={p.id} className="flex items-center gap-2 text-xs text-slate-300 bg-slate-950 p-2 rounded-lg border border-slate-800 cursor-pointer">
              <input type="checkbox" checked={permissions.includes(p.id)} onChange={() => togglePerm(p.id)} className="accent-indigo-600" />
              <span>{p.label}</span>
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400">إلغاء</button>
          <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium">حفظ التعديلات</button>
        </div>
      </form>
    </div>
  );
}
