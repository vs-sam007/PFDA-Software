import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Printer, ArrowLeft, Download } from 'lucide-react';
import type { Receipt } from '../../types';

const ReceiptPrinter: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const receiptId = location.state?.receiptId;
  
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!receiptId) {
      navigate('/fees');
      return;
    }
    
    window.api.fees.getReceipt(receiptId).then((data) => {
      setReceipt(data);
      setLoading(false);
    }).catch(console.error);
  }, [receiptId, navigate]);

  const handlePrint = () => {
    window.print();
  };

  if (loading || !receipt) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="w-8 h-8 border-4 border-primary rounded-full animate-spin" style={{ borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Controls - Hidden during print */}
      <div className="print:hidden flex justify-between items-center card p-4">
        <button onClick={() => navigate(-1)} className="btn-secondary flex items-center gap-2">
          <ArrowLeft size={16} /> Back
        </button>
        <div className="flex gap-3">
          <button onClick={handlePrint} className="btn-primary flex items-center gap-2">
            <Printer size={16} /> Print Receipt
          </button>
        </div>
      </div>

      {/* Printable Area */}
      <div className="card p-10 bg-white text-black min-h-[500px] shadow-lg print:shadow-none print:p-0 print:m-0 print:border-0" id="receipt-print-area">
        <div className="border-b-2 border-gray-200 pb-6 mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">PFDA ACADEMY</h1>
            <p className="text-gray-500 mt-1">Excellence in Education</p>
            <p className="text-sm text-gray-500 mt-2">123 Education Lane, Learning City</p>
            <p className="text-sm text-gray-500">Contact: +91 9876543210 | info@pfda.com</p>
          </div>
          <div className="text-right">
            <h2 className="text-4xl font-black text-gray-200 tracking-wider">RECEIPT</h2>
            <p className="text-lg font-mono font-medium text-gray-900 mt-2">{receipt.receipt_number}</p>
            <p className="text-gray-500 text-sm mt-1">Date: {receipt.payment_date}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-12 mb-12">
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Received From</h3>
            <p className="text-lg font-bold text-gray-900">{receipt.student_name}</p>
            <p className="text-gray-600 mt-1">Student ID: <span className="font-mono">{receipt.student_code}</span></p>
            {receipt.course_name && <p className="text-gray-600 mt-1">Course: {receipt.course_name}</p>}
          </div>
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Payment Details</h3>
            <div className="space-y-2">
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-600">Payment Mode</span>
                <span className="font-medium text-gray-900 capitalize">{receipt.payment_mode?.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span className="text-gray-600 font-medium">Total Amount Received</span>
                <span className="text-xl font-bold text-gray-900">₹{receipt.amount.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-20 pt-8 border-t border-gray-200 flex justify-between items-end">
          <div>
            <p className="text-sm text-gray-500 italic">This is a computer-generated receipt.</p>
          </div>
          <div className="text-center">
            <div className="w-40 border-b border-gray-400 mb-2"></div>
            <p className="text-sm text-gray-600 font-medium">Authorized Signatory</p>
          </div>
        </div>
      </div>
      
      {/* Global Print Styles to hide the sidebar and header during printing */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #receipt-print-area, #receipt-print-area * {
            visibility: visible;
          }
          #receipt-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
};

export default ReceiptPrinter;
