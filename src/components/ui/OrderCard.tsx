import { ChevronRight } from 'lucide-react';
import StatusBadge from './StatusBadge';

interface OrderCardProps {
  orderNumber: string;
  itemsDescription: string;
  amount?: number | null;
  status: 'pending' | 'pending_approval' | 'approved' | 'rejected' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  date?: string;
  hideAmount?: boolean;
  onClick: () => void;
}

export default function OrderCard({ 
  orderNumber, 
  itemsDescription, 
  amount, 
  status, 
  date,
  hideAmount,
  onClick 
}: OrderCardProps) {
  return (
    <button
      onClick={onClick}
      className="w-full bg-white border border-gray-200 rounded-lg p-4 hover:border-blue-500 hover:shadow-md transition-all duration-200 text-left"
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <h4 className="font-semibold text-gray-900 mb-1">{orderNumber}</h4>
          <p className="text-sm text-gray-600">{itemsDescription}</p>
        </div>
        <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0 ml-2" />
      </div>
      <div className="flex items-center justify-between mt-3">
        <span className="text-lg font-bold text-gray-900">{hideAmount ? '₹ ***' : `₹${(amount || 0).toLocaleString('en-IN')}`}</span>
        <div className="flex items-center gap-2">
          {date && <span className="text-sm text-gray-500">{date}</span>}
          <StatusBadge status={status} />
        </div>
      </div>
    </button>
  );
}
