import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface KPICardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  change?: number;
  changeLabel?: string;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error';
}

export default function KPICard({ 
  label, 
  value, 
  icon: Icon, 
  change, 
  changeLabel, 
  variant = 'default' 
}: KPICardProps) {
  const isPositive = change && change > 0;
  const isNegative = change && change < 0;

  const variantStyles = {
    default: 'bg-white border-slate-200 hover:border-slate-300',
    primary: 'bg-primary-50 border-primary-200 hover:border-primary-300',
    success: 'bg-green-50 border-green-200 hover:border-green-300',
    warning: 'bg-orange-50 border-orange-200 hover:border-orange-300',
    error: 'bg-red-50 border-red-200 hover:border-red-300'
  };

  const iconStyles = {
    default: 'text-slate-500 bg-slate-100',
    primary: 'text-primary-600 bg-primary-100',
    success: 'text-green-600 bg-green-100',
    warning: 'text-orange-600 bg-orange-100',
    error: 'text-red-600 bg-red-100'
  };

  return (
    <div className={`${variantStyles[variant]} border rounded-xl p-6 shadow-sm hover:shadow-md transition-all duration-200 group`}>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        {Icon && (
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconStyles[variant]} group-hover:scale-110 transition-transform duration-200`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      <p className="text-2xl font-bold text-slate-900 mb-2">{value}</p>
      {change !== undefined && (
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {isPositive && <TrendingUp className="w-4 h-4 text-green-600" />}
            {isNegative && <TrendingDown className="w-4 h-4 text-red-600" />}
            <span className={`text-sm font-semibold ${
              isPositive ? 'text-green-600' : 
              isNegative ? 'text-red-600' : 
              'text-slate-600'
            }`}>
              {change > 0 ? '+' : ''}{change}%
            </span>
          </div>
          {changeLabel && (
            <span className="text-sm text-slate-500 font-medium">{changeLabel}</span>
          )}
        </div>
      )}
    </div>
  );
}
