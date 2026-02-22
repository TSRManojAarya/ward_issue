import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import { CheckCircle, Clock } from 'lucide-react';

export default function StaffDashboard() {
  const { token, logout } = useAuth();
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/complaints', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          logout();
          throw new Error('Unauthorized');
        }
        return res.json();
      })
      .then((data) => {
        setComplaints(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [token]);

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    const notes = prompt('Enter resolution notes (optional):');

    try {
      const res = await fetch(`/api/complaints/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus, resolutionNotes: notes }),
      });

      if (res.ok) {
        setComplaints((prev) =>
          prev.map((c) =>
            (c.id === id || c._id === id)
              ? { ...c, status: newStatus, resolutionNotes: notes }
              : c
          )
        );
      }
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading tasks...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-sm shadow-sm border-l-4 border-gov-blue">
        <h1 className="text-3xl font-serif font-bold text-gray-900">Officer Task Force</h1>
        <p className="text-gray-500 mt-1">Manage and resolve assigned citizen grievances</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-sm shadow-sm border-t-2 border-yellow-500">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-yellow-50 text-yellow-600 rounded-sm">
              <Clock size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium uppercase">Active Cases</p>
              <p className="text-2xl font-bold text-gray-900">
                {complaints.filter((c) => c.status !== 'Resolved').length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-sm shadow-sm border-t-2 border-green-500">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-green-50 text-green-600 rounded-sm">
              <CheckCircle size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium uppercase">Closed Cases</p>
              <p className="text-2xl font-bold text-gray-900">
                {complaints.filter((c) => c.status === 'Resolved').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Assigned Complaints</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Address / Issue</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {complaints.map((complaint) => (
                <tr key={complaint._id || complaint.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">{complaint.address || complaint.title}</div>
                    <div className="text-sm text-gray-500 truncate max-w-xs">{complaint.description}</div>
                    {complaint.providerName && (
                      <div className="text-xs text-gray-400 mt-1">
                        Contact: {complaint.providerName} - {complaint.phoneNumber}
                      </div>
                    )}
                    {complaint.imageUrl && (
                      <a href={complaint.imageUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-500 hover:underline mt-1 block">
                        View Image
                      </a>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{complaint.category}</td>
                  <td className="px-6 py-4">
                    <StatusBadge status={complaint.status} />
                  </td>
                  <td className="px-6 py-4 text-sm">
                    {complaint.status !== 'Resolved' && (
                      <div className="flex space-x-2">
                        {(complaint.status === 'Assigned' || complaint.status === 'Pending') && (
                          <button
                            onClick={() => handleStatusUpdate(complaint._id || complaint.id, 'In Progress')}
                            className="text-blue-600 hover:text-blue-800 font-medium text-xs border border-blue-200 px-2 py-1 rounded bg-blue-50"
                          >
                            Start Work
                          </button>
                        )}
                        <button
                          onClick={() => handleStatusUpdate(complaint._id || complaint.id, 'Resolved')}
                          className="text-green-600 hover:text-green-800 font-medium text-xs border border-green-200 px-2 py-1 rounded bg-green-50"
                        >
                          Resolve
                        </button>
                      </div>
                    )}
                    {complaint.status === 'Resolved' && (
                      <span className="text-gray-400 text-xs italic">Completed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
