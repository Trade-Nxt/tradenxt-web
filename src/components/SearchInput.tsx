import { useState, useEffect } from 'react'
import { Search } from 'lucide-react'
import { useDebounce } from '@/useDebounce'

interface SearchInputProps {
  placeholder?: string
  onSearch: (query: string) => void
  delay?: number
}

export function SearchInput({ placeholder = 'Search...', onSearch, delay = 300 }: SearchInputProps) {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, delay)

  useEffect(() => {
    onSearch(debouncedQuery)
  }, [debouncedQuery, onSearch])

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
      <input
        type="text"
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
      />
    </div>
  )
}