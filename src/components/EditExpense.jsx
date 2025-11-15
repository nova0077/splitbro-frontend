import React, { useState, useEffect } from 'react';
import { expensesAPI } from '../services/api';
const EditExpense = ({ expense, groups, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    paid_by: '',
    group_id: '',
    split_mode: 'equal',
    split_between: [],
    custom_shares: {},
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (expense) {
      // Initialize form with expense data
      const initialSplitBetween = [];
      const initialCustomShares = {};
      // Pre-populate split data from expense shares
      expense.shares?.forEach(share => {
        const userId = share.user_id.toString();
        initialSplitBetween.push(userId);
        initialCustomShares[userId] = share.amount.toString();
      });
      setFormData({
        description: expense.description || '',
        amount: expense.amount?.toString() || '',
        paid_by: expense.paid_by?.toString() || '',
        group_id: expense.group_id?.toString() || '',
        split_mode: 'custom', // Start with custom mode to show existing split
        split_between: initialSplitBetween,
        custom_shares: initialCustomShares,
      });
    }
  }, [expense]);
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
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      // Validation
      if (formData.split_mode === 'custom' &&
          !validateCustomShares(parseFloat(formData.amount), formData.custom_shares)) {
        setError('Custom split amounts must equal the total expense amount');
        return;
      }
      if (formData.split_between.length === 0) {
        setError('Please select at least one member for the split');
        return;
      }
      // Transform split_between to shares format
      const shares = calculateShares(
        parseFloat(formData.amount),
        formData.split_between,
        formData.split_mode,
        formData.custom_shares
      );
      const expenseData = {
        description: formData.description,
        amount: parseFloat(formData.amount),
        paid_by: parseInt(formData.paid_by),
        group_id: parseInt(formData.group_id),
        shares: shares,
      };
      const response = await expensesAPI.update(expense.id, expenseData);
      onSave(response.data.data || response.data);
      onClose();
    } catch (err) {
      console.error('Error updating expense:', err);
      setError(err.response?.data?.message || 'Failed to update expense');
    } finally {
      setLoading(false);
    }
  };
  const handleSplitBetweenChange = (memberId) => {
    setFormData(prev => ({
      ...prev,
      split_between: prev.split_between.includes(memberId)
        ? prev.split_between.filter(id => id !== memberId)
        : [...prev.split_between, memberId],
    }));
  };
  const handleCustomShareChange = (memberId, value) => {
    setFormData(prev => ({
      ...prev,
      custom_shares: {
        ...prev.custom_shares,
        [memberId]: value
      },
      split_between: value ? [...prev.split_between, memberId] : prev.split_between.filter(id => id !== memberId),
    }));
  };
  const selectAllMembers = () => {
    const members = getGroupMembers(formData.group_id);
    const memberIds = members.map(m => m.id.toString());
    setFormData(prev => {
      const newCustomShares = { ...prev.custom_shares };
      if (prev.split_mode === 'equal') {
        const equalAmount = (parseFloat(prev.amount) / members.length).toFixed(2);
        members.forEach(member => {
          newCustomShares[member.id] = equalAmount;
        });
      }
      return {
        ...prev,
        split_between: memberIds,
        custom_shares: newCustomShares,
      };
    });
  };
  const clearSelection = () => {
    setFormData(prev => ({
      ...prev,
      split_between: [],
      custom_shares: {},
    }));
  };
  const setEqualSplit = () => {
    const members = getGroupMembers(formData.group_id);
    const equalAmount = (parseFloat(formData.amount) / members.length).toFixed(2);
    const customShares = {};
    members.forEach(member => {
      customShares[member.id] = equalAmount;
    });
    setFormData(prev => ({
      ...prev,
      split_between: members.map(m => m.id.toString()),
      custom_shares: customShares,
    }));
  };
  const totalCustomAmount = Object.values(formData.custom_shares).reduce((sum, val) => sum + parseFloat(val || 0), 0);
  const isValidCustomSplit = validateCustomShares(parseFloat(formData.amount), formData.custom_shares);
  return (
    <div className="fixed z-20 inset-0 overflow-y-auto">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity" aria-hidden="true">
          <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={onClose}></div>
        </div>
        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          <form onSubmit={handleSubmit}>
            <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl leading-6 font-medium text-gray-900">
                  Edit Expense
                </h3>
                <button
                  type="button"
                  className="text-gray-400 hover:text-gray-500"
                  onClick={onClose}
                >
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                  {error}
                </div>
              )}
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                      Description
                    </label>
                    <input
                      type="text"
                      id="description"
                      required
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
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
                      value={formData.amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="group_id" className="block text-sm font-medium text-gray-700">
                      Group
                    </label>
                    <select
                      id="group_id"
                      required
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                      value={formData.group_id}
                      onChange={(e) => {
                        setFormData(prev => ({
                          ...prev,
                          group_id: e.target.value,
                          split_between: [],
                          custom_shares: {},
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
                      value={formData.paid_by}
                      onChange={(e) => setFormData(prev => ({ ...prev, paid_by: e.target.value }))}
                    >
                      {getGroupMembers(formData.group_id).map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name || member.email}
                        </option>
                      ))}
                    </select>
                  </div>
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
                          checked={formData.split_mode === 'equal'}
                          onChange={(e) => {
                            setFormData(prev => ({
                              ...prev,
                              split_mode: 'equal',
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
                          checked={formData.split_mode === 'custom'}
                          onChange={(e) => {
                            setFormData(prev => ({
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
                  {formData.split_mode === 'equal' ? (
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
                        {getGroupMembers(formData.group_id).map((member) => (
                          <label key={member.id} className="flex items-center">
                            <input
                              type="checkbox"
                              className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                              checked={formData.split_between.includes(member.id.toString())}
                              onChange={() => handleSplitBetweenChange(member.id.toString())}
                            />
                            <span className="ml-2 text-sm text-gray-700">
                              {member.name || member.email}
                            </span>
                          </label>
                        ))}
                      </div>
                      {formData.split_between.length === 0 && (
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
                            onClick={setEqualSplit}
                            className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                          >
                            Set Equal
                          </button>
                          <button
                            type="button"
                            onClick={clearSelection}
                            className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                          >
                            Clear All
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {getGroupMembers(formData.group_id).map((member) => (
                          <div key={member.id} className="flex items-center space-x-2">
                            <label className="flex items-center flex-1">
                              <span className="text-sm text-gray-700 w-24">
                                {member.name || member.email}:
                              </span>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="0.00"
                                value={formData.custom_shares[member.id] || ''}
                                onChange={(e) => handleCustomShareChange(member.id, e.target.value)}
                                className="ml-2 mt-1 block w-24 border border-gray-300 rounded-md shadow-sm py-1 px-2 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                              />
                            </label>
                          </div>
                        ))}
                      </div>
                      {formData.split_between.length === 0 && (
                        <p className="text-xs text-red-600 mt-1">Please assign amounts to at least one member</p>
                      )}
                      {formData.split_between.length > 0 && !isValidCustomSplit && (
                        <p className="text-xs text-amber-600 mt-1">
                          Total amounts ({formatCurrency(totalCustomAmount)})
                          must equal expense amount ({formatCurrency(parseFloat(formData.amount))})
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
                type="submit"
                disabled={loading || formData.split_between.length === 0 || (formData.split_mode === 'custom' && !isValidCustomSplit)}
                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-green-600 text-base font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                onClick={onClose}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
export default EditExpense;
