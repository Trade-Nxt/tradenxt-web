interface StatusBadgeProps {
  status: 'pending' | 'approved' | 'rejected' | 'completed' | 'delivered' | 'cancelled';
  size?: 'sm' | 'md';
}

export default function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const styles = {
    pending: 'bg-orange-100 text-orange-700',
    approved: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-700',
    completed: 'bg-blue-100 text-blue-700',
    delivered: 'bg-green-100 text-green-700',
    cancelled: 'bg-gray-100 text-gray-700'
  };

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm';
  
  // Format status text: replace underscores with spaces and capitalize
  const displayText = status.split('_').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');

  return (
    <span className={`inline-block rounded-full font-medium ${styles[status]} ${sizeClasses}`}>
      {displayText}
    </span>
  );
}
