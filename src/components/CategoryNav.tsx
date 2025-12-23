import { useState, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { categoryService } from '@/services/categoryService';

interface CategoryNavProps {
  onSelectCategory: (level1?: string, level2?: string, level3?: string) => void;
}

export default function CategoryNav({ onSelectCategory }: CategoryNavProps) {
  const [level1Categories, setLevel1Categories] = useState<string[]>([]);
  const [selectedLevel1, setSelectedLevel1] = useState<string | null>(null);
  const [level2Categories, setLevel2Categories] = useState<string[]>([]);
  const [selectedLevel2, setSelectedLevel2] = useState<string | null>(null);
  const [showLevel2Dropdown, setShowLevel2Dropdown] = useState(false);

  useEffect(() => {
    fetchLevel1Categories();
  }, []);

  useEffect(() => {
    if (selectedLevel1) {
      fetchLevel2Categories(selectedLevel1);
    } else {
      setLevel2Categories([]);
      setSelectedLevel2(null);
    }
  }, [selectedLevel1]);

  const fetchLevel1Categories = async () => {
    try {
      const response = await categoryService.getLevel1();
      setLevel1Categories(response.categories || []);
    } catch (error) {
      console.error('Failed to fetch level1 categories:', error);
    }
  };

  const fetchLevel2Categories = async (level1: string) => {
    try {
      const response = await categoryService.getLevel2(level1);
      setLevel2Categories(response.categories || []);
    } catch (error) {
      console.error('Failed to fetch level2 categories:', error);
    }
  };

  const handleLevel1Select = (level1: string) => {
    if (selectedLevel1 === level1) {
      setSelectedLevel1(null);
      setSelectedLevel2(null);
      setShowLevel2Dropdown(false);
      onSelectCategory();
    } else {
      setSelectedLevel1(level1);
      setSelectedLevel2(null);
      setShowLevel2Dropdown(true);
      onSelectCategory(level1);
    }
  };

  const handleLevel2Select = (level2: string) => {
    setSelectedLevel2(level2);
    setShowLevel2Dropdown(false);
    onSelectCategory(selectedLevel1!, level2);
  };

  return (
    <div className="bg-white border-b border-slate-200 sticky top-16 z-40">
      <div className="max-w-7xl mx-auto px-4 h-12">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide h-full items-center">
          <button
            onClick={() => {
              setSelectedLevel1(null);
              setSelectedLevel2(null);
              setShowLevel2Dropdown(false);
              onSelectCategory();
            }}
            className={`px-4 h-8 rounded-md whitespace-nowrap text-sm font-medium transition-colors duration-150 ${
              !selectedLevel1
                ? 'bg-brand-blue text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Products
          </button>
          {level1Categories.map((category) => (
            <div key={category} className="relative">
              <button
                onClick={() => handleLevel1Select(category)}
                className={`px-4 h-8 rounded-md whitespace-nowrap text-sm font-medium transition-colors duration-150 flex items-center gap-1 ${
                  selectedLevel1 === category
                    ? 'bg-brand-blue text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {category}
                {selectedLevel1 === category && level2Categories.length > 0 && (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
              {selectedLevel1 === category && showLevel2Dropdown && level2Categories.length > 0 && (
                <div className="absolute top-full left-0 mt-1 bg-white border border-slate-200 rounded-md shadow-lg min-w-[200px] z-50">
                  {level2Categories.map((level2) => (
                    <button
                      key={level2}
                      onClick={() => handleLevel2Select(level2)}
                      className={`w-full px-4 py-2 text-left text-sm hover:bg-slate-100 ${
                        selectedLevel2 === level2 ? 'bg-slate-100 font-medium' : ''
                      }`}
                    >
                      {level2}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
