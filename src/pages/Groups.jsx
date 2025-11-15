import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { userAPI, groupsAPI } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { CardSkeleton } from '../components/ui/SkeletonLoader';
const Groups = () => {
  const [groups, setGroups] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [newGroup, setNewGroup] = useState({
    name: '',
    description: '',
    members: [],
  });
  const [newMember, setNewMember] = useState({
    user_id: '',
  });
  const { user } = useAuthStore();
  useEffect(() => {
    fetchGroups();
  }, []);
  useEffect(() => {
    if (user) {
      fetchUsers();
    }
  }, [user]);
  const fetchGroups = async () => {
    try {
      setLoading(true);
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
      setError('');
    } catch (err) {
      console.error('Error fetching groups:', err);
      setError('Failed to load groups');
    } finally {
      setLoading(false);
    }
  };
  const fetchUsers = async () => {
    try {
      const response = await userAPI.list();
      const currentUserId = user?.data?.id;
      const usersArray = response.data?.data || [];
      const filteredUsers = usersArray.filter(u => u.id !== currentUserId);
      setUsers(filteredUsers);
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  };
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    try {
      // Only include members if there are any selected
      const groupPayload = {
        name: newGroup.name,
        description: newGroup.description
      };
      // Only add members if any are selected
      if (newGroup.members.length > 0) {
        groupPayload.members = newGroup.members;
      }
      await groupsAPI.create(groupPayload);
      await fetchGroups(); // Refetch to get complete and up-to-date group data
      setNewGroup({ name: '', description: '', members: [] });
      setShowCreateModal(false);
      setError('');
    } catch (err) {
      console.error('Error creating group:', err);
      setError('Failed to create group');
    }
  };
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedGroup || !newMember.user_id) return;
    try {
      await groupsAPI.addMember(selectedGroup.id, newMember);
      await fetchGroups(); // Refresh groups to update member count
      setNewMember({ user_id: '' });
      setShowAddMemberModal(false);
      setSelectedGroup(null);
      setError('');
    } catch (err) {
      console.error('Error adding member:', err);
      setError('Failed to add member to group');
    }
  };
  const openAddMemberModal = (group) => {
    setSelectedGroup(group);
    setShowAddMemberModal(true);
  };
  const filteredGroups = groups;
  if (loading) {
    return (
      <div>
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start mb-6 sm:mb-8 gap-4">
          <div>
            <h1 className="mobile-text-xl font-bold text-gray-900">Groups</h1>
            <p className="mt-2 mobile-text-sm text-gray-600">
              Manage your expense groups and members.
            </p>
          </div>
        </div>
        <div className="mobile-grid gap-4 sm:gap-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start mb-6 sm:mb-8 gap-4">
        <div>
          <h1 className="mobile-text-xl font-bold text-gray-900">Groups</h1>
          <p className="mt-2 mobile-text-sm text-gray-600">
            Manage your expense groups and members.
          </p>
        </div>
        <Button onClick={() => setShowCreateModal(true)} className="w-full sm:w-auto">
          Create Group
        </Button>
      </div>
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
          {error}
        </div>
      )}
      {groups.length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No groups yet</h3>
          <p className="mt-1 text-sm text-gray-500">
            Get started by creating your first group.
          </p>
          <div className="mt-6">
            <Button onClick={() => setShowCreateModal(true)}>
              Create Group
            </Button>
          </div>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No groups found</h3>
          <p className="mt-1 text-sm text-gray-500">
            Try adjusting your search terms.
          </p>
        </div>
      ) : (
        <div className="mobile-grid gap-4 sm:gap-6">
          {Array.isArray(filteredGroups) && filteredGroups.map((group) => (
            <Link
              key={group.id}
              to={`/expenses?groupId=${group.id}`}
              className="block"
            >
              <Card hover className="group">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 truncate group-hover:text-green-600 transition-colors">
                      {group.name}
                    </h3>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openAddMemberModal(group)}
                      className="p-1 rounded-full hover:bg-green-50"
                      title="Add member"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                    </Button>
                  </div>
                  {group.description && (
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                      {group.description}
                    </p>
                  )}
                  <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                    <div className="flex items-center space-x-2">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                      </svg>
                      <span>{group.members?.length || 0} members</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span className="truncate max-w-20">{group.created_by}</span>
                    </div>
                  </div>
                  {group.members && group.members.length > 0 && (
                    <div className="border-t pt-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-medium text-gray-700">Members</p>
                        {group.members.length > 6 && (
                          <Badge variant="default" size="sm">+{group.members.length - 6}</Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {group.members.slice(0, 6).map((member, index) => (
                          <Badge key={index} variant="default" size="sm" className="truncate max-w-24">
                            {member.name || member.email}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
      {/* Create Group Modal */}
      {showCreateModal && (
        <div className="fixed z-50 inset-0 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full relative z-50">
              <form onSubmit={handleCreateGroup}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                    Create New Group
                  </h3>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                      Group Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      required
                      className="mobile-form-input"
                      value={newGroup.name}
                      onChange={(e) => setNewGroup(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                      Description (Optional)
                    </label>
                    <textarea
                      id="description"
                      rows="3"
                      className="mobile-form-input"
                      value={newGroup.description}
                      onChange={(e) => setNewGroup(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="member-select" className="block text-sm font-medium text-gray-700 mb-3">
                      Select Members
                    </label>
                    <div className="relative">
                      <select
                        id="member-select"
                        multiple
                        className="mobile-form-input"
                        value={newGroup.members}
                        onChange={(e) => {
                          const selectedOptions = Array.from(e.target.selectedOptions, option => parseInt(option.value));
                          setNewGroup(prev => ({ ...prev, members: selectedOptions }));
                        }}
                        size="4"
                      >
                        {console.log("users in form: " + users)}
                        {users.length === 0 ? (
                          <option value="" disabled>No other users available</option>
                        ) : (
                          users.map((user) => (
                            <option key={user.id} value={user.id}>
                              {user.name || user.email}
                            </option>
                          ))
                        )}
                      </select>
                      <p className="mt-2 text-xs text-gray-500">
                        Hold Ctrl/Cmd + click to select multiple members
                      </p>
                      {newGroup.members.length > 0 && (
                        <div className="mt-3">
                          <p className="text-sm font-medium text-gray-700 mb-2">Selected Members:</p>
                          <div className="flex flex-wrap gap-2">
                            {newGroup.members.map((memberId) => {
                              const member = users.find(u => u.id === memberId);
                              return (
                                <span
                                  key={memberId}
                                  className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"
                                >
                                  {member?.name || member?.email || `User ${memberId}`}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNewGroup(prev => ({
                                        ...prev,
                                        members: prev.members.filter(id => id !== memberId)
                                      }));
                                    }}
                                    className="ml-2 text-green-600 hover:text-green-800"
                                  >
                                    ×
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                          <p className="mt-2 text-sm text-green-600">
                            {newGroup.members.length} member{newGroup.members.length !== 1 ? 's' : ''} selected (plus you as the group creator)
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <Button type="submit" className="sm:ml-3">
                    Create
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-3 sm:mt-0 sm:ml-3"
                    onClick={() => setShowCreateModal(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {/* Add Member Modal */}
      {showAddMemberModal && selectedGroup && (
        <div className="fixed z-50 inset-0 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full relative z-50">
              <form onSubmit={handleAddMember}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                    Add Member to {selectedGroup.name}
                  </h3>
                  <div>
                    <label htmlFor="user_id" className="block text-sm font-medium text-gray-700">
                      Select User
                    </label>
                    <select
                      id="user_id"
                      required
                      className="mobile-form-input"
                      value={newMember.user_id}
                      onChange={(e) => setNewMember(prev => ({ ...prev, user_id: e.target.value }))}
                    >
                      <option value="">Choose a user...</option>
                      {users
                        .filter(user => !selectedGroup.members?.some(member => member.id === user.id))
                        .map((user) => (
                          <option key={user.id} value={user.id}>
                            {user.name || user.email}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <Button type="submit" className="sm:ml-3">
                    Add Member
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-3 sm:mt-0 sm:ml-3"
                    onClick={() => {
                      setShowAddMemberModal(false);
                      setSelectedGroup(null);
                      setNewMember({ user_id: '' });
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
export default Groups;
