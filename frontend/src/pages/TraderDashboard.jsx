import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import {
  Wallet,
  Plus,
  Clock,
  CheckCircle,
  TrendingUp,
  LogOut,
  Edit,
  Trash2,
  ArrowDownCircle,
  ArrowUpCircle,
  AlertTriangle,
  BarChart2,
  Paperclip,
} from 'lucide-react';
import SkiPayLogo from '../components/SkiPayLogo';
import ThemeToggle from '../components/ThemeToggle';

const DISPUTE_MOCK = [
  { id: 1, date: '2026-03-01', title: 'Неподтвержденный платеж' },
  { id: 2, date: '2026-03-04', title: 'Платеж в обработке' },
  { id: 3, date: '2026-03-07', title: 'Ожидает ответа клиента' },
];

const TraderDashboard = () => {
  const { user, token, logout, API_URL } = useContext(AuthContext);

  const [activeTab, setActiveTab] = useState('income');
  const [cards, setCards] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState(null);
  const [depositWallet, setDepositWallet] = useState('');
  const [showAddCard, setShowAddCard] = useState(false);
  const [editingCard, setEditingCard] = useState(null);
  const [isWorking, setIsWorking] = useState(false);
  const [payouts, setPayouts] = useState([]);

  const [cardForm, setCardForm] = useState({
    card_number: '',
    bank_name: '',
    holder_name: '',
    limit: '',
    currency: 'UAH',
    card_name: ''
  });

  useEffect(() => {
    fetchCards();
    fetchTransactions();
    fetchStats();
    fetchDepositWallet();
    fetchTraderInfo();
    fetchPayouts();

    const interval = setInterval(() => {
      fetchTransactions();
      fetchStats();
      fetchPayouts();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  const fetchCards = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/trader/cards`, authHeaders);
      setCards(res.data);
    } catch {
      toast.error('Ошибка загрузки карт');
    }
  };

  const fetchTransactions = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/trader/transactions`, authHeaders);
      setTransactions(res.data);
    } catch {
      toast.error('Ошибка загрузки транзакций');
    }
  };

  const fetchStats = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/stats`, authHeaders);
      setStats(res.data);
    } catch {
      // silent
    }
  };

  const fetchDepositWallet = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/settings/public`);
      setDepositWallet(res.data.deposit_wallet_address);
    } catch {
      // silent
    }
  };

  const fetchTraderInfo = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/trader/info`, authHeaders);
      setIsWorking(res.data.is_working);
    } catch {
      // silent
    }
  };

  const fetchPayouts = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/trader/payouts`, authHeaders);
      setPayouts(res.data);
    } catch {
      // silent
    }
  };

  const toggleWork = async () => {
    try {
      const res = await axios.post(`${API_URL}/api/trader/toggle-work`, {}, authHeaders);
      setIsWorking(res.data.is_working);
      toast.success(res.data.message);
      fetchStats();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Ошибка переключения статуса');
    }
  };

  const addCard = async () => {
    if (!cardForm.card_number || !cardForm.bank_name || !cardForm.holder_name || !cardForm.limit) {
      toast.error('Заполните все поля');
      return;
    }

    try {
      await axios.post(
        `${API_URL}/api/trader/cards`,
        { ...cardForm, limit: parseFloat(cardForm.limit) },
        authHeaders
      );
      toast.success('Карта добавлена!');
      setShowAddCard(false);
      setCardForm({ card_number: '', bank_name: '', holder_name: '', limit: '', currency: 'UAH', card_name: '' });
      fetchCards();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Ошибка добавления карты');
    }
  };

  const updateCard = async () => {
    if (!editingCard) return;
    try {
      const updateData = {};
      if (editingCard.limit) updateData.limit = parseFloat(editingCard.limit);
      if (editingCard.status) updateData.status = editingCard.status;
      if (editingCard.card_name !== undefined) updateData.card_name = editingCard.card_name;

      await axios.put(`${API_URL}/api/trader/cards/${editingCard.id}`, updateData, authHeaders);
      toast.success('Карта обновлена!');
      setEditingCard(null);
      fetchCards();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Ошибка обновления карты');
    }
  };

  const deleteCard = async (cardId) => {
    if (!window.confirm('Удалить карту?')) return;
    try {
      await axios.delete(`${API_URL}/api/trader/cards/${cardId}`, authHeaders);
      toast.success('Карта удалена');
      fetchCards();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Ошибка удаления карты');
    }
  };

  const confirmPayment = async (txId) => {
    try {
      const res = await axios.post(`${API_URL}/api/trader/confirm-payment/${txId}`, {}, authHeaders);
      toast.success(`Подтверждено! ${res.data.usdt_sent_to_user} USDT отправлено клиенту`);
      fetchTransactions();
      fetchStats();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Ошибка подтверждения');
    }
  };

  const confirmPayout = async (payoutId) => {
    try {
      const res = await axios.post(`${API_URL}/api/trader/payout/${payoutId}/confirm`, {}, authHeaders);
      toast.success(`Выплата подтверждена! +${res.data.usdt_received} USDT`);
      fetchPayouts();
      fetchStats();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Ошибка подтверждения выплаты');
    }
  };

  const confirmPayoutWithFile = async (payoutId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await axios.post(
        `${API_URL}/api/trader/payout/${payoutId}/confirm-with-receipt`,
        formData,
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } }
      );
      toast.success(`Выплата подтверждена с чеком! +${res.data.usdt_received} USDT`);
      fetchPayouts();
      fetchStats();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Ошибка подтверждения выплаты');
    }
  };

  const pendingTransactions = transactions.filter(tx => tx.status === 'user_confirmed');
  const completedTransactions = transactions.filter(tx => tx.status === 'completed');
  const pendingPayouts = payouts.filter(p => p.status === 'pending');
  const completedPayouts = payouts.filter(p => p.status === 'confirmed');

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="glass-card rounded-2xl p-4 sm:p-6 mb-6 animate-fade-in">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <SkiPayLogo size="large" />
                  <span className="text-2xl font-bold gradient-text">Trader</span>
                </div>
                <p className="text-gray-600 mt-1">{user.email}</p>
              </div>
              <Button
                onClick={toggleWork}
                className={`btn-glass ${isWorking ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-gray-600 hover:bg-gray-700 text-white'}`}
              >
                {isWorking ? '🟢 В работе' : '⚫ Не работаю'}
              </Button>
            </div>
            <div className="flex items-center gap-3 self-start lg:self-auto">
              <ThemeToggle />
              <Button variant="outline" onClick={logout} className="glass-card">
                <LogOut className="mr-2 h-4 w-4" />
                Выход
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-6">
          <Button className={activeTab === 'income' ? 'btn-glass bg-black text-white' : 'glass-card'} onClick={() => setActiveTab('income')}>
            <ArrowDownCircle className="mr-2 h-4 w-4" /> ВХОД
          </Button>
          <Button className={activeTab === 'outcome' ? 'btn-glass bg-black text-white' : 'glass-card'} onClick={() => setActiveTab('outcome')}>
            <ArrowUpCircle className="mr-2 h-4 w-4" /> ВЫХОД
          </Button>
          <Button className={activeTab === 'disputes' ? 'btn-glass bg-black text-white' : 'glass-card'} onClick={() => setActiveTab('disputes')}>
            <AlertTriangle className="mr-2 h-4 w-4" /> ДИСПУТЫ
          </Button>
          <Button className={activeTab === 'analytics' ? 'btn-glass bg-black text-white' : 'glass-card'} onClick={() => setActiveTab('analytics')}>
            <BarChart2 className="mr-2 h-4 w-4" /> АНАЛИТИКА
          </Button>
          <div className="glass-card rounded-xl p-3 text-center">
            <p className="text-xs text-gray-500">Баланс</p>
            <p className="font-bold gradient-text">{stats ? stats.balance.toFixed(2) : '0.00'} USDT</p>
          </div>
        </div>

        {activeTab === 'income' && (
          <div className="space-y-6">
            {depositWallet && (
              <div className="glass-card rounded-2xl p-6">
                <p className="text-sm text-gray-400 mb-2">Адрес для пополнения USDT (TRC-20)</p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <code className="wallet-address-field text-sm font-mono px-3 py-2 rounded flex-1">{depositWallet}</code>
                </div>
              </div>
            )}

            <div className="glass-card rounded-2xl p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
                <h3 className="text-xl font-semibold">Мои карты</h3>
                <Button onClick={() => setShowAddCard(true)} className="w-full sm:w-auto bg-black text-white btn-glass">
                  <Plus className="mr-2 h-4 w-4" /> Добавить карту
                </Button>
              </div>

              <div className="space-y-3">
                {cards.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">Нет карт</p>
                ) : (
                  cards.map((card) => (
                    <div key={card.id} className="glass-card rounded-xl p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-semibold">{card.card_name || card.bank_name}</p>
                        <p className="text-sm text-gray-500">{card.bank_name} • {card.card_number}</p>
                        <p className="text-xs text-gray-500">{card.current_usage.toFixed(0)} / {card.limit.toFixed(0)} UAH</p>
                      </div>
                      <div className="flex gap-2 self-start sm:self-auto">
                        <Button size="sm" variant="outline" onClick={() => setEditingCard({ ...card })}><Edit className="h-4 w-4" /></Button>
                        <Button size="sm" variant="outline" onClick={() => deleteCard(card.id)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-xl font-semibold mb-4">Ожидают подтверждения</h3>
              <div className="space-y-3">
                {pendingTransactions.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">Нет ожидающих транзакций</p>
                ) : pendingTransactions.map((tx) => (
                  <div key={tx.id} className="glass-card rounded-xl p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold">{tx.amount.toFixed(2)} UAH</p>
                      <p className="text-xs text-gray-500">{new Date(tx.created_at).toLocaleString('ru-RU')}</p>
                    </div>
                    <Button onClick={() => confirmPayment(tx.id)} className="w-full sm:w-auto bg-black text-white btn-glass">Подтвердить</Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'outcome' && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-xl font-semibold mb-4">Заявки на выплаты клиентам</h3>
              <div className="space-y-3">
                {pendingPayouts.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">Нет новых заявок</p>
                ) : pendingPayouts.map((payout) => (
                  <div key={payout.id} className="glass-card-dark p-4 rounded-xl border border-green-500/30">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <p className="font-semibold text-lg">{payout.amount_uah.toFixed(2)} UAH</p>
                        <p className="text-sm text-gray-500">Клиент: {payout.user_email}</p>
                        <p className="text-sm text-gray-500">💳 {payout.card_number}</p>
                        <p className="text-sm text-gray-500">🏦 {payout.bank_name}</p>
                        <p className="text-sm text-gray-500">Курс: 1 USDT = {payout.exchange_rate} UAH</p>
                        <p className="text-sm text-green-600">Вы получите: {payout.usdt_amount.toFixed(2)} USDT</p>
                      </div>
                      <div className="flex flex-col gap-2 lg:min-w-[220px]">
                        <Button onClick={() => confirmPayout(payout.id)} className="w-full bg-gradient-to-r from-green-600 to-blue-600 text-white">
                          Подтвердить
                        </Button>
                        <label className="cursor-pointer">
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            className="hidden"
                            onChange={(e) => e.target.files?.[0] && confirmPayoutWithFile(payout.id, e.target.files[0])}
                          />
                          <span className="inline-flex w-full items-center justify-center px-3 py-2 rounded-md border border-blue-500/40 text-blue-500 text-sm">
                            <Paperclip className="mr-2 h-4 w-4" /> Прикрепить чек
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-xl font-semibold mb-4">Завершённые выплаты</h3>
              {completedPayouts.length === 0 ? (
                <p className="text-center text-gray-500 py-8">Нет завершённых выплат</p>
              ) : completedPayouts.slice(0, 10).map((payout) => (
                <div key={payout.id} className="glass-card rounded-xl p-4 mb-3">
                  <p className="font-semibold">{payout.amount_uah.toFixed(2)} UAH</p>
                  <p className="text-sm text-gray-500">{payout.card_number} • {payout.bank_name}</p>
                  <p className="text-sm text-green-600">+{payout.usdt_amount.toFixed(2)} USDT</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'disputes' && (
          <div className="glass-card rounded-2xl p-4 sm:p-6">
            <h3 className="text-xl font-semibold mb-3">Диспуты</h3>
            <Input type="date" className="glass-card mb-4 w-full sm:max-w-xs" />
            <div className="space-y-2">
              {DISPUTE_MOCK.map(item => (
                <div key={item.id} className="glass-card rounded-xl p-4">
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-gray-500">Дата: {item.date}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="glass-card rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1"><Wallet className="h-5 w-5" /><p className="text-sm">USDT Баланс</p></div>
              <h3 className="text-2xl font-bold gradient-text">{stats ? stats.balance.toFixed(2) : '0.00'}</h3>
            </div>
            <div className="glass-card rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1"><TrendingUp className="h-5 w-5" /><p className="text-sm">Заработок сегодня</p></div>
              <h3 className="text-2xl font-bold gradient-text">{stats ? stats.today_profit.toFixed(2) : '0.00'} UAH</h3>
            </div>
            <div className="glass-card rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1"><Clock className="h-5 w-5" /><p className="text-sm">Ожидают</p></div>
              <h3 className="text-2xl font-bold gradient-text">{stats ? stats.pending_transactions : 0}</h3>
            </div>
            <div className="glass-card rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1"><CheckCircle className="h-5 w-5" /><p className="text-sm">Завершено</p></div>
              <h3 className="text-2xl font-bold gradient-text">{completedTransactions.length}</h3>
            </div>
          </div>
        )}
      </div>

      <Dialog open={showAddCard} onOpenChange={setShowAddCard}>
        <DialogContent className="glass-card max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl gradient-text">Добавить карту</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Название карты (необязательно)" value={cardForm.card_name} onChange={(e) => setCardForm({ ...cardForm, card_name: e.target.value })} className="glass-card" />
            <Input placeholder="Номер карты" value={cardForm.card_number} onChange={(e) => setCardForm({ ...cardForm, card_number: e.target.value })} className="glass-card" />
            <Input placeholder="Банк" value={cardForm.bank_name} onChange={(e) => setCardForm({ ...cardForm, bank_name: e.target.value })} className="glass-card" />
            <Input placeholder="Владелец" value={cardForm.holder_name} onChange={(e) => setCardForm({ ...cardForm, holder_name: e.target.value })} className="glass-card" />
            <Input type="number" placeholder="Лимит" value={cardForm.limit} onChange={(e) => setCardForm({ ...cardForm, limit: e.target.value })} className="glass-card" />
            <Button onClick={addCard} className="w-full bg-black text-white btn-glass">Добавить</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingCard} onOpenChange={() => setEditingCard(null)}>
        <DialogContent className="glass-card max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl gradient-text">Редактировать карту</DialogTitle>
          </DialogHeader>
          {editingCard && (
            <div className="space-y-4">
              <Input placeholder="Название карты" value={editingCard.card_name || ''} onChange={(e) => setEditingCard({ ...editingCard, card_name: e.target.value })} className="glass-card" />
              <Input type="number" placeholder="Лимит" value={editingCard.limit} onChange={(e) => setEditingCard({ ...editingCard, limit: e.target.value })} className="glass-card" />
              <Select value={editingCard.status} onValueChange={(value) => setEditingCard({ ...editingCard, status: value })}>
                <SelectTrigger className="glass-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Активна</SelectItem>
                  <SelectItem value="paused">Пауза</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={updateCard} className="w-full bg-black text-white btn-glass">Сохранить</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TraderDashboard;
