import React, { useState, useEffect } from 'react';
import { groupsAPI, expensesAPI } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { ListSkeleton } from '../components/ui/SkeletonLoader';
import ExpenseDetail from '../components/ExpenseDetail';
import EditExpense from '../components/EditExpense';
import Search from '../components/ui/Search';
const Expenses = () => {
  const { user } = useAuthStore();
  const [groups, setGroups] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [newExpense, setNewExpense] = useState({
    description: '',
    amount: '',
    group_id: '',
    paid_by: user?.data?.id?.toString() || user?.id?.toString() || '',
    split_between: [],
    split_mode: 'equal', // 'equal' or 'custom'
    custom_shares: {}, // For custom split amounts per user
  });
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  useEffect(() => {
    fetchGroups();
  }, []);
  useEffect(() => {
    if (selectedGroup) {
      fetchExpenses(selectedGroup);
    } else {
      setExpenses([]);
    }
  }, [selectedGroup]);
  const fetchGroups = async () => {
    try {
      const response = await groupsAPI.list();
      // Transform the API response to match frontend expectations
      const transformedGroups = response.data?.data?.map(group => ({
        id: group["groups/id"],
        name: group["groups/name"],
        description: group["groups/description"],
        created_by: group["groups/created_by"],
        created_at: group["groups/created_at"],
        members: group.members || []
      })) || [];
      setGroups(transformedGroups);
      // Auto-select first group if available
      if (transformedGroups.length > 0 && !selectedGroup) {
        setSelectedGroup(transformedGroups[0].id);
      }
    } catch (err) {
      console.error('Error fetching groups:', err);
      setError('Failed to load groups');
    }
  };
  const fetchExpenses = async (groupId) => {
    try {
      setLoading(true);
      const response = await expensesAPI.list(groupId);
      console.log('Expenses API response:', response);
      console.log('Expenses data:', response.data);
      // Transform the API response to match frontend expectations
      const transformedExpenses = response.data?.data || response.data || [];
      setExpenses(Array.isArray(transformedExpenses) ? transformedExpenses : []);
      setError('');
    } catch (err) {
      console.error('Error fetching expenses:', err);
      setError('Failed to load expenses');
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  };
  const calculateShares = (amount, splitBetween, splitMode, customShares) => {
    if (splitMode === 'equal') {
      const shareAmount = amount / splitBetween.length;
      return splitBetween.map(userId => ({
        user_id: parseInt(userId),
        amount: parseFloat(shareAmount.toFixed(2))
      }));
    } else {
      // Custom split - use custom_shares
      return splitBetween.map(userId => ({
        user_id: parseInt(userId),
        amount: parseFloat(customShares[userId] || 0)
      }));
    }
  };
  const validateCustomShares = (amount, customShares) => {
    const totalCustom = Object.values(customShares).reduce((sum, val) => sum + parseFloat(val || 0), 0);
    return Math.abs(totalCustom - amount) < 0.01; // Allow for floating point precision
  };
  const handleAddExpense = async (e) => {
    e.preventDefault();
    try {
      // Validation for custom split
      if (newExpense.split_mode === 'custom' &&
          !validateCustomShares(parseFloat(newExpense.amount), newExpense.custom_shares)) {
        setError('Custom split amounts must equal the total expense amount');
        return;
      }
      // Fix group_id issue - ensure it's properly set
      const groupId = parseInt(newExpense.group_id || selectedGroup);
      // Transform split_between to shares format
      const shares = calculateShares(
        parseFloat(newExpense.amount),
        newExpense.split_between,
        newExpense.split_mode,
        newExpense.custom_shares
      );
      const expenseData = {
        description: newExpense.description,
        amount: parseFloat(newExpense.amount),
        paid_by: parseInt(newExpense.paid_by),
        group_id: groupId,
        shares: shares,
      };
      console.log('Sending expense data:', expenseData);
      const response = await expensesAPI.create(expenseData);
      setExpenses(prev => [response.data.data || response.data, ...prev]);
      // Reset form
      setNewExpense({
        description: '',
        amount: '',
        group_id: selectedGroup,
        paid_by: user?.id?.toString() || '',
        split_between: [],
        split_mode: 'equal',
        custom_shares: {},
      });
      setShowAddModal(false);
      setError('');
    } catch (err) {
      console.error('Error adding expense:', err);
      setError('Failed to add expense');
    }
  };
  const handleGroupChange = (e) => {
    setSelectedGroup(e.target.value);
  };
  const getGroupMembers = (groupId) => {
    const group = groups.find(g => g.id === parseInt(groupId));
    return group?.members || [];
  };
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };
  const handleSplitBetweenChange = (memberId) => {
    setNewExpense(prev => ({
      ...prev,
      split_between: prev.split_between.includes(memberId)
        ? prev.split_between.filter(id => id !== memberId)
        : [...prev.split_between, memberId],
    }));
  };
  const selectAllMembers = () => {
    const members = getGroupMembers(newExpense.group_id || selectedGroup);
    setNewExpense(prev => ({
      ...prev,
      split_between: members.map(m => m.id.toString()),
    }));
  };
  const clearSelection = () => {
    setNewExpense(prev => ({
      ...prev,
      split_between: [],
    }));
  };
  const handleExpenseClick = async (expense) => {
    try {
      const response = await expensesAPI.get(expense.id);
      setSelectedExpense(response.data.data || response.data);
      setShowDetailModal(true);
    } catch (err) {
      console.error('Error fetching expense details:', err);
      setError('Failed to load expense details');
    }
  };
  const handleEditExpense = (expense) => {
    setSelectedExpense(expense);
    setShowDetailModal(false);
    setShowEditModal(true);
  };
  const handleDeleteExpense = async (expense) => {
    if (window.confirm('Are you sure you want to delete this expense? This action cannot be undone.')) {
      try {
        await expensesAPI.delete(expense.id);
        setExpenses(prev => prev.filter(e => e.id !== expense.id));
        setShowDetailModal(false);
        setError('');
      } catch (err) {
        console.error('Error deleting expense:', err);
        setError(err.response?.data?.message || 'Failed to delete expense');
      }
    }
  };
  const handleUpdateExpense = (updatedExpense) => {
    setExpenses(prev => prev.map(e => e.id === updatedExpense.id ? updatedExpense : e));
    setShowEditModal(false);
    setError('');
  };
  const closeDetailModal = () => {
    setShowDetailModal(false);
    setSelectedExpense(null);
  };
  const closeEditModal = () => {
    setShowEditModal(false);
    setSelectedExpense(null);
  };
  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Expenses</h1>
          <p className="mt-2 text-gray-600">
            Track and manage your group expenses.
          </p>
        </div>
        <Button
          onClick={() => setShowAddModal(true)}
          disabled={!selectedGroup}
        >
          Add Expense
        </Button>
      </div>
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
          {error}
        </div>
      )}
      {/* Group Selector */}
      <div className="mb-4">
        <label htmlFor="group-select" className="block text-sm font-medium text-gray-700 mb-2">
          Select Group
        </label>
        <select
          id="group-select"
          value={selectedGroup}
          onChange={handleGroupChange}
          className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm rounded-md"
        >
          {groups.length === 0 ? (
            <option value="">No groups available</option>
          ) : (
            groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))
          )}
        </select>
      </div>
      {/* Search Bar */}
      {selectedGroup && (
        <div className="mb-6">
          <Search
            placeholder="Search expenses..."
            value={searchTerm}
            onChange={setSearchTerm}
            className="max-w-md"
          />
        </div>
      )}
      {loading ? (
        <div>
          <ListSkeleton items={5} />
        </div>
      ) : !selectedGroup ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">Select a group</h3>
          <p className="mt-1 text-sm text-gray-500">
            Choose a group to view and add expenses.
          </p>
        </div>
      ) : expenses.filter(expense =>
        expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (expense.paid_by_name && expense.paid_by_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (expense.split_between_names && expense.split_between_names.some(name =>
          name.toLowerCase().includes(searchTerm.toLowerCase())
        ))
      ).length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No expenses yet</h3>
          <p className="mt-1 text-sm text-gray-500">
            Get started by adding your first expense to this group.
          </p>
          <div className="mt-6">
            <Button onClick={() => setShowAddModal(true)}>
              Add Expense
            </Button>
          </div>
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {expenses.filter(expense =>
              expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
              (expense.paid_by_name && expense.paid_by_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
              (expense.split_between_names && expense.split_between_names.some(name =>
                name.toLowerCase().includes(searchTerm.toLowerCase())
              ))
            ).map((expense) => (
              <li
                key={expense.id}
                className="hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => handleExpenseClick(expense)}
              >
                <div className="px-4 py-4 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-green-600 truncate">
                        {expense.description}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {(() => {
                          const userId = user?.data?.id || user?.id;
                          const isInvolved = expense.split_between?.some(share =>
                            share.user_id === userId || share.user_id?.toString() === userId.toString()
                          );
                          if (!isInvolved) {
                            return `Not involved • ${formatDate(expense.created_at)}`;
                          } else if (expense.paid_by === userId) {
                            return `You lent • ${formatDate(expense.created_at)}`;
                          } else {
                            return `You borrowed from ${expense.paid_by_name} • ${formatDate(expense.created_at)}`;
                          }
                        })()}
                      </p>
                      {expense.split_between_names && expense.split_between_names.length > 0 && (
                        <p className="mt-1 text-xs text-gray-400">
                          Split between: {expense.split_between_names.join(', ')}
                        </p>
                      )}
                    </div>
                    <div className="ml-4 flex-shrink-0">
                      <p className="text-lg font-semibold text-gray-900">
                        {formatCurrency(expense.amount)}
                      </p>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {/* Add Expense Modal */}
      {showAddModal && (
        <div className="fixed z-10 inset-0 overflow-y-auto">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleAddExpense}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                    Add New Expense
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                        Description
                      </label>
                      <input
                        type="text"
                        id="description"
                        required
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                        value={newExpense.description}
                        onChange={(e) => setNewExpense(prev => ({ ...prev, description: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
                        Amount
                      </label>
                      <input
                        type="number"
                        id="amount"
                        step="0.01"
                        min="0.01"
                        required
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                        value={newExpense.amount}
                        onChange={(e) => setNewExpense(prev => ({ ...prev, amount: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label htmlFor="group_id" className="block text-sm font-medium text-gray-700">
                        Group
                      </label>
                      <select
                        id="group_id"
                        required
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                        value={newExpense.group_id || selectedGroup}
                        onChange={(e) => {
                          setNewExpense(prev => ({
                            ...prev,
                            group_id: e.target.value,
                            paid_by: user?.data?.id?.toString() || user?.id?.toString() || '',
                            split_between: [],
                          }));
                        }}
                      >
                        {groups.map((group) => (
                          <option key={group.id} value={group.id}>
                            {group.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="paid_by" className="block text-sm font-medium text-gray-700">
                        Paid By
                      </label>
                      <select
                        id="paid_by"
                        required
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                        value={newExpense.paid_by}
                        onChange={(e) => setNewExpense(prev => ({ ...prev, paid_by: e.target.value }))}
                      >
                        {getGroupMembers(newExpense.group_id || selectedGroup).map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name || member.email}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      {/* Split Mode Toggle */}
                      <div className="flex items-center space-x-4 mb-4">
                        <label className="block text-sm font-medium text-gray-700">
                          Split Type
                        </label>
                        <div className="flex space-x-4">
                          <label className="flex items-center">
                            <input
                              type="radio"
                              name="split_mode"
                              value="equal"
                              checked={newExpense.split_mode === 'equal'}
                              onChange={(e) => {
                                setNewExpense(prev => ({
                                  ...prev,
                                  split_mode: 'equal',
                                  custom_shares: {},
                                }));
                              }}
                              className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300"
                            />
                            <span className="ml-2 text-sm text-gray-700">Equal Split</span>
                          </label>
                          <label className="flex items-center">
                            <input
                              type="radio"
                              name="split_mode"
                              value="custom"
                              checked={newExpense.split_mode === 'custom'}
                              onChange={(e) => {
                                setNewExpense(prev => ({
                                  ...prev,
                                  split_mode: 'custom',
                                }));
                              }}
                              className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300"
                            />
                            <span className="ml-2 text-sm text-gray-700">Custom Split</span>
                          </label>
                        </div>
                      </div>
                      {/* Split Interface */}
                      {newExpense.split_mode === 'equal' ? (
                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <label className="block text-sm font-medium text-gray-700">
                              Split Between (Equal)
                            </label>
                            <div className="flex space-x-2">
                              <button
                                type="button"
                                onClick={selectAllMembers}
                                className="px-3 py-1 text-xs font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                              >
                                Select All
                              </button>
                              <button
                                type="button"
                                onClick={clearSelection}
                                className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                              >
                                Clear
                              </button>
                            </div>
                          </div>
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {getGroupMembers(newExpense.group_id || selectedGroup).map((member) => (
                              <label key={member.id} className="flex items-center">
                                <input
                                  type="checkbox"
                                  className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                                  checked={newExpense.split_between.includes(member.id.toString())}
                                  onChange={() => handleSplitBetweenChange(member.id.toString())}
                                />
                                <span className="ml-2 text-sm text-gray-700">
                                  {member.name || member.email}
                                </span>
                              </label>
                            ))}
                          </div>
                          {newExpense.split_between.length === 0 && (
                            <p className="text-xs text-red-600 mt-1">Please select at least one member</p>
                          )}
                        </div>
                      ) : (
                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <label className="block text-sm font-medium text-gray-700">
                              Custom Amounts
                            </label>
                            <div className="flex space-x-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const members = getGroupMembers(newExpense.group_id || selectedGroup);
                                  const equalAmount = (parseFloat(newExpense.amount) / members.length).toFixed(2);
                                  const customShares = {};
                                  members.forEach(member => {
                                    customShares[member.id] = equalAmount;
                                  });
                                  setNewExpense(prev => ({
                                    ...prev,
                                    split_between: members.map(m => m.id.toString()),
                                    custom_shares: customShares,
                                  }));
                                }}
                                className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                              >
                                Set Equal
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setNewExpense(prev => ({
                                    ...prev,
                                    split_between: [],
                                    custom_shares: {},
                                  }));
                                }}
                                className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                              >
                                Clear All
                              </button>
                            </div>
                          </div>
                          <div className="space-y-2 max-h-40 overflow-y-auto">
                            {getGroupMembers(newExpense.group_id || selectedGroup).map((member) => (
                              <div key={member.id} className="flex items-center space-x-2">
                                <label className="flex items-center flex-1">
                                  <span className="text-sm text-gray-700 w-20">
                                    {member.name || member.email}:
                                  </span>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={newExpense.custom_shares[member.id] || ''}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      setNewExpense(prev => ({
                                        ...prev,
                                        custom_shares: {
                                          ...prev.custom_shares,
                                          [member.id]: value
                                        },
                                        split_between: value ? [...newExpense.split_between, member.id.toString()] : newExpense.split_between.filter(id => id !== member.id.toString()),
                                      }));
                                    }}
                                    className="ml-2 mt-1 block w-24 border border-gray-300 rounded-md shadow-sm py-1 px-2 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                                  />
                                </label>
                              </div>
                            ))}
                          </div>
                          {newExpense.split_between.length === 0 && (
                            <p className="text-xs text-red-600 mt-1">Please assign amounts to at least one member</p>
                          )}
                          {newExpense.split_between.length > 0 && !validateCustomShares(parseFloat(newExpense.amount), newExpense.custom_shares) && (
                            <p className="text-xs text-amber-600 mt-1">
                              Total amounts (${Object.values(newExpense.custom_shares).reduce((sum, val) => sum + parseFloat(val || 0), 0).toFixed(2)})
                              must equal expense amount (${parseFloat(newExpense.amount).toFixed(2)})
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <Button
                    type="submit"
                    disabled={newExpense.split_between.length === 0}
                    className="sm:ml-3"
                  >
                    Add Expense
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-3 sm:mt-0 sm:ml-3"
                    onClick={() => {
                      setShowAddModal(false);
                      setNewExpense({
                        description: '',
                        amount: '',
                        group_id: selectedGroup,
                        paid_by: user?.id?.toString() || '',
                        split_between: [],
                        split_mode: 'equal',
                        custom_shares: {},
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
      {/* Expense Detail Modal */}
      {showDetailModal && selectedExpense && (
        <ExpenseDetail
          expense={selectedExpense}
          currentUser={user}
          onClose={closeDetailModal}
          onEdit={handleEditExpense}
          onDelete={handleDeleteExpense}
        />
      )}
      {/* Edit Expense Modal */}
      {showEditModal && selectedExpense && (
        <EditExpense
          expense={selectedExpense}
          groups={groups}
          onClose={closeEditModal}
          onSave={handleUpdateExpense}
        />
      )}
    </div>
  );
};
export default Expenses;
