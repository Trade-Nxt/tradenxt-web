interface StatusBadgeProps {
  status: 'pending' | 'pending_approval' | 'approved' | 'rejected' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'pending_quote_approval' | 'quote_rejected';
  size?: 'sm' | 'md';
}

export default function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const styles: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700',
    pending_approval: 'bg-yellow-100 text-yellow-700',
    approved: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-700',
    pending_quote_approval: 'bg-purple-100 text-purple-700',
    quote_rejected: 'bg-red-100 text-red-700',
    processing: 'bg-blue-100 text-blue-700',
    shipped: 'bg-indigo-100 text-indigo-700',
    delivered: 'bg-green-100 text-green-700',
    cancelled: 'bg-gray-100 text-gray-700'
  };

  const displayNames: Record<string, string> = {
    pending_approval: 'Pending',
    pending_quote_approval: 'Quote Review',
    quote_rejected: 'Quote Rejected',
  };

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm';
  const displayText = displayNames[status] || status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <span className={`inline-block rounded-full font-medium ${styles[status] || 'bg-gray-100 text-gray-700'} ${sizeClasses}`}>
      {displayText}
    </span>
  );
}
