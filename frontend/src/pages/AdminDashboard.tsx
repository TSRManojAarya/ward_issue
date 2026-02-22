import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import { Users, CheckCircle, Clock, AlertCircle, Trash2, Edit2, X, Save, Plus, BarChart2, Download, FileText } from 'lucide-react';

export default function AdminDashboard() {
  const { token, logout } = useAuth();
  const [stats, setStats] = useState<any>({ total: 0, pending: 0, resolved: 0, staffCount: 0, citizenCount: 0, byWard: [] });
  const [complaints, setComplaints] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [wards, setWards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'complaints' | 'users' | 'stats'>('complaints');

  // Edit User State
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: '', wardId: '' });

  // Add User State
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', email: '', password: '', role: 'staff', wardId: '' });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };

        const responses = await Promise.all([
          fetch('/api/stats', { headers }),
          fetch('/api/complaints', { headers }),
          fetch('/api/users', { headers }),
          fetch('/api/wards', { headers }),
        ]);

        // Check for errors
        for (const res of responses) {
          if (!res.ok) {
            const text = await res.text();
            console.error(`API Error (${res.url}):`, res.status, text);
            if (res.status === 401 || res.status === 403) {
              console.warn('Authentication failed, logging out...');
              logout();
              return;
            }
            throw new Error(`API request failed: ${res.status}`);
          }
        }

        const statsData = await responses[0].json();
        const complaintsData = await responses[1].json();
        const usersData = await responses[2].json();
        const wardsData = await responses[3].json();

        setStats(statsData);
        setComplaints(complaintsData);
        setUsers(usersData);
        setWards(wardsData);
        setLoading(false);
      } catch (err) {
        console.error('Dashboard data fetch error:', err);
        setLoading(false);
      }
    };

    if (token) {
      fetchData();
    }
  }, [token]);

  const downloadCSV = () => {
    if (complaints.length === 0) {
      alert('No complaints to download.');
      return;
    }

    const headers = ['ID', 'Address/Issue', 'Category', 'Ward', 'Status', 'Date', 'Provider Name', 'Phone Number', 'Assigned Staff'];
    const csvRows = [headers.join(',')];

    complaints.forEach(c => {
      const assignedStaffId = typeof c.assignedStaffId === 'object' ? c.assignedStaffId?._id : c.assignedStaffId;
      const assignedStaff = users.find(u => (u.id || u._id) === assignedStaffId)?.name || 'Unassigned';
      const row = [
        c.id || c._id,
        `"${(c.address || c.title).replace(/"/g, '""')}"`, // Escape quotes
        c.category,
        c.wardName || 'N/A',
        c.status,
        new Date(c.createdAt).toLocaleDateString(),
        `"${(c.providerName || '').replace(/"/g, '""')}"`,
        `"${(c.phoneNumber || '').replace(/"/g, '""')}"`,
        assignedStaff
      ];
      csvRows.push(row.join(','));
    });

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `complaints_report_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleAssign = async (complaintId: string, staffId: string) => {
    try {
      const res = await fetch(`/api/complaints/${complaintId}/assign`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ staffId }),
      });

      if (res.ok) {
        setComplaints((prev) =>
          prev.map((c) =>
            (c._id === complaintId || c.id === complaintId)
              ? { ...c, assignedStaffId: staffId, status: 'Assigned' }
              : c
          )
        );
      }
    } catch (err) {
      console.error('Failed to assign staff', err);
    }
  };

  const handleDeleteUser = async (userId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this user?')) return;

    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setUsers(prev => prev.filter(u => (u.id || u._id) !== userId));
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete user');
      }
    } catch (err) {
      console.error('Failed to delete user', err);
    }
  };

  const startEditUser = (user: any) => {
    setEditingUser(user);
    setEditForm({
      name: user.name,
      email: user.email,
      role: user.role,
      wardId: user.wardId || '',
    });
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...editForm,
          wardId: editForm.wardId || null
        }),
      });

      if (res.ok) {
        setUsers(users.map(u => (u.id || u._id) === editingUser.id ? { ...u, ...editForm, wardId: editForm.wardId || null } : u));
        setEditingUser(null);
      } else {
        alert('Failed to update user');
      }
    } catch (err) {
      console.error('Failed to update user', err);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...addForm,
          wardId: addForm.wardId || null
        }),
      });

      if (res.ok) {
        const newUser = await res.json();
        const newId = newUser.id || newUser._id;
        setUsers([...users, { id: newId, _id: newId, ...addForm, wardId: addForm.wardId || null }]);
        setIsAddingUser(false);
        setAddForm({ name: '', email: '', password: '', role: 'staff', wardId: '' });
        alert('User added successfully');
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to add user');
      }
    } catch (err) {
      console.error('Failed to add user', err);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading dashboard...</div>;

  return (
    <div className="space-y-8 relative">
      <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>

      {/* Stats Cards */}
      <div className="flex justify-between items-center bg-white p-6 rounded-sm shadow-sm border-l-4 border-gov-blue">
        <div>
          <h1 className="text-3xl font-serif font-bold text-gray-900">Administrative Control</h1>
          <p className="text-gray-500 mt-1">Oversee ward performance and citizen grievances</p>
        </div>
        <div className="flex gap-4">
          <button
            onClick={downloadCSV}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-sm hover:bg-gray-50 text-gray-700 transition-colors"
          >
            <Download size={18} />
            Export Data
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`flex items-center gap-2 px-4 py-2 rounded-sm transition-colors ${activeTab === 'stats' ? 'bg-gov-blue text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
          >
            <BarChart2 size={18} />
            Analytics
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-sm shadow-sm border-t-2 border-gov-blue">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-500 uppercase">Total Cases</p>
              <h3 className="text-3xl font-bold text-gray-900 mt-2">{stats.total}</h3>
            </div>
            <div className="p-2 bg-blue-50 text-gov-blue">
              <FileText size={20} />
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-sm shadow-sm border-t-2 border-yellow-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-500 uppercase">Awaiting Action</p>
              <h3 className="text-3xl font-bold text-gray-900 mt-2 text-yellow-600">{stats.pending}</h3>
            </div>
            <div className="p-2 bg-yellow-50 text-yellow-600">
              <Clock size={20} />
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-sm shadow-sm border-t-2 border-green-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-500 uppercase">Resolved</p>
              <h3 className="text-3xl font-bold text-gray-900 mt-2 text-green-600">{stats.resolved}</h3>
            </div>
            <div className="p-2 bg-green-50 text-green-600">
              <CheckCircle size={20} />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">{stats.citizenCount}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('complaints')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'complaints'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            Complaints Management
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'users'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            User Management
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'stats'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            Ward Issue Rates
          </button>
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'complaints' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={downloadCSV}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
            >
              <Download size={20} />
              <span>Download CSV</span>
            </button>
          </div>
          <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Issue</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ward</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned To</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {complaints.map((complaint) => (
                    <tr key={complaint._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">{complaint.address || complaint.title}</div>
                        <div className="text-xs text-gray-500">{new Date(complaint.createdAt).toLocaleDateString()}</div>
                        {complaint.providerName && (
                          <div className="text-xs text-gray-400 mt-1">
                            By: {complaint.providerName} ({complaint.phoneNumber})
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">{complaint.wardName || 'N/A'}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={complaint.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {complaint.assignedStaffId ? (
                          <span className="flex items-center space-x-1">
                            <Users size={14} />
                            <span>
                              {users.find(u =>
                                (u.id || u._id) === (typeof complaint.assignedStaffId === 'object' ? complaint.assignedStaffId._id : complaint.assignedStaffId)
                              )?.name || 'Unknown'}
                            </span>
                          </span>
                        ) : (
                          <span className="text-gray-400 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <select
                          className="border border-gray-300 rounded-md text-sm py-1 px-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                          value={(typeof complaint.assignedStaffId === 'object' ? complaint.assignedStaffId._id : complaint.assignedStaffId) || ''}
                          onChange={(e) => handleAssign(complaint._id || complaint.id, e.target.value)}
                        >
                          <option value="" disabled>Assign Staff</option>
                          {users.filter(u => u.role === 'staff').map((s) => (
                            <option key={s.id || s._id} value={s.id || s._id}>
                              {s.name} ({s.wardId ? `Ward ${wards.find(w => w._id === s.wardId)?.name || s.wardId}` : 'General'})
                            </option>
                          ))}
                        </select>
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
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setIsAddingUser(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
            >
              <Plus size={20} />
              <span>Add User</span>
            </button>
          </div>
          <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ward</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user.id || user._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{user.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">{user.email}</td>
                      <td className="px-6 py-4 text-sm text-gray-500 capitalize">{user.role}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {user.wardId ? wards.find(w => w._id === user.wardId)?.name : '-'}
                      </td>
                      <td className="px-6 py-4 text-right text-sm font-medium space-x-2">
                        <button
                          onClick={() => startEditUser(user)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={(e) => handleDeleteUser(user.id, e)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 size={18} />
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

      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <BarChart2 size={20} className="text-blue-600" />
              Ward Issue Rates
            </h2>
            <div className="space-y-4">
              {stats.byWard.map((ward: any) => {
                const maxCount = Math.max(...stats.byWard.map((w: any) => w.count));
                const percentage = maxCount > 0 ? (ward.count / maxCount) * 100 : 0;

                return (
                  <div key={ward.name} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-gray-700">{ward.name}</span>
                      <span className="text-gray-500">{ward.count} complaints</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                      <div
                        className={`h-2.5 rounded-full ${ward.count > 10 ? 'bg-red-600' : ward.count > 5 ? 'bg-yellow-500' : 'bg-green-500'
                          }`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Edit User</h2>
              <button onClick={() => setEditingUser(null)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleUpdateUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                >
                  <option value="citizen">Citizen</option>
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ward</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  value={editForm.wardId}
                  onChange={(e) => setEditForm({ ...editForm, wardId: e.target.value })}
                >
                  <option value="">None</option>
                  {wards.map((w) => (
                    <option key={w._id} value={w._id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                  <Save size={18} />
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {isAddingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Add New User</h2>
              <button onClick={() => setIsAddingUser(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={addForm.password}
                  onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  value={addForm.role}
                  onChange={(e) => setAddForm({ ...addForm, role: e.target.value })}
                >
                  <option value="citizen">Citizen</option>
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ward</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  value={addForm.wardId}
                  onChange={(e) => setAddForm({ ...addForm, wardId: e.target.value })}
                >
                  <option value="">None</option>
                  {wards.map((w) => (
                    <option key={w._id} value={w._id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsAddingUser(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                  <Plus size={18} />
                  Add User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

