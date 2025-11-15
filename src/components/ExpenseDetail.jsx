import React from 'react';
const ExpenseDetail = ({ expense, onClose, onEdit, onDelete, currentUser }) => {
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
      hour: '2-digit',
      minute: '2-digit',
    });
  };
  const canEdit = expense.paid_by === currentUser?.id || currentUser?.data?.id;
  const payerId = expense.paid_by;
  const totalAmount = parseFloat(expense.amount);
  // Calculate who owes whom
  const calculateBalances = () => {
    const balances = {};
    const payerShare = expense.shares?.find(share => share.user_id === payerId);
    const payerAmount = parseFloat(payerShare?.amount || 0);
    const totalAmount = parseFloat(expense.amount);
    expense.shares?.forEach(share => {
      const userId = share.user_id;
      const userName = share.user_name || share.user_email;
      const shareAmount = parseFloat(share.amount);
      if (userId === payerId) {
        // Payer's info
        balances[userId] = {
          name: userName,
          owes: 0,
          gets: 0,
          paidShare: payerAmount,
          shouldGetBack: totalAmount - payerAmount
        };
      } else {
        // Others owe their share to payer
        balances[userId] = {
          name: userName,
          owes: shareAmount,
          gets: 0,
          paidShare: 0,
          shouldGetBack: 0
        };
      }
    });
    return balances;
  };
  const balances = calculateBalances();
  return (
    <div className="fixed z-50 inset-0 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity" aria-hidden="true">
          <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={onClose}></div>
        </div>
        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl leading-6 font-bold text-gray-900">
                  {expense.description}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {formatDate(expense.created_at)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-green-600">
                  {formatCurrency(expense.amount)}
                </p>
                <p className="text-sm text-gray-500">
                  Total Amount
                </p>
              </div>
            </div>
            <div className="mb-6">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                      <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-900">Paid by</p>
                    <p className="text-sm text-gray-900 font-semibold">
                      {expense.paid_by_name}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Group</p>
                  <p className="text-sm font-medium text-gray-900">
                    {expense.group_name || 'Personal Expense'}
                  </p>
                </div>
              </div>
            </div>
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4">Split Breakdown</h4>
              <div className="space-y-3">
                {Object.entries(balances).map(([userId, balance]) => {
                  const isPayer = parseInt(userId) === payerId;
                  const netAmount = isPayer ?
                    Object.values(balances).reduce((sum, b) => sum + (b.owes || 0), 0) - balance.paidShare :
                    balance.owes;
                  return (
                    <div key={userId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center flex-1">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                          isPayer ? 'bg-green-100' : 'bg-blue-100'
                        }`}>
                          <span className={`text-sm font-medium ${
                            isPayer ? 'text-green-600' : 'text-blue-600'
                          }`}>
                            {balance.name?.charAt(0)?.toUpperCase() || '?'}
                          </span>
                        </div>
                        <div className="ml-3">
                          <p className="text-sm font-medium text-gray-900">
                            {balance.name}
                          </p>
                          {isPayer && (
                            <p className="text-xs text-green-600">Paid • Credit for others</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          {formatCurrency(isPayer ? balance.shouldGetBack : balance.owes)}
                        </p>
                        {isPayer ? (
                          <p className="text-xs text-green-600">Gets back</p>
                        ) : (
                          <p className="text-xs text-red-600">Owes</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            {expense.category && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <span className="font-medium">Category:</span> {expense.category}
                </p>
              </div>
            )}
          </div>
          <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
            {canEdit && (
              <>
                <button
                  type="button"
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:ml-3 sm:w-auto sm:text-sm"
                  onClick={() => onDelete(expense)}
                >
                  Delete
                </button>
                <button
                  type="button"
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                  onClick={() => onEdit(expense)}
                >
                  Edit
                </button>
              </>
            )}
            <button
              type="button"
              className={`mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 ${canEdit ? 'sm:mt-0' : ''} sm:ml-3 sm:w-auto sm:text-sm`}
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ExpenseDetail;
