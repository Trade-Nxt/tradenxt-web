interface Category {
  _id: string;
  name: string;
  productCount: number;
}

interface CategoryNavProps {
  categories: Category[];
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
}

export default function CategoryNav({ categories, selectedCategory, onSelectCategory }: CategoryNavProps) {
  return (
    <div className="bg-white border-b border-slate-200 sticky top-16 z-40">
      <div className="max-w-7xl mx-auto px-4 h-12">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide h-full items-center">
          <button
            onClick={() => onSelectCategory(null)}
            className={`px-4 h-8 rounded-md whitespace-nowrap text-sm font-medium transition-colors duration-150 ${
              selectedCategory === null
                ? 'bg-brand-blue text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Products
          </button>
          {categories.map((category) => (
            <button
              key={category._id}
              onClick={() => onSelectCategory(category._id)}
              className={`px-4 h-8 rounded-md whitespace-nowrap text-sm font-medium transition-colors duration-150 flex items-center gap-2 ${
                selectedCategory === category._id
                  ? 'bg-brand-blue text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {category.name}
              <span className="text-xs font-semibold bg-white bg-opacity-20 px-2 py-0.5 rounded">
                {category.productCount}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
