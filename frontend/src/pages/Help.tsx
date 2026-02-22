import React from 'react';
import { HelpCircle, Phone, Mail, FileText } from 'lucide-react';

export default function Help() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Help & Support</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Phone size={20} className="text-blue-600" />
            Contact Support
          </h2>
          <p className="text-gray-600 mb-4">
            Need immediate assistance? Our support team is available 24/7.
          </p>
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-gray-700">
              <span className="font-medium">Helpline:</span> 1800-123-4567
            </p>
            <p className="flex items-center gap-2 text-gray-700">
              <span className="font-medium">Email:</span> support@wardissues.gov
            </p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FileText size={20} className="text-blue-600" />
            FAQs
          </h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-gray-900">How do I track my complaint?</h3>
              <p className="text-sm text-gray-600">Go to your Dashboard to see the status of all your submitted complaints.</p>
            </div>
            <div>
              <h3 className="font-medium text-gray-900">How long does resolution take?</h3>
              <p className="text-sm text-gray-600">Most issues are resolved within 48-72 hours depending on severity.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 p-6 rounded-xl border border-blue-100">
        <h2 className="text-lg font-semibold text-blue-900 mb-2 flex items-center gap-2">
          <HelpCircle size={20} />
          About the Platform
        </h2>
        <p className="text-blue-800 text-sm">
          The Ward Issue Reporting System is an initiative to streamline civic grievance redressal. 
          It connects citizens directly with ward officials to ensure transparency and accountability in public service delivery.
        </p>
      </div>
    </div>
  );
}
