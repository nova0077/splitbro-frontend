import React, { useState, useEffect } from 'react';
import { groupsAPI, balancesAPI } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { ListSkeleton } from '../components/ui/SkeletonLoader';
const Balances = () => {
  const [groups, setGroups] = useState([]);
  const [balances, setBalances] = useState([]);
  const [groupBalances, setGroupBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [selectedBalance, setSelectedBalance] = useState(null);
  const [settlementData, setSettlementData] = useState({
    from_user_id: '',
    to_user_id: '',
    amount: '',
    group_id: '',
  });
  const { user } = useAuthStore();
  useEffect(() => {
    fetchGroups();
    fetchBalances();
  }, []);
  useEffect(() => {
    if (selectedGroup) {
      fetchGroupBalances(selectedGroup);
    } else {
      setGroupBalances([]);
    }
  }, [selectedGroup]);
  const fetchGroups = async () => {
    try {
      const response = await groupsAPI.list();
      setGroups(response.data);
      // Auto-select first group if available
      if (response.data.length > 0 && !selectedGroup) {
        setSelectedGroup(response.data[0].id);
      }
    } catch (err) {
      console.error('Error fetching groups:', err);
      setError('Failed to load groups');
    }
  };
  const fetchBalances = async () => {
    try {
      setLoading(true);
      const response = await balancesAPI.get();
      setBalances(response.data);
    } catch (err) {
      console.error('Error fetching balances:', err);
      setError('Failed to load balances');
    } finally {
      setLoading(false);
    }
  };
  const fetchGroupBalances = async (groupId) => {
    try {
      setLoading(true);
      const response = await balancesAPI.getGroupBalances(groupId);
      setGroupBalances(response.data);
      setError('');
    } catch (err) {
      console.error('Error fetching group balances:', err);
      setError('Failed to load group balances');
    } finally {
      setLoading(false);
    }
  };
  const handleGroupChange = (e) => {
    setSelectedGroup(e.target.value);
  };
  const handleSettleBalance = (balance) => {
    setSelectedBalance(balance);
    setSettlementData({
      from_user_id: balance.amount < 0 ? user.id : balance.with_user_id,
      to_user_id: balance.amount < 0 ? balance.with_user_id : user.id,
      amount: Math.abs(balance.amount).toString(),
      group_id: balance.group_id || '',
    });
    setShowSettleModal(true);
  };
  const handleSettleSubmit = async (e) => {
    e.preventDefault();
    try {
      await balancesAPI.settle(settlementData);
      // Refresh balances
      await fetchBalances();
      if (selectedGroup) {
        await fetchGroupBalances(selectedGroup);
      }
      setShowSettleModal(false);
      setSelectedBalance(null);
      setSettlementData({
        from_user_id: '',
        to_user_id: '',
        amount: '',
        group_id: '',
      });
      setError('');
    } catch (err) {
      console.error('Error settling balance:', err);
      setError('Failed to settle balance');
    }
  };
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };
  const getBalanceColor = (amount) => {
    if (amount > 0) return 'text-green-600';
    if (amount < 0) return 'text-red-600';
    return 'text-gray-600';
  };
  const getBalanceText = (amount, withUser) => {
    if (amount > 0) return `${withUser} owes you ${formatCurrency(amount)}`;
    if (amount < 0) return `You owe ${withUser} ${formatCurrency(Math.abs(amount))}`;
    return 'Settled up';
  };
  const getTotalBalance = () => {
    if (!Array.isArray(balances)) return 0;
    return balances.reduce((total, balance) => {
      return total + (balance.amount || 0);
    }, 0);
  };
  if (loading && !selectedGroup) {
    return (
      <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Balances</h1>
          <p className="mt-2 text-gray-600">
            Track and settle your outstanding balances.
          </p>
        </div>
        <ListSkeleton items={3} />
      </div>
    );
  }
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Balances</h1>
        <p className="mt-2 text-gray-600">
          Track and settle your outstanding balances.
        </p>
      </div>
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
          {error}
        </div>
      )}
      {/* Overall Balance Summary */}
      <div className="bg-white shadow rounded-lg mb-8">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Overall Balance Summary
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-sm font-medium text-green-800">Total You Are Owed</p>
              <p className="text-2xl font-bold text-green-900">
                {formatCurrency(Math.max(0, getTotalBalance()))}
              </p>
            </div>
            <div className="bg-red-50 p-4 rounded-lg">
              <p className="text-sm font-medium text-red-800">Total You Owe</p>
              <p className="text-2xl font-bold text-red-900">
                {formatCurrency(Math.abs(Math.min(0, getTotalBalance())))}
              </p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm font-medium text-blue-800">Net Balance</p>
              <p className={`text-2xl font-bold ${getBalanceColor(getTotalBalance())}`}>
                {getBalanceText(getTotalBalance(), 'overall')}
              </p>
            </div>
          </div>
        </div>
      </div>
      {/* Group Selector */}
      <div className="mb-6">
        <label htmlFor="group-select" className="block text-sm font-medium text-gray-700 mb-2">
          View Balances by Group
        </label>
        <select
          id="group-select"
          value={selectedGroup}
          onChange={handleGroupChange}
          className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm rounded-md"
        >
          <option value="">All Groups</option>
          {Array.isArray(groups) && groups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </select>
      </div>
      {/* Balances List */}
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div>
        </div>
      ) : selectedGroup ? (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <div className="px-4 py-5 sm:px-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Group Balances
            </h3>
          </div>
          {groupBalances.length === 0 ? (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">All settled up</h3>
              <p className="mt-1 text-sm text-gray-500">
                No outstanding balances in this group.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {Array.isArray(groupBalances) && groupBalances.map((balance, index) => (
                <li key={index}>
                  <div className="px-4 py-4 sm:px-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {balance.with_user || 'Unknown'}
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                          {balance.group_name || 'Personal'}
                        </p>
                      </div>
                      <div className="ml-4 flex-shrink-0 flex items-center space-x-4">
                        <p className={`text-lg font-semibold ${getBalanceColor(balance.amount)}`}>
                          {formatCurrency(Math.abs(balance.amount))}
                        </p>
                        <Button
                          size="sm"
                          onClick={() => handleSettleBalance(balance)}
                        >
                          Settle Up
                        </Button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <div className="px-4 py-5 sm:px-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              All Balances
            </h3>
          </div>
          {balances.length === 0 ? (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">All settled up</h3>
              <p className="mt-1 text-sm text-gray-500">
                You don't have any outstanding balances.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {Array.isArray(balances) && balances.map((balance, index) => (
                <li key={index}>
                  <div className="px-4 py-4 sm:px-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {balance.with_user || 'Unknown'}
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                          {balance.group_name || 'Personal'}
                        </p>
                      </div>
                      <div className="ml-4 flex-shrink-0 flex items-center space-x-4">
                        <p className={`text-lg font-semibold ${getBalanceColor(balance.amount)}`}>
                          {formatCurrency(Math.abs(balance.amount))}
                        </p>
                        <Button
                          size="sm"
                          onClick={() => handleSettleBalance(balance)}
                        >
                          Settle Up
                        </Button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {/* Settle Up Modal */}
      {showSettleModal && selectedBalance && (
        <div className="fixed z-10 inset-0 overflow-y-auto">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleSettleSubmit}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                    Settle Up Balance
                  </h3>
                  <div className="space-y-4">
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-sm text-gray-700">
                        <strong>From:</strong> {settlementData.from_user_id === user.id ? 'You' : selectedBalance.with_user}
                      </p>
                      <p className="text-sm text-gray-700">
                        <strong>To:</strong> {settlementData.to_user_id === user.id ? 'You' : selectedBalance.with_user}
                      </p>
                      <p className="text-sm text-gray-700">
                        <strong>Amount:</strong> {formatCurrency(parseFloat(settlementData.amount))}
                      </p>
                    </div>
                    <div>
                      <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
                        Settlement Amount
                      </label>
                      <input
                        type="number"
                        id="amount"
                        step="0.01"
                        min="0.01"
                        max={Math.abs(selectedBalance.amount)}
                        required
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                        value={settlementData.amount}
                        onChange={(e) => setSettlementData(prev => ({ ...prev, amount: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <Button type="submit" className="sm:ml-3">
                    Settle Up
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-3 sm:mt-0 sm:ml-3"
                    onClick={() => {
                      setShowSettleModal(false);
                      setSelectedBalance(null);
                      setSettlementData({
                        from_user_id: '',
                        to_user_id: '',
                        amount: '',
                        group_id: '',
                      });
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default Balances;
