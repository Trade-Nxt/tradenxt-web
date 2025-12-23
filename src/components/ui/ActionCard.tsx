import { LucideIcon } from 'lucide-react';

interface ActionCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onClick: () => void;
  iconBgColor?: string;
  iconColor?: string;
}

export default function ActionCard({ 
  icon: Icon, 
  title, 
  description, 
  onClick,
  iconBgColor = 'bg-blue-100',
  iconColor = 'text-blue-600'
}: ActionCardProps) {
  return (
    <button
      onClick={onClick}
      className="bg-white border border-gray-200 rounded-lg p-4 hover:border-blue-500 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 text-left w-full"
    >
      <div className={`${iconBgColor} ${iconColor} w-12 h-12 rounded-lg flex items-center justify-center mb-3`}>
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </button>
  );
}
